// A grass blade (vegetation/grassField.ts), Ghost of Tsushima's procedural grass (Wohllaib, GDC 2021) in the vertex
// shader as SimonDev's Quick_Grass does it: place on the patch's jittered grid, read the ground and density, drop
// blades without grass, take the clump's facing, height and color (Voronoi), then shape a cubic Bezier blade.
// Functions from noise.glsl (hash1, hash2, perlinNoise) and groundCapture.glsl (groundAt).
uniform float uTime;
uniform float uWind; // the Atmosphere's Wind as a share of force 12's speed (treeLook.ts windShare)
uniform vec2 uWindDirection;
uniform sampler2D uGrassDensity; // treeScatter.ts densityMap: B where grass can grow, the trees' shade included
uniform float uGrassAmount; // Density
uniform float uBladeHeight; // meters
uniform float uBladeWidth; // meters
uniform vec3 uDetailMeters; // where each coarser level takes over (grassField.ts LEVELS); each doubles the width
uniform float uDrawMeters;
uniform float uFadeWidth; // Distance fade (propSettings.ts): grass fades over twice this share of its reach (0.4 at 0.2)
uniform float uPatchMeters; // grassField.ts PATCH_METERS: the finest patch, the grid every level's corners sit on
uniform float uSpotMeters; // the finest level's blade spacing, for each blade's own jitter
uniform vec2 uSlopeCos; // cosines of the slopes where grass is gone (x) and full (y), grassField.ts
uniform float uChunkSize;
uniform float uMaxHeight;
uniform float uHeightBase;
uniform float uElevationMin;
uniform float uElevationMax;
uniform vec4 uPlantZones; // vegetationSettings.ts zoneShare, as chunk.frag.glsl's plantZoneShare
attribute vec4 aBlade; // x, y meters from the patch's corner; z a random number; w how many coarser levels keep it (0 to 3)
varying vec3 vWorldPosition;
varying vec3 vWorldNormal;
varying float vAlong;
varying float vClump;
varying float vHueMix; // 0 the first hue, 1 the second: broad patches across the field, a little per clump
varying float vWeed; // 1 for a weed (Dana: taller, darker blades scattered through the grass)

const float METERS = 0.001; // world units are km
const float GRASS_EDGE_LOW = 0.2; // grass's edge sits where the map reaches this. TUNABLE
uniform float uEdgeFade; // Edge fade: the map range grass thins over at its edges, centered on GRASS_EDGE_LOW; chunk.frag.glsl matches it
// The edge wanders with noise a few meters across instead of following a height contour (Horizon Zero Dawn's dithered
// density; the moss's noise-broken edge). Matched in chunk.frag.glsl. TUNABLE
const float EDGE_NOISE = 0.12;
const float EDGE_NOISE_METERS = 6.0;
const float CLUMP_METERS = 1.2; // clump cell size. TUNABLE
const float WRAP_PATCHES = 960.0; // random numbers repeat every 960 patches (7.68 km, a whole number of clump cells)
const float CLUMP_FACING = 0.3; // how much a blade turns to its clump's facing. TUNABLE
const float CLUMP_HEIGHT = 0.35; // clumps differ in height by ± this share. TUNABLE
const float BLADE_HEIGHT = 0.3; // blades differ by ± this share within a clump. TUNABLE
// Wind as Quick_Grass's: noise at 0.25 per meter scrolling 1 unit a second (4 m/s here, along the wind) leans each
// blade from 0.25 to 1 of 1.25 rad, eased; a calm share keeps it moving with no wind. Calm share TUNABLE.
// Dana (2026-11-28): Quick_Grass's 1.25 rad read as rolling waves and too much lean, so the gusts are broader and slower,
// the lean smaller, and part of each blade's sway its own (a phase per blade), as Ghost of Tsushima's per-blade hash. TUNABLE
const float WIND_NOISE_SCALE = 0.08;
const float WIND_NOISE_SPEED = 0.3;
const float WIND_MAX_ANGLE = 0.8; // 0.45 barely moved (Dana, 2026-11-30)
const float OWN_SWAY = 0.45; // share of the sway from the blade's own phase
const float OWN_SWAY_SPEED = 2.6; // radians a second
const float CALM_SWAY = 0.2;
const float WEED_SHARE = 0.06; // share of blades that are weeds. TUNABLE
const float WEED_HEIGHT = 1.7; // a weed's height against the grass's (the earlier 0.5 m blades over 0.3 m). TUNABLE
const float WEED_WIDTH = 3.0; // weeds are broad leaves, not blades. TUNABLE
const float HUE_PATCH_METERS = 25.0; // the hue variation's patch size; chunk.frag.glsl's grass color matches it. TUNABLE
const float LOD_BLEND = 0.6; // share of the detail distance over which one level morphs into the next (Dana: a wider fade). TUNABLE
const float BLADE_JITTER = 0.5; // each blade moves up to this many spot spacings, so patches don't repeat. TUNABLE
const float ROUNDING = 0.6; // normals turned out at the blade's edges, so a flat strip shades round (Ghost of Tsushima). TUNABLE
const float GROUND_NORMAL = 0.35; // normals blended toward the ground's, so a field shades as one soft mass. TUNABLE

vec2 bezier(vec2 p0, vec2 p1, vec2 p2, vec2 p3, float t) {
  float u = 1.0 - t;
  return u * u * u * p0 + 3.0 * u * u * t * p1 + 3.0 * u * t * t * p2 + t * t * t * p3;
}
vec2 bezierTangent(vec2 p0, vec2 p1, vec2 p2, vec2 p3, float t) {
  float u = 1.0 - t;
  return 3.0 * u * u * (p1 - p0) + 6.0 * u * t * (p2 - p1) + 3.0 * t * t * (p3 - p2);
}

void hideBlade() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // outside the view: every vertex of the blade collapses here
  vWorldPosition = vec3(0.0);
  vWorldNormal = vec3(0.0, 1.0, 0.0);
  vAlong = 0.0;
  vClump = 0.0;
  vHueMix = 0.0;
  vWeed = 0.0;
}

void main() {
  // Every patch's corner sits on the finest patch grid (grassField.ts), so a blade's whole-cell index plus its offset is
  // the same at every detail level: a coarser level keeps a subset of the same blades. On a 4000 km chunk a world
  // position holds only about 0.25 m in float32, so random numbers come from this index (as noise.glsl shifts by cells).
  vec3 patchCorner = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec2 cornerIndex = floor(patchCorner.xz / (uPatchMeters * METERS) + 0.5);
  vec2 spotMeters = mod(cornerIndex, WRAP_PATCHES) * uPatchMeters + aBlade.xy;
  vec2 jitter = hash2(spotMeters * 0.731 + 3.1) * BLADE_JITTER * uSpotMeters; // Tsushima: jitter each lane
  // A blade coarser levels keep moves anywhere in its own block of stride x stride spots, so far levels don't show rows.
  jitter += (0.5 + 0.5 * hash2(spotMeters * 0.417 + 8.3)) * (exp2(aBlade.w) - 1.0) * uSpotMeters;
  vec2 offset = aBlade.xy + jitter;
  vec2 rootMeters = spotMeters + jitter;
  vec2 rootXZ = patchCorner.xz + offset * METERS;
  float distanceMeters = distance(cameraPosition.xz, rootXZ) / METERS;
#ifdef GRASS_CARD
  // The far grass picture (grassCard.ts): one patch at full density on flat ground, no fade.
  GroundSample ground;
  ground.found = true;
  ground.height = 0.0;
  ground.aboveWater = 1.0;
  ground.normal = vec3(0.0, 1.0, 0.0);
  float edgeHeight = 1.0;
#else
  if (distanceMeters > uDrawMeters) { hideBlade(); return; }

  // Ground, zones and density: no grass under water, on steep ground, or where the map has none (Tsushima: drop lanes).
  GroundSample ground = groundAt(rootXZ);
  if (!ground.found || ground.aboveWater < 0.0) { hideBlade(); return; }
  float relief = max(uElevationMax - uElevationMin, 1e-6);
  float raw = ground.height / max(uMaxHeight, 1e-6) - uHeightBase;
  float peak = 1.0 - smoothstep(uPlantZones.x, uPlantZones.x + uPlantZones.y, (raw - uElevationMin) / relief);
  float shore = smoothstep(uPlantZones.z, uPlantZones.w, ground.aboveWater / relief);
  // The map says where grass grows; inside that, cover is full (Dana: very dense where it appears), with a soft edge.
  // Steeper ground holds less grass, fading over a band of slopes instead of a cut (Dana: no harsh edge on hills).
  float slopeShare = smoothstep(uSlopeCos.x, uSlopeCos.y, ground.normal.y);
  float suits = texture2D(uGrassDensity, rootXZ / uChunkSize + 0.5).b * peak * shore * slopeShare;
  suits += EDGE_NOISE * clamp(perlinNoise(rootXZ / METERS / EDGE_NOISE_METERS, 3.0) * 1.4, -1.0, 1.0);
  // At its edge grass gets shorter, not sparser (Ghost of Tsushima: type and height from the texture at each blade);
  // the count only thins over a narrow band, so an edge never reads as scattered single blades.
  float edgeStart = GRASS_EDGE_LOW - 0.5 * uEdgeFade;
  float edgeHeight = smoothstep(edgeStart, GRASS_EDGE_LOW + 2.0 * uEdgeFade, suits);
  float density = smoothstep(edgeStart, GRASS_EDGE_LOW + 0.5 * uEdgeFade, suits) * uGrassAmount;
  float keepRoll = hash1(spotMeters * 1.37 + 11.0);
  if (keepRoll >= density) { hideBlade(); return; }
#endif

  // The clump: nearest jittered point on a grid (Voronoi), its own facing, height and color.
  vec2 clumpSpace = rootMeters / CLUMP_METERS;
  vec2 cell = floor(clumpSpace);
  float nearest = 1e9;
  vec2 clumpId = cell;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 id = cell + vec2(float(i), float(j));
      vec2 point = id + 0.5 + 0.45 * hash2(id);
      float d = distance(clumpSpace, point);
      if (d < nearest) { nearest = d; clumpId = id; }
    }
  }
  float clumpHash = hash1(clumpId + 7.0);
  float clumpAngle = hash1(clumpId + 3.0) * 6.2832;
  float bladeAngle = aBlade.z * 6.2832;
  float angle = mix(bladeAngle, clumpAngle, CLUMP_FACING);
  float bladeHash = hash1(rootMeters + 5.0);

  // Shrinks away over the last fifth of the draw distance (as rocks and trees do).
  // Blades thin out gradually from about a fifth of their reach to its end, never in a short band (Dana: "extend the
  // fade a lot more"). Distance fade widens it further toward the eye. TUNABLE
  float shown = 1.0 - smoothstep(max(0.2 - 0.2 * uFadeWidth, 0.05) * uDrawMeters, uDrawMeters, distanceMeters);
  // Ghost of Tsushima's LOD transition: before the coarser level takes over, the blades it keeps widen to its width and the
  // ones it drops shrink away, so the switch at the patch edge changes nothing on screen.
  vec3 lodBlend = smoothstep((1.0 - LOD_BLEND) * uDetailMeters, uDetailMeters, vec3(distanceMeters));
  vec3 kept = vec3(step(0.5, aBlade.w), step(1.5, aBlade.w), step(2.5, aBlade.w));
  shown *= mix(1.0, kept.x, lodBlend.x) * mix(1.0, kept.y, lodBlend.y) * mix(1.0, kept.z, lodBlend.z);
#ifdef GRASS_CARD
  shown = 1.0;
  lodBlend = vec3(0.0);
#endif
  float weed = step(hash1(spotMeters * 0.37 + 29.0), WEED_SHARE);
  float height = mix(0.3, 1.0, edgeHeight) * mix(1.0, WEED_HEIGHT, weed) * uBladeHeight * (1.0 + CLUMP_HEIGHT * (2.0 * clumpHash - 1.0)) * (1.0 + BLADE_HEIGHT * (2.0 * bladeHash - 1.0)) * shown;
  float width = mix(1.0, 2.0, lodBlend.x * kept.x) * mix(1.0, 2.0, lodBlend.y * kept.y) * mix(1.0, 2.0, lodBlend.z * kept.z) * mix(1.0, WEED_WIDTH, weed) * uBladeWidth * mix(0.8, 1.2, aBlade.z) * shown;

  // The blade in its own plane (forward, up): a cubic Bezier whose tip is set by tilt and middle by bend (Tsushima).
  float tilt = mix(0.15, 0.55, hash1(rootMeters + 9.0)) * mix(1.0, 0.4, weed); // weeds stand more upright
  tilt += 0.1 * perlinNoise(vec2(uTime * 0.35) + rootMeters * 1.37, 0.0) * 1.4; // Quick_Grass's lean animation, always on
  float bend = mix(0.2, 0.7, hash1(rootMeters + 13.0));
  vec2 p0 = vec2(0.0);
  vec2 p3 = vec2(sin(tilt), cos(tilt)) * height;
  vec2 p1 = vec2(0.0, 0.5 * height);
  vec2 p2 = vec2(p3.x * bend, p3.y);
  float t = position.y;
  vec2 curve = bezier(p0, p1, p2, p3, t);
  vec2 slope = bezierTangent(p0, p1, p2, p3, t);

  vec3 forward = vec3(cos(angle), 0.0, sin(angle));
  vec3 side = vec3(-forward.z, 0.0, forward.x);
  vec3 up = vec3(0.0, 1.0, 0.0);
  vec3 local = forward * curve.x + up * curve.y + side * position.x * width * (1.0 - t);

  // Wind: the blade leans downwind, more toward the tip, in gusts rolling across the field; its length is kept
  // (GPU Gems 3 ch. 16's rescale, as the trees bend).
  vec2 windPoint = rootMeters * WIND_NOISE_SCALE - uWindDirection * uTime * WIND_NOISE_SPEED;
  float windNoise = clamp(perlinNoise(windPoint, 0.0) * 1.4, -1.0, 1.0); // Perlin spans about ±0.7
  float ownSway = sin(uTime * OWN_SWAY_SPEED * mix(0.8, 1.2, bladeHash) + bladeHash * 6.2832);
  float windAngle = mix(0.25, 1.0, 0.5 * mix(windNoise, ownSway, OWN_SWAY) + 0.5);
  windAngle = windAngle * windAngle * WIND_MAX_ANGLE * mix(CALM_SWAY, 1.0, min(uWind, 1.0));
  float lean = height * sin(windAngle) * t * t;
  float bladeLength = length(local);
  local += vec3(uWindDirection.x, 0.0, uWindDirection.y) * lean;
  local = normalize(local + vec3(0.0, 1e-6, 0.0)) * bladeLength;

  // Normal: across the curve, turned out at the edges, softened toward the ground's.
  vec3 tangent = normalize(forward * slope.x + up * slope.y + vec3(uWindDirection.x, 0.0, uWindDirection.y) * sin(windAngle) * 2.0 * t);
  vec3 normal = normalize(cross(side, tangent));
  normal = normalize(normal + side * sign(position.x) * ROUNDING * (1.0 - t));
  normal = normalize(mix(normal, ground.normal, GROUND_NORMAL));

  // Drawn relative to the camera (as the trees): the root through modelViewMatrix, the blade's own shape added after.
  vec3 rootLocal = vec3(offset.x * METERS, ground.height, offset.y * METERS);
  vec3 viewRoot = (modelViewMatrix * vec4(rootLocal, 1.0)).xyz;
  vWorldPosition = vec3(rootXZ.x, ground.height, rootXZ.y) + local * METERS;
  vWorldNormal = normal;
  vAlong = t;
  vClump = clumpHash;
  vHueMix = clamp(0.5 + 1.2 * perlinNoise(rootXZ / METERS / HUE_PATCH_METERS, 0.0) + 0.3 * (clumpHash - 0.5), 0.0, 1.0);
#ifdef GRASS_CARD
  vHueMix = clumpHash; // both hues in the picture; the ground tints it by the field's broad hue patches
#endif
  vWeed = weed;
  gl_Position = projectionMatrix * vec4(viewRoot + mat3(viewMatrix) * (local * METERS), 1.0);
}
