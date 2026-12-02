import * as THREE from 'three';
import groundReduceVertex from '../shaders/terrain/groundReduce.vert.glsl?raw';
import groundReduceFragment from '../shaders/terrain/groundReduce.frag.glsl?raw';
import { readTargetAsync, readTiming } from '../scene/gpuRead';

// The shown ground, and a way to draw it with its unlit capture materials (voxel/ChunkPatchRenderer.ts).
export interface CaptureGround {
  group: THREE.Object3D;
  withCaptureMaterials(run: () => void): void;
}

// The drawn ground's height for everything that stands on it (plants, rocks, the walk camera), kept on the GPU: the
// shown patches drawn from above, as Unreal's runtime virtual texture captures the landscape's height for foliage. No
// copy comes back to the CPU except the eye's own small block. Read in shaders by shaders/terrain/groundCapture.glsl.
// Windows wrap around (geometry clipmaps, Losasso and Hoppe 2004): moving the eye redraws only the strip it uncovers,
// a changed patch only its own area.

const NEAR_SPAN_KM = 4; // the near window, around the eye: plants' meshes and close rocks. TUNABLE
const NEAR_TEXELS = 2048; // 2 m texels
const FAR_TEXELS = 2048;
const FAR_MIN_SPAN_KM = 8;
// Past 6 km the ground blends between detail levels by the eye's distance (chunk.vert.glsl drawnElevation), so the far
// window is redrawn whole after the eye moves this far; the blend moves under 1 m by then (measured 2026-11-26). TUNABLE
const FAR_REFRESH_KM = 0.1;
// The walk camera's block, copied back without stalling; each copy still waits on the GPU's queue in Chrome (measured
// 2026-11-26, up to 79 ms), so copies are rare: a new block only once the eye walks this far across from the last one's
// center, or the ground inside it changes. TUNABLE
const EYE_TEXELS = 128;
const EYE_SPAN_KM = 0.256; // 2 m texels
const EYE_REFRESH_KM = 0.08;
// The CPU's copy of each window, in cells of the lowest and highest drawn ground (8 m near, 78 m far). TUNABLE
const MIRROR_CELLS = 512;
const MISSING = -2147483648; // a mirror cell holding no ground yet
// Each copy back waits behind the GPU's queue in Chrome (46 to 78 ms measured 2026-12-01), so a moving eye's new strips,
// which lie at the window's far edge, are gathered and copied at most this often. TUNABLE
const MIRROR_MIN_GAP_MS = 1500;
// While the GPU is backed up (the last copy-out waited longer than this), copies wait this long instead: each one stalls
// the frame for as long as the queue is deep ([B220]). Inferred, TUNABLE
const BUSY_READ_MS = 50;
const MIRROR_BUSY_GAP_MS = 6000;

type Rect = { minX: number; minY: number; maxX: number; maxY: number }; // world (x, -z)

export interface GroundCaptureInputs {
  eye: THREE.Vector3;
  reachKm: number; // the farthest anything standing on the ground is drawn
  topY: number; // above the highest ground, world units
  bottomY: number; // below the lowest
  chunkSize: number;
  changedAreas: { minU: number; minV: number; maxU: number; maxV: number }[]; // chunk uv
  key: string; // anything that reshapes the ground or its water: a change redraws every window
}

class CaptureWindow {
  readonly target: THREE.WebGLRenderTarget;
  readonly texels: number;
  span = 0;
  origin = new THREE.Vector2(Infinity, Infinity); // the window's lowest texel, in whole texels from the world origin
  readonly uniform: THREE.Vector4;
  readonly mirror: GroundMirror;

  constructor(texels: number, uniform: THREE.Vector4, onMirrorChange: () => void) {
    this.texels = texels;
    this.uniform = uniform;
    this.mirror = new GroundMirror(texels, onMirrorChange);
    this.target = new THREE.WebGLRenderTarget(texels, texels, {
      type: THREE.FloatType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
      depthBuffer: true,
    });
  }

  get texelSize(): number {
    return this.span / this.texels;
  }

  // The window centered on the eye, in whole mirror cells so the ground never shifts under a texel and each cell
  // holds one place.
  originFor(eye: THREE.Vector3): THREE.Vector2 {
    const step = this.texelSize * this.mirror.cellTexels;
    const half = this.texels / 2;
    return new THREE.Vector2(Math.floor(eye.x / step) * this.mirror.cellTexels - half, Math.floor(-eye.z / step) * this.mirror.cellTexels - half);
  }

  rect(origin = this.origin): Rect {
    const size = this.texelSize;
    return { minX: origin.x * size, minY: origin.y * size, maxX: (origin.x + this.texels) * size, maxY: (origin.y + this.texels) * size };
  }

  publish(): void {
    const size = this.texelSize;
    this.uniform.set((this.origin.x + this.texels / 2) * size, (this.origin.y + this.texels / 2) * size, this.span, this.texels);
  }
}

// A window's ground on the CPU, cell by cell, for what the CPU decides (plants' and rocks' detail levels, the walk
// camera past its own block): the cells the capture redraws are shrunk on the GPU to their lowest and highest height
// (CDLOD's per-node bounds, Strugar 2010) and only those are copied back, without stalling.
class GroundMirror {
  readonly cellTexels: number;
  private readonly target: THREE.WebGLRenderTarget;
  private readonly scene = new THREE.Scene();
  private readonly material: THREE.ShaderMaterial;
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly lowest = new Float32Array(MIRROR_CELLS * MIRROR_CELLS);
  private readonly highest = new Float32Array(MIRROR_CELLS * MIRROR_CELLS);
  // The world cell each slot holds (slots wrap as the window's texels do), and the copy that last wrote it.
  private readonly cellX = new Int32Array(MIRROR_CELLS * MIRROR_CELLS).fill(MISSING);
  private readonly cellY = new Int32Array(MIRROR_CELLS * MIRROR_CELLS).fill(MISSING);
  private readonly writtenBy = new Int32Array(MIRROR_CELLS * MIRROR_CELLS);
  private pending: { minX: number; minY: number; maxX: number; maxY: number } | null = null; // slots shrunk this frame
  private request = 0;
  private flushedAt = -Infinity;
  private readonly onChange: () => void;

  constructor(texels: number, onChange: () => void) {
    this.cellTexels = texels / MIRROR_CELLS;
    this.onChange = onChange;
    this.target = new THREE.WebGLRenderTarget(MIRROR_CELLS, MIRROR_CELLS, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: false });
    this.material = new THREE.ShaderMaterial({
      vertexShader: groundReduceVertex,
      fragmentShader: groundReduceFragment,
      uniforms: { uCapture: { value: null }, uTexels: { value: texels }, uCellTexels: { value: this.cellTexels } },
      depthTest: false,
      depthWrite: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    quad.frustumCulled = false;
    this.scene.add(quad);
  }

  // Shrinks the slots under a just-drawn texel area of the window (never past the wrap, as drawRect splits it).
  reduce(renderer: THREE.WebGLRenderer, capture: THREE.Texture, area: THREE.Vector4): void {
    const minX = Math.floor(area.x / this.cellTexels);
    const minY = Math.floor(area.y / this.cellTexels);
    const maxX = Math.ceil((area.x + area.z) / this.cellTexels);
    const maxY = Math.ceil((area.y + area.w) / this.cellTexels);
    const cells = new THREE.Vector4(minX, minY, maxX - minX, maxY - minY);
    this.material.uniforms.uCapture.value = capture;
    const previousTarget = renderer.getRenderTarget();
    const shadowsNeeded = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate = false;
    this.target.viewport.copy(cells);
    this.target.scissor.copy(cells);
    this.target.scissorTest = true;
    renderer.setRenderTarget(this.target);
    renderer.render(this.scene, this.camera);
    renderer.setRenderTarget(previousTarget);
    renderer.shadowMap.needsUpdate = shadowsNeeded;
    const box = this.pending;
    this.pending = box ? { minX: Math.min(box.minX, minX), minY: Math.min(box.minY, minY), maxX: Math.max(box.maxX, maxX), maxY: Math.max(box.maxY, maxY) } : { minX, minY, maxX, maxY };
  }

  // Once a frame: one copy of every slot shrunk this frame, written back for the world cells they held when asked.
  flush(renderer: THREE.WebGLRenderer, origin: THREE.Vector2, now = false): void {
    const box = this.pending;
    if (!box || !Number.isFinite(origin.x)) return;
    const gap = readTiming.lastMs > BUSY_READ_MS ? MIRROR_BUSY_GAP_MS : MIRROR_MIN_GAP_MS;
    if (!now && performance.now() - this.flushedAt < gap) return;
    this.flushedAt = performance.now();
    this.pending = null;
    const width = box.maxX - box.minX;
    const height = box.maxY - box.minY;
    const firstX = origin.x / this.cellTexels;
    const firstY = origin.y / this.cellTexels;
    const request = ++this.request;
    const values = new Float32Array(width * height * 4);
    void readTargetAsync(renderer, this.target, box.minX, box.minY, width, height, values).then(() => {
      const wrap = (value: number) => ((value % MIRROR_CELLS) + MIRROR_CELLS) % MIRROR_CELLS;
      for (let row = 0; row < height; row++) {
        for (let column = 0; column < width; column++) {
          const slotX = box.minX + column;
          const slotY = box.minY + row;
          const slot = slotY * MIRROR_CELLS + slotX;
          if (this.writtenBy[slot] > request) continue;
          this.writtenBy[slot] = request;
          const value = (row * width + column) * 4;
          const drawn = values[value + 3] >= 0.5;
          this.cellX[slot] = drawn ? firstX + wrap(slotX - firstX) : MISSING;
          this.cellY[slot] = drawn ? firstY + wrap(slotY - firstY) : MISSING;
          this.lowest[slot] = values[value];
          this.highest[slot] = values[value + 1];
        }
      }
      this.onChange();
    });
  }

  // The drawn ground's height range in the cell under (x, z), or null when the mirror doesn't hold it.
  rangeAt(x: number, z: number, texelSize: number): { min: number; max: number } | null {
    const size = texelSize * this.cellTexels;
    const cellX = Math.floor(x / size);
    const cellY = Math.floor(-z / size);
    const slot = (((cellY % MIRROR_CELLS) + MIRROR_CELLS) % MIRROR_CELLS) * MIRROR_CELLS + (((cellX % MIRROR_CELLS) + MIRROR_CELLS) % MIRROR_CELLS);
    if (this.cellX[slot] !== cellX || this.cellY[slot] !== cellY) return null;
    return { min: this.lowest[slot], max: this.highest[slot] };
  }

  dispose(): void {
    this.target.dispose();
    this.material.dispose();
    (this.scene.children[0] as THREE.Mesh).geometry.dispose();
  }
}

export class GroundCapture {
  readonly nearWindow = new THREE.Vector4();
  readonly farWindow = new THREE.Vector4();
  // Counts the mirror's copies arriving, so what reads heights on the CPU knows to look again.
  version = 0;
  private near = new CaptureWindow(NEAR_TEXELS, this.nearWindow, () => this.version++);
  private far = new CaptureWindow(FAR_TEXELS, this.farWindow, () => this.version++);
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private lastKey = '';
  private farDrawnAt = new THREE.Vector3(Infinity, 0, 0);
  private eyeTarget = new THREE.WebGLRenderTarget(EYE_TEXELS, EYE_TEXELS, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true });
  private eyeBlock: { rect: Rect; heights: Float32Array } | null = null;
  private eyeReading = false;
  private eyeAsked = new THREE.Vector3(Infinity, 0, 0);
  private eyeAskedAt = -Infinity;
  private eyeStale = false; // a change under the block is waiting for the copy gap
  private eyeRequest = 0;

  // uniforms: the chunk material's, shared by every patch (uCaptureHeight, uCaptureEye), plants and rocks.
  private uniforms: Record<string, THREE.IUniform>;
  constructor(uniforms: Record<string, THREE.IUniform>) {
    this.uniforms = uniforms;
    uniforms.uGroundNear.value = this.near.target.texture;
    uniforms.uGroundFar.value = this.far.target.texture;
    uniforms.uGroundNearWindow.value = this.nearWindow;
    uniforms.uGroundFarWindow.value = this.farWindow;
  }

  // Once a frame, after the patches update: redraws only what changed.
  update(renderer: THREE.WebGLRenderer, ground: CaptureGround, inputs: GroundCaptureInputs): void {
    // Rounded up to a power of two, so dragging Draw distance redraws the far window only when it crosses a doubling.
    const farSpan = Math.min(Math.max(FAR_MIN_SPAN_KM, 2 ** Math.ceil(Math.log2(Math.max(2 * inputs.reachKm, 1e-6)))), inputs.chunkSize);
    const all = inputs.key !== this.lastKey || this.far.span !== farSpan || this.near.span !== NEAR_SPAN_KM;
    this.lastKey = inputs.key;
    this.near.span = NEAR_SPAN_KM;
    this.far.span = farSpan;
    const farWhole = all || this.farDrawnAt.distanceTo(inputs.eye) > FAR_REFRESH_KM;
    const changed: Rect[] = inputs.changedAreas.map((area) => ({
      minX: (area.minU - 0.5) * inputs.chunkSize,
      maxX: (area.maxU - 0.5) * inputs.chunkSize,
      minY: -(area.maxV - 0.5) * inputs.chunkSize,
      maxY: -(area.minV - 0.5) * inputs.chunkSize,
    }));
    const draw = (window: CaptureWindow, whole: boolean) => {
      const next = window.originFor(inputs.eye);
      const moved = next.clone().sub(window.origin);
      const originJumped = !Number.isFinite(moved.x) || Math.abs(moved.x) >= window.texels || Math.abs(moved.y) >= window.texels;
      const jumped = whole || originJumped;
      // The far window's 100 m refresh: heights move under 1 m, so it's redrawn without a copy back ([B220]); only the
      // gained strips and changed areas below are copied, as on any other frame.
      const refreshOnly = whole && !all && !originJumped;
      const old = window.rect();
      window.origin.copy(next);
      const now = window.rect();
      const rects: Rect[] = [];
      if (refreshOnly) this.drawRect(renderer, ground, window, now, inputs, false);
      if (jumped && !refreshOnly) rects.push(now);
      else {
        // The strips the window gained: columns past the old edge, then rows past it (clipmaps' L-shaped update).
        if (moved.x > 0) rects.push({ ...now, minX: old.maxX });
        if (moved.x < 0) rects.push({ ...now, maxX: old.minX });
        if (moved.y > 0) rects.push({ ...now, minY: old.maxY });
        if (moved.y < 0) rects.push({ ...now, maxY: old.minY });
        for (const area of changed) rects.push(area);
      }
      for (const rect of rects) this.drawRect(renderer, ground, window, clip(rect, now), inputs);
      window.publish();
    };
    draw(this.near, all);
    draw(this.far, farWhole);
    if (farWhole) this.farDrawnAt.copy(inputs.eye);
    // Only a whole new ground is copied at once; patches changing while the view pans and strips gained by walking wait for
    // the gap, as the CPU reads these heights only for plant detail and fireflies (Dana: panning stuttered, 2026-12-01).
    const urgent = all;
    this.near.mirror.flush(renderer, this.near.origin, urgent);
    this.far.mirror.flush(renderer, this.far.origin, urgent);
    const block = this.eyeBlock?.rect;
    this.updateEye(renderer, ground, inputs, all || !block || changed.some((rect) => clip(rect, block) !== null), all || !block);
  }

  // The drawn ground's height under (x, z): the eye's block where it reaches (exact, for the walk camera), else the middle
  // of the mirror's cell; null where neither holds it.
  heightAt(x: number, z: number): number | null {
    const exact = this.blockHeightAt(x, z);
    if (exact !== null) return exact;
    const range = this.near.mirror.rangeAt(x, z, this.near.texelSize) ?? this.far.mirror.rangeAt(x, z, this.far.texelSize);
    return range ? (range.min + range.max) / 2 : null;
  }

  private blockHeightAt(x: number, z: number): number | null {
    const block = this.eyeBlock;
    if (!block) return null;
    const { rect, heights } = block;
    const size = (rect.maxX - rect.minX) / EYE_TEXELS;
    const tx = (x - rect.minX) / size - 0.5;
    const ty = (-z - rect.minY) / size - 0.5;
    if (tx < 0 || ty < 0 || tx > EYE_TEXELS - 1 || ty > EYE_TEXELS - 1) return null;
    const x0 = Math.min(EYE_TEXELS - 2, Math.floor(tx));
    const y0 = Math.min(EYE_TEXELS - 2, Math.floor(ty));
    const at = (i: number, j: number) => heights[((y0 + j) * EYE_TEXELS + x0 + i) * 4];
    const alpha = (i: number, j: number) => heights[((y0 + j) * EYE_TEXELS + x0 + i) * 4 + 3];
    if (Math.min(alpha(0, 0), alpha(1, 0), alpha(0, 1), alpha(1, 1)) < 0.5) return null;
    const fx = tx - x0;
    const fy = ty - y0;
    return (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy;
  }

  // The eye's block: drawn small around it and copied back without stalling (this repo's rule for GPU reads).
  private updateEye(renderer: THREE.WebGLRenderer, ground: CaptureGround, inputs: GroundCaptureInputs, groundChanged: boolean, now: boolean): void {
    if (this.eyeReading) return;
    const across = Math.hypot(inputs.eye.x - this.eyeAsked.x, inputs.eye.z - this.eyeAsked.z);
    const changedHere = groundChanged || this.eyeStale;
    if (!changedHere && across < EYE_REFRESH_KM) return;
    // A patch changing under the block (as the view pans) waits for the copy gap, remembered; a new ground or a walk past it doesn't.
    if (!now && across < EYE_REFRESH_KM && performance.now() - this.eyeAskedAt < MIRROR_MIN_GAP_MS) {
      this.eyeStale = true;
      return;
    }
    this.eyeStale = false;
    this.eyeAskedAt = performance.now();
    this.eyeAsked.copy(inputs.eye);
    const half = EYE_SPAN_KM / 2;
    const rect = { minX: inputs.eye.x - half, maxX: inputs.eye.x + half, minY: -inputs.eye.z - half, maxY: -inputs.eye.z + half };
    this.render(renderer, ground, this.eyeTarget, new THREE.Vector4(0, 0, EYE_TEXELS, EYE_TEXELS), rect, inputs);
    const heights = new Float32Array(EYE_TEXELS * EYE_TEXELS * 4);
    const request = ++this.eyeRequest;
    this.eyeReading = true;
    void readTargetAsync(renderer, this.eyeTarget, 0, 0, EYE_TEXELS, EYE_TEXELS, heights).then(() => {
      this.eyeReading = false;
      if (request === this.eyeRequest) this.eyeBlock = { rect, heights };
    });
  }

  // A world rect into its window, split where it wraps past the texture's edge.
  private drawRect(renderer: THREE.WebGLRenderer, ground: CaptureGround, window: CaptureWindow, rect: Rect | null, inputs: GroundCaptureInputs, mirrored = true): void {
    if (!rect) return;
    const size = window.texelSize;
    const startX = Math.floor(rect.minX / size + 1e-6);
    const endX = Math.ceil(rect.maxX / size - 1e-6);
    const startY = Math.floor(rect.minY / size + 1e-6);
    const endY = Math.ceil(rect.maxY / size - 1e-6);
    const wrap = (value: number) => ((value % window.texels) + window.texels) % window.texels;
    for (let x = startX; x < endX; ) {
      const columns = Math.min(endX - x, window.texels - wrap(x));
      for (let y = startY; y < endY; ) {
        const rows = Math.min(endY - y, window.texels - wrap(y));
        const world = { minX: x * size, maxX: (x + columns) * size, minY: y * size, maxY: (y + rows) * size };
        const area = new THREE.Vector4(wrap(x), wrap(y), columns, rows);
        this.render(renderer, ground, window.target, area, world, inputs);
        if (mirrored) window.mirror.reduce(renderer, window.target.texture, area);
        y += rows;
      }
      x += columns;
    }
  }

  // The shown ground from straight above, over world rect into the target's pixel area, heights in red.
  private render(renderer: THREE.WebGLRenderer, ground: CaptureGround, target: THREE.WebGLRenderTarget, area: THREE.Vector4, rect: Rect, inputs: GroundCaptureInputs): void {
    // Looking down with -z up the screen, so screen x is world x and screen y is world -z.
    const camera = this.camera;
    camera.position.set(0, inputs.topY, 0);
    camera.up.set(0, 0, -1);
    camera.lookAt(0, inputs.bottomY, 0);
    Object.assign(camera, { left: rect.minX, right: rect.maxX, bottom: rect.minY, top: rect.maxY, near: 0, far: inputs.topY - inputs.bottomY });
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const uniforms = this.uniforms;
    uniforms.uCaptureHeight.value = 1;
    (uniforms.uCaptureEye.value as THREE.Vector3).copy(inputs.eye);
    const previousTarget = renderer.getRenderTarget();
    const previousColor = renderer.getClearColor(new THREE.Color());
    const previousAlpha = renderer.getClearAlpha();
    const shadowsNeeded = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate = false; // the sun's shadows never draw from this camera
    target.viewport.copy(area);
    target.scissor.copy(area);
    target.scissorTest = true;
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 0); // alpha 0: not drawn
    renderer.clear(true, true, false);
    ground.withCaptureMaterials(() => renderer.render(ground.group, camera));
    renderer.setClearColor(previousColor, previousAlpha);
    renderer.setRenderTarget(previousTarget);
    renderer.shadowMap.needsUpdate = shadowsNeeded;
    uniforms.uCaptureHeight.value = 0;
  }

  dispose(): void {
    this.near.target.dispose();
    this.far.target.dispose();
    this.near.mirror.dispose();
    this.far.mirror.dispose();
    this.eyeTarget.dispose();
  }
}

function clip(rect: Rect, bounds: Rect): Rect | null {
  const out = { minX: Math.max(rect.minX, bounds.minX), maxX: Math.min(rect.maxX, bounds.maxX), minY: Math.max(rect.minY, bounds.minY), maxY: Math.min(rect.maxY, bounds.maxY) };
  return out.minX < out.maxX && out.minY < out.maxY ? out : null;
}
