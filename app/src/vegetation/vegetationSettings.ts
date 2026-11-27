import type { ResponseRange } from '../biome/plantTypes';

// Trees and shrubs on the chunk (vegetation/treeScatter.ts): one layer each, placed from the life grid's inputs by
// Cordonnier's viability, in height layers as Horizon Zero Dawn places vegetation (trees first, shrubs around them).

export interface PlantLayerSettings {
  enabled: boolean;
  density: number; // share of full cover where the layer thrives, 0 to 1
  drawDistance: number; // km from the camera the layer is drawn to
}

export interface VegetationSettings {
  trees: PlantLayerSettings;
  shrubs: PlantLayerSettings;
  treeLine: number; // share of the chunk's own height range where plants start thinning out toward the peaks
  shoreGap: number; // share of the chunk's relief above the water line where plants reach full density
}

export const DEFAULT_VEGETATION_SETTINGS: VegetationSettings = {
  // Shrubs end sooner, as engines cut small foliage; both go on as pictures (2 triangles) past their meshes. TUNABLE
  trees: { enabled: true, density: 0.6, drawDistance: 2 },
  shrubs: { enabled: true, density: 0.5, drawDistance: 0.6 },
  treeLine: 0.85,
  shoreGap: 0.006,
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
export const DRAW_DISTANCE_RANGE: [number, number] = [0.05, 5]; // km, the sliders' range
const OLD_TREE_DEFAULT = 0.6; // the trees' default before impostors, raised with them
const OLD_SHRUB_DEFAULT = 0.25; // the shrubs' default before their pictures, raised with them

// Saves from the first build kept 6 and 3 km, which drew thousands of plants too small to see: they take the defaults.
export function migrateVegetation(saved: Partial<VegetationSettings> | undefined): VegetationSettings {
  const layer = (key: 'trees' | 'shrubs') => {
    const merged = { ...DEFAULT_VEGETATION_SETTINGS[key], ...saved?.[key] };
    const stale = merged.drawDistance > DRAW_DISTANCE_RANGE[1] || (key === 'trees' && merged.drawDistance === OLD_TREE_DEFAULT) || (key === 'shrubs' && merged.drawDistance === OLD_SHRUB_DEFAULT);
    return stale ? { ...merged, drawDistance: DEFAULT_VEGETATION_SETTINGS[key].drawDistance } : merged;
  };
  return { trees: layer('trees'), shrubs: layer('shrubs'), treeLine: saved?.treeLine ?? DEFAULT_VEGETATION_SETTINGS.treeLine, shoreGap: saved?.shoreGap ?? DEFAULT_VEGETATION_SETTINGS.shoreGap };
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
