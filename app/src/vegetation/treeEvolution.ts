import { seededRandom } from '../biome/seededRandom';
import { LIFESPAN_YEARS, SHRUB_LIFESPAN_YEARS } from './plantEvolution';
import { SHRUB_RANGES, TREE_RANGES, type WoodyRanges } from './vegetationSettings';

// Trees and shrubs evolve by adaptation (BIOME-PLAN stage 6): each species keeps VARIANTS strategies that share every
// cell of a coarse grid over the chunk (JeDi-DGVM, Pavlick et al. 2013, as moss does in [S87]). Each era (a generation's
// life) the cell's cover turns over: a variant's seedlings come in proportion to its cover times its viability there
// (Cordonnier 2017: a hat per input, the worst wins), so the best adapted take over. Then the weakest variant becomes a
// mutant of a parent picked in proportion to its cover (Sims 1991). Nothing pulls back to the design: it is the start.
// Runs in a Web Worker (treeEvolution.worker.ts); plain numbers only, no three.js.

export const VARIANTS = 4;
export const EVO_GRID = 32; // cells per chunk side. TUNABLE
export const MAX_ERAS = 1000; // per run; past it eras stand for more years each, so a run stays about a second. TUNABLE
// Traits, each -1 to 1 around the design (0): what evolution changes, mapped to genes in treeEvolutionRunner.ts.
export const TRAITS = ['height', 'crownWidth', 'crownBase', 'leafSize', 'leafCount', 'hue', 'limbs', 'bend', 'gnarl'] as const;
export const TRAIT_COUNT = TRAITS.length;
const [HEIGHT, WIDTH, BASE, LEAF_SIZE, LEAF_COUNT, HUE, LIMBS, BEND, GNARL] = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const TRAIT_LOCK = ['shape', 'shape', 'shape', 'leaves', 'leaves', 'color', 'shape', 'shape', 'shape'] as const;
// A height trait of ±1 scales the design's height by 2^±HEIGHT_SPAN (treeEvolutionRunner.ts uses the same). TUNABLE
export const HEIGHT_SPAN = 2; // the Tree view's lock groups

// The cell's conditions, as placement reads them (treeScatter.ts viability): warmth relative to the chunk's range.
export interface EvolutionInputs {
  warmth: Float32Array; // 0 coldest to 1 warmest land on the chunk
  moisture: Float32Array; // 0 dry to 1 saturated
  sun: Float32Array; // 0 to 1, terrain shadow included
  land: Uint8Array; // 1 above water
}

export interface EvolvingSpecies {
  id: string;
  shrub: boolean;
  height: number; // the design's height gene, so species compare by height for light
  locks: { shape: boolean; leaves: boolean; color: boolean };
  seed: number;
}

export interface EvolutionJob {
  inputs: EvolutionInputs;
  species: EvolvingSpecies[];
  mutationRate: number;
  years: number; // the Trees bar's length
  moments: number; // key moments across it (plantEvolution.ts KEY_MOMENTS)
}

// A species at each key moment (0 the design): its variants' traits and each cell's shares of them.
export interface SpeciesMoments {
  id: string;
  traits: Float32Array; // (moments + 1) × VARIANTS × TRAIT_COUNT
  shares: Float32Array; // (moments + 1) × cells × VARIANTS
}

type Range = WoodyRanges['temperature'];
type Ranges = WoodyRanges;

// How each trait shifts a variant's hat ranges, in input units (moss's moisture and shade genes, [S87]). TUNABLE
// - Height and bigger, denser leaves need more water (Falster and Westoby 2003: height's cost; Wright et al. 2017).
// - Big leaves and wide, flat crowns need warmer ground (Wright 2017: frost; Lindh et al. 2018: snow on flat crowns).
// - Big, dense leaves catch more in shade (the sun range moves down).
const WATER_NEED = { height: 0.18, leafSize: 0.12, leafCount: 0.08, limbs: 0.06 };
const WARMTH_NEED = { leafSize: 0.16, crownWidth: 0.12 };
const SHADE_GAIN = { leafSize: 0.1, leafCount: 0.14, limbs: 0.08 }; // more limbs hold more leaves in shade
const SHADE_STRENGTH = 0.8; // light a full cover of taller plants takes (Cordonnier: taller layers shade lower ones). TUNABLE
const TREE_SHADE_ON_SHRUBS = 0.6; // TUNABLE
// Crowns: wide and flat wins in the open, narrow with a high base wins in a crowd (Lindh 2018; Wageningen 2014). TUNABLE
const CROWN_EFFECT = 0.12;
// Limbs that hang shed snow on cold ground, limbs that reach up spread wider in warmth (Lindh 2018's snow load). TUNABLE
const COLD_DROOP = 0.12;
// Color, loosely (alien planet; Dana 2026-12-14): a shielding hue pays in strong light with cold (anthocyanins as light
// screens), the other way pays in shade. TUNABLE
const COLOR_EFFECT = 0.15;
const FECUNDITY = 2; // seedlings per unit of cover at full viability, before the cell fills. TUNABLE
const SEED_RAIN = 0.03; // a variant's mean cover reaching every cell as seeds, so a form spreads to cells it suits. TUNABLE
const ENTRY_SHARE = 0.05; // a mutant's first cover, as a share of its parent's in each cell: a new strategy enters small. TUNABLE
const MUTATION_AMOUNT = 0.4; // Sims's d, as the moss's genes
// Eras a new variant grows before it can be replaced: moss's eras span many growth steps, a tree era is one. TUNABLE
const GRACE_ERAS = 10;

function hat(value: number, range: Range, shift: number): number {
  const min = range.min + shift, idealMin = range.idealMin + shift, idealMax = range.idealMax + shift, max = range.max + shift;
  if (value < min || value > max) return -1;
  if (value < idealMin) return (value - min) / Math.max(idealMin - min, 1e-4);
  if (value > idealMax) return (max - value) / Math.max(max - idealMax, 1e-4);
  return 1;
}

// A layer's run: its species stepped together, so taller variants shade shorter ones across species.
interface LayerState {
  species: EvolvingSpecies[];
  traits: Float32Array[]; // per species, VARIANTS × TRAIT_COUNT
  shares: Float32Array[]; // per species, cells × VARIANTS
  born: Int32Array[]; // per species, the era each variant entered
  era: number;
  random: () => number;
}

function mutant(parent: Float32Array, offset: number, child: Float32Array, childOffset: number, species: EvolvingSpecies, rate: number, random: () => number): void {
  const open = TRAITS.map((_, t) => t).filter((t) => !species.locks[TRAIT_LOCK[t]]);
  const forced = open.length > 0 ? open[Math.floor(random() * open.length)] : -1; // every mutant differs somewhere
  for (let t = 0; t < TRAIT_COUNT; t++) {
    let value = parent[offset + t];
    if (!species.locks[TRAIT_LOCK[t]] && (t === forced || random() < rate)) value = Math.min(1, Math.max(-1, value + (random() * 2 - 1) * MUTATION_AMOUNT));
    child[childOffset + t] = value;
  }
}

function newLayer(species: EvolvingSpecies[], inputs: EvolutionInputs, rate: number, seed: number): LayerState {
  const cells = EVO_GRID * EVO_GRID;
  const random = seededRandom(seed);
  const layer: LayerState = { species, traits: [], shares: [], born: [], era: 0, random };
  for (const each of species) {
    const traits = new Float32Array(VARIANTS * TRAIT_COUNT); // variant 0 the design
    for (let v = 1; v < VARIANTS; v++) mutant(traits, 0, traits, v * TRAIT_COUNT, each, rate, random);
    const shares = new Float32Array(cells * VARIANTS);
    for (let c = 0; c < cells; c++) if (inputs.land[c]) shares[c * VARIANTS] = 0.5;
    layer.traits.push(traits);
    layer.shares.push(shares);
    layer.born.push(new Int32Array(VARIANTS));
  }
  return layer;
}

// One era: every cell's cover turns over by its variants' viability; returns each cell's total cover (shade for shrubs).
function stepEra(layer: LayerState, inputs: EvolutionInputs, ranges: Ranges, shadeFromAbove: Float32Array | null, rate: number): Float32Array {
  layer.era++;
  const cells = EVO_GRID * EVO_GRID;
  const count = layer.species.length;
  const all = count * VARIANTS;
  // Variants in height order, tallest first (heights are global, so this is once per era).
  const heights = new Float32Array(all);
  const order: number[] = [];
  layer.species.forEach((each, s) => {
    for (let v = 0; v < VARIANTS; v++) {
      heights[s * VARIANTS + v] = each.height * Math.pow(2, HEIGHT_SPAN * layer.traits[s][v * TRAIT_COUNT + HEIGHT]);
      order.push(s * VARIANTS + v);
    }
  });
  order.sort((a, b) => heights[b] - heights[a]);
  // The traits' fixed shifts per variant.
  const water = new Float32Array(all), warm = new Float32Array(all), shade = new Float32Array(all);
  for (let k = 0; k < all; k++) {
    const t = layer.traits[Math.floor(k / VARIANTS)];
    const o = (k % VARIANTS) * TRAIT_COUNT;
    water[k] = WATER_NEED.height * t[o + HEIGHT] + WATER_NEED.leafSize * t[o + LEAF_SIZE] + WATER_NEED.leafCount * t[o + LEAF_COUNT] + WATER_NEED.limbs * t[o + LIMBS];
    warm[k] = WARMTH_NEED.leafSize * t[o + LEAF_SIZE] + WARMTH_NEED.crownWidth * t[o + WIDTH];
    shade[k] = SHADE_GAIN.leafSize * t[o + LEAF_SIZE] + SHADE_GAIN.leafCount * t[o + LEAF_COUNT] + SHADE_GAIN.limbs * t[o + LIMBS];
  }
  // Each variant's mean cover over the land, for seed rain and the parent pick.
  const mean = new Float32Array(all);
  let landCells = 0;
  for (let c = 0; c < cells; c++) {
    if (!inputs.land[c]) continue;
    landCells++;
    for (let s = 0; s < count; s++) for (let v = 0; v < VARIANTS; v++) mean[s * VARIANTS + v] += layer.shares[s][c * VARIANTS + v];
  }
  for (let k = 0; k < all; k++) mean[k] /= Math.max(1, landCells);

  const cover = new Float32Array(cells);
  const weight = new Float32Array(all);
  for (let c = 0; c < cells; c++) {
    if (!inputs.land[c]) continue;
    let crowd = 0;
    for (let s = 0; s < count; s++) for (let v = 0; v < VARIANTS; v++) crowd += layer.shares[s][c * VARIANTS + v] / count;
    crowd = Math.min(1, crowd);
    const sunHere = inputs.sun[c] * (shadeFromAbove ? 1 - TREE_SHADE_ON_SHRUBS * shadeFromAbove[c] : 1);
    const coldness = 1 - inputs.warmth[c];
    let above = 0; // cover of taller variants so far, down the height order
    for (const k of order) {
      const s = Math.floor(k / VARIANTS), v = k % VARIANTS;
      const t = layer.traits[s];
      const o = v * TRAIT_COUNT;
      const light = sunHere * (1 - SHADE_STRENGTH * Math.min(1, above));
      above += layer.shares[s][c * VARIANTS + v] / count;
      let viability = Math.min(hat(inputs.warmth[c], ranges.temperature, warm[k]), hat(inputs.moisture[c], ranges.moisture, water[k]), hat(light, ranges.sun, -shade[k]));
      // Wide and irregular crowns win in the open, narrow ones with a high base in a crowd.
      viability += CROWN_EFFECT * ((t[o + WIDTH] + t[o + GNARL]) * (1 - 2 * crowd) + t[o + BASE] * (2 * crowd - 1));
      viability += COLD_DROOP * t[o + BEND] * (1 - 2 * coldness);
      const strongLightCold = Math.max(0, light - 0.6) * coldness * 2.5;
      const shaded = Math.max(0, 0.45 - light) * 2.2;
      viability += COLOR_EFFECT * t[o + HUE] * (strongLightCold - shaded);
      weight[k] = (layer.shares[s][c * VARIANTS + v] + SEED_RAIN * mean[k]) * Math.max(0, Math.min(1, viability));
    }
    for (let s = 0; s < count; s++) {
      let sum = 0;
      for (let v = 0; v < VARIANTS; v++) sum += weight[s * VARIANTS + v];
      const total = Math.min(1, sum * FECUNDITY); // self-thinning: never more than the cell holds
      for (let v = 0; v < VARIANTS; v++) layer.shares[s][c * VARIANTS + v] = sum > 0 ? (total * weight[s * VARIANTS + v]) / sum : 0;
      cover[c] += total / count;
    }
  }
  // The weakest variant of each species becomes a mutant of a parent picked by cover (Sims); it enters small where its
  // parent grows (JeDi-DGVM), taken from the parent.
  layer.species.forEach((each, s) => {
    let weakest = -1, sum = 0;
    for (let v = 0; v < VARIANTS; v++) {
      sum += mean[s * VARIANTS + v];
      if (layer.era - layer.born[s][v] < GRACE_ERAS) continue; // still growing in
      if (weakest < 0 || mean[s * VARIANTS + v] < mean[s * VARIANTS + weakest]) weakest = v;
    }
    if (weakest < 0) return;
    let roll = layer.random() * sum, parent = 0;
    for (let v = 0; v < VARIANTS; v++) {
      roll -= mean[s * VARIANTS + v];
      if (roll <= 0) { parent = v; break; }
    }
    if (parent === weakest || sum <= 0) return;
    mutant(layer.traits[s], parent * TRAIT_COUNT, layer.traits[s], weakest * TRAIT_COUNT, each, rate, layer.random);
    layer.born[s][weakest] = layer.era;
    for (let c = 0; c < cells; c++) {
      const from = layer.shares[s][c * VARIANTS + parent] * ENTRY_SHARE;
      layer.shares[s][c * VARIANTS + weakest] = from;
      layer.shares[s][c * VARIANTS + parent] -= from;
    }
  });
  return cover;
}

// The whole history over the bar, trees first (their cover shades shrubs), stored at each key moment.
export function runEvolution(job: EvolutionJob, onProgress: (share: number, era: number, eras: number) => void): SpeciesMoments[] {
  const cells = EVO_GRID * EVO_GRID;
  const result: SpeciesMoments[] = [];
  const treeCovers: { eraYears: number; covers: Float32Array[] } = { eraYears: 1, covers: [] };
  const layers: [EvolvingSpecies[], Ranges, boolean][] = [[job.species.filter((each) => !each.shrub), TREE_RANGES, false], [job.species.filter((each) => each.shrub), SHRUB_RANGES, true]];
  let done = 0;
  const totalEras = layers.reduce((sum, [list, , shrub]) => sum + (list.length ? erasFor(job.years, shrub) : 0), 0);
  for (const [list, ranges, shrub] of layers) {
    if (list.length === 0) continue;
    const eras = erasFor(job.years, shrub);
    const eraYears = job.years / eras;
    const layer = newLayer(list, job.inputs, job.mutationRate, (list.reduce((hash, each) => Math.imul(hash ^ each.seed, 16777619), 2166136261) ^ (shrub ? 977 : 13)) >>> 0);
    const stored = list.map((each) => ({ id: each.id, traits: new Float32Array((job.moments + 1) * VARIANTS * TRAIT_COUNT), shares: new Float32Array((job.moments + 1) * cells * VARIANTS) }));
    const store = (moment: number) => layer.species.forEach((_, s) => {
      stored[s].traits.set(layer.traits[s], moment * VARIANTS * TRAIT_COUNT);
      stored[s].shares.set(layer.shares[s], moment * cells * VARIANTS);
    });
    store(0);
    let moment = 1;
    if (!shrub) treeCovers.eraYears = eraYears;
    for (let era = 1; era <= eras; era++) {
      const shadeFromAbove = shrub ? treeCovers.covers[Math.min(treeCovers.covers.length - 1, Math.floor((era * eraYears) / treeCovers.eraYears))] ?? null : null;
      const cover = stepEra(layer, job.inputs, ranges, shadeFromAbove, job.mutationRate);
      if (!shrub) treeCovers.covers.push(cover);
      while (moment <= job.moments && era >= Math.round((moment * eras) / job.moments)) store(moment++);
      done++;
      if (done % 25 === 0) onProgress(done / Math.max(1, totalEras), done, totalEras);
    }
    while (moment <= job.moments) store(moment++);
    result.push(...stored);
  }
  return result;
}

// Eras in a run: one a generation's life, at most MAX_ERAS.
export const erasFor = (years: number, shrub: boolean) => Math.max(1, Math.min(MAX_ERAS, Math.round(years / (shrub ? SHRUB_LIFESPAN_YEARS : LIFESPAN_YEARS))));
