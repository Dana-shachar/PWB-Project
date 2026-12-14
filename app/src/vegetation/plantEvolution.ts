import * as THREE from 'three';
import { seededRandom } from '../biome/seededRandom';

// Life on the World Clock ([S103]): each placed plant is a spot that generations take turns at (Cordonnier 2017's yearly
// birth, growth and death); forms adapt by competition (treeEvolution.ts). Every pace is in years, never a share of the
// Trees bar. Inferred, TUNABLE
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

// One generation at a spot: its birth, life and look.
export interface Generation {
  index: number; // 0 the first to sprout at the spot
  born: number; // years since the Trees track's start
  lifespan: number;
  variantRoll: number; // 0 to 1, which of its age's individuals
  turn: number;
  sizeRoll: number; // 0 to 1, its size within ± the size spread
  formRoll: number; // 0 to 1, which of its cell's evolved variants it is (treeEvolutionRunner.ts variantAt)
}

// A spot's generation at a year, or null before its first or between two (dead, not yet regrown). Each spot repeats at
// one period, so any year maps to its generation in one step, however long the track.
export function generationAt(spot: Spot, year: number): Generation | null {
  if (year < spot.firstGeneration) return null;
  const index = Math.floor((year - spot.firstGeneration) / spot.period);
  const random = seededRandom((spot.seed ^ Math.imul(index + 1, 0x9e3779b1)) >>> 0);
  const born = spot.firstGeneration + index * spot.period;
  if (year >= born + spot.lifespan) return null;
  return { index, born, lifespan: spot.lifespan, variantRoll: random(), turn: random() * Math.PI * 2, sizeRoll: random(), formRoll: random() };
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

// Evolved forms are shown at key moments along the Trees bar, as Houdini shows a simulation's nearest stored step and
// erosion its saved checkpoints: a plant takes the forms of the last key moment before its birth (Dana, 2026-12-11).
export const KEY_MOMENTS = 5; // TUNABLE
// The key moment a plant born at a year belongs to, 0 (the design) to KEY_MOMENTS.
export const keyMomentOf = (born: number, barYears: number) => Math.min(KEY_MOMENTS, Math.max(0, Math.floor((born * KEY_MOMENTS) / Math.max(1, barYears))));
