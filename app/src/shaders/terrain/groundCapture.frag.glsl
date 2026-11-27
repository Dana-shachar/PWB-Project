// The land chunk drawn from above for voxel/groundCapture.ts, with chunk.vert.glsl: per texel the world height (R),
// the raw height above the nearest water (G), and 1 where drawn (A). Unlit, so it never touches the scene's lights.
uniform float uMaxHeight;
uniform float uHeightBase;
uniform float uWaterOn;
uniform float uChunkSize;
varying vec3 vWorldPosition;
varying float vIsTopSurface;

void main() {
  // Only the top surface: the walls stand under it, and the base's bottom faces away.
  if (vIsTopSurface < 0.5) discard;
  float raw = vWorldPosition.y / max(uMaxHeight, 1e-9) - uHeightBase;
  float water = uWaterOn > 0.5 ? waterLevelAt(vWorldPosition.xz / uChunkSize + 0.5) : -1.0e6; // no water with Water off
  gl_FragColor = vec4(vWorldPosition.y, raw - water, 0.0, 1.0);
}
