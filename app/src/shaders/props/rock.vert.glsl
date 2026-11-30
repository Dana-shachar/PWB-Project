// three.js's shadow mapping (its ShadowMaterial's pieces): rocks cast onto this surface through the sun's shadow map.
#include <common>
#include <shadowmap_pars_vertex>
// One rock shape, instanced (props/rockScatter.ts): a convex hull bent by noise. The instance matrix places it on the
// patch's ground, sunk and leaning with the slope (set on the CPU from the patch's own heights).
uniform float uShapeSeed;
uniform float uShapeBottom; // the shape's flat base (props/rockScatter.ts)
uniform float uShapeHeight; // the shape's own height, base to top
uniform float uRockSink; // sunk by this share of its height (rockScatter.ts SINK_SHARE)
uniform float uRockTilt; // leans this share of the way to the slope (TILT_SHARE)
uniform float uMaxHeight;
uniform float uHeightBase;
uniform float uPixelsPerUnit; // screen pixels a world unit spans at distance 1 (view height / 2 tan(fov / 2))
uniform float uChunkSize;
uniform vec3 uCameraPosition;
uniform float uDrawDistance; // world units
uniform float uFadeWidth; // Distance fade (propSettings.ts): the share of the draw distance rocks fade over, and their size band
attribute vec3 aRock; // per rock: hue turn and brightness (0 to 1), the ground's raw height under it
varying vec3 vWorldPosition;
varying vec3 vFromEye; // the point relative to the eye, built from small numbers, for the flat faces
varying vec3 vLocal; // the shape's own point, for its solid texture
varying float vHeightShare; // 0 at the shape's bottom, 1 at its top, for the darker base
varying vec3 vRock;
varying float vSizeMeters;
varying vec2 vChunkUv;
varying float vDistanceFade; // rock.frag.glsl dissolves it over the draw distance's fade band ([B229])

const float SHAPE_NOISE = 0.15; // how far noise moves a corner, as a share of the size. TUNABLE
const float SHAPE_FREQUENCY = 1.7;
// A rock is gone below this many pixels on screen, shrinking away over a band above it that Distance fade widens. TUNABLE
const float MIN_PIXELS = 4.0; // propSettings.ts MIN_SCREEN_PIXELS
const float SIZE_FADE = 10.0; // the size band's top is MIN_PIXELS × (1 + SIZE_FADE × Distance fade); lodFade.glsl matches it

void main() {
  // No noise on the flat base, so it stays flat on the ground.
  float baseFade = smoothstep(uShapeBottom, uShapeBottom + 0.1, position.y);
  vec3 shape = position * (1.0 + SHAPE_NOISE * baseFade * simplexNoise3D(position * SHAPE_FREQUENCY, uShapeSeed));
  vec3 center = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec3 placed = center;
  vec3 offset = mat3(modelMatrix) * mat3(instanceMatrix) * shape; // from the rock's center, small
  vRock = aRock;
  // On the drawn ground (groundCapture.glsl), leaning toward its slope; the slope left after leaning sinks the low side
  // more. Placement set it upright on the coarse map, which stays where the capture doesn't reach.
  GroundSample ground = groundAt(center.xz);
  if (ground.found) {
    vec3 lean = normalize(mix(vec3(0.0, 1.0, 0.0), ground.normal, uRockTilt));
    float rockHeight = length(instanceMatrix[1].xyz);
    float radius = 0.5 * max(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz));
    float leftover = acos(clamp(dot(lean, ground.normal), -1.0, 1.0));
    float lift = -uShapeBottom * rockHeight - uRockSink * uShapeHeight * rockHeight - radius * tan(leftover);
    center = vec3(center.x, ground.height, center.z) + lean * lift;
    // Rotates up onto lean (Rodrigues, with sin * axis = up x lean).
    vec3 axis = vec3(lean.z, 0.0, -lean.x);
    offset = offset * lean.y + cross(axis, offset) + axis * dot(axis, offset) / (1.0 + lean.y);
    vRock.z = ground.height / max(uMaxHeight, 1e-9) - uHeightBase;
  }
  vec3 world = center + offset;
  float size = max(length(instanceMatrix[0].xyz), max(length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)));
  float pixels = size * uPixelsPerUnit / max(distance(uCameraPosition, center), 1e-6);
  float distanceFade = 1.0 - smoothstep((1.0 - uFadeWidth) * uDrawDistance, uDrawDistance, distance(uCameraPosition, center));
  offset *= smoothstep(MIN_PIXELS, MIN_PIXELS * (1.0 + SIZE_FADE * uFadeWidth), pixels);
  vDistanceFade = distanceFade;
  world = center + offset;
  vFromEye = (center - uCameraPosition) + offset;

  vWorldPosition = world;
  vLocal = shape;
  vHeightShare = position.y + 0.5;
  vSizeMeters = size * 1000.0;
  vChunkUv = center.xz / uChunkSize + 0.5;
  vec4 worldPosition = vec4(world, 1.0);
  vec3 transformedNormal = normalMatrix * normal;
  #include <shadowmap_vertex>
  // Drawn relative to the camera (as tree.vert.glsl): the placed center through modelViewMatrix, built in double
  // precision on the CPU, then the small moves (onto the ground, the shape) added after.
  vec3 viewCenter = (modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  gl_Position = projectionMatrix * vec4(viewCenter + mat3(viewMatrix) * ((center - placed) + offset), 1.0);
}
