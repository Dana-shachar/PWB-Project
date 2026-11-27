// Live numbers for the Debug view's Plant density readout (vegetation/PlantsReadout.tsx), written by the tree scatter
// twice a second, so an empty area always shows its reason on screen.
export interface Skips {
  steep: number; // spots on ground steeper than trees take
  water: number; // spots under the sea
  zone: number; // spots thinned out toward peaks or at shores
  trunk: number; // shrub spots inside a tree's trunk clearance
}

export const plantStats = {
  frameMs: 0,
  updateMs: 0,
  nearTrees: 0, // placed within NEAR_METERS of the eye
  nearShrubs: 0,
  nearSkips: { steep: 0, water: 0, zone: 0, trunk: 0 } as Skips,
  placed: 0,
  cap: 0,
  tilesInReach: 0,
  tilesFilled: 0,
  tilesWaitingForGround: 0,
  tilesSkippedByCap: 0,
  tilesEmpty: 0,
  drawn: [0, 0, 0, 0], // close / middle / far mesh / picture
  triangles: 0,
  speciesReady: 0,
  speciesTotal: 0,
};

export const NEAR_METERS = 250;
