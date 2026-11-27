import { useEffect, useState } from 'react';
import { NEAR_METERS, plantStats } from './plantStats';

const REFRESH_MS = 500;

// The Debug view's Plant density readout: what grows around the eye, why spots stayed empty, and the scatter's state.
export function PlantsReadout() {
  const [stats, setStats] = useState(() => ({ ...plantStats }));
  useEffect(() => {
    const intervalId = setInterval(() => setStats({ ...plantStats }), REFRESH_MS);
    return () => clearInterval(intervalId);
  }, []);
  const row = (label: string, value: string, strong = false) => (
    <div key={label} className={'timing-row' + (strong ? ' timing-row--total' : '')}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
  const count = (value: number) => value.toLocaleString();
  return (
    <div className="timing-readout" role="status" aria-label="Plants around you">
      {row(`Within ${NEAR_METERS} m`, `${count(stats.nearTrees)} trees, ${count(stats.nearShrubs)} shrubs`, true)}
      {row('Skipped: too steep (trees)', count(stats.nearSkips.steep))}
      {row('Skipped: under water', count(stats.nearSkips.water))}
      {row('Thinned: peak or shore', count(stats.nearSkips.zone))}
      {row('Skipped: next to a trunk', count(stats.nearSkips.trunk))}
      {row('Placed', `${count(stats.placed)} / ${count(stats.cap)}`, true)}
      {row('Tiles in reach', count(stats.tilesInReach))}
      {row('Tiles filled', count(stats.tilesFilled))}
      {row('Tiles empty', count(stats.tilesEmpty))}
      {row('Tiles waiting for ground', count(stats.tilesWaitingForGround))}
      {row('Tiles skipped by the cap', count(stats.tilesSkippedByCap))}
      {row('Drawn close / middle / picture', `${stats.drawn[0]} / ${stats.drawn[1]} / ${stats.drawn[3]}`, true)}
      {row('Triangles', `${Math.round(stats.triangles / 1000)}k`)}
      {row('Species built', `${stats.speciesReady} / ${stats.speciesTotal}`)}
      {row('Frame', `${stats.frameMs.toFixed(1)} ms`, true)}
      {row('Tree update', `${stats.updateMs.toFixed(2)} ms`)}
    </div>
  );
}
