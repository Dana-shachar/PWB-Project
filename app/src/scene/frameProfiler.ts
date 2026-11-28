import type * as THREE from 'three';

// The Debug view's Timing readout. Chrome won't time single draws on the GPU, so each part's GPU cost is measured by
// drawing it with a one-color shader for a few frames in turn (a sweep) and reading how far the frame's GPU time drops (timer query,
// EXT_disjoint_timer_query_webgl2). Draws are named by the nearest object tagged with userData.timingPart.
// Runs only while Timing is the shown debug view.

const STEP_FRAMES = 24; // frames per sweep step
const SETTLE_FRAMES = 6; // the first frames of a step aren't counted: the change takes a frame or two to show
const AVERAGE_FRAMES = 30; // CPU numbers are averaged over this many frames, about a second
const SMOOTHING = 0.15; // each counted frame's weight in the running GPU averages

class FrameProfiler {
  enabled = false;
  gpuMs = 0; // the GPU's time per frame with everything drawn
  partGpuMs = new Map<string, number>(); // how much each part adds to it
  frameMs = 0; // time between frames
  scriptMs = 0; // our JavaScript outside drawing (updates, placement)
  drawCallsMs = 0; // the CPU's time issuing draws (three.js's render calls)
  outsideMs = 0; // the frame's time outside our loop (browser, garbage collection, waiting on the GPU)
  private gl: WebGL2RenderingContext | null = null;
  private timer: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null = null;
  private queries: { query: WebGLQuery; step: string }[] = [];
  private frameQuery: { query: WebGLQuery; step: string } | null = null;
  private parts = new Set<string>(); // every part seen drawing, swept in turn
  private averages = new Map<string, number>(); // GPU ms by sweep step: 'all', or a part left out
  private steps: string[] = [];
  private stepFrame = 0;
  private skipped: string | null = null; // the part left out this frame
  private paused = false; // draws that aren't part of the frame (bakes) are never swept
  private frames = 0;
  private frameSum = 0;
  private scriptSum = 0;
  private renderSum = 0;
  private loopSum = 0;

  // Wraps the renderer's draw call and shadow pass once, so a swept part's draws can be left out.
  install(renderer: THREE.WebGLRenderer): void {
    this.gl = renderer.getContext() as WebGL2RenderingContext;
    const draw = renderer.renderBufferDirect.bind(renderer);
    renderer.renderBufferDirect = (...args: Parameters<typeof draw>) => {
      if (this.enabled && !this.paused) {
        const part = partOf(args[4]);
        this.parts.add(part);
        // Drawn flat rather than left out, so it still hides what's behind it and the drop is its own shading.
        if (part === this.skipped) {
          const flat = flatVersion(args[3]);
          if (flat) draw(args[0], args[1], args[2], flat, args[4], args[5]);
          return;
        }
      }
      draw(...args);
    };
    const shadows = renderer.shadowMap.render.bind(renderer.shadowMap);
    renderer.shadowMap.render = (...args: Parameters<typeof shadows>) => {
      if (this.enabled) {
        this.parts.add('sun shadows');
        if (this.skipped === 'sun shadows') return;
      }
      shadows(...args);
    };
  }

  // Advances the sweep, collects finished GPU timers and starts this frame's.
  beginFrame(): void {
    const gl = this.gl;
    if (!this.enabled || !gl) return;
    this.timer ??= gl.getExtension('EXT_disjoint_timer_query_webgl2');
    if (!this.timer) return;
    const disjoint = gl.getParameter(this.timer.GPU_DISJOINT_EXT);
    this.queries = this.queries.filter(({ query, step }) => {
      if (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) return true;
      if (!disjoint) {
        const ms = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
        const previous = this.averages.get(step);
        this.averages.set(step, previous === undefined ? ms : previous + (ms - previous) * SMOOTHING);
      }
      gl.deleteQuery(query);
      return false;
    });
    this.gpuMs = this.averages.get('all') ?? 0;
    for (const part of this.parts) {
      const without = this.averages.get(part);
      if (without !== undefined) this.partGpuMs.set(part, Math.max(0, this.gpuMs - without));
    }
    // Steps alternate with everything drawn, so each part is compared with a fresh full frame.
    if (++this.stepFrame >= STEP_FRAMES || this.steps.length === 0) {
      this.stepFrame = 0;
      this.steps.shift();
      if (this.steps.length === 0) this.steps = [...this.parts].flatMap((part) => ['all', part]).concat('all');
    }
    this.skipped = this.steps[0] === 'all' ? null : this.steps[0];
    const query = gl.createQuery();
    if (!query) return;
    gl.beginQuery(this.timer.TIME_ELAPSED_EXT, query);
    this.frameQuery = { query, step: this.stepFrame >= SETTLE_FRAMES ? this.steps[0] : '' };
  }

  // Runs draws that aren't part of the shown frame (a bake), so the sweep never flattens them.
  untimed(run: () => void): void {
    this.paused = true;
    try {
      run();
    } finally {
      this.paused = false;
    }
  }

  // Times the CPU side of a render call.
  render(run: () => void): void {
    if (!this.enabled) {
      run();
      return;
    }
    const start = performance.now();
    run();
    this.renderSum += performance.now() - start;
  }

  // Once per frame: ends its GPU timer and averages the CPU numbers.
  endFrame(frameMs: number, scriptMs: number, loopMs: number): void {
    if (this.frameQuery && this.timer && this.gl) {
      this.gl.endQuery(this.timer.TIME_ELAPSED_EXT);
      if (this.frameQuery.step) this.queries.push(this.frameQuery);
      else this.gl.deleteQuery(this.frameQuery.query);
      this.frameQuery = null;
    }
    if (!this.enabled) return;
    this.frameSum += frameMs;
    this.scriptSum += scriptMs;
    this.loopSum += loopMs;
    if (++this.frames < AVERAGE_FRAMES) return;
    this.frameMs = this.frameSum / this.frames;
    this.scriptMs = this.scriptSum / this.frames;
    this.drawCallsMs = this.renderSum / this.frames;
    this.outsideMs = (this.frameSum - this.loopSum) / this.frames;
    this.frames = this.frameSum = this.scriptSum = this.renderSum = this.loopSum = 0;
  }

  reset(): void {
    this.skipped = null;
    this.steps = [];
    this.parts.clear();
    this.averages.clear();
    this.partGpuMs.clear();
    this.frames = this.frameSum = this.scriptSum = this.renderSum = this.loopSum = 0;
  }
}

// A shader material's twin with the same vertices and a one-color pixel shader; other materials are just left out.
const flatVersions = new WeakMap<THREE.Material, THREE.ShaderMaterial | null>();
function flatVersion(material: THREE.Material): THREE.ShaderMaterial | null {
  if (!flatVersions.has(material)) {
    const shader = (material as THREE.ShaderMaterial).isShaderMaterial ? (material as THREE.ShaderMaterial) : null;
    const flat = shader ? shader.clone() : null;
    if (flat && shader) {
      flat.uniforms = shader.uniforms;
      flat.fragmentShader = 'void main() { gl_FragColor = vec4(0.5); }';
    }
    flatVersions.set(material, flat);
  }
  return flatVersions.get(material) ?? null;
}

function partOf(object: THREE.Object3D): string {
  for (let current: THREE.Object3D | null = object; current; current = current.parent) {
    const part = current.userData.timingPart as string | undefined;
    if (part) return part;
  }
  return 'other';
}

export const frameProfiler = new FrameProfiler();
