// A grass blade's look: a darker base to the clump's tip hue (No Man's Sky's stylized grass, two palette hues; Ghost of
// Tsushima's constant AO darkening low down), lit and toon shaded as the trees and ground are (tree.frag.glsl), in the
// chunk's haze. Functions from terrain.glsl, landLayers.glsl and haze.glsl.
uniform vec3 uGrassBase;
uniform vec3 uGrassBaseB;
uniform vec3 uGrassLit; // the base hue at the tip's lightness: each blade lightens upward in its own hue
uniform vec3 uGrassLitB;
uniform vec3 uGrassTipA;
uniform vec3 uGrassTipB;
uniform vec3 uWeedBase; // weeds: darker, as the first grass build's blades
uniform vec3 uWeedTip;
uniform vec3 uLightDirection;
uniform float uLightIntensity;
uniform float uDiffuseWrap;
uniform float uAmbient;
uniform vec3 uFillColor;
uniform float uShadeStep;
uniform float uShadeFeather;
uniform float uShadeLift;
uniform float uShadeChroma;
uniform float uShadeHueTurn;
uniform vec3 uCameraPosition;
varying vec3 vWorldPosition;
varying vec3 vWorldNormal;
varying float vAlong;
varying float vClump;
varying float vHueMix;
varying float vWeed;

const float TOON_DETAIL = 0.5; // as tree.frag.glsl
// The tip hue blends in from TIP_FROM to TIP_FULL of the blade: the upper part, not the whole blade (Dana), yet wide
// enough to show on a blade that narrows to its point (at 0.55 to 1 it showed only on the broad weeds). TUNABLE
const float TIP_FROM = 0.3;
const float TIP_FULL = 0.85;

void main() {
  vec3 tip = mix(uGrassTipA, uGrassTipB, vHueMix);
  vec3 base = mix(uGrassBase, uGrassBaseB, vHueMix);
  vec3 lit = mix(uGrassLit, uGrassLitB, vHueMix);
  vec3 surfaceColor = vWeed > 0.5 ? mix(uWeedBase, uWeedTip, smoothstep(0.0, 0.8, vAlong)) : mix(mix(base, lit, smoothstep(0.0, 0.8, vAlong)), tip, smoothstep(TIP_FROM, TIP_FULL, vAlong));
#ifdef GRASS_CARD
  gl_FragColor = vec4(surfaceColor, 1.0); // its own color before light, as impostors capture; the ground lights it
  return;
#endif
  vec3 normal = normalize(vWorldNormal);
  if (!gl_FrontFacing) normal = -normal; // thin blades are seen from both sides (as tree.frag.glsl)
  vec3 up = vec3(0.0, 1.0, 0.0);
  vec3 lightDir = normalize(uLightDirection);
  float diffuse = softDiffuse(normal, lightDir, uDiffuseWrap) * uLightIntensity;
  vec3 fill = fillLight(normal, up, uFillColor, uAmbient);
  vec3 litColor = surfaceColor * (fill + diffuse);
  if (uShadeStep > 0.0) {
    float halfLambert = 0.5 * dot(normal, lightDir) + 0.5;
    float shadeMask = toonShadeMask(halfLambert, uShadeStep, uShadeFeather);
    vec3 baseColor = surfaceColor * (fill + mix(uLightIntensity, diffuse, TOON_DETAIL));
    vec3 shade = shadeColor(surfaceColor, uShadeHueTurn, uShadeLift, uShadeChroma) + surfaceColor * fill;
    litColor = mix(baseColor, shade, shadeMask);
  }
  litColor = keepNightChroma(litColor, surfaceColor, uLightIntensity);
  litColor = applyHaze(litColor, vWorldPosition, uCameraPosition, lightDir);
  gl_FragColor = vec4(litColor, 1.0);
  #include <colorspace_fragment>
}
