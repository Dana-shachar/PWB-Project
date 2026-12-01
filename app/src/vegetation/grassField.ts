import * as THREE from 'three';
import terrainGlsl from '../shaders/terrain/terrain.glsl?raw';
import landLayersGlsl from '../shaders/terrain/landLayers.glsl?raw';
import groundCaptureGlsl from '../shaders/terrain/groundCapture.glsl?raw';
import noiseGlsl from '../shaders/heightmap/noise.glsl?raw';
import hazeGlsl from '../shaders/atmosphere/haze.glsl?raw';
import grassVertexGlsl from '../shaders/grass/grass.vert.glsl?raw';
import grassFragmentGlsl from '../shaders/grass/grass.frag.glsl?raw';
import { windShare } from '../trees/treeLook';
import type { RockGround } from '../props/rockScatter';
import { LIFE_SATURATION } from '../biome/plantTypes';
import type { TreeSpecies } from '../trees/treeGenes';
import { GrassCard } from './grassCard';
import { BASE_LIGHTNESS, TIP_LIGHTNESS, grassColor, plantsHue } from './grassColors';
import type { GrassSettings } from './vegetationSettings';

// Grass blades near the camera, as Ghost of Tsushima draws grass (Wohllaib, GDC 2021) in WebGL's form from SimonDev's
// Quick_Grass (MIT): one shared set of blades per fixed patch, copied to every patch near the eye; each blade finds its
// ground, density, clump and shape in the vertex shader. Nothing is rebuilt as the view moves: only which patches draw.

const PATCH_METERS = 8; // the finest patches, on the world grid; coarser levels' patches are whole multiples. TUNABLE
const BLADE_GRID = 80; // blades per finest patch side, jittered: 100 per m² at full density. TUNABLE
const BLADE_WIDTH = 0.1; // meters at the base, thick and simple (No Man's Sky's stylized grass). TUNABLE
// Detail levels by distance, as Ghost of Tsushima and every plant here: fewer, wider blades with fewer vertices farther
// out. Each keeps every stride-th blade of the finest set each way, so a coarser level is a subset of the same blades and
// a switch only drops the ones between; blades widen by the stride so cover holds. Distances in meters. TUNABLE
const LEVELS = [
  { patch: PATCH_METERS, stride: 1, segments: 7, until: 15 }, // Tsushima: 15 vertices near
  { patch: PATCH_METERS, stride: 2, segments: 3, until: 50 }, // 7 far
  { patch: 4 * PATCH_METERS, stride: 4, segments: 3, until: 120 },
  { patch: 4 * PATCH_METERS, stride: 8, segments: 3, until: 200 }, // Dana: reaching 200 m; each step drops at most 4x the blades, as Tsushima's levels
];
// Past the blades the ground takes the grass color (Ghost of Tsushima's far LOD texture, applyFarTint): single-triangle
// blades to 250 m cost 19 ms of GPU, tiny far triangles being slow (measured 2026-11-28).
const DRAW_METERS = LEVELS[LEVELS.length - 1].until; // blades shrink away over the last fifth
const BLOCK_METERS = 4 * PATCH_METERS; // placement walks blocks of this size, split into patches near the eye
const TINT_FROM = 0.1; // the ground's grass color turns from the shade under blades toward the tips' from this share of the draw distance. TUNABLE
// Grass fades out with slope between these angles (as Unreal's landscape grass weights by slope), never a hard cut. TUNABLE
const SLOPE_COS = new THREE.Vector2(Math.cos(THREE.MathUtils.degToRad(60)), Math.cos(THREE.MathUtils.degToRad(35)));
const RECHECK_METERS = 1; // which patches draw is rechecked after the eye moves this far
const RECHECK_DEGREES = 3; // or turns this much, never every frame
const MAX_PATCHES = 1500;
const KM = 0.001;
const TUFT_METERS = 1.5; // chunk.frag.glsl's far tufts and patches; keep in step with it
const TUFT_PATCH_METERS = 6;

// The chunk's uniforms grass shares by reference: light, shade, haze, the ground capture, and the heights zoneShare reads.
const SHARED = ['uLightDirection', 'uLightIntensity', 'uDiffuseWrap', 'uAmbient', 'uFillColor', 'uShadeStep', 'uShadeFeather', 'uShadeLift', 'uShadeChroma', 'uShadeHueTurn', 'uCameraPosition', 'uHazeColor', 'uHazeSkyColor', 'uHazeDensity', 'uHazeStart', 'uHazeFloor', 'uHazeScaleHeight', 'uHazeLayers', 'uGroundNear', 'uGroundNearWindow', 'uGroundFar', 'uGroundFarWindow', 'uChunkSize', 'uMaxHeight', 'uHeightBase', 'uElevationMin', 'uElevationMax', 'uPlantZones'];
const WIND_DIRECTION = new THREE.Vector2(1, 0.35).normalize(); // as the trees' (treeLook.ts)

// One blade as a strip: x the side (-0.5 left, 0.5 right, 0 at the tip), y base 0 to tip 1.
function bladeGeometry(segments: number, blades: Float32Array): THREE.InstancedBufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let s = 0; s < segments; s++) positions.push(-0.5, s / segments, 0, 0.5, s / segments, 0);
  positions.push(0, 1, 0);
  for (let s = 0; s < segments - 1; s++) {
    const a = 2 * s;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const last = 2 * (segments - 1);
  indices.push(last, last + 1, 2 * segments);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.setAttribute('aBlade', new THREE.InstancedBufferAttribute(blades, 4));
  geometry.instanceCount = blades.length / 4;
  return geometry;
}

// Each blade's spot in a finest patch, meters from its corner, on a jittered grid (Ghost of Tsushima), and a random number.
function bladeSpots(): Float32Array {
  let seed = 12345;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const spots = new Float32Array(BLADE_GRID * BLADE_GRID * 4);
  const cell = PATCH_METERS / BLADE_GRID;
  for (let j = 0; j < BLADE_GRID; j++) {
    for (let i = 0; i < BLADE_GRID; i++) {
      const index = (j * BLADE_GRID + i) * 4;
      spots[index] = (i + random()) * cell;
      spots[index + 1] = (j + random()) * cell;
      spots[index + 2] = random();
      // How many coarser levels keep it: 0 only the finest, up to LEVELS.length - 1 for every level.
      let keptBy = 0;
      while (keptBy + 1 < LEVELS.length && i % LEVELS[keptBy + 1].stride === 0 && j % LEVELS[keptBy + 1].stride === 0) keptBy++;
      spots[index + 3] = keptBy;
    }
  }
  return spots;
}

// A level's blades: every stride-th spot each way, in each finest patch its own patch covers.
function levelSpots(spots: Float32Array, patch: number, stride: number): Float32Array {
  const kept: number[] = [];
  const across = Math.round(patch / PATCH_METERS);
  for (let pj = 0; pj < across; pj++) {
    for (let pi = 0; pi < across; pi++) {
      for (let j = 0; j < BLADE_GRID; j += stride) {
        for (let i = 0; i < BLADE_GRID; i += stride) {
          const index = (j * BLADE_GRID + i) * 4;
          kept.push(spots[index] + pi * PATCH_METERS, spots[index + 1] + pj * PATCH_METERS, spots[index + 2], spots[index + 3]);
        }
      }
    }
  }
  return new Float32Array(kept);
}

interface GrassLevel {
  geometry: THREE.InstancedBufferGeometry;
  material: THREE.ShaderMaterial; // the shared uniforms by reference, its own blade width
}

export class GrassField {
  group = new THREE.Group();
  private levels: GrassLevel[];
  private uniforms: Record<string, THREE.IUniform>;
  private meshes: THREE.Mesh[] = [];
  private used = 0;
  private frustum = new THREE.Frustum();
  private projection = new THREE.Matrix4();
  private sphere = new THREE.Sphere();
  private lastEye = new THREE.Vector3(Infinity, 0, 0);
  private lastLook = new THREE.Vector3();
  private lastKey = '';
  private colorKey = '';
  private colorSpecies: TreeSpecies[] | null = null;
  private card: GrassCard;
  private cardStale = true; // recaptured on the next update after a color change
  private tint = new THREE.Color(); // the grass color on the ground, for each of its two hues
  private tintB = new THREE.Color();

  constructor(chunkUniforms: Record<string, THREE.IUniform>) {
    const spots = bladeSpots();
    const uniforms: Record<string, THREE.IUniform> = {
      uTime: { value: 0 },
      uWind: { value: 0 },
      uWindDirection: { value: WIND_DIRECTION.clone() },
      uGrassDensity: { value: null },
      uGrassAmount: { value: 1 },
      uBladeHeight: { value: 0.5 },
      uDrawMeters: { value: DRAW_METERS },
      uBladeWidth: { value: BLADE_WIDTH },
      uDetailMeters: { value: new THREE.Vector3(LEVELS[0].until, LEVELS[1].until, LEVELS[2].until) },
      uPatchMeters: { value: PATCH_METERS },
      uSpotMeters: { value: PATCH_METERS / BLADE_GRID },
      uSlopeCos: { value: SLOPE_COS },
      uEdgeFade: { value: 0.08 },
      uFadeWidth: { value: 0.2 },
      uGrassBase: { value: new THREE.Color() },
      uGrassBaseB: { value: new THREE.Color() },
      uGrassLit: { value: new THREE.Color() },
      uGrassLitB: { value: new THREE.Color() },
      uGrassTipA: { value: new THREE.Color() },
      uGrassTipB: { value: new THREE.Color() },
      uWeedBase: { value: new THREE.Color() },
      uWeedTip: { value: new THREE.Color() },
    };
    for (const key of SHARED) if (chunkUniforms[key]) uniforms[key] = chunkUniforms[key];
    this.uniforms = uniforms;
    const vertexShader = noiseGlsl + '\n' + groundCaptureGlsl + '\n' + grassVertexGlsl;
    const fragmentShader = terrainGlsl + '\n' + landLayersGlsl + '\n' + hazeGlsl + '\n' + grassFragmentGlsl;
    this.levels = LEVELS.map((level) => ({
      geometry: bladeGeometry(level.segments, levelSpots(spots, level.patch, level.stride)),
      material: new THREE.ShaderMaterial({ vertexShader, fragmentShader, side: THREE.DoubleSide, uniforms } ),
    }));
    this.card = new GrassCard(this.levels[0].geometry, this.levels[0].material, PATCH_METERS);
    this.group.userData.timingPart = 'grass';
    this.group.visible = false;
  }

  // Each frame: shader settings always (cheap), the drawn patches only after the eye moves or turns past a threshold.
  update(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, ground: RockGround, settings: GrassSettings, density: THREE.Texture | null, landColor: string, species: TreeSpecies[], time: number, beaufort: number): void {
    const uniforms = this.uniforms;
    this.group.visible = settings.enabled && density !== null;
    if (!this.group.visible) return;
    uniforms.uTime.value = time;
    uniforms.uWind.value = windShare(beaufort);
    uniforms.uGrassDensity.value = density;
    uniforms.uGrassAmount.value = settings.density;
    uniforms.uBladeHeight.value = settings.height;
    uniforms.uEdgeFade.value = settings.edgeFade;
    const colorKey = [landColor, settings.hueTurn, settings.tipTurn, settings.weedHueTurn, settings.hueSpread, settings.saturation, settings.brightness].join();
    if (colorKey !== this.colorKey || species !== this.colorSpecies) { // the species list is a new array on any edit
      this.colorSpecies = species;
      this.colorKey = colorKey;
      this.setColors(landColor, species, settings);
      this.cardStale = true;
    }
    if (this.cardStale) {
      this.cardStale = false;
      this.card.capture(renderer, this.tint.clone().lerp(this.tintB, 0.5));
    }

    const look = camera.getWorldDirection(new THREE.Vector3());
    const moved = camera.position.distanceTo(this.lastEye) > RECHECK_METERS * KM;
    const turned = look.angleTo(this.lastLook) > THREE.MathUtils.degToRad(RECHECK_DEGREES);
    const key = [ground.chunkSize, ground.drawnVersion, settings.height].join();
    if (!moved && !turned && key === this.lastKey) return;
    this.lastEye.copy(camera.position);
    this.lastLook.copy(look);
    this.lastKey = key;
    this.choosePatches(camera, ground, settings.height);
  }

  // Blocks of the coarsest patch size around the eye: a block wholly past the middle level's reach draws as one coarse
  // patch, a nearer one splits into finest patches, each at the level its distance falls in (a quadtree's split by
  // distance, so levels never overlap or leave gaps). Spheres are widened by how far the eye may move or turn before
  // the next check, so nothing pops in between.
  private choosePatches(camera: THREE.PerspectiveCamera, ground: RockGround, bladeHeight: number): void {
    camera.updateMatrixWorld();
    this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.projection);
    const eye = camera.position;
    const blockKm = BLOCK_METERS * KM;
    const span = Math.ceil(DRAW_METERS / BLOCK_METERS) + 1;
    const centerI = Math.floor(eye.x / blockKm);
    const centerJ = Math.floor(eye.z / blockKm);
    this.used = 0;
    for (let j = centerJ - span; j <= centerJ + span; j++) {
      for (let i = centerI - span; i <= centerI + span; i++) {
        const near = this.nearestMeters(eye, i * blockKm, j * blockKm, blockKm);
        if (near > DRAW_METERS) continue;
        if (near > LEVELS[1].until) {
          this.place(camera, ground, i * blockKm, j * blockKm, blockKm, near > LEVELS[2].until ? 3 : 2, bladeHeight);
          continue;
        }
        const finestKm = PATCH_METERS * KM;
        const across = Math.round(BLOCK_METERS / PATCH_METERS);
        for (let pj = 0; pj < across; pj++) {
          for (let pi = 0; pi < across; pi++) {
            const x = i * blockKm + pi * finestKm;
            const z = j * blockKm + pj * finestKm;
            const patchNear = this.nearestMeters(eye, x, z, finestKm);
            if (patchNear <= DRAW_METERS) this.place(camera, ground, x, z, finestKm, patchNear > LEVELS[0].until ? 1 : 0, bladeHeight);
          }
        }
      }
    }
    for (let index = this.used; index < this.meshes.length; index++) this.meshes[index].visible = false;
  }

  // The chunk's far grass: its map, color and fade, and its Density (0 when hidden, so the ground shows no tint).
  applyFarTint(chunkUniforms: Record<string, THREE.IUniform>, map: THREE.Texture | null, settings: GrassSettings, camera: THREE.Camera): void {
    const on = this.group.visible && map !== null;
    chunkUniforms.uGrassMap.value = map;
    chunkUniforms.uGrassAmount.value = on ? settings.density : 0;
    chunkUniforms.uGrassCard.value = this.card.target.texture;
    chunkUniforms.uGrassCardMeters.value = this.card.meters;
    // The camera in picture tiles from its float32 position (what the shader's cameraPosition holds), split into whole and
    // fraction in double, so the picture stays fixed to the ground while panning (chunk.vert.glsl vFromEye).
    const tiles = 1 / (this.card.meters * KM);
    const x = Math.fround(camera.position.x) * tiles;
    const z = Math.fround(camera.position.z) * tiles;
    (chunkUniforms.uGrassCardOrigin.value as THREE.Vector4).set(x - Math.floor(x), z - Math.floor(z), Math.floor(x), Math.floor(z));
    // The same split for the far tufts' two scales (chunk.frag.glsl TUFT_METERS, PATCH_METERS).
    const split = (target: THREE.Vector4, meters: number) => {
      const tx = Math.fround(camera.position.x) * (1 / (meters * KM));
      const tz = Math.fround(camera.position.z) * (1 / (meters * KM));
      target.set(tx - Math.floor(tx), tz - Math.floor(tz), Math.floor(tx), Math.floor(tz));
    };
    split(chunkUniforms.uGrassTuftOrigin.value as THREE.Vector4, TUFT_METERS);
    split(chunkUniforms.uGrassTuftOrigin2.value as THREE.Vector4, TUFT_PATCH_METERS);
    (chunkUniforms.uGrassTint.value as THREE.Color).copy(this.tint);
    (chunkUniforms.uGrassTintB.value as THREE.Color).copy(this.tintB);
    (chunkUniforms.uGrassTip.value as THREE.Color).copy(this.uniforms.uGrassLit.value); // from afar: the blades' lit body, not the small tips
    (chunkUniforms.uGrassTipB.value as THREE.Color).copy(this.uniforms.uGrassLitB.value);
    (chunkUniforms.uGrassFade.value as THREE.Vector2).set(TINT_FROM * DRAW_METERS * KM, DRAW_METERS * KM);
    (chunkUniforms.uGrassSlopeCos.value as THREE.Vector2).copy(SLOPE_COS);
    chunkUniforms.uGrassEdgeFade.value = settings.edgeFade;
  }

  // Distance fade (propSettings.ts), shared with rocks and plants: grass fades over twice its share of its reach.
  setFadeWidth(width: number): void {
    this.uniforms.uFadeWidth.value = width;
  }

  // Meters across the ground from the eye to the nearest point of a square patch (corner x, z; side in km).
  private nearestMeters(eye: THREE.Vector3, x: number, z: number, side: number): number {
    const dx = Math.max(x - eye.x, 0, eye.x - (x + side));
    const dz = Math.max(z - eye.z, 0, eye.z - (z + side));
    return Math.hypot(dx, dz) / KM;
  }

  private place(camera: THREE.PerspectiveCamera, ground: RockGround, x: number, z: number, side: number, level: number, bladeHeight: number): void {
    const half = ground.chunkSize / 2;
    if (x + side < -half || x > half || z + side < -half || z > half) return;
    const y = ground.drawnAt(x + side / 2, z + side / 2);
    if (y === null || this.used >= MAX_PATCHES) return;
    this.sphere.center.set(x + side / 2, y, z + side / 2);
    const distance = this.sphere.center.distanceTo(camera.position);
    this.sphere.radius = Math.SQRT1_2 * side + bladeHeight * 2 * KM + RECHECK_METERS * KM + distance * Math.sin(THREE.MathUtils.degToRad(RECHECK_DEGREES));
    if (!this.frustum.intersectsSphere(this.sphere)) return;
    const mesh = this.meshAt(this.used++);
    mesh.geometry = this.levels[level].geometry;
    mesh.material = this.levels[level].material;
    mesh.position.set(x, 0, z); // at its corner; heights come from the ground capture in the shader
    mesh.updateMatrix();
    mesh.visible = true;
  }

  private meshAt(index: number): THREE.Mesh {
    while (this.meshes.length <= index) {
      const mesh = new THREE.Mesh(this.levels[0].geometry, this.levels[0].material);
      mesh.frustumCulled = false; // culled per patch above; the shader moves every vertex
      mesh.matrixAutoUpdate = false;
      this.group.add(mesh);
      this.meshes.push(mesh);
    }
    return this.meshes[index];
  }

  // The plants' hue turned by Hue (grassColors.ts), two hues the field varies between (as moss's Hue and its second
  // handle), each a darker base and a lighter tip turned by Tip; weeds turned from the grass. Lightness shares TUNABLE.
  private setColors(landColor: string, species: TreeSpecies[], settings: GrassSettings): void {
    const { hueTurn, tipTurn, weedHueTurn, hueSpread, brightness } = settings;
    const saturationScale = settings.saturation;
    const hue = plantsHue(species, landColor) + hueTurn;
    const u = this.uniforms;
    const saturation = LIFE_SATURATION.moss.map((share) => share * saturationScale); // the land's own, as moss and algae, times Saturation
    grassColor(landColor, hue, saturation[0], BASE_LIGHTNESS * brightness, u.uGrassBase.value);
    grassColor(landColor, hue + tipTurn, saturation[1], TIP_LIGHTNESS * brightness, u.uGrassTipA.value);
    grassColor(landColor, hue + hueSpread, saturation[0], BASE_LIGHTNESS * brightness, u.uGrassBaseB.value);
    grassColor(landColor, hue, saturation[1], TIP_LIGHTNESS * brightness, u.uGrassLit.value);
    grassColor(landColor, hue + hueSpread, saturation[1], TIP_LIGHTNESS * brightness, u.uGrassLitB.value);
    grassColor(landColor, hue + hueSpread + tipTurn, saturation[1], TIP_LIGHTNESS * brightness, u.uGrassTipB.value);
    grassColor(landColor, hue + weedHueTurn, saturation[0], 0.55 * brightness, u.uWeedBase.value); // darker, as the first build's blades
    grassColor(landColor, hue + weedHueTurn + tipTurn, saturation[1], 0.9 * brightness, u.uWeedTip.value);
    // Between the blades the ground reads as grass in its own shade: mostly the base. Share inferred, TUNABLE
    this.tint.copy(u.uGrassBase.value).lerp(u.uGrassLit.value, 0.25);
    this.tintB.copy(u.uGrassBaseB.value).lerp(u.uGrassLitB.value, 0.25);
  }

  dispose(): void {
    this.card.dispose();
    for (const level of this.levels) {
      level.geometry.dispose();
      level.material.dispose();
    }
  }
}
