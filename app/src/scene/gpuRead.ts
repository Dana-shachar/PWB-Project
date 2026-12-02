import * as THREE from 'three';

// Reads a float render target back to the CPU without stalling the frame: into a pixel buffer, a fence, polled until the
// GPU is done, then copied out (MDN's WebGL best practices, as three.js's readRenderTargetPixelsAsync). Unlike three.js it
// skips the readable-type check, whose getParameter is a synchronous round trip to Chrome's GPU process: 78 to 82 ms per
// read while walking (measured 2026-11-30). Only for RGBA float targets, which EXT_color_buffer_float makes readable.
const POLL_MS = 4;
// How long the last copy-out took: it waits behind the GPU's queued frames, so a long one means the GPU is backed up
// and callers should copy less often (voxel/groundCapture.ts).
export const readTiming = { lastMs: 0 };

export function readTargetAsync(renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget, x: number, y: number, width: number, height: number, buffer: Float32Array): Promise<void> {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const framebuffer = (renderer.properties.get(target) as { __webglFramebuffer?: WebGLFramebuffer }).__webglFramebuffer;
  if (!framebuffer) return Promise.reject(new Error('readTargetAsync: the target has not been drawn yet'));
  // Bound through three.js's state, never raw: its cache skips a bind it thinks is done, so a raw bind left later frames
  // drawing into this target, shown as black frames while panning (Dana, 2026-12-01). Put back as three.js's reader does.
  const current = renderer.getRenderTarget();
  const currentFramebuffer = current ? ((renderer.properties.get(current) as { __webglFramebuffer?: WebGLFramebuffer }).__webglFramebuffer ?? null) : null;
  renderer.state.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  const pixels = gl.createBuffer();
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pixels);
  gl.bufferData(gl.PIXEL_PACK_BUFFER, buffer.byteLength, gl.STREAM_READ);
  gl.readPixels(x, y, width, height, gl.RGBA, gl.FLOAT, 0);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  renderer.state.bindFramebuffer(gl.FRAMEBUFFER, currentFramebuffer);
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  return new Promise((resolve, reject) => {
    if (!sync) {
      gl.deleteBuffer(pixels);
      reject(new Error('readTargetAsync: no fence'));
      return;
    }
    const poll = () => {
      // getSyncParameter answers from the client, never waiting on the GPU.
      if (gl.getSyncParameter(sync, gl.SYNC_STATUS) !== gl.SIGNALED) {
        setTimeout(poll, POLL_MS);
        return;
      }
      gl.deleteSync(sync);
      const copyStart = performance.now();
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pixels);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, buffer);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      gl.deleteBuffer(pixels);
      const copyMs = performance.now() - copyStart;
      readTiming.lastMs = copyMs;
      resolve();
    };
    setTimeout(poll, POLL_MS);
  });
}
