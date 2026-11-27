import { useEffect, useState } from 'react';
import { frameProfiler } from './frameProfiler';
import { plantStats } from '../vegetation/plantStats';

const REFRESH_MS = 500;

// The Debug view's Timing readout: what each part costs per frame (scene/frameProfiler.ts), and the plants on screen.
export function TimingReadout() {
  const read = () => ({
    frame: frameProfiler.frameMs,
    script: frameProfiler.scriptMs,
    prep: frameProfiler.prepMs,
    outside: frameProfiler.outsideMs,
    parts: [...frameProfiler.costs].sort((a, b) => b[1] - a[1]),
    drawn: [...plantStats.drawn],
    triangles: plantStats.triangles,
  });
  const [snapshot, setSnapshot] = useState(read);
  useEffect(() => {
    const intervalId = setInterval(() => setSnapshot(read()), REFRESH_MS);
    return () => clearInterval(intervalId);
  }, []);
  const row = (label: string, value: string, strong = false) => (
    <div key={label} className={'timing-row' + (strong ? ' timing-row--total' : '')}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
  const ms = (value: number) => `${value.toFixed(1)} ms`;
  const drawTotal = snapshot.parts.reduce((sum, [, value]) => sum + value, 0);
  return (
    <div className="timing-readout" role="status" aria-label="Cost per part">
      {row('Frame (slowed by measuring)', ms(snapshot.frame), true)}
      {snapshot.parts.length === 0 && <div className="timing-row">Measuring…</div>}
      {snapshot.parts.map(([label, value]) => row(label, ms(value)))}
      {row('All drawing', ms(drawTotal), true)}
      {row('Scripts (updates, placement)', ms(snapshot.script))}
      {row('Scene prep (culling, sorting, uploads)', ms(snapshot.prep))}
      {row('Outside our frame (browser, cleanup, workers)', ms(snapshot.outside))}
      {row('Plants close / middle / picture', `${snapshot.drawn[0]} / ${snapshot.drawn[1]} / ${snapshot.drawn[3]}`, true)}
      {row('Triangles', `${Math.round(snapshot.triangles / 1000)}k`)}
    </div>
  );
}
