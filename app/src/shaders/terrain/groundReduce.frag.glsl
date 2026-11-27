// One cell of the ground mirror (voxel/groundCapture.ts): the lowest and highest drawn ground over its capture texels
// (CDLOD keeps each node's min and max height, Strugar 2010). A 1 only when every texel under it was drawn.
uniform sampler2D uCapture;
uniform float uTexels; // the capture's texels across
uniform float uCellTexels; // capture texels per cell, across

void main() {
  vec2 first = floor(gl_FragCoord.xy) * uCellTexels;
  float lowest = 1e20;
  float highest = -1e20;
  float drawn = 1.0;
  for (int j = 0; j < 4; j++) {
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uCellTexels || float(j) >= uCellTexels) continue;
      vec4 texel = texture2D(uCapture, (first + vec2(float(i), float(j)) + 0.5) / uTexels);
      if (texel.a < 0.5) drawn = 0.0;
      lowest = min(lowest, texel.r);
      highest = max(highest, texel.r);
    }
  }
  gl_FragColor = vec4(lowest, highest, 0.0, drawn);
}
