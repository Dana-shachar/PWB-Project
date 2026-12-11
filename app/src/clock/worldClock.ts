import { useState } from 'react';

// One world year for every living system, each on its own track (Houdini's DOP networks: one global time, each
// simulation offset from it). Erosion is not on it: it builds the terrain life starts from, as in Gaea and World Machine.
export interface ClockTrack {
  id: string;
  label: string;
  start: number; // the world year the system starts at
  length: number; // years it runs
  minLength: number;
  maxLength: number;
  setLength: (years: number) => void;
  cachedRanges: { from: number; to: number }[]; // world years held ready to show, drawn as bands
  stale: boolean; // held results are out of date: a setting changed
  progress: TrackProgress | null; // a run in progress, drawn as it renders, as After Effects and Blender fill their timelines
  marks?: number[]; // world years marked on the bar, as Sequencer's marked frames: the Trees bar's eras (generations)
  about: string; // what changes over time, the name's tooltip
  offNote?: string; // set while its section is off: the track greys out (Unreal's muted track) and says how to turn it on
}

export interface TrackProgress {
  toYear: number; // the year the run is heading for
  share: number; // 0 to 1 done
  secondsLeft: number | null;
  label: string; // what is happening, for the bottom row
}

// The playhead starts at the end, where a full run leaves the world; null keeps it there as tracks grow.
export function useWorldClock() {
  const [year, setYear] = useState<number | null>(null);
  // While playing, the year systems that don't play (the biome, erosion) stay at; null when paused.
  const [heldYear, setHeldYear] = useState<number | null>(null);
  // The timeline under every section starts minimized (year, Play, expand), so it never covers the view.
  const [expanded, setExpanded] = useState(false);
  return { year, setYear, heldYear, setHeldYear, playing: heldYear !== null, expanded, setExpanded };
}

export const trackEnd = (track: ClockTrack) => track.start + track.length;
// The tracks that set the timeline's span: those switched on, or all of them when every one is off.
export const spanTracks = (tracks: ClockTrack[]) => (tracks.some((track) => !track.offNote) ? tracks.filter((track) => !track.offNote) : tracks);
