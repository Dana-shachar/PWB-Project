import type { ResponseRange } from '../biome/plantTypes';

// Trees and shrubs on the chunk (vegetation/treeScatter.ts): one layer each, placed from the life grid's inputs by
// Cordonnier's viability, in height layers as Horizon Zero Dawn places vegetation (trees first, shrubs around them).

export interface PlantLayerSettings {
  enabled: boolean;
  density: number; // share of full cover where the layer thrives, 0 to 1
}

// Grass blades near the camera (vegetation/grassField.ts). Every field is a shader setting: a change reruns nothing.
export interface GrassSettings {
  enabled: boolean;
  density: number; // share of full cover where grass thrives, 0 to 1
  height: number; // meters, a blade's mean height
  edgeFade: number; // the grass map range grass thins over where it stops (count, height and ground color together)
  hueTurn: number; // degrees, turned from the plants' average canopy hue (grassColors.ts plantsHue)
  tipTurn: number; // degrees, the blade tips' hue turned from the base
  weedHueTurn: number; // degrees, the weeds' hue turned from the grass's
  hueSpread: number; // degrees, the second hue grass varies toward across the field
  saturation: number; // colorfulness against the land's own: 1 the land's, 0 gray
  brightness: number; // lightness against the land's, for grass, weeds and the grass color on the ground
}

export interface VegetationSettings {
  trees: PlantLayerSettings;
  shrubs: PlantLayerSettings;
  grass: GrassSettings;
  treeLine: number; // share of the chunk's own height range where plants start thinning out toward the peaks
  shoreGap: number; // share of the chunk's relief above the water line where plants reach full density
  treesStart: number; // world year trees and shrubs start on the World Clock
  treesYears: number; // years their track runs: forests spread over it
}

export const DEFAULT_VEGETATION_SETTINGS: VegetationSettings = {
  // How far each shows is one rule for every scattered object: size on screen, within the shared draw distance (propSettings.ts).
  trees: { enabled: true, density: 0.6 },
  shrubs: { enabled: true, density: 0.5 },
  grass: { enabled: true, density: 1, height: 0.3, edgeFade: 0.08, hueTurn: 0, tipTurn: 25, weedHueTurn: 60, hueSpread: 25, saturation: 1, brightness: 1 }, // TUNABLE
  treeLine: 0.85,
  shoreGap: 0.006,
  treesStart: 20, // TUNABLE
  treesYears: 5_000_000, // millions of years, so evolution shows (BIOME-PLAN stage 6). TUNABLE
};

// Where plants thin out, relative to each chunk's own heights (Gaea's Height selector with Falloff; Unreal PCG's height
// remapped from the lowest to the highest point): toward peaks and at shores they dilute instead of stopping. TUNABLE
export const PEAK_FADE_WIDTH = 0.12; // above Tree line, plants thin to none over this share of the height range
export const SHORE_FADE_START = 0.3; // plants begin at this share of the Shore gap and are full at the gap
export const CLIMATE_FLOOR = 0.15; // the sparsest a hostile climate makes plants: climate thins, never empties. Inferred

// The share of plants kept at a spot: heightShare 0 the chunk's lowest ground, 1 its highest; aboveWater the height
// over the nearest water as a share of the relief (lifeInputs.frag.glsl's aboveWater). Mirrored in chunk.frag.glsl.
export function zoneShare(heightShare: number, aboveWater: number, settings: VegetationSettings): number {
  const smooth = (edge0: number, edge1: number, value: number) => {
    const share = Math.min(1, Math.max(0, (value - edge0) / Math.max(edge1 - edge0, 1e-6)));
    return share * share * (3 - 2 * share);
  };
  const peak = 1 - smooth(settings.treeLine, settings.treeLine + PEAK_FADE_WIDTH, heightShare);
  const shore = aboveWater < 0 ? 0 : smooth(settings.shoreGap * SHORE_FADE_START, settings.shoreGap, aboveWater);
  return peak * shore;
}

// A layer's vigor from its climate fit (0 to 1): the floor where the climate is hostile, full where it is ideal.
export function woodyVigor(fit: number): number {
  return CLIMATE_FLOOR + (1 - CLIMATE_FLOOR) * Math.max(0, fit);
}
// The Trees bar's old default (before evolution ran over millions of years): saves still at it move to the new one.
const OLD_TREES_YEARS = 1000;
// Saves from before the shared draw distance kept one per layer: dropped, as rocks, trees and shrubs share one now.
export function migrateVegetation(saved: Partial<VegetationSettings> | undefined): VegetationSettings {
  const layer = (key: 'trees' | 'shrubs') => {
    const { drawDistance: _dropped, ...rest } = { ...DEFAULT_VEGETATION_SETTINGS[key], ...saved?.[key] } as PlantLayerSettings & { drawDistance?: number };
    return rest;
  };
  return { trees: layer('trees'), shrubs: layer('shrubs'), grass: { ...DEFAULT_VEGETATION_SETTINGS.grass, ...saved?.grass }, treeLine: saved?.treeLine ?? DEFAULT_VEGETATION_SETTINGS.treeLine, shoreGap: saved?.shoreGap ?? DEFAULT_VEGETATION_SETTINGS.shoreGap, treesStart: saved?.treesStart ?? DEFAULT_VEGETATION_SETTINGS.treesStart, treesYears: saved?.treesYears === undefined || saved.treesYears === OLD_TREES_YEARS ? DEFAULT_VEGETATION_SETTINGS.treesYears : saved.treesYears };
}

// Where each layer can live (Cordonnier's hat per input, the worst wins): temperature as a share of the chunk's own
// range (0 its coldest ground, 1 its warmest), so any planet has a tree line instead of an Earth limit (Dana,
// 2026-11-18); moisture 0 dry to 1.5 under water; sun 0 to 1. Woody plants drown under water and thin toward the cold;
// shrubs take drier and colder ground. Inferred, TUNABLE.
export interface WoodyRanges {
  temperature: ResponseRange;
  moisture: ResponseRange;
  sun: ResponseRange;
}
export const TREE_RANGES: WoodyRanges = {
  temperature: { min: 0.15, idealMin: 0.4, idealMax: 1, max: 1.01 },
  moisture: { min: 0.2, idealMin: 0.4, idealMax: 1.05, max: 1.3 },
  sun: { min: 0.1, idealMin: 0.35, idealMax: 1, max: 1.01 },
};
export const SHRUB_RANGES: WoodyRanges = {
  temperature: { min: 0.05, idealMin: 0.25, idealMax: 1, max: 1.01 },
  moisture: { min: 0.1, idealMin: 0.25, idealMax: 1.05, max: 1.3 },
  sun: { min: 0.05, idealMin: 0.25, idealMax: 1, max: 1.01 },
};
// Grass is the most tolerant layer, filling ground the woody plants leave (the trees' shade thins it, treeScatter.ts).
export const GRASS_RANGES: WoodyRanges = {
  temperature: { min: -0.01, idealMin: 0.1, idealMax: 1, max: 1.01 },
  moisture: { min: 0.0, idealMin: 0.1, idealMax: 1.1, max: 1.3 },
  sun: { min: 0.0, idealMin: 0.15, idealMax: 1, max: 1.01 },
};
