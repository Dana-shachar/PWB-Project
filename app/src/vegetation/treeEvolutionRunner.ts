import { SHAPE_GENE_RANGES, keepLeavesReadable, type NumericShapeGene, type TreeGenes, type TreeSpecies, isShrub } from '../trees/treeGenes';
import { KEY_MOMENTS } from './plantEvolution';
import { EVO_GRID, HEIGHT_SPAN, TRAIT_COUNT, VARIANTS, type EvolutionJob, type SpeciesMoments } from './treeEvolution';

// The main thread's side of tree evolution (treeEvolution.ts): starts a run in the worker when what it reads changes
// (150 ms after it settles, as the life grid's regrowth), keeps the last finished run drawn until the next one is done,
// and turns a variant's traits into genes for the builds in treeScatter.ts.
const SETTLE_MS = 150;
const SHOWN_SHARE = 0.05; // a variant holding less of its species' cover than this isn't built; its cells take the next. TUNABLE
// How far a trait at ±1 moves its genes from the design: visible at walking height, inside the genes' ranges. TUNABLE
const SPAN = { height: HEIGHT_SPAN, trunk: 1.2, limbAngle: 40, limbLength: 1.32, limbStart: 0.35, leafSize: 2, leafCount: 2, hue: 70, limbs: 1.2, bend: 0.8, gnarl: 0.5, swell: 0.5 };

export interface EvolutionProgress { share: number; era: number; eras: number }

export class TreeEvolutionRunner {
  private worker: Worker | null = null;
  private key = '';
  private pendingKey = '';
  private pendingJob: EvolutionJob | null = null;
  private settleTimer: ReturnType<typeof setTimeout> | null = null;
  private moments = new Map<string, SpeciesMoments>();
  private shownCache = new Map<string, number[][]>(); // each species' shown variants per key moment, worked out once per run
  version = 0; // counts finished runs: builds and plants pick their forms again
  progress: EvolutionProgress | null = null; // a run in progress, for the dock's bar and Play's wait

  // Asks for the history these inputs give; a new run starts once they stop changing. Off: drops everything.
  request(evolve: boolean, inputs: Float32Array | null, inputsSize: number, inputsVersion: number, coldest: number, warmest: number, speciesList: TreeSpecies[], mutationRate: number, years: number): void {
    if (!evolve || !inputs) {
      if (this.key || this.pendingKey) this.stop();
      return;
    }
    const species = speciesList.map((each) => ({ id: each.id, shrub: isShrub(each.genes.family), height: each.genes.height, locks: { shape: each.locks.shape, leaves: each.locks.leaves, color: each.locks.color }, seed: each.genes.seed }));
    const key = JSON.stringify([inputsVersion, species, mutationRate, years]);
    if (key === this.key || key === this.pendingKey) return;
    this.pendingKey = key;
    this.pendingJob = { inputs: gridInputs(inputs, inputsSize, coldest, warmest), species, mutationRate, years, moments: KEY_MOMENTS };
    this.progress = { share: 0, era: 0, eras: 0 }; // Play waits from the change on
    if (this.settleTimer) clearTimeout(this.settleTimer);
    this.settleTimer = setTimeout(() => this.start(), SETTLE_MS);
  }

  private start(): void {
    this.settleTimer = null;
    const job = this.pendingJob;
    const key = this.pendingKey;
    if (!job) return;
    this.worker?.terminate(); // a newer change cancels a run still going
    const worker = new Worker(new URL('./treeEvolution.worker.ts', import.meta.url), { type: 'module' });
    this.worker = worker;
    worker.onmessage = (event: MessageEvent<{ type: 'progress'; share: number; era: number; eras: number } | { type: 'done'; moments: SpeciesMoments[]; ms: number }>) => {
      if (worker !== this.worker) return;
      const message = event.data;
      if (message.type === 'progress') {
        this.progress = { share: message.share, era: message.era, eras: message.eras };
        return;
      }
      this.moments = new Map(message.moments.map((each) => [each.id, each]));
      this.shownCache = new Map(message.moments.map((each) => [each.id, Array.from({ length: KEY_MOMENTS + 1 }, (_, moment) => shownOf(each, moment))]));
      this.key = key;
      this.pendingKey = '';
      this.pendingJob = null;
      this.progress = null;
      this.version++;
      worker.terminate();
      this.worker = null;
    };
    worker.postMessage(job);
  }

  private stop(): void {
    if (this.settleTimer) clearTimeout(this.settleTimer);
    this.settleTimer = null;
    this.worker?.terminate();
    this.worker = null;
    this.key = '';
    this.pendingKey = '';
    this.pendingJob = null;
    this.progress = null;
    if (this.moments.size > 0) {
      this.moments.clear();
      this.shownCache.clear();
      this.version++;
    }
  }

  get ready(): boolean {
    return this.moments.size > 0;
  }

  // A plant's variant at a key moment: picked by its roll among its cell's shares of the variants that are built.
  variantAt(id: string, moment: number, u: number, v: number, roll: number): number {
    const stored = this.moments.get(id);
    if (!stored || moment <= 0) return 0;
    const shown = this.shown(id, moment);
    const cell = Math.min(EVO_GRID - 1, Math.max(0, Math.floor(v * EVO_GRID))) * EVO_GRID + Math.min(EVO_GRID - 1, Math.max(0, Math.floor(u * EVO_GRID)));
    const base = (moment * EVO_GRID * EVO_GRID + cell) * VARIANTS;
    let sum = 0;
    for (const variant of shown) sum += stored.shares[base + variant];
    if (sum <= 0) return shown[0]; // the species doesn't hold this cell in the run: its strongest form
    let left = roll * sum;
    for (const variant of shown) {
      left -= stored.shares[base + variant];
      if (left <= 0) return variant;
    }
    return shown[shown.length - 1];
  }

  // A species' variants worth building at a key moment, strongest first (worked out when the run finished).
  shown(id: string, moment: number): number[] {
    return this.shownCache.get(id)?.[moment] ?? [0];
  }

  // A variant's genes: the design moved by its traits, inside each gene's range.
  genesAt(species: TreeSpecies, moment: number, variant: number): TreeGenes {
    const stored = this.moments.get(species.id);
    if (!stored || moment <= 0) return species.genes;
    const offset = (moment * VARIANTS + variant) * TRAIT_COUNT;
    const [height, crownWidth, crownBase, leafSize, leafCount, hue, limbs, bend, gnarl] = stored.traits.slice(offset, offset + TRAIT_COUNT);
    const design = species.genes;
    const clamp = (key: NumericShapeGene, value: number) => Math.min(SHAPE_GENE_RANGES[key][1], Math.max(SHAPE_GENE_RANGES[key][0], value));
    return keepLeavesReadable({
      ...design,
      height: clamp('height', design.height * 2 ** (SPAN.height * height)),
      trunkRadius: clamp('trunkRadius', design.trunkRadius * 2 ** (SPAN.trunk * height)),
      limbAngle: clamp('limbAngle', design.limbAngle + SPAN.limbAngle * crownWidth),
      limbLength: clamp('limbLength', design.limbLength * 2 ** (SPAN.limbLength * crownWidth)),
      limbStart: clamp('limbStart', design.limbStart + SPAN.limbStart * crownBase),
      leafSize: clamp('leafSize', design.leafSize * 2 ** (SPAN.leafSize * leafSize)),
      leafCount: design.leafCount > 0 ? Math.max(1, Math.round(clamp('leafCount', design.leafCount * 2 ** (SPAN.leafCount * leafCount)))) : 0,
      hueTurn: Math.round(design.hueTurn + SPAN.hue * hue),
      limbs: Math.max(1, Math.round(clamp('limbs', design.limbs * 2 ** (SPAN.limbs * limbs)))),
      bend: clamp('bend', design.bend + SPAN.bend * bend),
      gnarliness: clamp('gnarliness', design.gnarliness + SPAN.gnarl * gnarl),
      baseSwell: clamp('baseSwell', design.baseSwell + SPAN.swell * Math.max(0, height)), // taller trunks flare more at the base
    });
  }

  dispose(): void {
    this.stop();
  }
}

// A species' variants holding at least SHOWN_SHARE of its cover at a key moment, strongest first.
function shownOf(stored: SpeciesMoments, moment: number): number[] {
  const cells = EVO_GRID * EVO_GRID;
  const totals = new Array(VARIANTS).fill(0);
  for (let c = 0; c < cells; c++) for (let variant = 0; variant < VARIANTS; variant++) totals[variant] += stored.shares[(moment * cells + c) * VARIANTS + variant];
  const all = totals.reduce((sum, each) => sum + each, 0);
  const order = totals.map((_, variant) => variant).sort((a, b) => totals[b] - totals[a]);
  const kept = order.filter((variant) => all > 0 && totals[variant] / all >= SHOWN_SHARE);
  return kept.length > 0 ? kept : [order[0]];
}

// The life grid's inputs averaged onto the evolution grid; warmth relative to the chunk's land range, as placement's.
function gridInputs(data: Float32Array, size: number, coldest: number, warmest: number): EvolutionJob['inputs'] {
  const cells = EVO_GRID * EVO_GRID;
  const sums = { warmth: new Float32Array(cells), moisture: new Float32Array(cells), sun: new Float32Array(cells), count: new Float32Array(cells) };
  const span = warmest - coldest;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const index = (row * size + col) * 4;
      if (data[index + 1] >= 1.5) continue; // under water
      const cell = Math.floor((row * EVO_GRID) / size) * EVO_GRID + Math.floor((col * EVO_GRID) / size);
      sums.warmth[cell] += span > 0.01 ? (data[index] - coldest) / span : 1;
      sums.moisture[cell] += data[index + 1];
      sums.sun[cell] += data[index + 2];
      sums.count[cell]++;
    }
  }
  const land = new Uint8Array(cells);
  for (let c = 0; c < cells; c++) {
    const count = sums.count[c];
    if (count === 0) continue;
    land[c] = 1;
    sums.warmth[c] /= count;
    sums.moisture[c] /= count;
    sums.sun[c] /= count;
  }
  return { warmth: sums.warmth, moisture: sums.moisture, sun: sums.sun, land };
}
