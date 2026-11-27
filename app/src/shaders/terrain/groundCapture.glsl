// The drawn ground under a point, from voxel/groundCapture.ts: the shown patches drawn from above into two windows
// around the eye (Unreal's runtime virtual texture of the landscape's height, read by foliage), addressed wrapping
// around, as geometry clipmaps are (Losasso and Hoppe 2004), so the eye moving redraws only the strip it uncovers.
// Each texel: R the world height, G the raw height above the nearest water, A 1 where drawn (0 not yet).
uniform sampler2D uGroundNear;
uniform vec4 uGroundNearWindow; // x, y the window's center (x, -z), z its span in world units, w its texels (0 none)
uniform sampler2D uGroundFar;
uniform vec4 uGroundFarWindow;

struct GroundSample {
  float height; // world units
  float aboveWater; // raw units, below 0 under the sea or a lake
  vec3 normal;
  bool found;
};

vec4 groundTexel(sampler2D map, vec2 texel, float texels) {
  return texture2D(map, (mod(texel, texels) + 0.5) / texels);
}

bool groundFrom(sampler2D map, vec4 window, vec2 worldXZ, out GroundSample ground) {
  ground.found = false;
  if (window.w < 1.0) return false;
  vec2 point = vec2(worldXZ.x, -worldXZ.y);
  float texelSize = window.z / window.w;
  if (any(greaterThan(abs(point - window.xy), vec2(0.5 * window.z - 2.0 * texelSize)))) return false;
  vec2 position = point / texelSize - 0.5;
  vec2 cell = floor(position);
  vec2 blend = position - cell;
  vec4 a = groundTexel(map, cell, window.w);
  vec4 b = groundTexel(map, cell + vec2(1.0, 0.0), window.w);
  vec4 c = groundTexel(map, cell + vec2(0.0, 1.0), window.w);
  vec4 d = groundTexel(map, cell + vec2(1.0, 1.0), window.w);
  if (min(min(a.a, b.a), min(c.a, d.a)) < 0.5) return false;
  vec2 mixed = mix(mix(a.rg, b.rg, blend.x), mix(c.rg, d.rg, blend.x), blend.y);
  // The slope across one texel each way, around the nearest texel.
  vec2 nearest = floor(point / texelSize);
  float east = groundTexel(map, nearest + vec2(1.0, 0.0), window.w).r - groundTexel(map, nearest - vec2(1.0, 0.0), window.w).r;
  float north = groundTexel(map, nearest + vec2(0.0, 1.0), window.w).r - groundTexel(map, nearest - vec2(0.0, 1.0), window.w).r;
  // north runs along -z, so the z slope is its negative.
  ground.height = mixed.r;
  ground.aboveWater = mixed.g;
  ground.normal = normalize(vec3(-east, 2.0 * texelSize, north));
  ground.found = true;
  return true;
}

// The finer window where it reaches, else the wider one; found is false past both (the plant keeps its placed height).
GroundSample groundAt(vec2 worldXZ) {
  GroundSample ground;
  if (groundFrom(uGroundNear, uGroundNearWindow, worldXZ, ground)) return ground;
  groundFrom(uGroundFar, uGroundFarWindow, worldXZ, ground);
  return ground;
}
