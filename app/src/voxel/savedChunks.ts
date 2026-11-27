import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { CubeFace } from '../planet/cubeFace';
import { patchAtDepth, type TerrainPatch } from '../planet/patch';
import { CHUNK_FACE, CHUNK_TARGET, DEFAULT_CHUNK_DEPTH, DEFAULT_CHUNK_SIZE } from './chunkGrid';
import type { SharedViewportRenderer } from '../scene/sharedViewportRenderer';
import type { ChunkCameraView } from './LandChunkCanvas';

// Saved chunks: areas of the planet kept per project, picked from the Chunk segment's menu, as engines keep camera
// bookmarks. A chunk is its face, center and Size (km), and the view it was left at.

export interface SavedChunk {
  id: string;
  name: string;
  face: CubeFace;
  centerX: number;
  centerY: number;
  sizeKm: number;
  thumbnail?: string; // a small JPEG of the chunk view, taken when it first settles and again when it is left
  camera?: ChunkCameraView; // the orbit view it was left at; none keeps the current one
  reseed?: boolean; // the wrong main chunk of a first build, set again from the project's area on load
}

const THUMBNAIL_WIDTH = 160;
const SETTLE_POLL_MS = 500;
const CENTER_MATCH = 1e-6; // face units: a loaded chunk's center is copied, so it matches exactly

export function patchCenter(patch: TerrainPatch): THREE.Vector2 {
  return patch.min.clone().add(patch.max).multiplyScalar(0.5);
}

const MAIN_ID = 'main';

// A first build seeded every list with the app's starting area instead of the project's own; that entry is marked to
// be set again from the project's area, the rest of the list kept.
function isWrongMain(chunk: SavedChunk): boolean {
  const center = patchCenter(patchAtDepth(CHUNK_FACE, CHUNK_TARGET, DEFAULT_CHUNK_DEPTH));
  return chunk.id === MAIN_ID && chunk.face === CHUNK_FACE && chunk.centerX === center.x && chunk.centerY === center.y && chunk.sizeKm === DEFAULT_CHUNK_SIZE;
}

// null: not seeded yet (an older save), so useSavedChunks seeds it with the project's own area. An emptied list stays empty.
export function migrateSavedChunks(saved: SavedChunk[] | undefined): SavedChunk[] | null {
  if (!saved) return null;
  return saved.map((chunk) => (isWrongMain(chunk) ? { ...chunk, reseed: true } : chunk));
}

export function isShowingChunk(chunk: SavedChunk, patch: TerrainPatch, sizeKm: number): boolean {
  const center = patchCenter(patch);
  return chunk.face === patch.face && Math.abs(chunk.centerX - center.x) < CENTER_MATCH && Math.abs(chunk.centerY - center.y) < CENTER_MATCH && Math.round(chunk.sizeKm) === Math.round(sizeKm);
}

// A free name: "Chunk 1", "Chunk 2", ...
function nextName(list: SavedChunk[]): string {
  let index = 1;
  while (list.some((chunk) => chunk.name === `Chunk ${index}`)) index++;
  return `Chunk ${index}`;
}

interface SavedChunkDeps {
  list: SavedChunk[] | null;
  setList: (update: (previous: SavedChunk[] | null) => SavedChunk[] | null) => void;
  patch: TerrainPatch;
  chunkSize: number;
  loadArea: (face: CubeFace, center: THREE.Vector2, sizeKm: number) => void;
  chunkShown: boolean; // the chunk view is on screen
  isChunkSettled: () => boolean;
  getCameraView: () => ChunkCameraView | null;
  setCameraView: (view: ChunkCameraView, sizeKm: number) => void;
  sharedRenderer: SharedViewportRenderer;
  notify: (message: string) => void;
  settingsLoads: number; // counts project loads (planet/planetControls.ts)
}

export function useSavedChunks(deps: SavedChunkDeps) {
  const { setList, patch, chunkSize, chunkShown } = deps;
  const list = deps.list ?? [];
  const depsRef = useRef(deps);
  depsRef.current = deps;
  const seeded = deps.list !== null && !deps.list.some((chunk) => chunk.reseed);

  // An unseeded list starts with the area the project opened on; a marked main chunk is set to it.
  useEffect(() => {
    if (seeded) return;
    const center = patchCenter(patch);
    const main: SavedChunk = { id: MAIN_ID, name: 'Main chunk', face: patch.face, centerX: center.x, centerY: center.y, sizeKm: chunkSize };
    setList((previous) => (previous ? previous.map((chunk) => (chunk.reseed ? { ...main, name: chunk.name } : chunk)) : [main]));
  }, [seeded, patch, chunkSize, setList]);

  const active = list.find((chunk) => isShowingChunk(chunk, patch, chunkSize)) ?? null;

  // Every project opens on its Main chunk (Dana, 2026-11-18), whatever area it was left on.
  const openedForLoadRef = useRef(-1);
  useEffect(() => {
    if (!seeded || openedForLoadRef.current === deps.settingsLoads) return;
    openedForLoadRef.current = deps.settingsLoads;
    const main = depsRef.current.list?.find((chunk) => chunk.id === MAIN_ID);
    if (main && !isShowingChunk(main, depsRef.current.patch, depsRef.current.chunkSize)) show(main);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per project load
  }, [seeded, deps.settingsLoads]);

  // The first time a saved chunk's view settles, its thumbnail is taken from it.
  const activeId = active?.id ?? null;
  const needsThumbnail = active !== null && !active.thumbnail;
  useEffect(() => {
    if (!chunkShown || !activeId || !needsThumbnail) return;
    let cancelled = false;
    const intervalId = setInterval(() => {
      const { isChunkSettled, sharedRenderer } = depsRef.current;
      if (!isChunkSettled()) return;
      clearInterval(intervalId);
      sharedRenderer.captureView('landChunk', THUMBNAIL_WIDTH).then((thumbnail) => {
        if (cancelled || !thumbnail) return;
        depsRef.current.setList((previous) => previous && previous.map((chunk) => (chunk.id === activeId ? { ...chunk, thumbnail } : chunk)));
      });
    }, SETTLE_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [chunkShown, activeId, needsThumbnail]);

  // Saves the area the chunk shows now (the square just drawn in selection mode).
  function saveCurrent() {
    const { patch: current, chunkSize: size } = depsRef.current;
    const saved = depsRef.current.list ?? [];
    if (saved.some((chunk) => isShowingChunk(chunk, current, size))) {
      depsRef.current.notify('This chunk is already saved');
      return;
    }
    const center = patchCenter(current);
    const name = nextName(saved);
    depsRef.current.setList((previous) => [...(previous ?? []), { id: crypto.randomUUID(), name, face: current.face, centerX: center.x, centerY: center.y, sizeKm: size }]);
    depsRef.current.notify(`${name} saved`);
  }

  // Leaving the shown chunk keeps its view and a fresh thumbnail of it, taken before the camera moves.
  async function leaveActive(): Promise<void> {
    const { getCameraView, sharedRenderer, chunkShown: shown } = depsRef.current;
    if (!activeId || !shown) return;
    const leftId = activeId;
    const camera = getCameraView();
    const thumbnail = await sharedRenderer.captureView('landChunk', THUMBNAIL_WIDTH);
    depsRef.current.setList((previous) => previous && previous.map((chunk) => (chunk.id === leftId ? { ...chunk, ...(camera ? { camera } : {}), ...(thumbnail ? { thumbnail } : {}) } : chunk)));
  }

  function show(chunk: SavedChunk) {
    if (chunk.camera) depsRef.current.setCameraView(chunk.camera, chunk.sizeKm);
    depsRef.current.loadArea(chunk.face, new THREE.Vector2(chunk.centerX, chunk.centerY), chunk.sizeKm);
  }

  function load(id: string) {
    const chunk = list.find((each) => each.id === id);
    if (!chunk || chunk.id === activeId) return;
    void leaveActive().then(() => show(chunk));
  }

  const rename = (id: string, name: string) => setList((previous) => previous && previous.map((chunk) => (chunk.id === id ? { ...chunk, name } : chunk)));

  // Removing the shown chunk loads the next one in the list (the one before it when it was last).
  function remove(id: string) {
    const current = list;
    const index = current.findIndex((chunk) => chunk.id === id);
    const rest = current.filter((chunk) => chunk.id !== id);
    setList(() => rest);
    if (id === activeId && rest.length > 0) show(rest[Math.min(index, rest.length - 1)]);
  }

  return { list, activeId, saveCurrent, load, rename, remove };
}
