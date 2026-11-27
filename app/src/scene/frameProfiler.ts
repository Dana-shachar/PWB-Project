import type * as THREE from 'three';

// The Debug view's Timing readout: each part's real cost inside the real frame. Every draw call is bracketed by
// gl.finish (the GPU finishes all queued work), so the time between is that draw's own GPU and driver work; GPU timer
// queries read 0 on Chrome over Metal. Draws are named by the nearest object tagged with userData.timingPart.
// Finishing per draw slows the frame itself, so it runs only while Timing is the shown debug view.

const AVERAGE_FRAMES = 30; // costs are averaged over this many frames, about a second

class FrameProfiler {
  enabled = false;
  costs = new Map<string, number>(); // ms per frame, by part
  frameMs = 0; // the frame's length while measuring
  scriptMs = 0; // the frame's JavaScript outside drawing (updates, placement)
  prepMs = 0; // three.js's own work inside render calls outside the timed draws (culling, sorting, uploads)
  outsideMs = 0; // the frame's time outside our loop (browser, garbage collection, workers)
  private gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  private sums = new Map<string, number>();
  private frameSum = 0;
  private scriptSum = 0;
  private renderSum = 0;
  private drawsInRender = 0;
  private loopSum = 0;
  private inRender = false;
  private frames = 0;
  private outer: string | null = null; // a whole pass timed as one part (shadows, grade): draws inside add to it

  // Wraps the renderer's draw call and shadow pass once.
  install(renderer: THREE.WebGLRenderer): void {
    this.gl = renderer.getContext();
    const draw = renderer.renderBufferDirect.bind(renderer);
    renderer.renderBufferDirect = (...args: Parameters<typeof draw>) => {
      if (!this.enabled || this.outer) return draw(...args);
      const start = this.finish();
      draw(...args);
      this.add(partOf(args[4]), this.finish() - start);
    };
    const shadows = renderer.shadowMap.render.bind(renderer.shadowMap);
    renderer.shadowMap.render = (...args: Parameters<typeof shadows>) => this.pass('sun shadows', () => shadows(...args));
  }

  // Times a whole pass as one part.
  pass(part: string, run: () => void): void {
    if (!this.enabled || this.outer) {
      run();
      return;
    }
    this.outer = part;
    const start = this.finish();
    run();
    this.add(part, this.finish() - start);
    this.outer = null;
  }

  // Times a whole render call; its draws are still timed one by one inside it.
  render(run: () => void): void {
    if (!this.enabled) {
      run();
      return;
    }
    this.inRender = true;
    const start = this.finish();
    run();
    this.renderSum += this.finish() - start;
    this.inRender = false;
  }

  // Once per frame: its length, the JavaScript time spent outside drawing, and our loop's own length.
  endFrame(frameMs: number, scriptMs: number, loopMs: number): void {
    if (!this.enabled) return;
    this.frameSum += frameMs;
    this.scriptSum += scriptMs;
    this.loopSum += loopMs;
    if (++this.frames < AVERAGE_FRAMES) return;
    this.costs = new Map([...this.sums].map(([part, ms]) => [part, ms / this.frames]));
    this.frameMs = this.frameSum / this.frames;
    this.scriptMs = this.scriptSum / this.frames;
    this.prepMs = (this.renderSum - this.drawsInRender) / this.frames;
    this.outsideMs = (this.frameSum - this.loopSum) / this.frames;
    this.reset();
  }

  reset(): void {
    this.sums.clear();
    this.frameSum = 0;
    this.scriptSum = 0;
    this.renderSum = 0;
    this.drawsInRender = 0;
    this.loopSum = 0;
    this.frames = 0;
  }

  private finish(): number {
    this.gl?.finish();
    return performance.now();
  }

  private add(part: string, ms: number): void {
    this.sums.set(part, (this.sums.get(part) ?? 0) + ms);
    if (this.inRender) this.drawsInRender += ms;
  }
}

function partOf(object: THREE.Object3D): string {
  for (let current: THREE.Object3D | null = object; current; current = current.parent) {
    const part = current.userData.timingPart as string | undefined;
    if (part) return part;
  }
  return 'other';
}

export const frameProfiler = new FrameProfiler();
