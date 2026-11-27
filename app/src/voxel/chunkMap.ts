import * as THREE from 'three';

// The walk map (Dana, 2026-11-04): the chunk seen from straight above with the scene's own materials, so the land, lakes
// and sea look as they do in the view, drawn into a small image only when asked, never every frame. The image stays on
// the GPU and is drawn onto the canvas under the map's box each frame (draw), as engines draw a minimap's render
// target straight into the UI; nothing is copied back.
const MAP_PIXELS = 256; // Inferred, TUNABLE

export interface ChunkMap {
  // Onto the canvas at a rect in CSS pixels, bottom-left origin, north (-z) up; nothing before the first image.
  draw(renderer: THREE.WebGLRenderer, left: number, bottom: number, width: number, height: number): void;
  // overrideView sets the view-dependent uniforms (eye, haze) for the overhead camera and returns a function that restores them.
  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, chunkSize: number, terrainTop: number, overrideView: (eye: THREE.Vector3) => () => void): void;
  dispose(): void;
}

export function createChunkMap(): ChunkMap {
  const target = new THREE.WebGLRenderTarget(MAP_PIXELS, MAP_PIXELS);
  const camera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.1, 10);
  camera.up.set(0, 0, -1);
  // The image as is, with no color conversion, as the copied pixels used to show.
  const quadScene = new THREE.Scene();
  const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { uMap: { value: target.texture } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D uMap; varying vec2 vUv; void main() { gl_FragColor = texture2D(uMap, vUv); }',
    depthTest: false,
    depthWrite: false,
  }));
  quad.frustumCulled = false;
  quadScene.add(quad);
  let drawn = false;

  return {
    draw(renderer, left, bottom, width, height) {
      if (!drawn) return;
      renderer.setRenderTarget(null);
      renderer.setViewport(left, bottom, width, height);
      renderer.setScissor(left, bottom, width, height);
      renderer.setScissorTest(true);
      renderer.render(quadScene, quadCamera);
    },
    render(renderer, scene, chunkSize, terrainTop, overrideView) {
      const half = chunkSize / 2;
      const height = Math.max(terrainTop, 1) * 3;
      camera.left = -half;
      camera.right = half;
      camera.top = half;
      camera.bottom = -half;
      camera.near = height * 0.01;
      camera.far = height * 2 + chunkSize;
      camera.position.set(0, height, 0);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      const restore = overrideView(camera.position);
      const previous = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      renderer.clear(); // the shared renderer doesn't auto-clear; an uncleared depth reads as "nearest" in reversed depth
      renderer.render(scene, camera);
      renderer.setRenderTarget(previous);
      restore();
      drawn = true;
    },
    dispose() {
      target.dispose();
      quad.geometry.dispose();
      (quad.material as THREE.Material).dispose();
    },
  };
}
