// A tree's trunk or leaves (trees/treeLook.ts). Leaves bend their normals outward from the canopy's center, so the
// crown shades as one soft mass (stylized foliage's spherical normals, BIOME-PLAN.md Trees).
uniform float uIsLeaf;
uniform vec3 uCanopyCenter; // local
uniform float uNormalBend; // 0 the part's own normal, 1 the canopy sphere's
uniform float uTime;
uniform float uWind; // the Atmosphere's Wind as a share of force 12's speed
uniform vec2 uWindDirection; // across the ground (x, z)
uniform float uBendHeight; // 1 / the tree's height
uniform float uMainBend; // the tip's sway at full wind, this tree's own stiffness included
uniform float uLeafEdge; // leaf edge flutter at full wind
uniform float uLeafBob; // whole-leaf bob at full wind
uniform float uLeafSize; // longer, slower swings for bigger leaves (Zioma: heavier parts sway at a lower frequency)
uniform float uHighWind; // 0 up to force 8, rising smoothly to 1 at force 20: the high-wind protections blend in
uniform float uMaxLean; // the most the tip may move once the protections are on, as a share of the tree's height
uniform float uTreeSize; // the tree's bounding radius
uniform float uDrawDistance; // chunk trees: world units; they fade over its last Distance fade share
uniform float uDetailNear; // camera distance in tree sizes: leaf flutter in full nearer, none past far (small motion
uniform float uDetailFar; // reads only up close; the whole-tree sway shows from afar)
attribute float aShade;
attribute float aPhase; // leaves: per-leaf wind phase (Crysis's green channel); trunk has none
attribute float aAlong; // leaf parts: base 0 to tip 1 (trees/leafParts.ts); trunk has none, reads 0
varying vec3 vWorldPosition;
varying vec3 vWorldNormal;
varying vec3 vLocal;
varying float vShade;
varying float vAlong;
#ifdef CHUNK_TREE
uniform float uPlantExtent; // meters, the size placement measures on screen (treeScatter.ts recheck)
uniform float uPlantHeight; // meters
uniform float uLodPixels; // screen pixels per world unit at distance 1
uniform float uSinkShare; // placement sinks a plant by this share of its height (treeScatter.ts SINK_SHARE)
uniform float uSkipSteep; // 1 for trees, which skip ground steeper than uMaxSlopeCos; shrubs grow on cliffs
uniform float uMaxSlopeCos;
uniform float uFadeWidth; // propSettings.ts fadeWidth
varying float vLodPixels;
varying float vDistanceFade; // 1 inside the draw distance's fade band start, 0 at its end: dissolved in tree.frag.glsl
#endif

// Crysis's waves (GPU Gems 3 ch. 16, listing 16-1): triangle waves smoothed by a cubic.
const float WAVE_SPAN = 0.06; // phase change along one leaf length: small, so a leaf flexes as one long curve. TUNABLE
const float GUST_PEAK = 3.0; // a full gust sways this many times the calm sway, easing to GUST_PEAK_HIGH in high wind. TUNABLE
const float GUST_PEAK_HIGH = 1.5;
const float DETAIL_TIME = 1.0; // the leaf waves' speed against Crysis's (0.5 read as slow motion, Dana 2026-12-01). TUNABLE
const float SLOWEST_PERIOD = 0.6; // big leaves sway at most this much slower (0.35 gave 7 s swings on chunk trees). TUNABLE
const float LEAF_SIZE_REF = 2.0; // a leaf this size swings at DETAIL_TIME; bigger ones slower, as a pendulum (1/√length). TUNABLE

vec4 smoothCurve(vec4 x) { return x * x * (3.0 - 2.0 * x); }
vec4 triangleWave(vec4 x) { return abs(fract(x + 0.5) * 2.0 - 1.0); }
vec4 smoothTriangleWave(vec4 x) { return smoothCurve(triangleWave(x)); }

// Gusts (the wind's own variation, Crysis's CPU side; SpeedTree's gust settings): two slow smoothed waves at unrelated
// speeds, offset by the tree's position so a gust passes across trees; calm near 1, up to 1 + GUST_PEAK * wind.
float gustFactor(vec3 origin) {
  float offset = dot(origin.xz, uWindDirection) * 0.02;
  vec4 waves = smoothTriangleWave(vec4(uTime * 0.13 - offset, uTime * 0.047 - offset + 0.37, 0.0, 0.0));
  float gust = waves.x * waves.y; // high only when both waves are high: short bursts between calm stretches
  return 1.0 + mix(GUST_PEAK, GUST_PEAK_HIGH, uHighWind) * uWind * gust * gust;
}

void main() {
  // On the chunk each tree is one copy of its model (vegetation/treeScatter.ts): three.js's instance matrix places it.
  #ifdef USE_INSTANCING
    mat4 treeMatrix = modelMatrix * instanceMatrix;
  #else
    mat4 treeMatrix = modelMatrix;
  #endif
  vec3 objectNormal = normal;
  vec3 bent = position;
  float gust = gustFactor((treeMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz);
  if (uIsLeaf > 0.5) {
    // Detail bending (listing 16-2): edges flutter along the normal, leaves bob up and down; the base-to-tip share
    // stands in for Crysis's painted edge and leaf stiffness, so bases hold still.
    // Long waves in time and space: the period grows with leaf size, the phase changes little along a leaf (its
    // wavelength spans the whole part), Crysis's fastest frequency is left out, and wind mostly grows the sway.
    float objectPhase = fract(dot((treeMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz, vec3(0.13)));
    #ifdef USE_INSTANCING
      objectPhase = fract(objectPhase * 977.0); // chunk trees stand meters apart in kilometer units: spread their phases
    #endif
    float branchPhase = aPhase * 6.2832 + objectPhase;
    float vertexPhase = branchPhase + dot(position, vec3(WAVE_SPAN / max(uLeafSize, 0.1)));
    float period = sqrt(LEAF_SIZE_REF / max(uLeafSize, 0.1));
    float speed = DETAIL_TIME * clamp(period, SLOWEST_PERIOD, 1.2) * (1.0 + 0.2 * min(uWind, 1.0));
    vec2 wavesIn = uTime * speed + vec2(vertexPhase, branchPhase);
    vec4 waves = (fract(wavesIn.xxyy * vec4(0.793, 0.375, 0.375, 0.193)) * 2.0 - 1.0);
    waves = smoothTriangleWave(waves);
    vec2 wavesSum = waves.xz + waves.yw;
    // Bends gradually toward the tip; in high wind, blends toward bending only near the base, so big parts don't stretch.
    float atten = mix(aAlong * aAlong, smoothstep(0.0, 0.4, aAlong), uHighWind);
    // Crysis moves edges along each vertex's normal (flat leaf cards); our parts are tubes closing to a point, so a
    // per-leaf direction keeps every vertex of a leaf moving together and its tip sharp.
    vec2 leafSide = vec2(cos(aPhase * 6.2832), sin(aPhase * 6.2832));
    float near = 1.0 - smoothstep(uDetailNear, uDetailFar, distance(cameraPosition, (treeMatrix * vec4(position, 1.0)).xyz) / max(uTreeSize * length(treeMatrix[1].xyz), 1e-6));
    bent.xz += wavesSum.x * atten * uLeafEdge * uWind * gust * leafSide * near;
    bent.y += wavesSum.y * atten * uLeafBob * uWind * gust * near;
  }
  // Main bending (listing 16-3): the whole tree leans along the wind, more with height, then rescaled to its distance
  // from the base so the motion stays a limited swing.
  float bend = bent.y * uBendHeight + 1.0;
  bend *= bend;
  bend = bend * bend - bend;
  float length0 = length(bent);
  float lean = uMainBend * uWind * gust;
  lean = mix(lean, min(lean, uMaxLean), uHighWind); // capped only as high wind blends in
  bent.xz += uWindDirection * (lean / 12.0) * bend;
  bent = normalize(bent + vec3(0.0, 1e-6, 0.0)) * length0;
  if (uIsLeaf > 0.5) {
    vec3 sphereNormal = normalize(position - uCanopyCenter + vec3(0.0, 1e-4, 0.0));
    objectNormal = normalize(mix(normal, sphereNormal, uNormalBend));
  }
  vec4 world = treeMatrix * vec4(bent, 1.0); // for shading only; drawn camera-relative below
  // Drawn relative to the camera (Unreal's translated world space, Cesium's relative to eye): the base goes through
  // modelViewMatrix, built in double precision on the CPU, and the small sway is added after. Added to world positions
  // hundreds of km out, the sway was rounded to 3 to 7 cm jumps (measured 2026-11-27).
  #ifdef USE_INSTANCING
    vec3 viewBase = (modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  #else
    vec3 viewBase = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  #endif
  vec3 offset = mat3(treeMatrix) * bent;
  #ifdef CHUNK_TREE
    // Past 80% of the draw distance the plant shrinks to nothing about its base, as rocks do (rock.vert.glsl).
    vec3 treeBase = (treeMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    float plantScale = length(treeMatrix[1].xyz);
    // Set on the drawn ground (shaders/terrain/groundCapture.glsl); placement used the coarse map. Under water, or a tree
    // on ground too steep, it shrinks to nothing, as Horizon Zero Dawn's placement rejects plants on the GPU.
    float keep = 1.0;
    GroundSample ground = groundAt(treeBase.xz);
    if (ground.found) {
      float lift = ground.height - uSinkShare * uPlantHeight * plantScale - treeBase.y;
      treeBase.y += lift;
      world.y += lift;
      viewBase += mat3(viewMatrix) * vec3(0.0, lift, 0.0);
      if (ground.aboveWater < 0.0 || (uSkipSteep > 0.5 && ground.normal.y < uMaxSlopeCos)) keep = 0.0;
    }
    vLodPixels = uPlantExtent * plantScale * uLodPixels / max(distance(cameraPosition, treeBase + vec3(0.0, 0.5 * uPlantHeight * plantScale, 0.0)), 1e-6);
    // Past the fade start the plant dissolves (tree.frag.glsl), never shrinks (Dana: it read as shrinking, [B229]).
    vDistanceFade = 1.0 - smoothstep((1.0 - uFadeWidth) * uDrawDistance, uDrawDistance, distance(cameraPosition, treeBase));
    #ifdef USE_INSTANCING_COLOR
      vDistanceFade *= instanceColor.r; // a dying plant dissolves (treeScatter.ts DYING_SHARE)
    #endif
    float shown = keep;
    world.xyz = treeBase + (world.xyz - treeBase) * shown;
    offset *= shown;
  #endif
  vWorldPosition = world.xyz;
  vWorldNormal = normalize(mat3(treeMatrix) * objectNormal);
  vLocal = position;
  vShade = aShade;
  vAlong = aAlong;
  gl_Position = projectionMatrix * vec4(viewBase + mat3(viewMatrix) * offset, 1.0);
}
