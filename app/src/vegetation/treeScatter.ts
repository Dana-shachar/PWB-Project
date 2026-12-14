import * as THREE from 'three';
import { SimplexNoise } from 'three/examples/jsm/math/SimplexNoise.js';
import { MIN_SCREEN_PIXELS } from '../props/propSettings';
import { AlienTree } from '../trees/alienTree';
import { ageGenes, applyTreeGenes, growth, isShrub, treeColors, type AgedGenes, type TreeGenes, type TreeSpecies } from '../trees/treeGenes';
import { BLOOM_LAYER } from '../trees/treeBloom';
import { rebuildFireflies } from '../trees/treeLook';
import { applyTreeLook, buildLeaves, chunkTreeMaterial, updateTreeLook, updateTreeWind, type TreeLighting } from '../trees/treeLook';
import { seededRandom } from '../biome/plantTypes';
import type { RockGround } from '../props/rockScatter';
import { NEAR_METERS, plantStats, type Skips } from './plantStats';
import { DYING_SIZE, LIFESPAN_SPREAD, LIFESPAN_YEARS, OLD_AGE, REGROW_GAP_YEARS, SHRUB_LIFESPAN_YEARS, SPREAD_JITTER_YEARS, SPREAD_YEARS, ageOf, dyingOf, KEY_MOMENTS, generationAt, keyMomentOf, type Generation } from './plantEvolution';
import { TreeEvolutionRunner } from './treeEvolutionRunner';
import { CELL_PIXELS, EVOLVED_CELL_PIXELS, captureImpostor, impostorColor, impostorMesh, impostorSize, type Impostor } from './impostor';
import { GRASS_RANGES, SHRUB_RANGES, TREE_RANGES, woodyVigor, zoneShare, type PlantLayerSettings, type VegetationSettings, type WoodyRanges } from './vegetationSettings';

// Trees and shrubs on the land chunk, on fixed tree tiles (below), as
// Horizon Zero Dawn places vegetation: a density per cell from the world's maps, dithered into plants, layer by layer.
// - Density: Cordonnier 2017's viability (a hat per input, the worst wins) on the life grid's own inputs (temperature,
//   moisture, sun), the one map that both places plants and tints the far ground; a cell's crowns never cover more
//   than its area (self-thinning).
// - Layers: trees first; shrubs keep clear of trunks (Horizon: a layer with another footprint reads the one before) and
//   grow less in the trees' shade by their tolerance (Makowski et al. 2019).
// - Drawing: each species as a few individuals drawn many times (instancing), lighter with distance (SpeedTree's LOD
//   leaf reduction, fewer trunk segments), chosen by size on screen (Unity LODGroup). Only what changes is updated:
//   placement runs a few milliseconds a frame, and a plant is rewritten only when it appears, leaves or changes level.

// Tree tiles: fixed squares on the chunk, as Horizon Zero Dawn places vegetation on its own tiles apart from the ground's
// detail and Ghost of Tsushima puts each blade on a tile grid: a tile's plants come from its own seed, so they stay put
// whichever ground patch is drawn under them. TUNABLE
const TILE_KM = 0.25;
const TILE_CELLS = 8; // density cells per tile side
const MAX_PLANTS = 20000; // placed at once, nearest tiles first. TUNABLE
const GENERATE_MS_PER_FRAME = 3; // placement work per frame, as the ground patches' build budget. TUNABLE
// Each species is built at these ages (shares of full-grown, trees/treeGenes.ts ageGenes), PER_AGE individuals each,
// so a wood isn't one tree repeated and young plants have fewer parts. TUNABLE
const AGES = [0.35, 0.65, 1, OLD_AGE];
const PER_AGE = 2;
const INDIVIDUALS = AGES.length * PER_AGE;
// Evolved key-moment builds kept at once (about 13 MB each with their own smaller far pictures); past it the least recently drawn go. TUNABLE
const MAX_ERA_BUILDS = 30;
// While evolved forms are being built, up to this much of each frame builds them, not one variant a frame: Play waits
// for them behind a progress bar, as Houdini's playbar waits for each frame to cook (Dana, 2026-12-11). TUNABLE
const ERA_BUILD_BUDGET_MS = 30;

// Evolved forms being built for a key moment, for the Trees track's progress bar.
export interface EraBuild {
  share: number; // of the variants this batch needs
  secondsLeft: number | null;
  label: string; // what is being built, for the dock's progress bar
}
// How often each age is placed: few old, more middle-aged, most young (Lane and Prusinkiewicz 2002, §4.2). TUNABLE
const AGE_SHARES = [0.5, 0.33, 0.17];
// Writes one plant's copy into a mesh slot: its matrix, and in the instance color's R how much of it shows (dying).
function writeCopy(mesh: THREE.InstancedMesh, slot: number, plant: Plant): void {
  mesh.setMatrixAt(slot, plant.matrix);
  mesh.instanceMatrix.addUpdateRange(slot * 16, 16);
  mesh.instanceMatrix.needsUpdate = true;
  const colors = mesh.instanceColor;
  if (!colors) return;
  colors.array[slot * 3] = plant.fade;
  colors.addUpdateRange(slot * 3, 3);
  colors.needsUpdate = true;
}
// Detail levels by a triangle budget per plant, as engines budget LODs: the leaves first lose mesh resolution, then
// parts (the rest grown by sqrt so the canopy's mass holds). Trunk segments around, the pixel height each starts at,
// and whether it casts a sun shadow (only the close level, as engines limit shadow distance). TUNABLE
const LODS = [
  // Screen pixels (device) of the plant's larger side. Pictures only below CELL_PIXELS, so one is never stretched
  // (the far-mesh level drew 5.6 of 6.5 million triangles, measured 2026-11-18, so it stays off).
  { leafTriangles: 8000, segments: null, minPixels: 600, casts: true },
  { leafTriangles: 1500, segments: [4, 3, 3, 3], minPixels: Math.round(CELL_PIXELS * 0.6), casts: true }, // levels 1 and 2 share the lighter trunk; casts too, so a close-middle switch keeps the baked shadow
  { leafTriangles: 300, segments: [4, 3, 3, 3], minPixels: Infinity, casts: false }, // off: pictures are cheaper
  { leafTriangles: 0, segments: null, minPixels: 0, casts: false, impostor: true }, // a picture of the plant (impostor.ts)
];
const LOD_CROSS_FADE = 0.25; // a level dissolves into the next over this share past its threshold (lodFade.glsl CROSS_FADE). TUNABLE
const LEAST_DETAIL = 0.3; // the lowest mesh resolution before parts are dropped instead
const triangleCount = (geometry: THREE.BufferGeometry) => (geometry.index?.count ?? geometry.getAttribute('position').count) / 3;
const MIN_PIXELS = MIN_SCREEN_PIXELS; // smaller than this on screen is never drawn, as rocks (propSettings.ts)
const RECHECK_METERS = 3; // levels are rechecked after the eye moves this far, not every frame. TUNABLE
const FULL_COVER = 0.85; // crowns per area at full density: a closed canopy with gaps. Inferred, TUNABLE
// Clusters by each species' Spread ([B236]): a Thomas cluster process (REFERENCES, as the rocks') given as its intensity,
// Gaussian bumps around jittered parents with a mean of 1, drawn by thinning (Lewis and Shedler 1979). TUNABLE
const CLUSTER_PLANTS = 6; // plants per cluster at full vigor: sets each species' parent spacing from its own density
const CLUSTER_SIGMA_SHARE = [0.1, 0.5]; // a cluster's spread in parent spacings at Spread 0 (tight clumps) and 1 (near uniform)
const MAX_INTENSITY = 6; // thinning's bound: the densest a cluster's core gets against the mean
const PARENT_REACH = 2; // parent cells searched each way: three spreads at the widest
// Territories: each species' own simplex noise field (three.js SimplexNoise, Gustavson), sharpened so one species holds
// an area and mixes only at the borders, as the BIOME-PLAN's species areas. TUNABLE
const TERRITORY_METERS = 400; // a territory's rough size
const TERRITORY_SHARPNESS = 8; // higher: purer stands, narrower mixed borders (4 measured 56% one species per 100 m)
// Stands and clearings: one more noise field scales tree vigor, dense forest where high, open ground where low (Horizon
// Zero Dawn's density maps times noise; Houdini Scatter's density). Trees per 100 m were 6 without it. TUNABLE
const STAND_METERS = 250; // a stand's rough size
const CLEARING_SHARE = 0.35; // the field's low share left as clearings
const STAND_BOOST = 8; // vigor at a stand's heart against the climate's alone, capped at full cover
const STAND_CROWDING = 3; // trees per full cover at a stand's heart: crowns overlap there, as in a real forest (Dana: more trees)
const MAX_SLOPE_COS = Math.cos(THREE.MathUtils.degToRad(45)); // steeper ground holds no trees; shrubs take cliffs. TUNABLE
const SHRUB_SHADE_TOLERANCE = 0.4; // Makowski's s_tol for shrubs: their growth under a closed canopy. Inferred, TUNABLE
const GRASS_SHADE_TOLERANCE = 0.25; // grass under a closed canopy: undergrowth as the trees' inverse (Horizon Zero Dawn). Inferred, TUNABLE
const TRUNK_CLEAR_SHARE = 0.3; // shrubs keep this share of a tree's crown radius clear around its trunk. TUNABLE
const SIZE_SPREAD = 0.25; // each plant's size, ± this share. TUNABLE
// Fireflies on the chunk: plants within this reach carry them. TUNABLE
const FIREFLY_REACH_KM = 0.04;
const FIREFLY_SIZE = 0.75; // Dana, 2026-12-01: barely visible at 0.5
// On chunk trees leaves are meters wide, so the Tree view's drift (a share of leaf size) swept meters at about 5 m/s (Dana:
// everywhere, too fast). Capped here in meters and slowed. TUNABLE
const FIREFLY_DRIFT_METERS = 1;
const FIREFLY_DRIFT_SPEED = 0.25;
const FIREFLY_BRIGHTNESS = 1; // the Tree view's at night (Dana, 2026-12-01: barely visible at 0.5)
const SINK_SHARE = 0.02; // sunk into the ground by this share of its height, so slopes show no gap. TUNABLE

// Look and light are the chunk's (chunkTreeMaterial); this only fills the Tree view's lighting fields until then.
const PLACEHOLDER_LIGHT: TreeLighting = { lightDirection: new THREE.Vector3(0, 1, 0), lightIntensity: 1, ambient: 0.3, diffuseWrap: 0.5, shadeStep: 0, shadeFeather: 0.1, shadeLift: 0, shadeChroma: 1, shadeHueTurn: 0 };

// One detail level of one individual: its trunk and leaves drawn as copies, and which plants hold which copy.
interface Level {
  meshes: THREE.InstancedMesh[]; // trunk and leaves, or the impostor's one quad
  members: Plant[];
}

interface Model {
  trees: AlienTree[]; // the full tree, and a lighter-trunk one for far levels; kept for their uniforms (look, wind)
  genes: TreeGenes;
  crownRadius: number; // meters
  height: number; // meters
  extent: number; // meters, the larger of its height and width: what its size on screen is measured by
  levels: Level[];
  materials: THREE.ShaderMaterial[];
  impostor: Impostor;
}

interface SpeciesModels {
  shapeKey: string;
  lookKey: string;
  fireflyKey: number; // the Fireflies gene: a change rebuilds only the fireflies
  models: Model[];
  shrub: boolean;
  spread: number;
  crownRadius: number; // the individuals' mean, meters
  canopy: THREE.Color; // its canopy's middle color, for the far tint
  genes: TreeGenes; // what its individuals are built from (buildNext)
  landColor: string;
  pictureCell?: number; // an evolved form's far-picture side in pixels (EVOLVED_CELL_PIXELS); the design's is CELL_PIXELS
  lastUsed?: number; // the year sweep an evolved era was last drawn in: the least recently used goes past MAX_ERA_BUILDS
}

interface Plant {
  species: string;
  individual: number;
  matrix: THREE.Matrix4;
  center: THREE.Vector3;
  height: number; // world units
  extent: number; // world units
  shrub: boolean;
  level: Level | null; // where it is drawn now, null when hidden
  index: number; // its copy's slot in that level
  fadeLevel: Level | null; // the coarser level it dissolves into, drawn too while inside the fade band
  fadeIndex: number;
  u: number; // its chunk uv, for its evolution cell
  v: number;
  // A plant is a spot its generations take turns at (generationAt).
  seed: number; // the spot's own, so each generation's look is its own
  firstGeneration: number; // years since the Trees track's start when generation 0 sprouts
  lifespan: number;
  period: number; // a life plus the empty gap before the next generation
  generation: number; // the generation drawn now, -1 for none
  age: number; // its age drawn now (ageOf), 0 for none
  fade: number; // how much of it shows, 1 until its dying stage dissolves it (dyingOf)
  entryKey: string; // the builds it is drawn from: its species ('id') or an evolved era ('id@era')
  groundY: number;
}

interface TilePlants {
  skips: Skips; // why spots in it got no plant
  i: number; // the tile's place on the chunk's tile grid
  j: number;
  layoutKey: number;
  plants: Plant[];
  previous: Plant[] | null; // the last layout's plants, still drawn until this one's job finishes (swap in when done)
  job: Iterator<void, Plant[] | null> | null; // placement in progress, a few cells per frame
  distance: number; // km across the ground from the eye to the tile's center
}

// A species' own seed from its id, so its clusters sit in their own places whatever the species order.
function speciesSeed(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
  return hash >>> 0;
}

// The cluster intensity at a chunk point in meters, mean 1: the sum of Gaussian bumps around nearby parents, one per
// parent cell at a seeded spot, scaled by the cell area (Thomas process).
function clusterIntensity(seed: number, xMeters: number, zMeters: number, sigma: number, spacing: number): number {
  const cellI = Math.floor(xMeters / spacing);
  const cellJ = Math.floor(zMeters / spacing);
  const twoSigmaSq = 2 * sigma * sigma;
  let sum = 0;
  for (let dj = -PARENT_REACH; dj <= PARENT_REACH; dj++) {
    for (let di = -PARENT_REACH; di <= PARENT_REACH; di++) {
      const random = seededRandom((((cellI + di) * 73856093) ^ ((cellJ + dj) * 19349663) ^ seed) >>> 0);
      const parentX = (cellI + di + random()) * spacing;
      const parentZ = (cellJ + dj + random()) * spacing;
      sum += Math.exp(-((xMeters - parentX) ** 2 + (zMeters - parentZ) ** 2) / twoSigmaSq);
    }
  }
  return (sum * spacing * spacing) / (Math.PI * twoSigmaSq);
}

// Each species' share of a spot by its territory field: weights from its own noise, normalized to 1.
const territoryNoise = new Map<string, SimplexNoise>();
function territoryShares(list: [string, unknown][], xMeters: number, zMeters: number): number[] {
  const weights = list.map(([id]) => {
    let noise = territoryNoise.get(id);
    if (!noise) {
      noise = new SimplexNoise({ random: seededRandom(speciesSeed(id) ^ 0x5bd1e995) });
      territoryNoise.set(id, noise);
    }
    return (0.5 + 0.5 * noise.noise(xMeters / TERRITORY_METERS, zMeters / TERRITORY_METERS)) ** TERRITORY_SHARPNESS;
  });
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return weights.map((weight) => (total > 0 ? weight / total : 1 / list.length));
}

// How forested a spot is, 0 in a clearing to 1 at a stand's heart, from a chunk-wide noise field.
const standNoise = new SimplexNoise({ random: seededRandom(0x2545f491) });
function standFactor(xMeters: number, zMeters: number): number {
  const field = 0.5 + 0.5 * standNoise.noise(xMeters / STAND_METERS, zMeters / STAND_METERS);
  return THREE.MathUtils.smoothstep(field, CLEARING_SHARE, CLEARING_SHARE + 0.3);
}

// What tree placement and the density map read from the settings: grass's own settings leave both alone.
function woodyKey(settings: VegetationSettings): string {
  return JSON.stringify([settings.trees, settings.shrubs, settings.treeLine, settings.shoreGap]);
}

// Cordonnier's hat: -1 outside survival, 1 in the ideal range, linear between (lifeStep.frag.glsl's hat).
function hat(value: number, range: WoodyRanges['temperature']): number {
  if (value < range.min || value > range.max) return -1;
  if (value < range.idealMin) return (value - range.min) / Math.max(range.idealMin - range.min, 1e-4);
  if (value > range.idealMax) return (range.max - value) / Math.max(range.max - range.idealMax, 1e-4);
  return 1;
}

// A species' canopy as seen from afar: the middle of its inner and outer leaf colors.
function canopyColor(genes: TreeGenes, landColor: string): THREE.Color {
  const colors = treeColors(genes, landColor);
  return colors.canopyInner.clone().lerp(colors.canopyOuter, 0.5);
}

// The keys that rebuild a species' models (its shape) or only update their uniforms (its look), as the Tree view's.
function speciesKeys(genes: TreeGenes, landColor: string): { shapeKey: string; lookKey: string } {
  const { hueTurn, leafOffset, trunkOffset, trunkTopOffset, tipTurn, hueRange, glow, fireflies: _fireflies, spread: _spread, ...shape } = genes;
  return { shapeKey: JSON.stringify(shape), lookKey: JSON.stringify([hueTurn, leafOffset, trunkOffset, trunkTopOffset, tipTurn, hueRange, glow, landColor]) };
}

// Leaf parts that droop below the ground rest on it instead (limbs already climb back up, alienTree.ts).
function restOnGround(geometry: THREE.BufferGeometry): void {
  const positions = geometry.getAttribute('position');
  for (let i = 0; i < positions.count; i++) if (positions.getY(i) < 0) positions.setY(i, 0);
  positions.needsUpdate = true;
  geometry.computeBoundingBox();
}

export class TreeScatter {
  group = new THREE.Group();
  private shared: Record<string, THREE.IUniform>;
  private species = new Map<string, SpeciesModels>();
  private tiles = new Map<string, TilePlants>();
  private inputs: Float32Array | null = null;
  private inputsSize = 0;
  private inputsVersion = -1;
  private coldest = 0; // the chunk's land temperatures, °C, for the woody plants' relative range
  private warmest = 1;
  private reading = false;
  private frustum = new THREE.Frustum();
  private viewMatrix = new THREE.Matrix4();
  private pixelsPerUnit = 1000;
  private lodPixels: THREE.IUniform = { value: 1000 }; // shared by every plant material: device pixels per world unit at 1
  private fadeWidth = { value: 0.2 }; // propSettings.ts fadeWidth, shared by every plant material
  // Fireflies on the chunk: each full-detail plant whose individual has them gets that individual's points, placed by
  // the plant's matrix (trees/treeLights.ts builds them in the Tree view's meters). Rebuilt with the levels recheck.
  fireflies = new THREE.Group();
  private fireflyMaterials = new Map<THREE.Points, THREE.ShaderMaterial>(); // each source's material, sized for kilometers
  // The strongest glow among the species, for the chunk's glow halo (trees/treeBloom.ts setStrength).
  get glow(): number {
    let most = 0;
    for (const entry of this.allEntries()) for (const model of entry.models) most = Math.max(most, (model.trees[0].leavesMesh.material as THREE.ShaderMaterial).uniforms.uGlow?.value ?? 0);
    return most;
  }
  private fireflyVersion = -1;
  nightGlow = 1; // glow and fireflies by darkness (LandChunkCanvas.tsx): full at night, faint by day
  private fireflyGround: RockGround | null = null;
  private reachKm = 20; // how far plants show: the shared draw distance, cut where the largest plant drops under MIN_PIXELS
  get visibleReachKm(): number {
    return this.reachKm;
  }
  private changedPatches = false; // a patch's plants appeared or went: recheck now
  private lastCheck = new THREE.Vector3(Infinity, 0, 0);
  private drawnVersion = -1;
  private drawnCenter = new THREE.Vector3();
  private treeYear = Infinity; // the Trees track's year (World Clock): plants are drawn at their age then
  private treesYears = 1;
  private eras = new Map<string, SpeciesModels>(); // evolved builds by their genes (eraBuildKey), so a rerun keeps unchanged ones
  private eraGenes = new Map<string, TreeGenes>(); // what each wanted evolved build is built from
  private wantedEras = new Set<string>(); // the builds plants asked for in the last year sweep
  private evolution = new TreeEvolutionRunner(); // the adaptation history (treeEvolution.ts), run in a worker
  private evolutionVersion = 0;
  private aliasList: TreeSpecies[] | null = null; // the species list the aliases were made with
  private erasChanged = false; // an era build finished or was dropped: plants pick their builds again
  private speciesList: TreeSpecies[] = [];
  private evolving = false; // the Biome's Evolution switch: off, every era draws the species as designed
  private eraAlias = new Map<string, string>(); // 'id@moment@variant' to the build it is drawn from (eraBuildKey)
  private eraLand = ''; // the land color the era keys were made with
  private sweeps = 0; // year sweeps so far, the era builds' lastUsed clock
  private eraBatch: { total: number; startMs: number; seen: Set<SpeciesModels> } | null = null; // the builds since the bar appeared
  eraBuild: EraBuild | null = null; // evolved forms being built now, or null
  private growPosition = new THREE.Vector3();
  private growTurn = new THREE.Quaternion();
  private growScale = new THREE.Vector3();
  private upAxis = new THREE.Vector3(0, 1, 0);
  private speciesVersion = 0;
  private lookVersion = 0; // a look-only change (hues, Glow): the maps follow it, placement doesn't
  private syncedList: TreeSpecies[] | null = null;
  private skipReason: 'steep' | 'water' | 'zone' = 'steep';
  private cappedTiles = 0;
  private tilesAcrossNow = 1;
  private syncedLand = '';
  private layoutFor: { settings: string | null; inputs: number; species: number; heightBase: number; chunkSize: number } = { settings: null, inputs: -1, species: -1, heightBase: 0, chunkSize: 0 };
  private layoutVersion = 0;
  version = 0; // counts changes to the sun-casting copies, so the shadow map redraws only then
  shadowArea = { x: 0, z: 0, radius: Infinity }; // the sun shadow's box (LandChunkCanvas.tsx): only tiles near it re-bake it
  // Detail switches don't re-bake the cached shadow (a baked shadow keeps its plant; a new caster waits for the next bake).

  // shared: the chunk material's uniforms, so trees take its light, shade and haze.
  constructor(shared: Record<string, THREE.IUniform>) {
    this.shared = shared;
  }

  // The Plant density readout's numbers (vegetation/plantStats.ts), refreshed every half second.
  private logStart = performance.now();
  private logFrames = 0;
  private logLastFrame = performance.now();
  private logFrameMs = 0;
  private logUpdateMs = 0;
  private logNoGround = 0;
  private logTimings(updateMs: number): void {
    const now = performance.now();
    const frame = now - this.logLastFrame;
    this.logLastFrame = now;
    this.logFrames++;
    this.logFrameMs += frame;
    this.logUpdateMs += updateMs;
    if (now - this.logStart < 500) return;
    const n = Math.max(this.logFrames, 1);
    const stats = this.drawnStats;
    const tiles = [...this.tiles.values()];
    // Around the eye: tiles whose center is within NEAR_METERS.
    const near = { trees: 0, shrubs: 0, skips: { steep: 0, water: 0, zone: 0, trunk: 0 } as Skips };
    const tileMeters = (this.layoutFor.chunkSize * 1000) / this.tilesAcrossNow;
    for (const tile of tiles) {
      if (tile.distance * 1000 > NEAR_METERS + tileMeters / 2) continue;
      for (const plant of tile.plants) {
        if (plant.shrub) near.shrubs++;
        else near.trees++;
      }
      for (const key of Object.keys(near.skips) as (keyof Skips)[]) near.skips[key] += tile.skips[key];
    }
    Object.assign(plantStats, {
      frameMs: this.logFrameMs / n,
      updateMs: this.logUpdateMs / n,
      nearTrees: near.trees,
      nearShrubs: near.shrubs,
      nearSkips: near.skips,
      placed: tiles.reduce((sum, tile) => sum + tile.plants.length, 0),
      cap: MAX_PLANTS,
      tilesInReach: tiles.length + this.cappedTiles,
      tilesFilled: tiles.filter((tile) => !tile.job && tile.plants.length > 0).length,
      tilesWaitingForGround: this.logNoGround,
      tilesSkippedByCap: this.cappedTiles,
      tilesEmpty: tiles.filter((tile) => !tile.job && tile.plants.length === 0).length,
      drawn: stats.perLevel,
      triangles: stats.triangles,
      speciesReady: [...this.species.values()].filter((entry) => entry.models.length === INDIVIDUALS).length,
      speciesTotal: this.species.size,
    });
    this.logNoGround = 0;
    this.logStart = now;
    this.logFrames = 0;
    this.logFrameMs = 0;
    this.logUpdateMs = 0;
  }

  update(...args: Parameters<TreeScatter['updateFrame']>): void {
    const start = performance.now();
    this.updateFrame(...args);
    this.logTimings(performance.now() - start);
  }

  private updateFrame(
    renderer: THREE.WebGLRenderer,
    ground: RockGround,
    camera: THREE.PerspectiveCamera,
    viewHeightPixels: number,
    settings: VegetationSettings,
    speciesList: TreeSpecies[],
    landColor: string,
    life: { inputsVersion: number; readInputs: (renderer: THREE.WebGLRenderer) => Promise<Float32Array> },
    lifeGridSize: number,
    time: number,
    wind: number,
    fadeWidth: number, // Distance fade (propSettings.ts)
    drawDistance: number, // km, the outer limit shared by every scattered object (propSettings.ts); size on screen decides inside it
    treeYear: number, // years since the Trees track's start on the World Clock
    mutationRate: number, // the Biome's Mutation rate: each trait's chance to change in a mutant (treeEvolution.ts)
    evolve: boolean, // the Biome's Evolution switch
  ): void {
    this.reachKm = drawDistance;
    this.fadeWidth.value = fadeWidth;
    const anyOn = settings.trees.enabled || settings.shrubs.enabled;
    this.group.visible = anyOn;
    if (!anyOn && !settings.grass.enabled) return; // grass reads the density map, which needs the inputs below
    // Device pixels, so a picture's resolution compares with what the screen actually shows (2 per CSS pixel on Retina).
    this.pixelsPerUnit = (viewHeightPixels * renderer.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    this.lodPixels.value = this.pixelsPerUnit;
    this.viewMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.viewMatrix);

    // The life grid's inputs, read back once per change (never per frame).
    if (life.inputsVersion !== this.inputsVersion && !this.reading && life.inputsVersion > 0) {
      this.reading = true;
      const version = life.inputsVersion;
      void life.readInputs(renderer).then((data) => {
        this.reading = false;
        this.inputs = data;
        this.inputsSize = lifeGridSize;
        this.inputsVersion = version;
        let coldest = Infinity;
        let warmest = -Infinity;
        for (let index = 0; index < data.length; index += 4) {
          if (data[index + 1] >= 1.5) continue; // under water
          coldest = Math.min(coldest, data[index]);
          warmest = Math.max(warmest, data[index]);
        }
        this.coldest = Number.isFinite(coldest) ? coldest : 0;
        this.warmest = Number.isFinite(warmest) ? warmest : 1;
        for (const tile of this.tiles.values()) tile.layoutKey = -1;
      });
    }
    if (!anyOn) return;
    // Species are checked only when the list (a new array on any edit) or the land color changes.
    if (speciesList !== this.syncedList || landColor !== this.syncedLand) {
      this.syncedList = speciesList;
      this.syncedLand = landColor;
      this.syncSpecies(renderer, speciesList, landColor);
    }
    // Evolved forms pending: build them within the frame's budget, and report the batch's progress.
    const budgetEnd = performance.now() + ERA_BUILD_BUDGET_MS;
    do this.buildNext(renderer);
    while (this.erasPending() > 0 && performance.now() < budgetEnd);
    this.reportEraBuild();
    for (const entry of this.allEntries()) for (const model of entry.models) for (const tree of model.trees) updateTreeWind(tree, time, wind);
    for (const material of this.fireflyMaterials.values()) {
      material.uniforms.uTime.value = time;
      material.uniforms.uBrightness.value = FIREFLY_BRIGHTNESS * (0.5 + 0.5 * this.nightGlow); // still seen by day, full at night
    }
    this.fireflies.visible = this.group.visible;
    if (this.fireflyVersion !== this.speciesVersion) this.placeFireflies(); // also after a firefly-only change (-1)
    if (!this.inputs) return;

    // A new layout only when what placement reads changes (settings are a new object on any edit).
    const layoutSettings = woodyKey(settings); // Draw distance only changes which tiles are in reach, added or dropped as the eye moves
    if (layoutSettings !== this.layoutFor.settings || this.inputsVersion !== this.layoutFor.inputs || this.speciesVersion !== this.layoutFor.species || ground.heightBase !== this.layoutFor.heightBase || ground.chunkSize !== this.layoutFor.chunkSize) {
      this.layoutFor = { settings: layoutSettings, inputs: this.inputsVersion, species: this.speciesVersion, heightBase: ground.heightBase, chunkSize: ground.chunkSize };
      this.layoutVersion++;
    }
    for (const entry of this.allEntries()) {
      for (const model of entry.models) for (const material of model.materials) if (material.uniforms.uDrawDistance) material.uniforms.uDrawDistance.value = drawDistance;
    }
    const layoutKey = this.layoutVersion;
    // A new year on the World Clock grows every placed plant in place: no placement rerun.
    this.speciesList = speciesList;
    this.evolution.request(evolve, this.inputs, this.inputsSize, this.inputsVersion, this.coldest, this.warmest, speciesList, mutationRate, settings.treesYears);
    if (this.evolution.version !== this.evolutionVersion) {
      this.evolutionVersion = this.evolution.version;
      this.eraAlias.clear();
      this.erasChanged = true; // a finished run: plants take its forms in place
    }
    if (evolve !== this.evolving) {
      this.evolving = evolve;
      this.erasChanged = true; // plants swap to their era's build, or back to the design, in place
    }
    this.syncEras(landColor);
    if (treeYear !== this.treeYear || settings.treesYears !== this.treesYears || this.erasChanged) {
      this.treeYear = treeYear;
      this.treesYears = settings.treesYears;
      this.erasChanged = false;
      this.wantedEras.clear();
      this.sweeps++;
      let grown = 0;
      for (const tile of this.tiles.values()) {
        for (const plant of tile.previous ? [...tile.plants, ...tile.previous] : tile.plants) if (this.ageTo(plant)) grown++;
      }
      if (grown > 0) {
        // Many scattered copies changed: one whole upload per changed mesh instead of a range for each; a mesh none of
        // whose copies were written stays as it is (most of them, with every era's builds; Dana, 2026-12-11).
        for (const entry of this.allEntries()) {
          for (const model of entry.models) for (const level of model.levels) for (const mesh of level.meshes) {
            for (const attribute of [mesh.instanceMatrix, mesh.instanceColor]) {
              if (!attribute || attribute.updateRanges.length === 0) continue;
              attribute.clearUpdateRanges();
              attribute.needsUpdate = true;
            }
          }
        }
        this.changedPatches = true;
        this.version++;
      }
    }
    // Placed only as far as the largest built plant still covers MIN_PIXELS (the same size-on-screen rule that draws it),
    // within the shared limit: past that nothing would show, so tiles there are never placed.
    let largestKm = 0;
    for (const entry of this.allEntries()) for (const model of entry.models) largestKm = Math.max(largestKm, (model.extent * (1 + SIZE_SPREAD)) / 1000);
    const reach = Math.min(drawDistance, (largestKm * this.pixelsPerUnit) / MIN_PIXELS);
    this.reachKm = reach;
    // The tiles within reach of the eye, across the ground; a tile leaves a little past it, so edges don't flicker.
    const tilesAcross = Math.max(1, Math.round(ground.chunkSize / TILE_KM));
    this.tilesAcrossNow = tilesAcross;
    const tileKm = ground.chunkSize / tilesAcross;
    const eyeI = (camera.position.x / ground.chunkSize + 0.5) * tilesAcross;
    const eyeJ = (camera.position.z / ground.chunkSize + 0.5) * tilesAcross;
    const span = Math.ceil(reach / tileKm) + 1;
    const wanted = new Map<string, [number, number, number]>();
    for (let j = Math.max(0, Math.floor(eyeJ) - span); j <= Math.min(tilesAcross - 1, Math.floor(eyeJ) + span); j++) {
      for (let i = Math.max(0, Math.floor(eyeI) - span); i <= Math.min(tilesAcross - 1, Math.floor(eyeI) + span); i++) {
        const distance = Math.hypot(i + 0.5 - eyeI, j + 0.5 - eyeJ) * tileKm;
        const keep = this.tiles.has(`${i},${j}`) ? reach + tileKm : reach + tileKm * 0.5;
        if (distance < keep) wanted.set(`${i},${j}`, [i, j, distance]);
      }
    }
    for (const [key, tile] of this.tiles) {
      if (wanted.has(key) && tile.layoutKey === layoutKey) continue;
      if (wanted.has(key)) {
        // A new layout: the old plants stay drawn while the new ones are placed, then swap in (never an empty forest).
        if (!tile.previous) tile.previous = tile.plants;
        else this.hideAll(tile.plants);
        tile.plants = [];
        tile.layoutKey = layoutKey;
        tile.skips = { steep: 0, water: 0, zone: 0, trunk: 0 };
        tile.job = this.generate(tile.i, tile.j, tilesAcross, ground, settings, tile.skips);
        continue;
      }
      this.hideAll(tile.plants);
      if (tile.previous) this.hideAll(tile.previous);
      this.tiles.delete(key);
      this.changedPatches = true;
      if (tile.distance < this.shadowArea.radius + TILE_KM) this.version++;
    }
    // New tiles are placed nearest first, in slices across frames, up to the plant cap.
    let placed = 0;
    for (const tile of this.tiles.values()) placed += tile.plants.length;
    const frameStart = performance.now();
    const pending = [...wanted].filter(([key]) => !this.tiles.has(key) || this.tiles.get(key)!.job).sort((a, b) => a[1][2] - b[1][2]);
    this.cappedTiles = placed >= MAX_PLANTS ? pending.filter(([key]) => !this.tiles.has(key)).length : 0;
    for (const [key, [i, j, distance]] of pending) {
      if (performance.now() - frameStart >= GENERATE_MS_PER_FRAME) break;
      let tile = this.tiles.get(key);
      // At the cap only swaps go on: a tile swapping layouts replaces about as many plants as it adds.
      if (placed >= MAX_PLANTS && !tile?.previous) continue;
      if (!tile) {
        const skips: Skips = { steep: 0, water: 0, zone: 0, trunk: 0 };
        tile = { skips, i, j, layoutKey, plants: [], previous: null, job: this.generate(i, j, tilesAcross, ground, settings, skips), distance };
        this.tiles.set(key, tile);
      }
      while (tile.job && performance.now() - frameStart < GENERATE_MS_PER_FRAME) {
        const step = tile.job.next();
        if (!step.done) continue;
        tile.job = null;
        if (tile.previous) {
          this.hideAll(tile.previous);
          tile.previous = null;
          this.changedPatches = true;
        }
        if (step.value === null) {
          this.tiles.delete(key); // its ground isn't drawn yet: tried again next frame
          this.logNoGround++;
        }
        else {
          tile.plants = step.value;
          if (distance < this.shadowArea.radius + TILE_KM) this.version++; // placed near the shadow: re-bake it
          placed += step.value.length;
          this.changedPatches = true;
        }
      }
    }
    for (const [key, tile] of this.tiles) tile.distance = wanted.get(key)?.[2] ?? Infinity;
    // When the drawn ground changes under the plants (finer patches swapped in), each is set on it again; only plants
    // whose height changed are rewritten.
    // Levels are rechecked only when plants appeared or the eye moved a few meters; only changed plants are rewritten.
    if (this.changedPatches || ground.drawnVersion !== this.drawnVersion || camera.position.distanceTo(this.lastCheck) > RECHECK_METERS / 1000) {
      this.changedPatches = false;
      this.drawnVersion = ground.drawnVersion;
      this.lastCheck.copy(camera.position);
      this.recheck(camera.position, ground);
      this.placeFireflies(ground);
    }
  }

  // Fireflies near the eye: a copy of the individual's points per full-detail plant (few, as only near plants are full
  // detail). Their material is the Tree view's with sizes turned from meters to the chunk's kilometers.
  private placeFireflies(ground: RockGround | null = this.fireflyGround): void {
    this.fireflyGround = ground;
    this.fireflies.clear();
    this.fireflyVersion = this.speciesVersion;
    // A rebuilt species replaces its points: drop the copies made for the old ones.
    for (const [source, material] of this.fireflyMaterials) if (!source.parent) { material.dispose(); this.fireflyMaterials.delete(source); }
    for (const tile of this.tiles.values()) {
      for (const plant of tile.plants) {
        const model = this.entryOf(plant)?.models[plant.individual];
        // Every drawn plant near the eye, whatever its detail level: full detail alone needs 600 px, so almost none had any.
        // Measured flat: the stored center's height is the coarse map's, up to hundreds of meters off the drawn ground.
        if (!model || !plant.level || Math.hypot(plant.center.x - this.lastCheck.x, plant.center.z - this.lastCheck.z) > FIREFLY_REACH_KM) continue;
        const source = model.trees[0].getObjectByName('fireflies') as THREE.Points | undefined;
        if (!source) continue;
        let material = this.fireflyMaterials.get(source);
        if (!material) {
          material = (source.material as THREE.ShaderMaterial).clone();
          const from = (source.material as THREE.ShaderMaterial).uniforms;
          material.uniforms.uColor = from.uColor; // shared, so a hue change follows
          material.uniforms.uSize.value = (from.uSize.value / 1000) * FIREFLY_SIZE; // smaller and subtler on the chunk (Dana)
          material.uniforms.uTreeSize.value = from.uTreeSize.value / 1000;
          material.uniforms.uDrift.value = Math.min(from.uDrift.value, (FIREFLY_DRIFT_METERS / 1000) / plant.matrix.getMaxScaleOnAxis());
          material.uniforms.uDriftSpeed.value = FIREFLY_DRIFT_SPEED;
          this.fireflyMaterials.set(source, material);
        }
        const points = new THREE.Points(source.geometry, material);
        points.matrixAutoUpdate = false;
        points.matrix.copy(plant.matrix);
        // On the drawn ground, as the tree shader lifts the tree there (tree.vert.glsl): the stored height is the coarse map's.
        const drawn = ground?.drawnAt(plant.center.x, plant.center.z) ?? null;
        if (drawn !== null) points.matrix.elements[13] = drawn - SINK_SHARE * plant.height;
        points.frustumCulled = false;
        this.fireflies.add(points); // kept out of the glow halo, which blew them up
      }
    }
  }

  // Builds or rebuilds only the species whose shape changed; a look change only updates their uniforms.
  private syncSpecies(renderer: THREE.WebGLRenderer, list: TreeSpecies[], landColor: string): void {
    const ids = new Set(list.map((each) => each.id));
    for (const [id, entry] of this.species) {
      if (ids.has(id)) continue;
      this.disposeSpecies(entry);
      this.species.delete(id);
      this.speciesVersion++;
    }
    for (const each of list) {
      const { shapeKey, lookKey } = speciesKeys(each.genes, landColor);
      let entry = this.species.get(each.id);
      if (!entry || entry.shapeKey !== shapeKey) {
        if (entry) this.disposeSpecies(entry);
        entry = this.buildSpecies(renderer, each.genes, landColor, shapeKey, lookKey);
        this.species.set(each.id, entry);
        this.speciesVersion++;
      } else if (entry.lookKey !== lookKey) {
        entry.lookKey = lookKey;
        entry.canopy = canopyColor(each.genes, landColor);
        this.lookVersion++; // only the far tint takes the new color; never re-places trees (Dana: Glow re-placed the forest)
        entry.models.forEach((model, k) => {
          const genes = ageGenes({ ...each.genes, seed: model.genes.seed }, AGES[Math.floor(k / PER_AGE)]);
          for (const tree of model.trees) updateTreeLook(tree, genes, landColor);
        });
      }
      // Fireflies are in neither key: a new count rebuilds only each individual's fireflies (Dana: the slider did nothing).
      if (entry.fireflyKey !== (each.genes.fireflies ?? 0)) {
        entry.fireflyKey = each.genes.fireflies ?? 0;
        entry.models.forEach((model, k) => {
          const genes = ageGenes({ ...each.genes, seed: model.genes.seed }, AGES[Math.floor(k / PER_AGE)]);
          rebuildFireflies(model.trees[0], genes, landColor);
        });
        this.fireflyVersion = -1; // only the chunk's firefly copies are re-placed, never the trees
      }
      if (entry.spread !== (each.genes.spread ?? 0.3)) {
        entry.spread = each.genes.spread ?? 0.3;
        this.speciesVersion++;
      }
    }
  }

  // A species starts with no models; buildNext adds one individual per frame (each is two EZ-Tree builds, their
  // detail levels and a picture), so ten species no longer freeze the page for 1.5 s at once.
  private buildSpecies(_renderer: THREE.WebGLRenderer | null, genes: TreeGenes, landColor: string, shapeKey: string, lookKey: string): SpeciesModels {
    return { shapeKey, lookKey, fireflyKey: genes.fireflies ?? 0, models: [], shrub: isShrub(genes.family), spread: genes.spread ?? 0.3, crownRadius: 1, canopy: canopyColor(genes, landColor), genes, landColor };
  }

  // Builds the next missing individual of the first unfinished species; a finished species joins placement.
  private buildNext(renderer: THREE.WebGLRenderer): void {
    // The species first (placement waits on them), then evolved eras.
    const entry = [...this.allEntries()].find((each) => each.models.length < INDIVIDUALS);
    if (!entry) return;
    entry.models.push(this.buildIndividual(renderer, entry.genes, entry.landColor, entry.models.length, entry.shrub, entry.pictureCell));
    if (entry.models.length < INDIVIDUALS) return;
    if (![...this.species.values()].includes(entry)) {
      this.erasChanged = true; // an era is ready: its plants swap to it, never re-placed
      this.fireflyVersion = -1;
      return;
    }
    // The crowns' mean as placed: each age weighted by how often it is placed.
    entry.crownRadius = entry.models.reduce((sum, model, k) => sum + (model.crownRadius * (AGE_SHARES[Math.floor(k / PER_AGE)] ?? 0)) / PER_AGE, 0);
    this.speciesVersion++;
    // The far tint takes the plants' own color as seen (the impostors' source), read back once without stalling.
    void Promise.all(entry.models.map((model) => impostorColor(renderer, model.trees[0]))).then((colors) => {
      if (![...this.allEntries()].includes(entry)) return; // rebuilt or removed meanwhile
      entry.canopy = colors.reduce((sum, color) => sum.add(color), new THREE.Color(0, 0, 0)).multiplyScalar(1 / colors.length);
      this.speciesVersion++;
    });
  }

  private buildIndividual(renderer: THREE.WebGLRenderer, genes: TreeGenes, landColor: string, k: number, shrub: boolean, pictureCell?: number): Model {
    const individual = ageGenes({ ...genes, seed: genes.seed + k * 7919 }, AGES[Math.floor(k / PER_AGE)]);
    const build = (segments: number[] | null) => {
      const tree = new AlienTree();
      applyTreeGenes(tree, individual);
      // Fewer segments around each branch: EZ-Tree draws no random numbers for them, so the shape is the same.
      if (segments) segments.forEach((count, level) => ((tree.options.branch.segments as Record<number, number>)[level] = count));
      tree.generate();
      applyTreeLook(tree, individual, landColor, PLACEHOLDER_LIGHT);
      restOnGround(tree.leavesMesh.geometry);
      return tree;
    };
    const full = build(null);
    const light = build(LODS[2].segments);
    const materials: THREE.ShaderMaterial[] = [];
    const chunkMaterials = (tree: AlienTree) => {
      const trunk = chunkTreeMaterial(tree.branchesMesh.material as THREE.ShaderMaterial, this.shared);
      const leaves = chunkTreeMaterial(tree.leavesMesh.material as THREE.ShaderMaterial, this.shared);
      materials.push(trunk, leaves);
      return { trunk, leaves };
    };
    const fullMaterials = chunkMaterials(full);
    const lightMaterials = chunkMaterials(light);
    const box = new THREE.Box3().setFromBufferAttribute(full.branchesMesh.geometry.getAttribute('position') as THREE.BufferAttribute);
    if (full.leavesMesh.geometry.boundingBox) box.union(full.leavesMesh.geometry.boundingBox);
    const size = box.getSize(new THREE.Vector3());
    const fullTriangles = Math.max(triangleCount(full.leavesMesh.geometry), 1);
    const impostor = captureImpostor(renderer, full, pictureCell);
    const extent = impostorSize(box);
    const height = Math.max(box.max.y, 0.3);
    // Each drawn level's fade (lodFade.glsl): its own threshold, the finer drawn level's above it, the band.
    const lodUniforms = (level: number): Record<string, THREE.IUniform> => {
      const finer = LODS.slice(0, level).filter((lod) => Number.isFinite(lod.minPixels)).pop();
      // The last level (pictures) dissolves away near MIN_PIXELS instead of popping out.
      const last = level === LODS.length - 1;
      return { uFadeWidth: this.fadeWidth, uLodBand: { value: new THREE.Vector3(last ? MIN_PIXELS : LODS[level].minPixels, finer?.minPixels ?? 0, last ? 1 : 0) }, uPlantExtent: { value: extent }, uPlantHeight: { value: height }, uLodPixels: this.lodPixels, uSinkShare: { value: SINK_SHARE }, uSkipSteep: { value: shrub ? 0 : 1 }, uMaxSlopeCos: { value: MAX_SLOPE_COS } };
    };
    Object.assign(fullMaterials.trunk.uniforms, lodUniforms(0));
    Object.assign(fullMaterials.leaves.uniforms, lodUniforms(0));
    Object.assign(lightMaterials.trunk.uniforms, lodUniforms(1));
    Object.assign(lightMaterials.leaves.uniforms, lodUniforms(1));
    const levels: Level[] = LODS.map((lod, level) => {
      if (lod.impostor) {
        const mesh = impostorMesh(impostor, this.shared, lodUniforms(level), 64);
        mesh.visible = false; // drawn only while it holds copies (instanced)
        materials.push(mesh.material as THREE.ShaderMaterial);
        this.group.add(mesh);
        return { meshes: [mesh], members: [] };
      }
      // Resolution down to LEAST_DETAIL first, then every Nth part, to fit the level's budget.
      const share = Math.min(1, lod.leafTriangles / fullTriangles);
      const detail = Math.max(LEAST_DETAIL, Math.sqrt(share));
      const keepEvery = Math.max(1, (detail * detail) / share);
      const source = level === 0 ? full : light;
      const mats = level === 0 ? fullMaterials : lightMaterials;
      const leafGeometry = buildLeaves(source, individual, keepEvery, Math.sqrt(keepEvery), detail);
      restOnGround(leafGeometry);
      return { meshes: [this.instanced(source.branchesMesh.geometry, mats.trunk, lod.casts), this.instanced(leafGeometry, mats.leaves, lod.casts)], members: [] };
    });
    // The Timing readout's parts (scene/frameProfiler.ts).
    levels.forEach((level, index) => level.meshes.forEach((mesh) => (mesh.userData.timingPart = LODS[index].impostor ? 'plant pictures' : isShrub(genes.family) ? 'shrubs (mesh)' : 'trees (mesh)')));
    // The mesh levels draw into the chunk's glow image too (trees/treeBloom.ts): leaves their glow, trunks black so
    // they hide glow behind them; pictures don't.
    levels.forEach((level, index) => { if (!LODS[index].impostor) level.meshes.forEach((mesh) => mesh.layers.enable(BLOOM_LAYER)); });
    return { trees: [full, light], genes: individual, crownRadius: Math.max(size.x, size.z, 0.5) / 2, height, extent, levels, materials, impostor };
  }

  private instanced(geometry: THREE.BufferGeometry, material: THREE.ShaderMaterial, casts: boolean, capacity = 64): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(geometry, material, capacity);
    mesh.count = 0;
    mesh.visible = false; // drawn only while it holds copies: an empty mesh still costs a draw setup (1,410 cost 10 ms, 2026-12-01)
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3).fill(1), 3); // R: how much of a dying plant shows
    mesh.frustumCulled = false; // copies spread over the chunk, past one model's bounds
    mesh.castShadow = casts;
    // Casts into the sun's shadow map with its own vertex shader, so the shadow sways with the wind.
    if (casts) mesh.customDepthMaterial = new THREE.ShaderMaterial({ vertexShader: material.vertexShader, fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }', uniforms: material.uniforms, side: material.side, defines: material.defines });
    this.group.add(mesh);
    return mesh;
  }

  // Room for one more copy: a full mesh is replaced by a bigger one with its copies carried over.
  private grow(level: Level): void {
    for (let part = 0; part < level.meshes.length; part++) {
      const mesh = level.meshes[part];
      if (level.members.length < mesh.instanceMatrix.count) continue;
      const bigger = new THREE.InstancedMesh(mesh.geometry, mesh.material, mesh.instanceMatrix.count * 2);
      (bigger.instanceMatrix.array as Float32Array).set(mesh.instanceMatrix.array as Float32Array);
      const fades = new Float32Array(mesh.instanceMatrix.count * 2 * 3).fill(1);
      if (mesh.instanceColor) fades.set(mesh.instanceColor.array as Float32Array);
      bigger.instanceColor = new THREE.InstancedBufferAttribute(fades, 3);
      bigger.count = mesh.count;
      bigger.visible = mesh.visible;
      bigger.frustumCulled = false;
      bigger.castShadow = mesh.castShadow;
      bigger.customDepthMaterial = mesh.customDepthMaterial;
      bigger.userData = mesh.userData;
      this.group.remove(mesh);
      mesh.dispose();
      this.group.add(bigger);
      level.meshes[part] = bigger;
    }
  }

  // Draws a plant at its level and fade level (null hides), never both slots in one level.
  private setLevel(plant: Plant, level: Level | null, fadeLevel: Level | null = null): void {
    if (plant.level === level && plant.fadeLevel === fadeLevel) return;
    if (plant.fadeLevel && (plant.fadeLevel === level || plant.fadeLevel !== fadeLevel)) this.setSlot(plant, 'fade', null);
    this.setSlot(plant, 'main', level);
    this.setSlot(plant, 'fade', fadeLevel);
  }

  // Puts one of a plant's two slots in a level, rewriting only its own copy and the one moved into its old slot.
  private setSlot(plant: Plant, slot: 'main' | 'fade', level: Level | null): void {
    const old = slot === 'main' ? plant.level : plant.fadeLevel;
    if (old === level) return;
    const index = slot === 'main' ? plant.index : plant.fadeIndex;
    if (old) {
      const last = old.members.pop()!;
      if (last !== plant) {
        old.members[index] = last;
        if (last.level === old) last.index = index;
        else last.fadeIndex = index;
        for (const mesh of old.meshes) writeCopy(mesh, index, last);
      }
      for (const mesh of old.meshes) {
        mesh.count = old.members.length;
        mesh.visible = mesh.count > 0;
        mesh.instanceMatrix.needsUpdate = true;
      }
    }
    if (slot === 'main') plant.level = level;
    else plant.fadeLevel = level;
    if (!level) return;
    this.grow(level);
    const newIndex = level.members.length;
    if (slot === 'main') plant.index = newIndex;
    else plant.fadeIndex = newIndex;
    level.members.push(plant);
    for (const mesh of level.meshes) {
      writeCopy(mesh, newIndex, plant);
      mesh.count = level.members.length;
      mesh.visible = true;
    }
  }

  private hideAll(plants: Plant[]): void {
    for (const plant of plants) this.setLevel(plant, null);
  }

  // Each plant's level from its size on screen; a plant whose level stays the same is left untouched.
  private recheck(eye: THREE.Vector3, ground: RockGround): void {
    for (const tile of this.tiles.values()) {
      for (const plant of tile.plants) {
        const model = this.entryOf(plant)?.models[plant.individual];
        if (!model || plant.age <= 0) {
          this.setLevel(plant, null); // not built yet, or not born yet on the World Clock
          continue;
        }
        // The shader sets each plant on the drawn ground, so its distance is measured there, not at its coarse height.
        const drawn = ground.drawnAt(plant.center.x, plant.center.z);
        this.drawnCenter.set(plant.center.x, drawn === null ? plant.center.y : drawn + plant.height / 2, plant.center.z);
        const distance = Math.max(eye.distanceTo(this.drawnCenter), 1e-6);
        const reach = this.reachKm;
        const pixels = (plant.extent * this.pixelsPerUnit) / distance; // as lodFade's vLodPixels
        const index = distance > reach || pixels < MIN_PIXELS ? -1 : LODS.findIndex((lod) => pixels >= lod.minPixels);
        // Inside the band past its threshold, the next drawn coarser level dissolves in under it.
        const coarser = index < 0 ? -1 : LODS.findIndex((lod, i) => i > index && lod.minPixels < LODS[index].minPixels);
        const fading = coarser >= 0 && pixels < LODS[index].minPixels * (1 + LOD_CROSS_FADE);
        this.setLevel(plant, index < 0 ? null : model.levels[index], fading ? model.levels[coarser] : null);
      }
    }
  }

  private disposeSpecies(entry: SpeciesModels): void {
    for (const model of entry.models) {
      for (const level of model.levels) {
        for (const plant of level.members) {
          if (plant.level === level) plant.level = null;
          if (plant.fadeLevel === level) plant.fadeLevel = null;
        }
        for (const mesh of level.meshes) {
          this.group.remove(mesh);
          mesh.dispose();
          (mesh.customDepthMaterial as THREE.Material | undefined)?.dispose();
        }
        if (level.meshes.length > 1) level.meshes[1].geometry.dispose(); // the level's own leaves
      }
      model.materials.forEach((material) => material.dispose());
      model.impostor.target.dispose();
      model.impostor.normals.dispose();
      for (const tree of model.trees) {
        tree.branchesMesh.geometry.dispose();
        tree.leavesMesh.geometry.dispose();
        (tree.branchesMesh.material as THREE.Material).dispose();
        (tree.leavesMesh.material as THREE.Material).dispose();
      }
    }
    this.version++;
  }

  // The life grid's inputs at chunk uv (u, v), nearest cell: temperature, moisture, sun.
  private inputsAt(u: number, v: number): [number, number, number] {
    const size = this.inputsSize;
    const col = Math.min(size - 1, Math.max(0, Math.floor(u * size)));
    const row = Math.min(size - 1, Math.max(0, Math.floor(v * size)));
    const index = (row * size + col) * 4;
    const data = this.inputs!;
    return [data[index], data[index + 1], data[index + 2]];
  }

  // Dithers each layer's density into plants: per cell and species, the expected count's whole part plus one more by
  // chance of the rest, from the cell's own seeded numbers; trees first, then shrubs around them. Yields after each row
  // of cells, so a tile's placement spreads over frames.
  // Null when the drawn ground doesn't reach the tile yet, so it's tried again later.
  private *generate(tileI: number, tileJ: number, tilesAcross: number, ground: RockGround, settings: VegetationSettings, skips: Skips): Generator<void, Plant[] | null> {
    const plants: Plant[] = [];
    const minU = tileI / tilesAcross;
    const minV = tileJ / tilesAcross;
    const maxU = (tileI + 1) / tilesAcross;
    const maxV = (tileJ + 1) / tilesAcross;
    if (ground.groundAt((minU + 0.5 / tilesAcross - 0.5) * ground.chunkSize, (minV + 0.5 / tilesAcross - 0.5) * ground.chunkSize) === null) return null;
    const PATCH_GRID = TILE_CELLS;
    const chunkMeters = ground.chunkSize * 1000;
    const cellMeters = ((maxU - minU) * chunkMeters) / PATCH_GRID;
    const cellArea = cellMeters * cellMeters;
    const baseI = tileI * TILE_CELLS; // the cell's index on the whole chunk, so each cell keeps its own seed
    const baseJ = tileJ * TILE_CELLS;
    const finished = [...this.species.entries()].filter(([, entry]) => entry.models.length === INDIVIDUALS);
    const trees = finished.filter(([, entry]) => !entry.shrub);
    const shrubs = finished.filter(([, entry]) => entry.shrub);
    const treeCover = new Float32Array(PATCH_GRID * PATCH_GRID);
    // Trunks by cell, so a shrub checks only the trunks in its own and neighboring cells.
    const trunks = new Map<number, { u: number; v: number; clear: number }[]>();
    const cellOf = (i: number, j: number) => j * PATCH_GRID + i;

    const viability = (u: number, v: number, ranges: WoodyRanges) => {
      const [temperature, moisture, sun] = this.inputsAt(u, v);
      const span = this.warmest - this.coldest;
      const warmth = span > 0.01 ? (temperature - this.coldest) / span : 1; // a chunk of one temperature counts as warm
      return woodyVigor(Math.min(hat(warmth, ranges.temperature), hat(moisture, ranges.moisture), hat(sun, ranges.sun)));
    };
    const blockedByTrunk = (i: number, j: number, u: number, v: number) => {
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          for (const trunk of trunks.get(cellOf(i + di, j + dj)) ?? []) {
            if (Math.hypot((trunk.u - u) * chunkMeters, (trunk.v - v) * chunkMeters) < trunk.clear) return true;
          }
        }
      }
      return false;
    };

    const layers: [[string, SpeciesModels][], PlantLayerSettings, WoodyRanges, boolean][] = [
      [trees, settings.trees, TREE_RANGES, false],
      [shrubs, settings.shrubs, SHRUB_RANGES, true],
    ];
    for (const [list, layerSettings, ranges, shrub] of layers) {
      if (!layerSettings.enabled || list.length === 0) continue;
      const vigorAt = (i: number, j: number) => {
        const cellU = minU + ((i + 0.5) / PATCH_GRID) * (maxU - minU);
        const cellV = minV + ((j + 0.5) / PATCH_GRID) * (maxV - minV);
        const climate = viability(cellU, cellV, ranges) * layerSettings.density;
        // Trees gather in stands with clearings between; shrubs keep the climate's spread and fill the open ground.
        const vigor = shrub ? climate : Math.min(1, climate * STAND_BOOST * standFactor(cellU * chunkMeters, cellV * chunkMeters));
        return shrub ? vigor * THREE.MathUtils.lerp(SHRUB_SHADE_TOLERANCE, 1, 1 - treeCover[cellOf(i, j)]) : vigor;
      };
      for (let j = 0; j < PATCH_GRID; j++) {
        for (let i = 0; i < PATCH_GRID; i++) {
          const vigor = vigorAt(i, j);
          if (vigor <= 0) continue; // only a Density of 0
          const shares = territoryShares(list, (minU + ((i + 0.5) / PATCH_GRID) * (maxU - minU)) * chunkMeters, (minV + ((j + 0.5) / PATCH_GRID) * (maxV - minV)) * chunkMeters);
          list.forEach(([id, entry], s) => {
            // One density map places every layer (Horizon Zero Dawn); the layer's species share each cell's cover by their
            // territories, so crowns never cover more than the cell (self-thinning).
            const share = shares[s];
            const perArea = FULL_COVER / (Math.PI * entry.crownRadius * entry.crownRadius);
            const crowding = shrub ? 1 : THREE.MathUtils.lerp(1, STAND_CROWDING, vigor); // vigor is the stand's depth here
            const expected = vigor * share * perArea * cellArea * crowding;
            if (!shrub) treeCover[cellOf(i, j)] = Math.min(1, treeCover[cellOf(i, j)] + vigor * share * FULL_COVER);
            const random = seededRandom((((baseI + i) * 73856093) ^ ((baseJ + j) * 19349663) ^ (s * 2654435761) ^ (shrub ? 977 : 13)) >>> 0);
            // Thinning: candidates at the bound's rate, each kept by the cluster intensity at its spot over the bound.
            // Parents far enough apart that a cluster holds CLUSTER_PLANTS where the species grows fully.
            const spacing = Math.sqrt(CLUSTER_PLANTS / Math.max(perArea * layerSettings.density / list.length, 1e-9)); // the mean share, so parents agree across cells
            const sigmaShare = THREE.MathUtils.lerp(CLUSTER_SIGMA_SHARE[0], CLUSTER_SIGMA_SHARE[1], entry.spread);
            const sigma = sigmaShare * spacing;
            const bound = Math.min(MAX_INTENSITY, Math.max(1.5, 1.5 / (2 * Math.PI * sigmaShare * sigmaShare)));
            const candidates = expected * bound;
            const count = Math.floor(candidates) + (random() < candidates % 1 ? 1 : 0);
            const seed = speciesSeed(id);
            for (let k = 0; k < count; k++) {
              const u = minU + ((i + random()) / PATCH_GRID) * (maxU - minU);
              const v = minV + ((j + random()) / PATCH_GRID) * (maxV - minV);
              if (random() * bound > clusterIntensity(seed, u * chunkMeters, v * chunkMeters, sigma, spacing)) continue;
              const plant = this.place(random, ground, settings, id, entry, u, v, shrub);
              if (!plant) {
                skips[this.skipReason]++;
                continue;
              }
              if (shrub) {
                if (blockedByTrunk(i, j, u, v)) {
                  skips.trunk++;
                  continue;
                }
              } else {
                const list = trunks.get(cellOf(i, j)) ?? [];
                list.push({ u, v, clear: TRUNK_CLEAR_SHARE * entry.crownRadius });
                trunks.set(cellOf(i, j), list);
              }
              plants.push(plant);
            }
          });
        }
        yield;
      }
    }
    return plants;
  }

  // A plant at chunk uv (u, v), upright on the drawn ground. Every number is drawn first, so a plant's look never
  // depends on whether it is kept.
  private place(random: () => number, ground: RockGround, settings: VegetationSettings, id: string, entry: SpeciesModels, u: number, v: number, shrub: boolean): Plant | null {
    const ageRoll = random();
    let ageIndex = 0;
    for (let sum = AGE_SHARES[0]; ageRoll >= sum && ageIndex < AGES.length - 1; sum += AGE_SHARES[++ageIndex]);
    const individual = ageIndex * PER_AGE + Math.floor(random() * PER_AGE);
    const turn = random() * Math.PI * 2;
    const sizeRoll = random();
    const keepRoll = random();
    // The coarse map here; the shader sets each plant on the drawn ground and drops it there under water or, for a
    // tree, on ground steeper than MAX_SLOPE_COS (shaders/terrain/groundCapture.glsl).
    const groundHeight = ground.groundAt((u - 0.5) * ground.chunkSize, (v - 0.5) * ground.chunkSize);
    this.skipReason = 'water';
    if (groundHeight === null || groundHeight < Math.max(0, ground.seaLevel + ground.heightBase) * ground.maxHeight) return null; // under the sea
    // Thinned toward peaks and at shores, relative to the chunk's own heights (vegetationSettings.ts zoneShare).
    const raw = groundHeight / Math.max(ground.maxHeight, 1e-9) - ground.heightBase;
    const relief = Math.max(ground.elevationMax - ground.elevationMin, 1e-6);
    const aboveWater = (raw - this.waterLevelAt(u, v, ground)) / relief;
    if (aboveWater < 0) return null; // under a lake
    this.skipReason = 'zone';
    if (keepRoll >= zoneShare((raw - ground.elevationMin) / relief, aboveWater, settings)) return null;
    // Drawn at its build's real size (its age sets that), ± SIZE_SPREAD.
    const sizeShare = 1 + (sizeRoll * 2 - 1) * SIZE_SPREAD;
    void sizeShare; // drawn so the stream stays as it was; each generation now rolls its own look (generationAt)
    // Its life cycle from its own spot (not the shared stream, so placement stays as it was): trees by their stand's depth.
    const chunkMeters = ground.chunkSize * 1000;
    const seed = ((Math.floor(u * 1e6) * 73856093) ^ (Math.floor(v * 1e6) * 19349663) ^ 0x68e31da4) >>> 0;
    const spotRandom = seededRandom(seed);
    const front = shrub ? spotRandom() : 1 - standFactor(u * chunkMeters, v * chunkMeters);
    const firstGeneration = Math.max(0, front * SPREAD_YEARS + (spotRandom() - 0.5) * SPREAD_JITTER_YEARS);
    const lifespan = (shrub ? SHRUB_LIFESPAN_YEARS : LIFESPAN_YEARS) * (1 + (spotRandom() * 2 - 1) * LIFESPAN_SPREAD);
    const period = lifespan + spotRandom() * REGROW_GAP_YEARS;
    const plant: Plant = {
      species: id, individual, matrix: new THREE.Matrix4(), center: new THREE.Vector3((u - 0.5) * ground.chunkSize, groundHeight, (v - 0.5) * ground.chunkSize), height: 0, extent: 0, shrub,
      level: null, index: -1, fadeLevel: null, fadeIndex: -1, u, v, seed, firstGeneration, lifespan, period, generation: -2, age: 0, fade: 1, entryKey: id, groundY: groundHeight,
    };
    void turn; void ageIndex;
    void entry;
    this.ageTo(plant);
    return plant;
  }

  // Variants still to build across the evolved forms wanted now.
  private erasPending(): number {
    let left = 0;
    for (const entry of this.eras.values()) left += INDIVIDUALS - entry.models.length;
    return left;
  }

  // The progress of the evolved forms being built: one batch from the first pending build until none are left.
  private reportEraBuild(): void {
    const running = this.evolving ? this.evolution.progress : null;
    if (running) {
      this.eraBatch = null;
      const label = running.eras > 0 ? `Evolving: simulating era ${running.era.toLocaleString()} of ${running.eras.toLocaleString()}` : 'Evolving: preparing the simulation';
      this.eraBuild = { share: running.share, secondsLeft: null, label };
      return;
    }
    const left = this.evolving ? this.erasPending() : 0;
    if (left === 0) {
      this.eraBatch = null;
      this.eraBuild = null;
      return;
    }
    const batch = (this.eraBatch ??= { total: 0, startMs: performance.now(), seen: new Set() });
    for (const entry of this.eras.values()) {
      if (entry.models.length >= INDIVIDUALS || batch.seen.has(entry)) continue;
      batch.seen.add(entry);
      batch.total += INDIVIDUALS - entry.models.length;
    }
    const share = Math.max(0, Math.min(1, 1 - left / Math.max(1, batch.total)));
    const elapsed = (performance.now() - batch.startMs) / 1000;
    const done = batch.total - left;
    const building = [...this.eras.values()].find((entry) => entry.models.length < INDIVIDUALS);
    const moment = Math.max(1, keyMomentOf(this.treeYear, this.treesYears));
    const label = `Evolving ${building?.shrub ? 'shrubs' : 'trees'}: key moment ${moment} of ${KEY_MOMENTS}, form ${Math.min(done + 1, batch.total)} of ${batch.total}`;
    this.eraBuild = { share, secondsLeft: share > 0.05 ? Math.max(1, Math.round((elapsed / share) * (1 - share))) : null, label };
  }

  // A plant's builds: its species', or with Evolution on the form its cell's variants give at its key moment (picked by
  // its own roll), built on demand; until it is, the nearest earlier key moment built stands in. Near and far alike.
  private eraEntry(plant: Plant, generation: Generation): [string, SpeciesModels | undefined] {
    const id = plant.species;
    const base = this.species.get(id);
    if (!base || base.models.length < INDIVIDUALS) return [id, undefined];
    if (!this.evolving || !this.evolution.ready) return [id, base];
    const own = keyMomentOf(generation.born, this.treesYears);
    for (let moment = own; moment >= 1; moment--) {
      const variant = this.evolution.variantAt(id, moment, plant.u, plant.v, generation.formRoll);
      const key = this.eraBuildKey(id, moment, variant, base);
      if (key === id) return [id, base];
      if (moment === own) this.wantedEras.add(key); // only its own moment is built; earlier ones only stand in if built
      const entry = this.eras.get(key);
      if (entry && entry.models.length === INDIVIDUALS) {
        this.wantedEras.add(key);
        entry.lastUsed = this.sweeps;
        return [key, entry];
      }
    }
    return [id, base];
  }

  // The build a variant is drawn from: the species itself when its genes match the design, else one keyed by its shape and
  // look, so identical forms share one build and a rerun keeps the builds whose forms didn't change.
  private eraBuildKey(id: string, moment: number, variant: number, base: SpeciesModels): string {
    const aliasKey = `${id}@${moment}@${variant}`;
    const known = this.eraAlias.get(aliasKey);
    if (known) return known;
    const species = this.speciesList.find((each) => each.id === id);
    let key = id;
    if (species) {
      const genes = this.evolution.genesAt(species, moment, variant);
      const { shapeKey, lookKey } = speciesKeys(genes, this.eraLand);
      if (shapeKey !== base.shapeKey || lookKey !== base.lookKey) {
        key = `${id}|${shapeKey}|${lookKey}`;
        this.eraGenes.set(key, genes);
      }
    }
    this.eraAlias.set(aliasKey, key);
    return key;
  }

  // Starts builds for the forms plants need; a land color or species change remakes the aliases. Builds are kept, so
  // scrubbing back never rebuilds; past MAX_ERA_BUILDS the least recently drawn go.
  private syncEras(landColor: string): void {
    if (landColor !== this.eraLand || this.speciesList !== this.aliasList) {
      this.eraLand = landColor;
      this.aliasList = this.speciesList;
      this.eraAlias.clear();
      this.erasChanged = true;
    }
    if (this.eras.size > MAX_ERA_BUILDS) {
      const idle = [...this.eras].filter(([key]) => !this.wantedEras.has(key)).sort((a, b) => (a[1].lastUsed ?? 0) - (b[1].lastUsed ?? 0));
      for (const [key, entry] of idle.slice(0, this.eras.size - MAX_ERA_BUILDS)) {
        this.disposeSpecies(entry);
        this.eras.delete(key);
        this.erasChanged = true;
      }
    }
    for (const key of this.wantedEras) {
      if (this.eras.has(key)) continue;
      const genes = this.eraGenes.get(key);
      if (!genes) continue;
      const { shapeKey, lookKey } = speciesKeys(genes, landColor);
      const entry = this.buildSpecies(null, genes, landColor, shapeKey, lookKey);
      entry.pictureCell = EVOLVED_CELL_PIXELS;
      this.eras.set(key, entry);
    }
    if (this.eraGenes.size > 4 * MAX_ERA_BUILDS) for (const key of this.eraGenes.keys()) if (!this.eras.has(key) && !this.wantedEras.has(key)) this.eraGenes.delete(key);
  }

  // Every built set of plants: the species themselves and their era builds.
  private *allEntries(): Generator<SpeciesModels> {
    yield* this.species.values();
    yield* this.eras.values();
  }

  // The builds a plant is drawn from now.
  private entryOf(plant: Plant): SpeciesModels | undefined {
    return this.eras.get(plant.entryKey) ?? this.species.get(plant.species);
  }

  // Sets a spot to its generation and age at the Trees track's year: the nearest built individual at or above that age,
  // scaled down to its size. Returns whether it changed; one moving to another individual leaves its old levels.
  private ageTo(plant: Plant): boolean {
    const generation = generationAt(plant, this.treeYear);
    const age = generation ? ageOf(generation, this.treeYear) : 0;
    const dying = generation ? dyingOf(generation, this.treeYear) : 0;
    const index = generation ? generation.index : -1;
    // Its era's builds, or the nearest earlier era built so far (swapped when its own is ready).
    const [entryKey, entry] = generation ? this.eraEntry(plant, generation) : [plant.species, undefined];
    if (index === plant.generation && age === plant.age && 1 - dying === plant.fade && entryKey === plant.entryKey) return false;
    plant.generation = index;
    plant.age = age;
    plant.fade = 1 - dying;
    if (!generation || age <= 0 || !entry) {
      if (plant.level) this.setLevel(plant, null);
      plant.entryKey = entryKey;
      return true;
    }
    if (entryKey !== plant.entryKey && plant.level) this.setLevel(plant, null);
    plant.entryKey = entryKey;
    // Growing, the build at or above its age (scaled down, never up); aging, the adult until halfway, then the old build.
    const oldIndex = AGES.length - 1;
    const ageIndex = age > 1 ? (age >= (1 + OLD_AGE) / 2 ? oldIndex : oldIndex - 1) : Math.max(0, AGES.findIndex((built) => built >= age - 1e-6));
    const individual = ageIndex * PER_AGE + Math.floor(generation.variantRoll * PER_AGE);
    if (individual !== plant.individual && plant.level) this.setLevel(plant, null);
    plant.individual = individual;
    const model = entry.models[individual];
    const sizeOf = (share: number) => growth({ age: share } as AgedGenes);
    // Below the youngest build it shrinks to a sprout; above, sizes ease between the builds' heights (ageGenes).
    const ageScale = age < AGES[0] ? age / AGES[0] : sizeOf(Math.min(age, 1)) / sizeOf(Math.min(AGES[ageIndex], 1));
    const sizeShare = 1 + (generation.sizeRoll * 2 - 1) * SIZE_SPREAD;
    const scaleWorld = (sizeShare * ageScale * THREE.MathUtils.lerp(1, DYING_SIZE, dying)) / 1000; // model units are meters, world units kilometers
    plant.height = model.height * scaleWorld;
    plant.extent = model.extent * scaleWorld;
    const position = this.growPosition.set(plant.center.x, plant.groundY - SINK_SHARE * plant.height, plant.center.z);
    plant.matrix.compose(position, this.growTurn.setFromAxisAngle(this.upAxis, generation.turn), this.growScale.setScalar(Math.max(scaleWorld, 1e-9)));
    plant.center.y = position.y + plant.height / 2;
    for (const [level, slot] of [[plant.level, plant.index], [plant.fadeLevel, plant.fadeIndex]] as const) {
      if (!level) continue;
      for (const mesh of level.meshes) writeCopy(mesh, slot, plant);
    }
    return true;
  }

  // The nearest water's level (raw) at chunk uv, as chunk.vert.glsl's lake cells: the cell's own lake, else a
  // neighboring one's (a shore), and the sea where the cell joins it (lifeInputs.frag.glsl's waterLevel).
  private waterLevelAt(u: number, v: number, ground: RockGround): number {
    const image = (ground.lakeLevels as THREE.DataTexture).image as { data?: Float32Array; width: number } | undefined;
    const data = image?.data;
    const cells = image?.width ?? 0;
    if (!data || cells < 2) return ground.seaLevel;
    const cellX = Math.floor(u * (cells - 1) + 0.5);
    const cellY = Math.floor(v * (cells - 1) + 0.5);
    const at = (cx: number, cy: number) => (Math.min(cells - 1, Math.max(0, cy)) * cells + Math.min(cells - 1, Math.max(0, cx))) * 4;
    const own = at(cellX, cellY);
    let lake = data[own];
    if (lake <= -999) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) lake = Math.max(lake, data[at(cellX + dx, cellY + dy)]);
    return Math.max(data[own + 2] <= ground.seaLevel ? ground.seaLevel : -1e9, lake);
  }

  // How many plants are drawn per level, and their triangles, for checking.
  get drawnStats(): { plants: number; triangles: number; perLevel: number[] } {
    let triangles = 0;
    const perLevel = LODS.map(() => 0);
    for (const entry of this.allEntries()) {
      for (const model of entry.models) {
        model.levels.forEach(({ meshes }, level) => {
          perLevel[level] += meshes[0].count;
          for (const mesh of meshes) triangles += mesh.count * ((mesh.geometry.index?.count ?? mesh.geometry.getAttribute('position').count) / 3);
        });
      }
    }
    return { plants: perLevel.reduce((sum, count) => sum + count, 0), triangles: Math.round(triangles), perLevel };
  }

  // Where trees and shrubs grow over the whole chunk (the same viability, Density and shade rule as placement), as two
  // maps: the Debug view's Plant density (R trees, G shrubs) and the far tint (RGB the canopy color of what grows there,
  // A how much it covers), the ground's color past the draw distance, as engines show far forests. Rebuilt only when
  // its inputs change.
  private density: { settings: string; version: number; texture: THREE.DataTexture; canopy: THREE.DataTexture } | null = null;
  // Bumped by a new read of the life grid's inputs or a species change: what the maps are built from.
  get mapVersion(): number {
    return this.inputsVersion * 1000000 + this.speciesVersion * 1000 + this.lookVersion;
  }
  canopyMap(settings: VegetationSettings): THREE.DataTexture | null {
    this.densityMap(settings);
    return this.density?.canopy ?? null;
  }
  densityMap(settings: VegetationSettings): THREE.DataTexture | null {
    if (!this.inputs) return null;
    const key = woodyKey(settings); // grass sliders are shader settings, so they never rebuild the map
    if (this.density && this.density.settings === key && this.density.version === this.mapVersion) return this.density.texture;
    const size = 128;
    const data = new Uint8Array(size * size * 4);
    const canopyData = new Uint8Array(size * size * 4);
    const mean = (shrub: boolean) => {
      const list = [...this.species.values()].filter((entry) => entry.shrub === shrub);
      const color = new THREE.Color(0, 0, 0);
      for (const entry of list) color.add(entry.canopy);
      return list.length ? color.multiplyScalar(1 / list.length) : color;
    };
    const treeColor = mean(false);
    const shrubColor = mean(true);
    const mixed = new THREE.Color();
    const span = this.warmest - this.coldest;
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        const [temperature, moisture, sun] = this.inputsAt((col + 0.5) / size, (row + 0.5) / size);
        const warmth = span > 0.01 ? (temperature - this.coldest) / span : 1;
        const fit = (ranges: WoodyRanges) => woodyVigor(Math.min(hat(warmth, ranges.temperature), hat(moisture, ranges.moisture), hat(sun, ranges.sun)));
        const trees = settings.trees.enabled ? fit(TREE_RANGES) * settings.trees.density : 0;
        const shrubs = settings.shrubs.enabled ? fit(SHRUB_RANGES) * settings.shrubs.density * THREE.MathUtils.lerp(SHRUB_SHADE_TOLERANCE, 1, 1 - trees * FULL_COVER) : 0;
        const index = (row * size + col) * 4;
        data[index] = Math.round(trees * 255);
        data[index + 1] = Math.round(shrubs * 255);
        // Grass (vegetation/grassField.ts) where its climate fits, thinned in the trees' shade; its Density is a uniform.
        data[index + 2] = Math.round(fit(GRASS_RANGES) * THREE.MathUtils.lerp(GRASS_SHADE_TOLERANCE, 1, 1 - trees * FULL_COVER) * 255);
        data[index + 3] = 255;
        const shrubShare = shrubs / Math.max(trees + shrubs, 1e-6);
        mixed.copy(treeColor).lerp(shrubColor, shrubShare);
        canopyData[index] = Math.round(mixed.r * 255);
        canopyData[index + 1] = Math.round(mixed.g * 255);
        canopyData[index + 2] = Math.round(mixed.b * 255);
        canopyData[index + 3] = Math.round(Math.min(1, trees * FULL_COVER + shrubs * 0.5) * 255);
      }
    }
    this.density?.texture.dispose();
    this.density?.canopy.dispose();
    const made = (pixels: Uint8Array) => {
      const map = new THREE.DataTexture(pixels, size, size);
      map.magFilter = THREE.LinearFilter;
      map.minFilter = THREE.LinearFilter;
      map.needsUpdate = true;
      return map;
    };
    const texture = made(data);
    this.density = { settings: key, version: this.mapVersion, texture, canopy: made(canopyData) };
    return texture;
  }

  dispose(): void {
    this.density?.texture.dispose();
    this.density?.canopy.dispose();
    for (const entry of this.allEntries()) this.disposeSpecies(entry);
    this.species.clear();
    this.eras.clear();
    this.evolution.dispose();
  }
}
