import { runEvolution, type EvolutionJob } from './treeEvolution';

// Runs a tree evolution history off the main thread, so drawing never waits on it (treeEvolutionRunner.ts).
self.onmessage = (event: MessageEvent<EvolutionJob>) => {
  const started = performance.now();
  const moments = runEvolution(event.data, (share, era, eras) => self.postMessage({ type: 'progress', share, era, eras }));
  self.postMessage({ type: 'done', moments, ms: performance.now() - started });
};
