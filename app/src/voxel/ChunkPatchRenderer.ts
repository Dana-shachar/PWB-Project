import * as THREE from 'three';
import { buildLeafIndex, computeStitchFlags, coveringLeaves, patchKey, type EdgeStitchFlags } from '../planet/planetPatches';
import { bakeSamplesCap, bakeSamplesForPixelWidth, createPatchTarget, PATCH_BORDER_TEXELS, type TerrainPatch } from '../planet/patch';
import { chunkFrame, chunkPatchBox, chunkPatchPixelWidth, chunkPatchWorldSize, chunkSelectionThreshold, morphRange, rootFractions, selectChunkPatches, type ChunkDetail } from './chunkPatches';
import { buildChunkBaseGeometry, buildFlatPatchGeometry } from './chunkPatchMesh';
import { frameProfiler } from '../scene/frameProfiler';

// Bakes one patch's heightmap into a target; false if the planet view isn't ready.
export type BakeChunkPatch = (patch: TerrainPatch, target: THREE.WebGLRenderTarget, root: TerrainPatch) => boolean;
// Bakes the next rows of the chunk's full base map within a texel budget; switched once it replaces the preview, pending until then.
export type AdvanceChunkBase = (root: TerrainPatch, texelBudget: number) => { texels: number; switched: boolean; pending: boolean };

// A shown patch as props read it (props/rockScatter.ts): its place on the chunk and its bake.
export interface ShownChunkPatch {
  key: string;
  fractions: { minU: number; minV: number; maxU: number; maxV: number }; // chunk uv
  worldSize: number;
  texture: THREE.Texture; // heights in green, with a border (terrain.glsl borderedTextureUv)
  samples: number;
  bakeCount: number;
}

// Per-frame build limits, so a big change spreads over frames instead of stalling one.
const MAX_BUILDS_PER_FRAME = 4;
const MAX_BAKE_TEXELS_PER_FRAME = 1_100_000;
const RESELECT_DISTANCE_FRACTION = 0.002;
const RESELECT_TURN_ANGLE = 0.01;
const NO_MORPH = { uMorphStart: { value: 0 }, uMorphEnd: { value: 0 } };
// The color and moss bakes' own fixed size, so a patch's bake growing as it comes into view never re-bakes them. TUNABLE
const COLOR_SAMPLES = 257;
const MAX_COLOR_BAKES_PER_FRAME = 6; // patches whose ground color re-bakes per frame. TUNABLE
// The chunk material's uniforms the baked ground depends on (chunk.frag.glsl up to BAKE_COLOR, grass and moss included);
// a change re-bakes it. The grass picture's camera origins and fade stay out: the bake is fixed to the ground.
const COLOR_INPUTS = /^u(BaseColor|ColorByElevation|Ramp|Rock(Colors|Positions|Count|Slope|Softness)|Elevation(Min|Max)|MaxHeight|HeightBase|SeaLevel|ChunkLakeLevels|ChunkHeightMap|ChunkSize|BiomeOn|Life|ShoreReach|Algae|Moss|PlantZones|Grass(Map|TintB?|TipB?|Card|CardMeters|Amount|EdgeFade|SlopeCos)$)/;

interface ChunkPatchEntry {
  patch: TerrainPatch;
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  captureMaterial: THREE.ShaderMaterial; // the same uniforms, unlit, for voxel/groundCapture.ts
  target: THREE.WebGLRenderTarget;
  bakeSamples: number;
  flags: EdgeStitchFlags | undefined;
  stale: boolean; // its terrain changed: it re-bakes through the per-frame budget, keeping its old bake until then
  colorTarget: THREE.WebGLRenderTarget | null; // its ground color, baked from above (chunk.frag.glsl BAKE_COLOR)
  mossTarget: THREE.WebGLRenderTarget | null; // the same ground with the grass's far color (BAKE_MOSS), blended in by distance
  colorStale: boolean; // its color's inputs changed since that bake
  bakeCount: number;
}

// The Patches debug view's color for a patch: a hue from its key, lighter for finer levels. Bright on purpose, a debug
// exception to the palette rule.
function patchDebugColor(patch: TerrainPatch): THREE.Color {
  const key = patchKey(patch);
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return new THREE.Color().setHSL((hash % 360) / 360, 0.8, 0.3 + 0.08 * (patch.depth % 5));
}

// Which local edges (u = 0, u = 1, v = 0, v = 1) face a finer neighbor, for chunk.vert.glsl's uEdgeFiner.
function edgeFinerVector(flags: EdgeStitchFlags | undefined, target = new THREE.Vector4()): THREE.Vector4 {
  return target.set(flags?.left ? 1 : 0, flags?.right ? 1 : 0, flags?.top ? 1 : 0, flags?.bottom ? 1 : 0);
}

function flagsEqual(a: EdgeStitchFlags | undefined, b: EdgeStitchFlags | undefined): boolean {
  return !!a?.top === !!b?.top && !!a?.bottom === !!b?.bottom && !!a?.left === !!b?.left && !!a?.right === !!b?.right;
}

// The smooth land chunk as patches that split as you zoom, the planet's
// PlanetPatchRenderer in miniature. Each patch material shares the chunk
// material's uniforms (light, ramp, the whole-chunk texture for shadows) and
// owns only its texture and its place on the chunk.
export class ChunkPatchRenderer {
  readonly group = new THREE.Group();
  private entries = new Map<string, ChunkPatchEntry>();
  // What is drawn now, and what the latest selection wants.
  private shown = new Set<string>();
  private wanted: TerrainPatch[] = [];
  private stitchFlags = new Map<string, EdgeStitchFlags>();
  private root: TerrainPatch | null = null;
  private chunkSize = 1;
  private baseDepth = 0;
  private baseMesh: THREE.Mesh | null = null;
  private lastCameraPosition = new THREE.Vector3(Infinity, 0, 0);
  private eye = new THREE.Vector3(); // this frame's camera, for sampleHeight's blend (chunk.vert.glsl's cameraPosition)
  private lastCameraQuaternion = new THREE.Quaternion();
  private lastErrorPixels = 0;
  private lastGroundData: Float32Array | undefined; // a new ground reading reselects the patches
  private boundsMaxHeight = 0;
  private boundsGround: Float32Array | undefined;

  private template: THREE.ShaderMaterial;
  private bakeMaterial: THREE.ShaderMaterial;
  private bakeMossMaterial: THREE.ShaderMaterial;
  private bakeCamera = new THREE.OrthographicCamera();
  private colorKey = '';
  private captureFragment: string;
  private baseCaptureMaterial: THREE.ShaderMaterial;

  // captureFragment: the unlit shader voxel/groundCapture.ts draws the ground's height with.
  constructor(template: THREE.ShaderMaterial, captureFragment: string) {
    this.template = template;
    this.captureFragment = captureFragment;
    this.baseCaptureMaterial = this.captureMaterial(template.uniforms);
    this.bakeMaterial = new THREE.ShaderMaterial({ vertexShader: template.vertexShader, fragmentShader: template.fragmentShader, defines: { BAKE_COLOR: '' }, side: template.side }); // unlit: the bake stops before any light
    this.bakeMossMaterial = new THREE.ShaderMaterial({ vertexShader: template.vertexShader, fragmentShader: template.fragmentShader, defines: { BAKE_COLOR: '', BAKE_MOSS: '' }, side: template.side });
  }

  // Unlit, on the same uniform objects, so a capture never changes the lights the scene's materials share.
  private captureMaterial(uniforms: Record<string, THREE.IUniform>): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({ vertexShader: this.template.vertexShader, fragmentShader: this.captureFragment, uniforms, side: this.template.side });
  }

  // Runs a ground capture with every patch on its capture material, then puts the scene's materials back.
  withCaptureMaterials(run: () => void): void {
    const restore: [THREE.Mesh, THREE.Material][] = [];
    for (const entry of this.entries.values()) {
      restore.push([entry.mesh, entry.mesh.material as THREE.Material]);
      entry.mesh.material = entry.captureMaterial;
    }
    if (this.baseMesh) {
      restore.push([this.baseMesh, this.baseMesh.material as THREE.Material]);
      this.baseMesh.material = this.baseCaptureMaterial;
    }
    try {
      run();
    } finally {
      for (const [mesh, material] of restore) mesh.material = material;
    }
  }

  // Inputs the color reads changed inside textures the key can't see (the life grid's, rewritten in place): re-bake.
  refreshColors(): void {
    for (const entry of this.entries.values()) entry.colorStale = true;
  }

  // A new spot or size moves every vertex, so everything is rebuilt.
  configure(root: TerrainPatch, chunkSize: number, baseDepth: number): void {
    if (this.root && patchKey(this.root) === patchKey(root) && this.chunkSize === chunkSize && this.baseDepth === baseDepth) return;
    this.clear();
    this.root = root;
    this.chunkSize = chunkSize;
    this.baseDepth = baseDepth;
    this.baseMesh = new THREE.Mesh(buildChunkBaseGeometry(chunkSize, baseDepth), this.template);
    this.baseMesh.visible = false; // shown with the first real ground (groundReady)
    this.group.add(this.baseMesh);
  }

  // After a layer, detail or base map change: every built patch re-bakes, spread over frames by the build budget.
  markAllStale(): void {
    for (const entry of this.entries.values()) entry.stale = true;
  }

  update(camera: THREE.PerspectiveCamera, detail: ChunkDetail, bake: BakeChunkPatch, maxTextureSize: number, advanceBase: AdvanceChunkBase, renderer: THREE.WebGLRenderer | null): void {
    const root = this.root;
    if (!root) return;
    const moved =
      this.lastCameraPosition.distanceTo(camera.position) > this.chunkSize * RESELECT_DISTANCE_FRACTION ||
      this.lastCameraQuaternion.angleTo(camera.quaternion) > RESELECT_TURN_ANGLE ||
      this.lastErrorPixels !== detail.maxErrorPixels ||
      this.lastGroundData !== detail.ground?.data;
    if (moved) {
      this.lastGroundData = detail.ground?.data;
      this.lastCameraPosition.copy(camera.position);
      this.lastCameraQuaternion.copy(camera.quaternion);
      this.lastErrorPixels = detail.maxErrorPixels;
      this.wanted = selectChunkPatches(root, camera.position, detail, this.wanted.length ? this.wanted : undefined);
      this.stitchFlags = computeStitchFlags(this.wanted, chunkFrame(root));
    }
    if (this.boundsMaxHeight !== detail.maxHeight || this.boundsGround !== detail.ground?.data) {
      this.boundsMaxHeight = detail.maxHeight;
      this.boundsGround = detail.ground?.data; // the boxes follow each patch's own ground
      for (const entry of this.entries.values()) this.fitBounds(entry.mesh.geometry, entry.patch, detail);
    }
    this.buildDone = true;
    this.build(camera, detail, bake, maxTextureSize, advanceBase);
    this.swap();
    if (renderer) this.bakeColors(renderer);
    // Each patch's blend range into its coarser level, from this frame's view (chunkPatches.ts morphRange).
    this.eye.copy(camera.position);
    const threshold = chunkSelectionThreshold();
    for (const key of this.shown) {
      const entry = this.entries.get(key);
      if (!entry) continue;
      const [start, end] = morphRange(root, entry.patch, detail, threshold);
      entry.material.uniforms.uMorphStart.value = start;
      entry.material.uniforms.uMorphEnd.value = end;
    }
    this.settled = this.buildDone && this.wanted.every((patch) => this.shown.has(patchKey(patch)));
    if (!this.groundReady && this.settled && !this.basePending) this.groundReady = true;
    if (this.baseMesh) this.baseMesh.visible = this.groundReady;
  }

  // The ground shows only once baked from the finished base map, as terrain engines draw a tile only once its data is
  // loaded (Cesium, CDLOD); the water waits for it too ([B164]'s family: water over not-yet-real land).
  groundReady = false;
  private basePending = true;

  // Every wanted patch is built at its size and shown: the walk map's fade waits for this after a jump.
  settled = false;
  private buildDone = true;

  // By distance only, like the split (chunkPatches.ts shouldSplit), so a patch turning into view needs no re-bake.
  private wantedSamples(patch: TerrainPatch, camera: THREE.PerspectiveCamera, detail: ChunkDetail, cap: number): number {
    return bakeSamplesForPixelWidth(chunkPatchPixelWidth(this.root!, patch, camera.position, detail), cap);
  }

  // The shader lifts each flat patch, which three.js can't see, so it would cull
  // by the flat shape; the bounds cover the real height range instead ([B56]).
  private fitBounds(geometry: THREE.BufferGeometry, patch: TerrainPatch, detail: ChunkDetail): void {
    geometry.boundingBox = chunkPatchBox(this.root!, patch, detail, new THREE.Box3());
    geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new THREE.Sphere());
  }

  private build(camera: THREE.PerspectiveCamera, detail: ChunkDetail, bake: BakeChunkPatch, maxTextureSize: number, advanceBase: AdvanceChunkBase): void {
    const root = this.root!;
    const cap = bakeSamplesCap(this.wanted.length, maxTextureSize);
    let builds = 0;
    // Half the budget goes to the base map's upgrade, so patches keep building while it bakes.
    const base = advanceBase(root, MAX_BAKE_TEXELS_PER_FRAME / 2);
    this.basePending = base.pending;
    if (base.switched) this.markAllStale();
    let texels = base.texels;
    for (const patch of this.wanted) {
      if (builds >= MAX_BUILDS_PER_FRAME || texels >= MAX_BAKE_TEXELS_PER_FRAME) {
        this.buildDone = false; // more to build next frame
        break;
      }
      const key = patchKey(patch);
      const flags = this.stitchFlags.get(key);
      const entry = this.entries.get(key);
      const samples = this.wantedSamples(patch, camera, detail, cap);
      if (entry) {
        if (!flagsEqual(entry.flags, flags)) {
          entry.mesh.geometry.dispose();
          entry.mesh.geometry = buildFlatPatchGeometry(root, patch, this.chunkSize, this.baseDepth, flags);
          this.fitBounds(entry.mesh.geometry, patch, detail);
          entry.flags = flags;
          edgeFinerVector(flags, entry.material.uniforms.uEdgeFiner.value);
        }
        // A patch grown on screen gets a bigger bake; one that shrank keeps its own size, re-baked if stale.
        // A stale patch keeps its old image until the full map is ready, so a change bakes it once, not twice.
        if (samples > entry.bakeSamples || (entry.stale && !base.pending)) {
          if (samples > entry.bakeSamples) {
            entry.target.dispose();
            entry.target = createPatchTarget(samples);
            entry.bakeSamples = samples;
          }
          if (!bake(patch, entry.target, root)) {
            this.buildDone = false;
            return;
          }
          if (entry.stale) entry.colorStale = true; // its ground changed; a sharper bake of the same ground keeps its colors
          entry.stale = false;
          entry.bakeCount++;
          this.setTextureUniforms(entry.material, entry.target, entry.bakeSamples);
          builds++;
          texels += entry.bakeSamples * entry.bakeSamples;
        }
        continue;
      }
      // A new patch waits for the finished base map, as a re-bake does, so its first image is the real ground.
      if (base.pending) {
        this.buildDone = false;
        continue;
      }
      const target = createPatchTarget(samples);
      if (!bake(patch, target, root)) {
        this.buildDone = false;
        target.dispose();
        return;
      }
      const material = this.createMaterial(patch, target, samples, flags);
      const mesh = new THREE.Mesh(buildFlatPatchGeometry(root, patch, this.chunkSize, this.baseDepth, flags), material);
      mesh.receiveShadow = true; // rocks' shadows (props/rockScatter.ts)
      mesh.userData.timingPart = `ground, level ${patch.depth - root.depth}`; // the Timing readout's parts: higher is nearer, finer
      this.fitBounds(mesh.geometry, patch, detail);
      mesh.visible = false;
      this.group.add(mesh);
      this.entries.set(key, { patch, mesh, material, captureMaterial: this.captureMaterial(material.uniforms), target, bakeSamples: samples, flags, stale: false, colorTarget: null, mossTarget: null, colorStale: true, bakeCount: 0 });
      builds++;
      texels += samples * samples;
    }
  }

  // An old patch goes once every patch replacing it is built, and those show
  // together, so a spot is never empty or drawn twice.
  // Areas of the chunk (uv) where the drawn ground changed since the last take: a patch shown or removed, or its
  // re-baked. The ground capture redraws only them (the delta rule).
  private changedAreas: { minU: number; minV: number; maxU: number; maxV: number }[] = [];
  takeChangedAreas(): { minU: number; minV: number; maxU: number; maxV: number }[] {
    const areas = this.changedAreas;
    this.changedAreas = [];
    return areas;
  }
  private markChanged(entry: ChunkPatchEntry): void {
    if (this.root) this.changedAreas.push(rootFractions(this.root, entry.patch));
  }

  // The shown patches, for the rocks' density maps (their bakes; heights come from voxel/groundCapture.ts).
  shownPatches(): ShownChunkPatch[] {
    const root = this.root;
    if (!root) return [];
    const list: ShownChunkPatch[] = [];
    for (const key of this.shown) {
      const entry = this.entries.get(key);
      if (!entry) continue;
      list.push({
        key,
        fractions: rootFractions(root, entry.patch),
        worldSize: chunkPatchWorldSize(root, entry.patch, this.chunkSize),
        texture: entry.target.texture,
        samples: entry.bakeSamples,
        bakeCount: entry.bakeCount,
      });
    }
    return list;
  }

  private swap(): void {
    const frame = chunkFrame(this.root!);
    const wantedIndex = buildLeafIndex(this.wanted, frame);
    const wantedKeys = new Set(this.wanted.map(patchKey));
    const remainingOld: TerrainPatch[] = [];
    for (const key of [...this.shown]) {
      if (wantedKeys.has(key)) continue;
      const entry = this.entries.get(key)!;
      const replacements = coveringLeaves(wantedIndex, entry.patch, frame);
      if (replacements.length > 0 && replacements.every((leaf) => this.entries.has(patchKey(leaf)))) {
        for (const leaf of replacements) this.show(patchKey(leaf));
        this.remove(key);
      } else {
        remainingOld.push(entry.patch);
      }
    }
    // A built patch not overlapping anything old shows at once.
    const oldIndex = buildLeafIndex(remainingOld, frame);
    for (const patch of this.wanted) {
      const key = patchKey(patch);
      if (this.shown.has(key) || !this.entries.has(key)) continue;
      if (coveringLeaves(oldIndex, patch, frame).length === 0) this.show(key);
    }
    // Built but no longer wanted or shown: drop it.
    for (const key of [...this.entries.keys()]) {
      if (!wantedKeys.has(key) && !this.shown.has(key)) this.remove(key);
    }
  }

  private show(key: string): void {
    const entry = this.entries.get(key);
    if (!entry) return;
    entry.mesh.visible = true;
    this.shown.add(key);
    this.shownVersion++;
    this.markChanged(entry);
  }

  // Bumped whenever the shown ground changes, so the walk map redraws only then.
  shownVersion = 0;

  private remove(key: string): void {
    const entry = this.entries.get(key);
    if (!entry) return;
    this.group.remove(entry.mesh);
    entry.mesh.geometry.dispose();
    entry.material.dispose();
    entry.captureMaterial.dispose();
    entry.target.dispose();
    entry.colorTarget?.dispose();
    entry.mossTarget?.dispose();
    this.entries.delete(key);
    if (this.shown.delete(key)) {
      this.shownVersion++;
      this.markChanged(entry);
    }
  }

  private createMaterial(patch: TerrainPatch, target: THREE.WebGLRenderTarget, samples: number, flags: EdgeStitchFlags | undefined): THREE.ShaderMaterial {
    const fractions = rootFractions(this.root!, patch);
    const patchWorldSize = chunkPatchWorldSize(this.root!, patch, this.chunkSize);
    const material = new THREE.ShaderMaterial({
      vertexShader: this.template.vertexShader,
      fragmentShader: this.template.fragmentShader,
      side: this.template.side,
      lights: this.template.lights, // three.js's shadow uniforms (the rocks' cast shadows)
      // Shared uniform objects, so the chunk material's updates reach every patch.
      uniforms: {
        ...this.template.uniforms,
        uHeightMap: { value: target.texture },
        uBakeSamples: { value: samples },
        uBorderTexels: { value: PATCH_BORDER_TEXELS },
        uPatchWorldSize: { value: patchWorldSize },
        uPatchUvMin: { value: new THREE.Vector2(fractions.minU, fractions.minV) },
        uPatchUvMax: { value: new THREE.Vector2(fractions.maxU, fractions.maxV) },
        uMorphStart: { value: 0 },
        uMorphEnd: { value: 0 },
        uEdgeFiner: { value: edgeFinerVector(flags) },
        uPatchColor: { value: patchDebugColor(patch) },
        uPatchColorMap: { value: null },
        uPatchMossMap: { value: null },
      },
    });
    this.setTextureUniforms(material, target, samples);
    return material;
  }

  private setTextureUniforms(material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget, samples: number): void {
    material.uniforms.uHeightMap.value = target.texture;
    material.uniforms.uBakeSamples.value = samples;
  }

  // Re-bakes the ground color of patches whose inputs changed, shown ones first, a few per frame (the delta rule).
  private bakeColors(renderer: THREE.WebGLRenderer): void {
    const key = colorInputsKey(this.template.uniforms);
    if (key !== this.colorKey) {
      this.colorKey = key;
      for (const entry of this.entries.values()) entry.colorStale = true;
    }
    const waiting = [...this.entries.values()].filter((entry) => entry.colorStale).sort((a, b) => Number(b.mesh.visible) - Number(a.mesh.visible));
    for (const entry of waiting.slice(0, MAX_COLOR_BAKES_PER_FRAME)) this.bakeColor(entry, renderer);
  }

  // Draws one patch from straight above with the shader's color half into its color target, then switches it to read it.
  private bakeColor(entry: ChunkPatchEntry, renderer: THREE.WebGLRenderer): void {
    const root = this.root!;
    const fractions = rootFractions(root, entry.patch);
    const width = (fractions.maxU - fractions.minU) * this.chunkSize;
    const depth = (fractions.maxV - fractions.minV) * this.chunkSize;
    const centerX = ((fractions.minU + fractions.maxU) / 2 - 0.5) * this.chunkSize;
    const centerZ = ((fractions.minV + fractions.maxV) / 2 - 0.5) * this.chunkSize;
    // From above a patch never covers itself: no depth buffer.
    entry.colorTarget ??= new THREE.WebGLRenderTarget(COLOR_SAMPLES, COLOR_SAMPLES, { depthBuffer: false });
    entry.mossTarget ??= new THREE.WebGLRenderTarget(COLOR_SAMPLES, COLOR_SAMPLES, { depthBuffer: false });
    const camera = this.bakeCamera;
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = depth / 2;
    camera.bottom = -depth / 2;
    camera.near = 0;
    camera.far = this.chunkSize * 20;
    camera.position.set(centerX, this.chunkSize * 10, centerZ);
    camera.up.set(0, 0, -1);
    camera.lookAt(centerX, 0, centerZ);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // Filled in place: three.js keeps the uniforms object a material compiled with. Unblended: the patch's own height.
    Object.assign(this.bakeMaterial.uniforms, entry.material.uniforms, NO_MORPH);
    Object.assign(this.bakeMossMaterial.uniforms, entry.material.uniforms, NO_MORPH);
    const { mesh } = entry;
    const shownMaterial = mesh.material;
    const wasVisible = mesh.visible;
    const previousTarget = renderer.getRenderTarget();
    const scissor = renderer.getScissorTest();
    mesh.visible = true;
    frameProfiler.untimed(() => {
      renderer.setScissorTest(false);
      for (const [material, target] of [[this.bakeMaterial, entry.colorTarget], [this.bakeMossMaterial, entry.mossTarget]] as const) {
        mesh.material = material;
        renderer.setRenderTarget(target);
        renderer.clear();
        renderer.render(mesh, camera);
      }
    });
    renderer.setRenderTarget(previousTarget);
    renderer.setScissorTest(scissor);
    mesh.material = shownMaterial;
    mesh.visible = wasVisible;
    entry.colorStale = false;
    entry.material.uniforms.uPatchColorMap.value = entry.colorTarget!.texture;
    entry.material.uniforms.uPatchMossMap.value = entry.mossTarget!.texture;
    if (entry.material.defines?.BAKED_COLOR === undefined) {
      entry.material.defines = { ...entry.material.defines, BAKED_COLOR: '' };
      entry.material.needsUpdate = true;
    }
  }

  clear(): void {
    for (const key of [...this.entries.keys()]) this.remove(key);
    this.wanted = [];
    this.stitchFlags.clear();
    this.groundReady = false;
    this.lastCameraPosition.set(Infinity, 0, 0);
    if (this.baseMesh) {
      this.group.remove(this.baseMesh);
      this.baseMesh.geometry.dispose();
      this.baseMesh = null;
    }
    this.root = null;
  }

  dispose(): void {
    this.clear();
  }
}

// The color inputs' values as one string, so a change in any of them is one comparison per frame.
function colorInputsKey(uniforms: Record<string, THREE.IUniform>): string {
  const parts: string[] = [];
  for (const name in uniforms) {
    if (!COLOR_INPUTS.test(name)) continue;
    const value = uniforms[name].value as unknown;
    if (value instanceof THREE.Texture) parts.push(`${value.uuid}:${value.version}`);
    else if (Array.isArray(value)) parts.push(value.map((item) => (typeof item === 'number' ? item : (item as THREE.Color).getHexString?.() ?? String(item))).join(','));
    else if (value && typeof (value as { toArray?: unknown }).toArray === 'function') parts.push((value as THREE.Vector4).toArray().join(','));
    else parts.push(String(value));
  }
  return parts.join('|');
}
