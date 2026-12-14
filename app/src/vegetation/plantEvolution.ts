import * as THREE from 'three';
import { seededRandom } from '../biome/plantTypes';
import { SHAPE_GENE_RANGES, keepLeavesReadable, type NumericShapeGene, type TreeGenes, type TreeSpecies } from '../trees/treeGenes';

// Life on the World Clock ([S103]): each placed plant is a spot that generations take turns at (Cordonnier 2017's yearly
// birth, growth and death), and each species' genes drift era by era (Sims 1991). Every pace is in years, never a share
// of the Trees bar. Inferred, TUNABLE
export const SPREAD_YEARS = 300; // the first generations sprout over this, stand hearts first, clearings last
export const SPREAD_JITTER_YEARS = 60; // scatter around that front, so it isn't a sharp line
export const LIFESPAN_YEARS = 300; // a tree generation's life, ± LIFESPAN_SPREAD per spot
export const SHRUB_LIFESPAN_YEARS = 60; // shrubs live shorter and turn over faster
export const LIFESPAN_SPREAD = 0.3;
export const REGROW_GAP_YEARS = 50; // a dead plant's spot stays empty up to this long before the next generation sprouts
const MATURE_SHARE = 0.3; // the share of its life a plant grows over, from sprout to adult
const OLD_SHARE = 0.3; // the share of its life it ages over, from adult to old, before it dies
const DYING_SHARE = 0.1; // the last share of its life: it shrinks and dissolves away, so it never vanishes at once
export const DYING_SIZE = 0.6; // the size it shrinks to as it goes
export const OLD_AGE = 2; // the old build (trees/treeGenes.ts oldGenes); ages past 1 head toward it

// A spot's own life numbers, drawn once when it is placed.
export interface Spot {
  seed: number;
  firstGeneration: number; // years since the Trees track's start when generation 0 sprouts
  lifespan: number;
  period: number; // a life plus the empty gap before the next generation
  shrub: boolean;
}

// One generation at a spot: its birth, life, look and the era of genes it was born with.
export interface Generation {
  index: number; // 0 the first to sprout at the spot
  born: number; // years since the Trees track's start
  lifespan: number;
  era: number; // its species' genes at its birth (evolvedGenes)
  variantRoll: number; // 0 to 1, which of its age's individuals
  turn: number;
  sizeRoll: number; // 0 to 1, its size within ± the size spread
}

// A spot's generation at a year, or null before its first or between two (dead, not yet regrown). Each spot repeats at
// one period, so any year maps to its generation in one step, however long the track.
export function generationAt(spot: Spot, year: number): Generation | null {
  if (year < spot.firstGeneration) return null;
  const index = Math.floor((year - spot.firstGeneration) / spot.period);
  const random = seededRandom((spot.seed ^ Math.imul(index + 1, 0x9e3779b1)) >>> 0);
  const born = spot.firstGeneration + index * spot.period;
  if (year >= born + spot.lifespan) return null;
  return { index, born, lifespan: spot.lifespan, era: eraOf(born, spot.shrub), variantRoll: random(), turn: random() * Math.PI * 2, sizeRoll: random() };
}

// A generation's age at a year: 0 (sprout) to 1 (adult) over MATURE_SHARE of its life, then 1 to OLD_AGE over the
// OLD_SHARE before its dying stage.
export function ageOf(generation: Generation, year: number): number {
  const life = (year - generation.born) / generation.lifespan;
  const oldFrom = 1 - DYING_SHARE - OLD_SHARE;
  if (life < MATURE_SHARE) return life / MATURE_SHARE;
  if (life < oldFrom) return 1;
  return 1 + Math.min(1, (life - oldFrom) / OLD_SHARE) * (OLD_AGE - 1);
}

// How far through its dying stage a generation is, 0 (not dying) to 1 (gone).
export function dyingOf(generation: Generation, year: number): number {
  const life = (year - generation.born) / generation.lifespan;
  return THREE.MathUtils.clamp((life - (1 - DYING_SHARE)) / DYING_SHARE, 0, 1);
}

// Eras: a species' genes mutate once per era, an era being one of its lifespans, so forms change as fast as the forest
// turns over. Generations born in an era carry its genes.
export const eraYears = (shrub: boolean) => (shrub ? SHRUB_LIFESPAN_YEARS : LIFESPAN_YEARS);
export const eraOf = (born: number, shrub: boolean) => Math.max(0, Math.floor(born / eraYears(shrub)));
// Evolved forms are shown at key moments along the Trees bar, as Houdini shows a simulation's nearest stored step and
// erosion its saved checkpoints: a plant carries the genes of the last key moment before its birth (Dana, 2026-12-11).
export const KEY_MOMENTS = 5; // TUNABLE
// The key moment a plant born at a year belongs to, 0 (the design) to KEY_MOMENTS.
export const keyMomentOf = (born: number, barYears: number) => Math.min(KEY_MOMENTS, Math.max(0, Math.floor((born * KEY_MOMENTS) / Math.max(1, barYears))));
// A species' era at a key moment.
export const keyEra = (moment: number, shrub: boolean, barYears: number) => eraOf((moment * barYears) / KEY_MOMENTS, shrub);

// Each era's genes come from the last era's by creep mutation (small steps relative to a gene's own value, as genetic
// algorithms' creep operator) and are pulled back toward the species as Dana designed it, as the Ornstein-Uhlenbeck model
// of trait evolution pulls a trait toward its optimum (Hansen 1997): a lineage wanders around its design, never into a
// stretched, broken form. Mutation rate is each gene's chance to step per era (Sims's m). Inferred, TUNABLE
type GeneKind = 'size' | 'count' | 'angle' | 'unit';
const SHAPE_STEPS: [NumericShapeGene, GeneKind][] = [['height', 'size'], ['trunkRadius', 'size'], ['limbLength', 'size'], ['limbs', 'count'], ['twigs', 'count'], ['limbAngle', 'angle'], ['gnarliness', 'unit'], ['bend', 'unit'], ['baseSwell', 'unit']];
const LEAF_STEPS: [NumericShapeGene, GeneKind][] = [['leafSize', 'size'], ['leafCount', 'count'], ['leafAngle', 'angle'], ['droop', 'unit']];
const STEP = { size: 0.15, count: 1.2, angle: 6, unit: 0.08, hue: 12 }; // one standard deviation per step
const PULL = 0.25; // the share of the way back toward the design, every era
const ENVELOPE = { sizeMin: 0.6, sizeMax: 1.6, count: 0.5, angle: 20, unit: 0.3, hue: 60 }; // the farthest from the design
const COLOR_STEPS = ['hueTurn', 'tipTurn'] as const;

function gaussian(random: () => number): number {
  return Math.sqrt(-2 * Math.log(Math.max(random(), 1e-9))) * Math.cos(2 * Math.PI * random()); // Box-Muller
}

function stepGene(value: number, design: number, kind: GeneKind, key: NumericShapeGene, random: () => number, mutates: boolean): number {
  const [min, max] = SHAPE_GENE_RANGES[key];
  let next = value;
  if (mutates) {
    if (kind === 'size') next *= Math.exp(gaussian(random) * STEP.size);
    else if (kind === 'count') next += Math.sign(gaussian(random)) * Math.max(1, Math.round(Math.abs(gaussian(random)) * STEP.count));
    else next += gaussian(random) * (kind === 'angle' ? STEP.angle : STEP.unit);
  }
  next += PULL * (design - next);
  const [low, high] =
    kind === 'size' ? [design * ENVELOPE.sizeMin, design * ENVELOPE.sizeMax]
    : kind === 'count' ? [Math.floor(design * (1 - ENVELOPE.count)), Math.ceil(design * (1 + ENVELOPE.count))]
    : kind === 'angle' ? [design - ENVELOPE.angle, design + ENVELOPE.angle]
    : [design - ENVELOPE.unit, design + ENVELOPE.unit];
  next = THREE.MathUtils.clamp(next, Math.max(min, low), Math.min(max, high));
  return kind === 'count' ? Math.max(key === 'twigs' ? 0 : 1, Math.round(next)) : next;
}

function mutateEra(genes: TreeGenes, species: TreeSpecies, mutationRate: number, era: number): TreeGenes {
  const random = seededRandom((speciesHash(species.id) ^ Math.imul(era, 0x85ebca6b)) >>> 0);
  const design = species.genes;
  const next = { ...genes, seed: Math.floor(random() * 1e9) };
  const groups: [boolean, [NumericShapeGene, GeneKind][]][] = [[species.locks.shape, SHAPE_STEPS], [species.locks.leaves, LEAF_STEPS]];
  for (const [locked, steps] of groups) {
    if (locked) continue;
    const forced = Math.floor(random() * steps.length); // at least one gene of each watched group steps, so every era shows
    steps.forEach(([key, kind], index) => {
      const designValue = design[key] ?? genes[key];
      next[key] = stepGene(genes[key], designValue, kind, key, random, index === forced || random() < mutationRate);
    });
  }
  if (!species.locks.color) {
    const forced = Math.floor(random() * COLOR_STEPS.length);
    COLOR_STEPS.forEach((key, index) => {
      const designValue = design[key] ?? 0;
      let value = genes[key] ?? 0;
      if (index === forced || random() < mutationRate) value += gaussian(random) * STEP.hue;
      value += PULL * (designValue - value);
      next[key] = Math.round(THREE.MathUtils.clamp(value, designValue - ENVELOPE.hue, designValue + ENVELOPE.hue));
    });
  }
  return keepLeavesReadable(next);
}

function speciesHash(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
  return hash >>> 0;
}

// Each species' chain of era genes, worked out on demand and kept until the species, its locks or the Mutation rate change.
const chains = new Map<string, { key: string; eras: TreeGenes[] }>();
export function evolvedGenes(species: TreeSpecies, era: number, mutationRate: number): TreeGenes {
  const key = JSON.stringify([species.genes, species.locks, mutationRate]);
  let chain = chains.get(species.id);
  if (!chain || chain.key !== key) {
    chain = { key, eras: [species.genes] };
    chains.set(species.id, chain);
  }
  while (chain.eras.length <= era) chain.eras.push(mutateEra(chain.eras[chain.eras.length - 1], species, mutationRate, chain.eras.length));
  return chain.eras[era];
}

// What era chain a species' builds come from: a change means its era builds are out of date.
export const chainKey = (species: TreeSpecies, mutationRate: number) => JSON.stringify([species.genes, species.locks, mutationRate]);
