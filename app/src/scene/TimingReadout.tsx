import { useEffect, useState } from 'react';
import { frameProfiler } from './frameProfiler';
import { plantStats } from '../vegetation/plantStats';

const REFRESH_MS = 500;

// The Debug view's Timing readout: the GPU's cost per frame and each part's share (scene/frameProfiler.ts), the CPU's,
// and the plants on screen.
export function TimingReadout() {
  const read = () => ({
    frame: frameProfiler.frameMs,
    script: frameProfiler.scriptMs,
    drawCalls: frameProfiler.drawCallsMs,
    outside: frameProfiler.outsideMs,
    gpu: frameProfiler.gpuMs,
    parts: [...frameProfiler.partGpuMs].sort((a, b) => b[1] - a[1]),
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
  const partsTotal = snapshot.parts.reduce((sum, [, value]) => sum + value, 0);
  const fps = snapshot.frame > 0 ? Math.round(1000 / snapshot.frame) : 0;
  return (
    <div className="timing-readout" role="status" aria-label="Cost per part">
      {row('Frame', `${ms(snapshot.frame)} (${fps} fps)`, true)}
      {row('GPU per frame', ms(snapshot.gpu), true)}
      {snapshot.parts.length === 0 && <div className="timing-row">Measuring each part (drawn flat in turn)…</div>}
      {snapshot.parts.map(([label, value]) => row(`  ${label}`, ms(value)))}
      {snapshot.parts.length > 0 && row('  rest (shapes, color grade, clears)', ms(Math.max(0, snapshot.gpu - partsTotal)))}
      {row('CPU: scripts (updates, placement)', ms(snapshot.script), true)}
      {row('CPU: issuing draws', ms(snapshot.drawCalls))}
      {row('Outside our frame (browser, waiting on the GPU)', ms(snapshot.outside))}
      {row('Plants close / middle / picture', `${snapshot.drawn[0]} / ${snapshot.drawn[1]} / ${snapshot.drawn[3]}`, true)}
      {row('Triangles', `${Math.round(snapshot.triangles / 1000)}k`)}
    </div>
  );
}
