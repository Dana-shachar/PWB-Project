// A dissolve between detail levels (Unity LODGroup's cross-fade; SpeedTree dithers into its billboards): within a band
// past a level's threshold both levels draw, each keeping the complementary pixels of one screen-space noise.
uniform vec3 uLodBand; // x this level's lowest size on screen (pixels), y the next finer level's (0 none), z band share

// Jimenez 2014, interleaved gradient noise ("Next Generation Post Processing in Call of Duty: Advanced Warfare").
float lodNoise() {
  return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
}

// pixels: the plant's size on screen, measured as treeScatter.ts recheck does.
bool lodFadeDiscard(float pixels) {
  float noise = lodNoise();
  // Fading out toward the coarser level below.
  if (uLodBand.x > 0.0 && pixels < uLodBand.x * (1.0 + uLodBand.z) && noise >= (pixels - uLodBand.x) / (uLodBand.x * uLodBand.z)) return true;
  // Fading in under the finer level above: the pixels it doesn't keep.
  if (uLodBand.y > 0.0 && pixels >= uLodBand.y && noise < (pixels - uLodBand.y) / (uLodBand.y * uLodBand.z)) return true;
  return false;
}
