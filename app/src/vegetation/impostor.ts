import * as THREE from 'three';
import hazeGlsl from '../shaders/atmosphere/haze.glsl?raw';
import terrainGlsl from '../shaders/terrain/terrain.glsl?raw';
import landLayersGlsl from '../shaders/terrain/landLayers.glsl?raw';
import lodFadeGlsl from '../shaders/trees/lodFade.glsl?raw';
import groundCaptureGlsl from '../shaders/terrain/groundCapture.glsl?raw';
import { readRenderTargetAsync } from '../map/heightmap';
import type { AlienTree } from '../trees/alienTree';

// Impostors, the last detail level as SpeedTree and Unity draw far trees: the plant rendered once from several sides
// into one picture (an atlas), then each far copy is a single quad turned to face the eye around its upright axis,
// showing the side it is seen from. No wind and no shadow at that distance. As Brucks' octahedral impostors and
// Unreal's Impostor Baker, each side stores the surface color and the normal, so pictures are lit like the live plants.

export const IMPOSTOR_VIEWS = 8; // sides captured around the plant
export const CELL_PIXELS = 256; // each side's picture; a picture is never drawn larger than this on screen. TUNABLE
// An evolved form's sides: pictures show below about 154 px on screen, and Houdini's impostor example uses 128 px frames;
// a quarter of the memory, so every key moment's form can have its own (Dana, 2026-12-14). TUNABLE
export const EVOLVED_CELL_PIXELS = 128;
const COLOR_PIXELS = 16; // the small front view the far tint's color is averaged from

export interface Impostor {
  target: THREE.WebGLRenderTarget; // surface color, before light
  normals: THREE.WebGLRenderTarget; // the plant's own normals, 0 to 1
  size: number; // meters, each side's square: the plant's height or width, whichever is larger, so pixels stay square
  bottom: number; // meters, the plant's lowest point
}

// Every part but the trunk and leaves hidden (fireflies), wind still, and lit flat (full ambient, no sun) so the picture
// holds the plant's own colors and the chunk's light is applied when it's drawn, as impostors capture base color.
function stillTree(tree: AlienTree, draw: (scene: THREE.Scene, box: THREE.Box3) => void): void {
  const hidden: THREE.Object3D[] = [];
  tree.traverse((object) => {
    if (object !== tree && object !== tree.branchesMesh && object !== tree.leavesMesh && object.visible) {
      hidden.push(object);
      object.visible = false;
    }
  });
  const uniformSets = [tree.branchesMesh, tree.leavesMesh].map((mesh) => (mesh.material as THREE.ShaderMaterial).uniforms);
  const flat: Record<string, number> = { uWind: 0, uAmbient: 2, uLightIntensity: 0, uShadeStep: 0 }; // the fill halves on sideways faces (fillLight)
  const saved = uniformSets.map((uniforms) => Object.fromEntries(Object.keys(flat).map((key) => [key, uniforms[key].value])));
  uniformSets.forEach((uniforms) => Object.entries(flat).forEach(([key, value]) => (uniforms[key].value = value)));
  const scene = new THREE.Scene();
  const parent = tree.parent;
  scene.add(tree);
  const box = new THREE.Box3().setFromObject(tree);
  draw(scene, box);
  scene.remove(tree);
  if (parent) parent.add(tree);
  uniformSets.forEach((uniforms, i) => Object.entries(saved[i]).forEach(([key, value]) => (uniforms[key].value = value)));
  hidden.forEach((object) => (object.visible = true));
}

// Draws into `target`, leaving the shared renderer as it was. A target keeps its own viewport and scissor (three.js).
function renderInto(renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget, draw: (area: (x: number, width: number, height: number) => void) => void): void {
  const previousTarget = renderer.getRenderTarget();
  const previousColor = renderer.getClearColor(new THREE.Color());
  const previousAlpha = renderer.getClearAlpha();
  renderer.setClearColor(0x000000, 0);
  target.scissorTest = true;
  draw((x, width, height) => {
    target.viewport.set(x, 0, width, height);
    target.scissor.set(x, 0, width, height);
    renderer.setRenderTarget(target); // applies the target's viewport and scissor
  });
  renderer.setClearColor(previousColor, previousAlpha);
  renderer.setRenderTarget(previousTarget);
}

// The square side (meters) each picture covers: the plant's height or full width, whichever is larger.
export function impostorSize(box: THREE.Box3): number {
  const halfWidth = Math.max(Math.abs(box.min.x), Math.abs(box.max.x), Math.abs(box.min.z), Math.abs(box.max.z), 0.1);
  return Math.max(2 * halfWidth, box.max.y - box.min.y, 0.1);
}

export function captureImpostor(renderer: THREE.WebGLRenderer, tree: AlienTree, cell = CELL_PIXELS): Impostor {
  const options = { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter };
  const target = new THREE.WebGLRenderTarget(cell * IMPOSTOR_VIEWS, cell, options);
  const normals = new THREE.WebGLRenderTarget(cell * IMPOSTOR_VIEWS, cell, options);
  const materials = [tree.branchesMesh, tree.leavesMesh].map((mesh) => (mesh.material as THREE.ShaderMaterial).uniforms);
  let size = 1;
  let bottom = 0;
  stillTree(tree, (scene, box) => {
    size = impostorSize(box);
    bottom = box.min.y;
    const camera = new THREE.OrthographicCamera(-size / 2, size / 2, bottom + size, bottom, 0.01, size * 2 + 10);
    // tree.frag.glsl's capture modes: 1 the surface color before light, 2 the normal.
    for (const [mode, into] of [[1, target], [2, normals]] as const) {
      materials.forEach((uniforms) => (uniforms.uCaptureMode.value = mode));
      renderInto(renderer, into, (area) => {
        for (let view = 0; view < IMPOSTOR_VIEWS; view++) {
          // Side `view` is seen from this angle around the trunk; the billboard shader picks it by the same angle.
          const angle = (view / IMPOSTOR_VIEWS) * Math.PI * 2;
          camera.position.set(Math.cos(angle) * (size + 5), 0, Math.sin(angle) * (size + 5));
          camera.lookAt(0, 0, 0);
          camera.updateMatrixWorld();
          area(view * cell, cell, cell);
          renderer.clear();
          renderer.render(scene, camera);
        }
      });
    }
    materials.forEach((uniforms) => (uniforms.uCaptureMode.value = 0));
  });
  return { target, normals, size, bottom };
}

// The plant's average color as seen from the side, read back once without stalling: the far tint's color.
export async function impostorColor(renderer: THREE.WebGLRenderer, tree: AlienTree): Promise<THREE.Color> {
  const target = new THREE.WebGLRenderTarget(COLOR_PIXELS, COLOR_PIXELS, { type: THREE.FloatType });
  stillTree(tree, (scene, box) => {
    const halfWidth = Math.max(Math.abs(box.min.x), Math.abs(box.max.x), Math.abs(box.min.z), Math.abs(box.max.z), 0.1);
    const camera = new THREE.OrthographicCamera(-halfWidth, halfWidth, box.max.y, box.min.y, 0.01, halfWidth * 4 + 10);
    camera.position.set(halfWidth * 2 + 5, 0, 0);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    renderInto(renderer, target, (area) => {
      area(0, COLOR_PIXELS, COLOR_PIXELS);
      renderer.clear();
      renderer.render(scene, camera);
    });
  });
  const pixels = await readRenderTargetAsync(renderer, target);
  target.dispose();
  const sum = new THREE.Color(0, 0, 0);
  let count = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 0.5) continue;
    sum.r += pixels[i];
    sum.g += pixels[i + 1];
    sum.b += pixels[i + 2];
    count++;
  }
  return count > 0 ? sum.multiplyScalar(1 / count) : sum;
}

const vertexShader = /* glsl */ `
${groundCaptureGlsl}
uniform float uViews;
uniform float uSize;
uniform float uBottom;
uniform float uDrawDistance; // world units; far plants shrink away over its last Distance fade share, as rocks do
uniform float uFadeWidth;
uniform float uPlantExtent; // meters, the size placement measures on screen (treeScatter.ts recheck)
uniform float uPlantHeight; // meters
uniform float uLodPixels; // screen pixels per world unit at distance 1
uniform float uSinkShare; // as tree.vert.glsl
uniform float uSkipSteep;
uniform float uMaxSlopeCos;
varying vec2 vAtlasUv;
varying vec3 vWorldPosition;
varying vec3 vAxisX; // the plant's own turn, to bring its captured normals into the world
varying vec3 vAxisZ;
varying float vLodPixels;
varying float vDistanceFade;
const float TWO_PI = 6.2831853;
void main() {
  mat4 treeMatrix = modelMatrix * instanceMatrix;
  vec3 base = (treeMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec3 placed = base;
  float scale = length(treeMatrix[1].xyz);
  // On the drawn ground, as tree.vert.glsl.
  GroundSample ground = groundAt(base.xz);
  if (ground.found) {
    base.y = ground.height - uSinkShare * uPlantHeight * scale;
    if (ground.aboveWater < 0.0 || (uSkipSteep > 0.5 && ground.normal.y < uMaxSlopeCos)) scale = 0.0;
  }
  vec3 toEye = cameraPosition - base;
  toEye.y = 0.0;
  toEye = normalize(toEye + vec3(1e-6, 0.0, 0.0));
  // The side seen: the eye's angle around the trunk in the plant's own turn, rounded to the nearest captured side.
  vec3 axis = normalize(treeMatrix[0].xyz);
  float relative = atan(toEye.z, toEye.x) - atan(axis.z, axis.x);
  float view = mod(floor(relative / TWO_PI * uViews + 0.5), uViews);
  vec3 right = vec3(toEye.z, 0.0, -toEye.x); // the capture camera's own right, so the picture isn't mirrored
  vLodPixels = uPlantExtent * scale * uLodPixels / max(distance(cameraPosition, base + vec3(0.0, 0.5 * uPlantHeight * scale, 0.0)), 1e-6);
  vDistanceFade = 1.0 - smoothstep((1.0 - uFadeWidth) * uDrawDistance, uDrawDistance, distance(cameraPosition, base)); // dissolved, never shrunk ([B229])
  #ifdef USE_INSTANCING_COLOR
    vDistanceFade *= instanceColor.r; // a dying plant dissolves (treeScatter.ts DYING_SHARE)
  #endif
  vec3 world = base + right * position.x * uSize * scale + vec3(0.0, (position.y + 0.5) * uSize + uBottom, 0.0) * scale;
  vAtlasUv = vec2((view + uv.x) / uViews, uv.y);
  vWorldPosition = world;
  vAxisX = axis;
  vAxisZ = normalize(treeMatrix[2].xyz);
  // Drawn relative to the camera, as tree.vert.glsl: the base through modelViewMatrix, the small rest added after.
  vec3 viewBase = (modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  gl_Position = projectionMatrix * vec4(viewBase + mat3(viewMatrix) * (world - placed), 1.0);
}
`;

const fragmentShader = /* glsl */ `
uniform sampler2D uAtlas;
uniform sampler2D uNormals;
uniform vec3 uLightDirection;
uniform float uLightIntensity;
uniform float uDiffuseWrap;
uniform float uAmbient;
uniform vec3 uFillColor;
uniform float uShadeStep;
uniform float uShadeFeather;
uniform float uShadeLift;
uniform float uShadeChroma;
uniform float uShadeHueTurn;
uniform vec3 uCameraPosition;
varying vec2 vAtlasUv;
varying vec3 vWorldPosition;
varying vec3 vAxisX;
varying vec3 vAxisZ;
varying float vLodPixels;
varying float vDistanceFade;
${hazeGlsl}
${lodFadeGlsl}
const float TOON_DETAIL = 0.5; // as tree.frag.glsl
void main() {
  vec4 color = texture2D(uAtlas, vAtlasUv);
  if (color.a < 0.5 || lodFadeDiscard(vLodPixels) || lodNoise() >= vDistanceFade) discard;
  vec3 local = texture2D(uNormals, vAtlasUv).xyz * 2.0 - 1.0;
  vec3 normal = normalize(local.x * vAxisX + local.y * vec3(0.0, 1.0, 0.0) + local.z * vAxisZ);
  // tree.frag.glsl's lighting, on the captured surface color.
  vec3 surfaceColor = color.rgb;
  vec3 lightDir = normalize(uLightDirection);
  float diffuse = softDiffuse(normal, lightDir, uDiffuseWrap) * uLightIntensity;
  vec3 fill = fillLight(normal, vec3(0.0, 1.0, 0.0), uFillColor, uAmbient);
  vec3 litColor = surfaceColor * (fill + diffuse);
  if (uShadeStep > 0.0) {
    float shadeMask = toonShadeMask(0.5 * dot(normal, lightDir) + 0.5, uShadeStep, uShadeFeather);
    vec3 baseColor = surfaceColor * (fill + mix(uLightIntensity, diffuse, TOON_DETAIL));
    vec3 shade = shadeColor(surfaceColor, uShadeHueTurn, uShadeLift, uShadeChroma) + surfaceColor * fill;
    litColor = mix(baseColor, shade, shadeMask);
  }
  gl_FragColor = vec4(applyHaze(litColor, vWorldPosition, uCameraPosition, lightDir), 1.0);
  #include <colorspace_fragment>
}
`;

const QUAD = new THREE.PlaneGeometry(1, 1);

const SHARED = ['uLightDirection', 'uLightIntensity', 'uDiffuseWrap', 'uAmbient', 'uFillColor', 'uShadeStep', 'uShadeFeather', 'uShadeLift', 'uShadeChroma', 'uShadeHueTurn', 'uCameraPosition', 'uHazeColor', 'uHazeSkyColor', 'uHazeDensity', 'uHazeStart', 'uHazeFloor', 'uHazeScaleHeight', 'uHazeLayers', 'uGroundNear', 'uGroundNearWindow', 'uGroundFar', 'uGroundFarWindow'];

// The far copies of one individual: a quad per copy, its picture from the atlas.
// lod: the detail-level fade's uniforms (treeScatter.ts lodUniforms), shared by reference where they are the same.
export function impostorMesh(impostor: Impostor, shared: Record<string, THREE.IUniform>, lod: Record<string, THREE.IUniform>, capacity: number): THREE.InstancedMesh {
  const uniforms: Record<string, THREE.IUniform> = {
    uAtlas: { value: impostor.target.texture },
    uNormals: { value: impostor.normals.texture },
    uViews: { value: IMPOSTOR_VIEWS },
    uSize: { value: impostor.size },
    uBottom: { value: impostor.bottom },
    uDrawDistance: { value: 1 },
    ...lod,
  };
  for (const key of SHARED) uniforms[key] = shared[key] ?? { value: null };
  const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader: terrainGlsl + '\n' + landLayersGlsl + '\n' + fragmentShader, uniforms, side: THREE.DoubleSide });
  const mesh = new THREE.InstancedMesh(QUAD, material, capacity);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3).fill(1), 3); // R: how much of a dying plant shows
  return mesh;
}
