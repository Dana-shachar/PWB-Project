// The water's level under a point of the land chunk, shared by chunk.frag.glsl and groundCapture.frag.glsl.
uniform float uSeaLevel;
uniform float uLakeCells; // the lake map's width in cells
uniform sampler2D uChunkLakeLevels; // voxel/chunkLakes.ts: R the lake level per cell, -1000 off every lake, B the ground

// The nearest water's level (raw) at chunk uv: the cell's own lake, else a neighboring one's (a shore), and the sea
// where the cell joins it.
float waterLevelAt(vec2 chunkUv) {
  float waterLevel = uSeaLevel;
  if (uLakeCells >= 2.0) {
    vec2 cell = floor(chunkUv * (uLakeCells - 1.0) + 0.5);
    vec4 own = texture2D(uChunkLakeLevels, (cell + 0.5) / uLakeCells);
    float lake = own.r;
    if (lake <= -999.0) {
      lake = max(max(texture2D(uChunkLakeLevels, (cell + vec2(1.0, 0.0) + 0.5) / uLakeCells).r, texture2D(uChunkLakeLevels, (cell + vec2(-1.0, 0.0) + 0.5) / uLakeCells).r),
                 max(texture2D(uChunkLakeLevels, (cell + vec2(0.0, 1.0) + 0.5) / uLakeCells).r, texture2D(uChunkLakeLevels, (cell + vec2(0.0, -1.0) + 0.5) / uLakeCells).r));
    }
    waterLevel = max(own.b <= uSeaLevel ? uSeaLevel : -1.0e9, lake);
  }
  return waterLevel;
}
