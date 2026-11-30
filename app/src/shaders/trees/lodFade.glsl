// A dissolve between detail levels, and the last level dissolving away as it gets too small to see (Unity LODGroup's cross-fade; SpeedTree dithers into its billboards): within a band
// past a level's threshold both levels draw, each keeping the complementary pixels of one screen-space noise.
uniform vec3 uLodBand; // x this level's lowest size on screen (pixels), y the next finer level's (0 none), z 1 for the last level
uniform float uFadeWidth; // Distance fade (propSettings.ts): widens both bands below
const float CROSS_FADE = 0.25; // between detail levels: a fixed band, so Distance fade never dissolves near plants (treeScatter.ts LOD_CROSS_FADE)
const float SIZE_FADE = 10.0; // the last level dissolves away over MIN × (1 + SIZE_FADE × Distance fade), as rock.vert.glsl

// Jimenez 2014, interleaved gradient noise ("Next Generation Post Processing in Call of Duty: Advanced Warfare").
float lodNoise() {
  return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
}

// pixels: the plant's size on screen, measured as treeScatter.ts recheck does.
bool lodFadeDiscard(float pixels) {
  float noise = lodNoise();
  float crossBand = CROSS_FADE;
  float fadeOut = uLodBand.z > 0.5 ? SIZE_FADE * uFadeWidth : crossBand;
  // Fading out toward the coarser level below.
  if (uLodBand.x > 0.0 && pixels < uLodBand.x * (1.0 + fadeOut) && noise >= (pixels - uLodBand.x) / (uLodBand.x * fadeOut)) return true;
  // Fading in under the finer level above: the pixels it doesn't keep.
  if (uLodBand.y > 0.0 && pixels >= uLodBand.y && noise < (pixels - uLodBand.y) / (uLodBand.y * crossBand)) return true;
  return false;
}
