import * as THREE from 'three';
import { MIN_SCREEN_PIXELS } from './propSettings';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import quadVertexGlsl from '../shaders/heightmap/heightmapBrush.vert.glsl?raw';
import terrainGlsl from '../shaders/terrain/terrain.glsl?raw';
import noiseGlsl from '../shaders/heightmap/noise.glsl?raw';
import landLayersGlsl from '../shaders/terrain/landLayers.glsl?raw';
import hazeGlsl from '../shaders/atmosphere/haze.glsl?raw';
import rockShadowsGlsl from '../shaders/props/rockShadows.glsl?raw';
import densityGlsl from '../shaders/props/rockDensity.frag.glsl?raw';
import rockVertexBody from '../shaders/props/rock.vert.glsl?raw';
import rockFragmentBody from '../shaders/props/rock.frag.glsl?raw';
import { readRenderTargetAsync } from '../map/heightmap';
import groundCaptureGlsl from '../shaders/terrain/groundCapture.glsl?raw';
import { seededRandom } from '../biome/plantTypes';
import { PATCH_BORDER_TEXELS } from '../planet/patch';
import type { ShownChunkPatch } from '../voxel/ChunkPatchRenderer';
import type { PropSettings } from './propSettings';

// Rocks on the land chunk, per shown patch (voxel/ChunkPatchRenderer.ts), as engines place props per terrain tile
// (Horizon Zero Dawn, Van Muijden GDC 2017; Unreal's foliage per landscape component): each patch gets a density map
// from its own bake (rockDensity.frag.glsl), dithered into rocks on the CPU and set on the patch's own heights. A patch
// keeps only rocks big enough to see from it; a nearer, finer patch adds the smaller ones.
const ROCK_PATCH_GRID = 64; // density cells per patch side. TUNABLE
const DENSITY_PASSES_PER_FRAME = 4;
const GENERATE_MS_PER_FRAME = 4; // rock generation spreads over frames past this, as the ground patches' build budget does. TUNABLE

// Shapes: convex hulls around random points (three.js ConvexGeometry), a few families by how the points spread.
const SHAPE_FAMILIES: { extent: [number, number, number]; round: boolean }[] = [
  { extent: [1, 0.75, 0.9], round: false }, // blocks
  { extent: [1, 0.4, 0.85], round: false }, // slabs
  { extent: [0.65, 1, 0.6], round: false }, // pillars
  { extent: [1, 0.8, 0.9], round: true }, // cobbles
];
const SHAPES_PER_FAMILY = 2;
const SHAPE_COUNT = SHAPE_FAMILIES.length * SHAPES_PER_FAMILY;
const HULL_POINTS = [20, 40];
const FLAT_BASE_SHARE = 0.2; // of a rock's height cut flat at its base. TUNABLE // few points cut chunky, many round. TUNABLE

// Counts per square meter at full density and amount 1, and sizes in meters drawn from a power law, many more small than
// large (N(>D) ~ D^-3, boulder surveys). The largest boulder is a setting. TUNABLE
const BOULDERS_PER_M2 = 3 / 100;
const SMALL_PER_M2 = 1.2;
const SHORE_PER_M2 = 2.5;
const SMALLEST_BOULDER = 1;
const SMALL_SIZE = [0.15, 0.7];
// Small rocks gather around boulders as a Thomas cluster process (Neyman-Scott: parents, children spread around each by
// a normal distribution): CLUSTER_SHARE of small rocks around boulders, the rest scattered in the field. TUNABLE
const CLUSTER_SHARE = 0.7;
const CLUSTER_SPREAD = 1.5; // the children's spread, in boulder sizes
const MIN_PIXELS = MIN_SCREEN_PIXELS; // a rock is kept where it would cover this many pixels (rock.vert.glsl fades it below)
// Unreal's foliage placement: Z Offset (sunk into the ground) and Align to Normal (tilted with the slope). TUNABLE
const SINK_SHARE = 0.1;
const TILT_SHARE = 0.5;
const MAX_ROCKS = 15000; // drawn at once, nearest patches first. TUNABLE, to fit measured counts
const MAX_PATCH_ROCKS = 5000; // per patch, so a far patch can't crowd out near ones
const REFILL_KM = 0.003; // the drawn set is rebuilt after the eye moves this far (3 m), not every frame while walking. TUNABLE

export interface RockGround {
  chunkHeightMap: THREE.Texture;
  heightMapGreenChannel: boolean;
  lakeLevels: THREE.Texture;
  seaLevel: number; // raw
  maxHeight: number; // world units per raw unit
  heightBase: number;
  chunkSize: number;
  elevationMin: number; // raw, the land's range
  elevationMax: number;
  // The coarse ground's world height at chunk point (x, z) (voxel/chunkGround.ts); shaders set rocks and plants on the
  // drawn ground (shaders/terrain/groundCapture.glsl).
  groundAt: (x: number, z: number) => number | null;
  // The drawn ground's height for what the CPU decides (detail levels, distances): the ground capture's CPU copy, else
  // the coarse ground; drawnVersion changes as the copy fills in.
  drawnAt: (x: number, z: number) => number | null;
  drawnVersion: number;
}

interface Rock {
  id: number; // unique, so a redraw can tell whether the drawn set changed
  shape: number;
  matrix: THREE.Matrix4;
  center: THREE.Vector3;
  size: number; // world units, its longest side
  hue: number;
  brightness: number;
  raw: number;
}

interface PatchRocks {
  bakeCount: number;
  densityKey: number; // the density version (ground and settings) it was made with
  density: Float32Array | null;
  pending: boolean;
  lowestBand: number; // the smallest size band generated, by the patch's distance
  active: boolean; // in view and within the draw distance: only these get rocks and are drawn
  layoutKey: number;
  rocks: Rock[];
  job: Iterator<void, Rock[]> | null; // placement in progress, a row of cells at a time
  distance: number;
}

function hullShape(random: () => number, family: (typeof SHAPE_FAMILIES)[number]): THREE.BufferGeometry {
  const count = Math.round(HULL_POINTS[0] + random() * (HULL_POINTS[1] - HULL_POINTS[0]));
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < count; i++) {
    const point = family.round
      ? new THREE.Vector3(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1).normalize().multiplyScalar(0.5 * (0.85 + 0.15 * random()))
      : new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5);
    points.push(point.multiply(new THREE.Vector3(...family.extent)));
  }
  // A flat base: the lowest points pressed into one plane, so the rock rests on a face. TUNABLE
  const lowest = Math.min(...points.map((point) => point.y));
  const highest = Math.max(...points.map((point) => point.y));
  const baseLevel = lowest + FLAT_BASE_SHARE * (highest - lowest);
  for (const point of points) point.y = Math.max(point.y, baseLevel);
  const geometry = new ConvexGeometry(points);
  // Centered, its longest side 1, so an instance's scale is its size.
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const scale = 1 / Math.max(size.x, size.y, size.z, 1e-6);
  geometry.translate(-center.x, -center.y, -center.z);
  geometry.scale(scale, scale, scale);
  return geometry;
}

// Size bands that double (band k starts at 2^k times the smallest small rock), each drawn from its own seeded numbers,
// so a nearer patch adds smaller bands and the big rocks already there stay put. The share of a power law in [from, to).
function bandShare(lo: number, hi: number, from: number, to: number): number {
  const a = Math.max(lo, from);
  const b = Math.min(hi, to);
  return b <= a ? 0 : (a ** -3 - b ** -3) / (lo ** -3 - hi ** -3);
}
// A size between a and b by the power law's inverse.
function sizeBetween(random: () => number, a: number, b: number): number {
  return (a ** -3 - random() * (a ** -3 - b ** -3)) ** (-1 / 3);
}

let nextRockId = 1;

// Whether any input differs from last frame's, compared value by value.
function changed(previous: unknown[], next: unknown[]): boolean {
  if (previous.length !== next.length) return true;
  for (let i = 0; i < next.length; i++) if (previous[i] !== next[i]) return true;
  return false;
}

export class RockScatter {
  group = new THREE.Group();
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private densityMaterial: THREE.ShaderMaterial;
  private densityTarget = new THREE.WebGLRenderTarget(ROCK_PATCH_GRID, ROCK_PATCH_GRID, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  private patches = new Map<string, PatchRocks>();
  private meshes: THREE.InstancedMesh[];
  private materials: THREE.ShaderMaterial[] = [];
  private shapeSeed = -1;
  // Each shape's real bottom and height after scaling (its longest side is 1), for sinking it by its own base.
  private shapeBottoms = new Array<number>(SHAPE_COUNT).fill(-0.5);
  private shapeHeights = new Array<number>(SHAPE_COUNT).fill(1);
  private hueTurn = { value: -40 };
  private hueRange = { value: 80 };
  private saturation = { value: 0.5 };
  private pixelsPerUnit = { value: 1000 };
  private drawDistance = { value: 20 };
  private fadeWidth = { value: 0.2 }; // propSettings.ts fadeWidth
  private frustum = new THREE.Frustum();
  private viewMatrix = new THREE.Matrix4();
  private box = new THREE.Box3();
  private dirty = false;
  version = 0; // counts changes to the set of drawn rocks, so the sun's shadow map redraws only then
  shadowArea = { x: 0, z: 0, radius: Infinity }; // the sun shadow's box (LandChunkCanvas.tsx): only rocks inside it change the shadow
  private drawnSignature = '';
  private worldScale = { value: 1 };
  private lastFill = new THREE.Vector3(Infinity, 0, 0);
  private drawnVersion = -1;
  private drawnCenter = new THREE.Vector3();
  private densityInputs: unknown[] = [];
  private layoutInputs: unknown[] = [];
  private densityVersion = 0;
  private layoutVersion = 0;

  // shared: the chunk material's uniforms, so the rocks follow its light, ramp, haze and shadows.
  constructor(shared: Record<string, THREE.IUniform>) {
    this.densityMaterial = new THREE.ShaderMaterial({
      vertexShader: quadVertexGlsl,
      fragmentShader: terrainGlsl + '\n' + noiseGlsl + '\n' + densityGlsl,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uPatchHeightMap: { value: null },
        uPatchSamples: { value: 64 },
        uPatchBorder: { value: PATCH_BORDER_TEXELS },
        uPatchUvMin: { value: new THREE.Vector2() },
        uPatchUvMax: { value: new THREE.Vector2(1, 1) },
        uChunkHeightMap: { value: null },
        uHeightMapGreenChannel: { value: 0 },
        uChunkLakeLevels: { value: null },
        uSeaLevel: { value: 0 },
        uMaxHeight: { value: 1 },
        uChunkSize: { value: 1 },
        uElevationMin: { value: 0 },
        uElevationMax: { value: 1 },
        uReachTan: { value: Math.tan(THREE.MathUtils.degToRad(30)) },
        uPatchiness: { value: 0.7 },
        uSeed: { value: 1 },
        uWorldScale: { value: 1 },
      },
    });
    this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.densityMaterial));

    const vertexShader = noiseGlsl + '\n' + groundCaptureGlsl + '\n' + rockVertexBody;
    const fragmentShader = terrainGlsl + '\n' + noiseGlsl + '\n' + landLayersGlsl + '\n' + hazeGlsl + '\n' + rockShadowsGlsl + '\n' + rockFragmentBody;
    const capacity = Math.ceil((MAX_ROCKS / SHAPE_COUNT) * 2);
    this.meshes = Array.from({ length: SHAPE_COUNT }, (_, index) => {
      const material = new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        lights: true, // three.js's shadow uniforms (shared with the chunk material)
        uniforms: { ...shared, uShapeSeed: { value: index + 1 }, uShapeBottom: { value: -0.5 }, uShapeHeight: { value: 1 }, uRockSink: { value: SINK_SHARE }, uRockTilt: { value: TILT_SHARE }, uHueTurn: this.hueTurn, uHueRange: this.hueRange, uRockSaturation: this.saturation, uPixelsPerUnit: this.pixelsPerUnit, uDrawDistance: this.drawDistance, uFadeWidth: this.fadeWidth, uWorldScale: this.worldScale },
      });
      this.materials.push(material);
      const mesh = new THREE.InstancedMesh(new THREE.BufferGeometry(), material, capacity);
      // Casts into the sun's shadow map with its own vertex shader, so the shadow has the rock's noisy shape.
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.customDepthMaterial = new THREE.ShaderMaterial({ vertexShader, fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }', uniforms: material.uniforms });
      this.materials.push(mesh.customDepthMaterial as THREE.ShaderMaterial);
      mesh.geometry.setAttribute('aRock', new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3));
      mesh.count = 0;
      mesh.frustumCulled = false; // the rocks spread over many patches, past one shape's bounds
      mesh.renderOrder = 2;
      this.group.add(mesh);
      return mesh;
    });
  }

  // Each frame, with the shown patches: makes density maps for new or re-baked patches (a few a frame), rocks for those
  // whose heights have arrived, and redraws when anything changed.
  update(renderer: THREE.WebGLRenderer, patches: ShownChunkPatch[], ground: RockGround, camera: THREE.PerspectiveCamera, viewHeightPixels: number, settings: PropSettings): void {
    this.group.visible = settings.enabled;
    this.hueTurn.value = settings.hueTurn;
    this.hueRange.value = settings.hueRange;
    this.saturation.value = settings.saturation;
    this.pixelsPerUnit.value = viewHeightPixels / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    this.drawDistance.value = settings.drawDistance;
    this.fadeWidth.value = settings.fadeWidth;
    this.viewMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.viewMatrix);
    if (settings.seed !== this.shapeSeed) this.buildShapes(settings.seed);
    if (!settings.enabled) return;
    this.worldScale.value = 1; // real sizes: never scaled by the terrain's height, which made sizes accidental (2026-11-18)

    // Versions bumped only when what the density or the layout reads changes; no per-frame keys (the delta rule).
    const densityInputs = [ground.chunkHeightMap.uuid, ground.chunkHeightMap.version, ground.lakeLevels.version, ground.seaLevel, ground.maxHeight, ground.chunkSize, ground.elevationMin, ground.elevationMax, settings.reach, settings.patchiness, settings.seed];
    if (changed(this.densityInputs, densityInputs)) {
      this.densityInputs = densityInputs;
      this.densityVersion++;
    }
    const layoutInputs = [settings.boulders, settings.smallRocks, settings.shoreRocks, settings.size, settings.largestBoulder, settings.seed, ground.heightBase, this.worldScale.value];
    if (changed(this.layoutInputs, layoutInputs)) {
      this.layoutInputs = layoutInputs;
      this.layoutVersion++;
    }
    const densityKey = this.densityVersion;
    const layoutKey = this.layoutVersion;
    const shownKeys = new Set(patches.map((patch) => patch.key));
    for (const key of [...this.patches.keys()]) {
      if (!shownKeys.has(key)) {
        this.patches.delete(key);
        this.dirty = true;
      }
    }
    let passes = 0;
    const frameStart = performance.now();
    for (const patch of patches) {
      let state = this.patches.get(patch.key);
      if (!state || state.bakeCount !== patch.bakeCount) {
        state = { bakeCount: patch.bakeCount, densityKey: -1, density: null, pending: false, lowestBand: Infinity, active: false, layoutKey: -1, rocks: [], job: null, distance: 0 };
        this.patches.set(patch.key, state);
        this.dirty = true;
      }
      state.distance = this.patchDistance(patch, ground, camera);
      // Only patches in view and within the draw distance get rocks (and their placement work).
      const { minU, minV, maxU, maxV } = patch.fractions;
      this.box.min.set((minU - 0.5) * ground.chunkSize, 0, (minV - 0.5) * ground.chunkSize);
      this.box.max.set((maxU - 0.5) * ground.chunkSize, Math.max(ground.maxHeight * 2, 1e-3), (maxV - 0.5) * ground.chunkSize);
      const active = state.distance < settings.drawDistance && this.frustum.intersectsBox(this.box);
      if (active !== state.active) {
        state.active = active;
        this.dirty = true;
        if (!active) {
          state.rocks = []; // freed; made again when it comes back into view
          state.job = null;
          state.layoutKey = -1;
        }
      }
      if (!active) continue;
      if (state.densityKey !== densityKey && !state.pending && passes < DENSITY_PASSES_PER_FRAME) {
        passes++;
        this.makeDensity(renderer, patch, ground, settings, state, densityKey);
      }
      if (!state.density || state.densityKey !== densityKey) continue;
      const lowestBand = this.lowestBand(state.distance, settings);
      if ((state.layoutKey !== layoutKey || state.lowestBand !== lowestBand) && !state.job) {
        state.layoutKey = layoutKey;
        state.lowestBand = lowestBand;
        state.job = this.generate(patch, ground, settings, state.density, lowestBand);
      }
      while (state.job && performance.now() - frameStart < GENERATE_MS_PER_FRAME) {
        const step = state.job.next();
        if (step.done) {
          state.rocks = step.value;
          state.job = null;
          this.dirty = true;
        }
      }
    }
    // Redrawn when rocks changed or the eye moved a share of its distance to the nearest ground.
    let nearest = Infinity;
    for (const state of this.patches.values()) if (state.active) nearest = Math.min(nearest, state.distance);
    if (this.dirty || ground.drawnVersion !== this.drawnVersion || camera.position.distanceTo(this.lastFill) > Math.max(0.05 * nearest, REFILL_KM)) {
      this.dirty = false;
      this.drawnVersion = ground.drawnVersion;
      this.lastFill.copy(camera.position);
      this.fill(camera.position, ground);
    }
  }

  // The camera's distance to the patch's nearest point at the chunk's base height, world units.
  private patchDistance(patch: ShownChunkPatch, ground: RockGround, camera: THREE.PerspectiveCamera): number {
    const { minU, minV, maxU, maxV } = patch.fractions;
    const u = THREE.MathUtils.clamp(camera.position.x / ground.chunkSize + 0.5, minU, maxU);
    const v = THREE.MathUtils.clamp(camera.position.z / ground.chunkSize + 0.5, minV, maxV);
    const dx = (u - 0.5) * ground.chunkSize - camera.position.x;
    const dz = (v - 0.5) * ground.chunkSize - camera.position.z;
    // Height above the patch's own ground there (its CPU heights; level with the eye until they arrive).
    const groundY = ground.drawnAt((u - 0.5) * ground.chunkSize, (v - 0.5) * ground.chunkSize) ?? camera.position.y;
    return Math.hypot(dx, dz, camera.position.y - groundY);
  }

  // The smallest size band (in doublings above the smallest small rock) that still covers MIN_PIXELS from here.
  private lowestBand(distance: number, settings: PropSettings): number {
    const minMeters = (((MIN_PIXELS * distance) / Math.max(this.pixelsPerUnit.value, 1e-6)) * 1000) / Math.max(settings.size * this.worldScale.value, 1e-6);
    return Math.max(0, Math.floor(Math.log2(Math.max(minMeters, 1e-6) / SMALL_SIZE[0])));
  }

  private makeDensity(renderer: THREE.WebGLRenderer, patch: ShownChunkPatch, ground: RockGround, settings: PropSettings, state: PatchRocks, densityKey: number): void {
    const u = this.densityMaterial.uniforms;
    u.uPatchHeightMap.value = patch.texture;
    u.uPatchSamples.value = patch.samples;
    (u.uPatchUvMin.value as THREE.Vector2).set(patch.fractions.minU, patch.fractions.minV);
    (u.uPatchUvMax.value as THREE.Vector2).set(patch.fractions.maxU, patch.fractions.maxV);
    u.uChunkHeightMap.value = ground.chunkHeightMap;
    u.uHeightMapGreenChannel.value = ground.heightMapGreenChannel ? 1 : 0;
    u.uChunkLakeLevels.value = ground.lakeLevels;
    u.uSeaLevel.value = ground.seaLevel;
    u.uMaxHeight.value = ground.maxHeight;
    u.uChunkSize.value = ground.chunkSize;
    u.uElevationMin.value = ground.elevationMin;
    u.uElevationMax.value = ground.elevationMax;
    u.uReachTan.value = Math.tan(THREE.MathUtils.degToRad(settings.reach));
    u.uPatchiness.value = settings.patchiness;
    u.uSeed.value = settings.seed % 1000;
    u.uWorldScale.value = this.worldScale.value;
    renderer.setRenderTarget(this.densityTarget);
    renderer.clear(); // the shared renderer has autoClear off
    renderer.render(this.scene, this.camera);
    renderer.setRenderTarget(null);
    state.pending = true;
    const bakeCount = state.bakeCount;
    // The read is queued now, so the one target is free for the next patch at once.
    void readRenderTargetAsync(renderer, this.densityTarget).then((density) => {
      state.pending = false;
      if (state.bakeCount !== bakeCount) return;
      state.density = density;
      state.densityKey = densityKey;
      state.layoutKey = -1; // regenerate its rocks
    });
  }

  private buildShapes(seed: number): void {
    this.shapeSeed = seed;
    const random = seededRandom(seed * 7919 + 13);
    const shapes = SHAPE_FAMILIES.flatMap((family) => Array.from({ length: SHAPES_PER_FAMILY }, () => hullShape(random, family)));
    this.meshes.forEach((mesh, index) => {
      const attribute = mesh.geometry.getAttribute('aRock');
      mesh.geometry.dispose();
      mesh.geometry = shapes[index];
      mesh.geometry.computeBoundingBox();
      this.shapeBottoms[index] = mesh.geometry.boundingBox!.min.y;
      this.shapeHeights[index] = mesh.geometry.boundingBox!.max.y - mesh.geometry.boundingBox!.min.y;
      (mesh.material as THREE.ShaderMaterial).uniforms.uShapeBottom.value = this.shapeBottoms[index];
      (mesh.material as THREE.ShaderMaterial).uniforms.uShapeHeight.value = this.shapeHeights[index];
      mesh.geometry.setAttribute('aRock', attribute);
      (mesh.material as THREE.ShaderMaterial).uniforms.uShapeSeed.value = (seed % 997) + index * 11 + 1;
    });
  }

  // Dithers the patch's density into rocks: per cell and size band, the expected count's whole part plus one more by
  // chance of the rest, from the cell's own seeded numbers.
  // Yields after each row of cells, so a patch's rocks are placed over several frames, never in one.
  private *generate(patch: ShownChunkPatch, ground: RockGround, settings: PropSettings, density: Float32Array, nearBand: number): Generator<void, Rock[]> {
    const rocks: Rock[] = [];
    const { minU, minV, maxU, maxV } = patch.fractions;
    const cellMeters = (patch.worldSize * 1000) / ROCK_PATCH_GRID;
    const scale = this.worldScale.value;
    const cellArea = (cellMeters * cellMeters) / (scale * scale); // in rock-scaled square meters
    const chunkMeters = ground.chunkSize * 1000;
    const largest = Math.max(settings.largestBoulder, SMALLEST_BOULDER * 1.01);
    const place = (random: () => number, u: number, v: number, sizeMeters: number) => {
      const rock = this.placeRock(random, patch, ground, u, v, sizeMeters * settings.size * scale);
      if (rock) rocks.push(rock);
      return rock;
    };
    // One class over its size range: each doubling band with its own numbers, from the lowest kept band up.
    const spawnBands = (i: number, j: number, salt: number, expectedAll: number, lo: number, hi: number, onRock?: (u: number, v: number, size: number) => void) => {
      if (expectedAll <= 0) return;
      for (let band = Math.max(lowestBand, Math.floor(Math.log2(lo / SMALL_SIZE[0]))); SMALL_SIZE[0] * 2 ** band < hi; band++) {
        const from = SMALL_SIZE[0] * 2 ** band;
        const share = bandShare(lo, hi, from, from * 2);
        if (share <= 0) continue;
        const expected = expectedAll * share * thinning;
        const random = seededRandom(((i * 73856093) ^ (j * 19349663) ^ (settings.seed * 83492791) ^ (salt * 2654435761) ^ (band * 40503)) >>> 0);
        const count = Math.floor(expected) + (random() < expected % 1 ? 1 : 0);
        for (let k = 0; k < count && rocks.length < MAX_PATCH_ROCKS; k++) {
          const u = minU + ((i - baseI + random()) / ROCK_PATCH_GRID) * (maxU - minU);
          const v = minV + ((j - baseJ + random()) / ROCK_PATCH_GRID) * (maxV - minV);
          const size = sizeBetween(random, Math.max(lo, from), Math.min(hi, from * 2));
          if (place(random, u, v, size)) onRock?.(u, v, size);
        }
      }
    };
    // Over the patch's cap, the smallest sizes go first; only if the biggest alone are too many is every cell thinned.
    const expectedFrom = (band: number) => {
      const from = SMALL_SIZE[0] * 2 ** band;
      let total = 0;
      for (let cell = 0; cell < density.length; cell += 4) {
        total += density[cell] * cellArea * BOULDERS_PER_M2 * settings.boulders * bandShare(SMALLEST_BOULDER, largest, Math.max(from, SMALLEST_BOULDER), largest);
        if (from < SMALL_SIZE[1]) total += (density[cell + 1] * SMALL_PER_M2 * (1 - CLUSTER_SHARE) * settings.smallRocks + density[cell + 2] * SHORE_PER_M2 * settings.shoreRocks) * cellArea * bandShare(SMALL_SIZE[0], SMALL_SIZE[1], Math.max(from, SMALL_SIZE[0]), SMALL_SIZE[1]);
      }
      return total;
    };
    let lowestBand = nearBand;
    while (expectedFrom(lowestBand) > MAX_PATCH_ROCKS && SMALL_SIZE[0] * 2 ** (lowestBand + 1) < largest) lowestBand++;
    const lowestSize = SMALL_SIZE[0] * 2 ** lowestBand;
    const thinning = Math.min(1, MAX_PATCH_ROCKS / Math.max(expectedFrom(lowestBand), 1e-6));
    // The patch's cell index on the whole chunk, so each cell keeps its own numbers.
    const baseI = Math.round((minU * chunkMeters) / cellMeters);
    const baseJ = Math.round((minV * chunkMeters) / cellMeters);
    for (let j = 0; j < ROCK_PATCH_GRID; j++) {
      for (let i = 0; i < ROCK_PATCH_GRID; i++) {
        const cell = (j * ROCK_PATCH_GRID + i) * 4;
        const boulder = density[cell];
        const talus = density[cell + 1];
        const shore = density[cell + 2];
        spawnBands(baseI + i, baseJ + j, 1, boulder * cellArea * BOULDERS_PER_M2 * settings.boulders, SMALLEST_BOULDER, largest, (u, v, size) => {
          // The boulder's cluster of small rocks, spread by a normal distribution (Box-Muller), where small rocks show.
          if (lowestSize > SMALL_SIZE[1]) return;
          const random = seededRandom(((Math.round(u * 1e7) * 73856093) ^ (Math.round(v * 1e7) * 19349663) ^ 3) >>> 0);
          const mean = (CLUSTER_SHARE * SMALL_PER_M2 * settings.smallRocks) / Math.max(BOULDERS_PER_M2 * settings.boulders, 1e-6);
          const count = Math.round(mean * bandShare(SMALL_SIZE[0], SMALL_SIZE[1], Math.max(SMALL_SIZE[0], lowestSize), SMALL_SIZE[1]) * (0.5 + random()) * thinning);
          const spread = (size * settings.size * scale * CLUSTER_SPREAD) / chunkMeters;
          for (let k = 0; k < count && rocks.length < MAX_PATCH_ROCKS; k++) {
            const radius = spread * Math.sqrt(-2 * Math.log(Math.max(random(), 1e-9)));
            const angle = random() * Math.PI * 2;
            place(random, u + Math.cos(angle) * radius, v + Math.sin(angle) * radius, sizeBetween(random, Math.max(SMALL_SIZE[0], lowestSize), SMALL_SIZE[1]));
          }
        });
        spawnBands(baseI + i, baseJ + j, 2, (talus * SMALL_PER_M2 * (1 - CLUSTER_SHARE) * settings.smallRocks + shore * SHORE_PER_M2 * settings.shoreRocks) * cellArea, SMALL_SIZE[0], SMALL_SIZE[1]);
      }
      yield;
    }
    return rocks;
  }

  // A rock at chunk uv (u, v), sunk and leaning with the slope in rock.vert.glsl (Unreal's Z Offset and Align
  // to Normal). Every number is drawn first, so a rock's look never depends on whether it is kept.
  private placeRock(random: () => number, patch: ShownChunkPatch, ground: RockGround, u: number, v: number, sizeMeters: number): Rock | null {
    const shape = Math.floor(random() * SHAPE_COUNT);
    const squash = 0.7 + 0.4 * random();
    const stretch = 0.85 + 0.3 * random();
    const turn = random() * Math.PI * 2;
    const hue = random();
    const brightness = random();
    const { minU, minV, maxU, maxV } = patch.fractions;
    if (u < minU || v < minV || u > maxU || v > maxV) return null;
    // Upright on the coarse map; rock.vert.glsl sets it on the drawn ground and leans it with the slope there.
    const groundY = ground.groundAt((u - 0.5) * ground.chunkSize, (v - 0.5) * ground.chunkSize);
    if (groundY === null) return null;
    const raw = groundY / Math.max(ground.maxHeight, 1e-9) - ground.heightBase;
    const sizeWorld = sizeMeters / 1000;
    const height = sizeWorld * squash;
    const lift = -this.shapeBottoms[shape] * height - SINK_SHARE * this.shapeHeights[shape] * height;
    const up = new THREE.Vector3(0, 1, 0);
    const rotation = new THREE.Quaternion().setFromAxisAngle(up, turn);
    const matrix = new THREE.Matrix4().compose(new THREE.Vector3((u - 0.5) * ground.chunkSize, groundY + lift, (v - 0.5) * ground.chunkSize), rotation, new THREE.Vector3(sizeWorld * stretch, height, sizeWorld));
    return { id: nextRockId++, shape, matrix, center: new THREE.Vector3().setFromMatrixPosition(matrix), size: sizeWorld * Math.max(stretch, squash, 1), hue, brightness, raw };
  }

  // The rocks that show from this eye: anything under MIN_PIXELS is not drawn, and the slots go to the biggest on
  // screen first.
  private fill(eye: THREE.Vector3, ground: RockGround): void {
    const shown: { rock: Rock; pixels: number }[] = [];
    for (const state of this.patches.values()) {
      if (!state.active) continue;
      for (const rock of state.rocks) {
        // The shader sets each rock on the drawn ground, so its distance is measured there, not at its coarse height.
        const drawn = ground.drawnAt(rock.center.x, rock.center.z);
        this.drawnCenter.set(rock.center.x, drawn ?? rock.center.y, rock.center.z);
        const pixels = (rock.size * this.pixelsPerUnit.value) / Math.max(eye.distanceTo(this.drawnCenter), 1e-6);
        if (pixels >= MIN_PIXELS) shown.push({ rock, pixels });
      }
    }
    if (shown.length > MAX_ROCKS) shown.sort((a, b) => b.pixels - a.pixels);
    const counts = new Array(SHAPE_COUNT).fill(0);
    let idSum = 0;
    let idMix = 0;
    for (const { rock } of shown.slice(0, MAX_ROCKS)) {
      if (Math.hypot(rock.center.x - this.shadowArea.x, rock.center.z - this.shadowArea.z) < this.shadowArea.radius) {
        idSum = (idSum + rock.id) >>> 0;
        idMix = (idMix + Math.imul(rock.id, 2654435761)) >>> 0;
      }
      const mesh = this.meshes[rock.shape];
      const index = counts[rock.shape];
      if (index >= mesh.instanceMatrix.count) continue;
      mesh.setMatrixAt(index, rock.matrix);
      (mesh.geometry.getAttribute('aRock') as THREE.InstancedBufferAttribute).setXYZ(index, rock.hue, rock.brightness, rock.raw);
      counts[rock.shape]++;
    }
    // The same rocks in a new order don't change any shadow; a different set does.
    const signature = `${idSum}:${idMix}`;
    if (signature !== this.drawnSignature) {
      this.drawnSignature = signature;
      this.version++;
    }
    this.meshes.forEach((mesh, shape) => {
      mesh.count = counts[shape];
      mesh.instanceMatrix.needsUpdate = true;
      mesh.geometry.getAttribute('aRock').needsUpdate = true;
    });
  }

  // How many rocks are drawn, for checking.
  get drawnCount(): number {
    return this.meshes.reduce((sum, mesh) => sum + mesh.count, 0);
  }

  dispose(): void {
    this.densityTarget.dispose();
    this.densityMaterial.dispose();
    this.meshes.forEach((mesh) => mesh.geometry.dispose());
    this.materials.forEach((material) => material.dispose());
  }
}
