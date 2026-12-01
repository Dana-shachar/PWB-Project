// The land chunk's surface shading. Deliberately the same lighting model as
// the planet's fragment.glsl: ambient floor, plus diffuse by how directly
// the surface faces the light. Same maths, same calibration, so the shared
// Scene controls mean the same thing in both views.
//
// The planet rebuilds its normal from sphere position, since its mesh is a
// smooth sphere and the detail lives in the heightmap. The chunk takes the
// normal straight off the mesh instead, which already carries it: smooth
// per-vertex normals for the smooth style, flat per-face ones for voxel, so
// blocky stays blocky. See ISSUES.md, "Planet mesh and adaptive resolution".
//
// Replaces MeshStandardMaterial, whose physically based response needed
// hand-tuned intensity multipliers to look anything like the planet, and
// which blew the chunk's top surface out to flat white at the shared
// lighting values (Dana, 2026-10-13: "the default light for the flat chunk
// has to change").
uniform vec3 uBaseColor;
uniform vec3 uLightDirection;
uniform float uAmbient;
uniform vec3 uFillColor; // the sky fill's color (scene/fillLight.ts)
const float TOON_DETAIL = 0.5; // how much angle-based lighting the toon lit side keeps
uniform float uShadeStep; // toon shading (landLayers.glsl toonShadeMask): where light turns to shade, 0 off
uniform float uShadeFeather;
uniform float uShadeLift;
uniform float uShadeChroma;
// The life grid (biome/lifeGrid.ts) over the whole chunk square: each type's four variant amounts (RGBA).
uniform sampler2D uLifeAlgae;
uniform sampler2D uLifeMoss;
uniform sampler2D uLifeShore; // distance to the nearest water, grid UV (lifeShore.frag.glsl)
uniform float uShoreReach; // meters algae reaches from water
// Each variant's genes that show: hue turn (degrees) and brightness, added to its type's own.
uniform vec4 uAlgaeVariantHue;
uniform vec4 uAlgaeVariantBrightness;
uniform vec4 uMossVariantHue;
uniform vec4 uMossVariantBrightness;
uniform float uBiomeOn;
uniform float uAlgaeShown; // each type's header switch: 0 hides it, the grid still grows it
uniform float uMossShown;
// The Patches debug view (voxel/DebugViewControl.tsx): each ground patch tinted its own color.
uniform float uPatchDebug;
uniform sampler2D uPlantDensity; // vegetation/treeScatter.ts: R trees, G shrubs, where each can grow (0 to 1)
uniform float uDensityDebug; // the Debug view's Plant density: green where trees grow, yellow where only shrubs do
uniform sampler2D uCanopyMap; // vegetation/treeScatter.ts: RGB the canopy color of what grows there, A its cover
uniform vec4 uPlantZones; // vegetationSettings.ts zoneShare: x tree line, y its fade width, z and w the shore fade
uniform vec2 uCanopyFade; // km from the eye: the far tint fades in from x to y, as the drawn trees fade out
// Grass on the ground (Ghost of Tsushima's far LOD texture on the terrain; Quick_Grass's terrain under its blades): the
// ground takes the grass color where it grows, under the blades and fully past them. uGrassMap is treeScatter.ts's density map (B), its edges as grass.vert.glsl's GRASS_EDGE_LOW and HIGH.
uniform sampler2D uGrassMap;
uniform vec3 uGrassTint; // the shade between blades
uniform vec3 uGrassTip; // the lit tips, what a field shows from afar
uniform vec3 uGrassTipB;
uniform sampler2D uGrassCard; // vegetation/grassCard.ts: the real blades and weeds seen from above, mipmapped
uniform float uGrassCardMeters; // its size on the ground
uniform vec4 uGrassTuftOrigin; // as uGrassCardOrigin, in tufts (TUFT_METERS) and patches (PATCH_METERS)
uniform vec4 uGrassTuftOrigin2;
const float TUFT_METERS = 1.5; // tufts and patches a meadow shows from afar: big enough to read past the blades. TUNABLE
const float PATCH_METERS = 6.0;
const float TUFT_CONTRAST = 0.28; // how much lighter or darker they get. TUNABLE
uniform vec4 uGrassCardOrigin; // the camera in picture tiles, split on the CPU in double: xy the fraction, zw the whole tile
varying vec3 vFromEye; // chunk.vert.glsl
uniform vec3 uGrassTintB; // the second hue, mixed by the same patches as the blades (grass.vert.glsl HUE_PATCH_METERS)
uniform vec2 uGrassFade; // km from the eye: in from x to y, as the blades shrink away
uniform float uGrassAmount; // Grass Density, 0 with grass off
uniform float uGrassEdgeFade; // grass.vert.glsl's uEdgeFade
uniform vec2 uGrassSlopeCos; // grass.vert.glsl's uSlopeCos: gone at x, full at y
const float GRASS_TINT = 0.9; // how much the grass color covers the ground where grass fully covers it, far away. TUNABLE
const float FAR_TIP_SHARE = 0.7; // far away the ground turns toward the blades' lit color, as they're seen from the side (Dana: blend with the blades). TUNABLE
const float GRASS_UNDER = 1.0; // and under the blades, so no bare ground shows between them (Tsushima, Quick_Grass). TUNABLE
const float CANOPY_TINT = 0.8; // how much the far tint covers the ground where plants fully cover it. TUNABLE
uniform vec3 uPatchColor;
// The patch's ground color, baked once per change (ChunkPatchRenderer bakeColor), as runtime virtual textures cache a
// landscape's layers: RGB the color's square root (moss not yet on it), A algae's shine over SHINE_RANGE.
uniform sampler2D uPatchColorMap;
// The moss's slow inputs, baked with it: R amount, G suitability, B hue turn, A brightness. Its breakup pattern is
// finer than a bake texel, so moss itself is drawn live from these (textures far, detail near).
uniform sampler2D uPatchMossMap;
const float SHINE_RANGE = 4.0; // above algae's most shine (plantTypes.ts look.shine, up to 2)
const float MOSS_HUE_RANGE = 360.0; // degrees the moss bake's hue turn spans
// Per life type (lifeLayers.glsl lifeLayer): hue, shade, mask (x: brightness), velvet (w: shine).
uniform vec4 uAlgaeHue;
uniform vec4 uAlgaeShade;
uniform vec4 uAlgaeMask;
uniform vec4 uAlgaeVelvet;
uniform vec4 uMossHue;
uniform vec4 uMossShade;
uniform vec4 uMossMask;
uniform vec4 uMossVelvet;
// Per-pixel suitability inputs, the grid's (lifeInputs.frag.glsl): base temperature, peak cooling, pole cooling at this
// latitude, rain share; the sun life reads; each type's ranges (temperature, moisture, sunlight).
uniform vec4 uLifeClimate;
uniform sampler2D uLifeInputs; // biome/lifeGrid.ts: G the moisture with hollows, baked once per change
uniform vec3 uLifeSun;
uniform vec4 uAlgaeTemperature;
uniform vec4 uAlgaeMoisture;
uniform vec4 uAlgaeSun;
uniform vec4 uMossTemperature;
uniform vec4 uMossMoisture;
uniform vec4 uMossSun;
uniform float uShadeHueTurn; // Shadow hue as a share of the wheel
uniform float uLightIntensity;
uniform float uSpecularStrength;
uniform float uShininess;
uniform vec3 uCameraPosition;
// Haze uniforms live in shaders/atmosphere/haze.glsl.

// Elevation color ramp + self-shadow. Top surface samples uHeightMap;
// walls/the bottom cap use their own world-space height instead (a vertical
// face has no top-down uv), see REFERENCES.md (Geiss, GPU Gems 3).
uniform sampler2D uHeightMap;
uniform float uColorByElevation;
uniform vec3 uRampColors[MAX_COLOR_STOPS];
uniform float uRampPositions[MAX_COLOR_STOPS];
uniform float uRampCount;
uniform vec3 uRockColors[MAX_COLOR_STOPS]; // the rock ramp by height (Color > Rock)
uniform float uRockPositions[MAX_COLOR_STOPS];
uniform float uRockCount;
uniform float uRockSlope; // steepness where rock starts, 1 - cos of the slope angle
uniform float uRockSoftness;
const float ROCK_SLOPE_STEP_UV = 8.0 / 4096.0; // the landform scale rock reads its slope at: 8 texels of the chunk's map. Inferred, TUNABLE
// This patch's own real low and high — see fragment.glsl's matching uniforms.
uniform float uElevationMin;
uniform float uElevationMax;
uniform float uShadowsEnabled;
uniform float uChunkSize; // world units the whole chunk spans
// One patch of the chunk: its width, and where its uv sits on the whole chunk.
// The single mesh (voxel) uses the whole chunk, uv min 0 and max 1.
uniform float uPatchWorldSize;
uniform vec2 uPatchUvMin;
uniform vec2 uPatchUvMax;
// The whole chunk's texture, so shadows march across patch borders without seams.
uniform sampler2D uChunkHeightMap;
// The voxel mesh's gradient step in uv (patches use texelStepUv instead).
uniform float uGradientStepUv;
// A patch's bake size and border; 0 samples means the voxel mesh's plain uv.
uniform float uBakeSamples;
uniform float uBorderTexels;
uniform float uHeightBase; // as chunk.vert.glsl
// Where the edge lies under the sea, the water wall covers the whole side (chunkWaterWall.frag.glsl), so the land's
// side is dropped there: one surface, no layering (Dana, 2026-11-03).
uniform float uWaterOn;
uniform float uMaxHeight; // world-unit height a raw value of 0.5 displaces to (effectiveHeightScale in landChunk.ts)
// Three.js built-in, auto-set but not auto-declared in the fragment stage —
// same reason fragment.glsl (the planet) declares it, needed here to turn a
// locally-rebuilt normal into the same space vNormal's own transform uses.
uniform mat4 modelMatrix;
// 1 texel of uHeightMap, in uv units — lets the gradient sample below scale
// to whatever resolution the bound texture actually is (it's no longer a
// fixed, known size the way the planet's whole-globe map is), rather than a
// hand-picked constant offset.
uniform float uHeightMapTexelSize;
// true (1.0) for smooth mode's heightMap (the planet's own GPU bake format,
// elevation in green), false (0.0) for voxel's (a plain single-channel CPU
// texture, elevation in red) — see chunk.vert.glsl's matching uniform and
// landChunk.ts, ISSUES.md [B32].
uniform float uHeightMapGreenChannel;
uniform float uDiffuseWrap;

float sampleHeight(vec2 uv) {
  vec4 texel = texture2D(uHeightMap, uv);
  return mix(texel.r, texel.g, uHeightMapGreenChannel);
}

varying float vMorph; // chunk.vert.glsl: how far this patch has blended into its next-coarser level (blue)

// A patch's height blended toward its coarser level, as chunk.vert.glsl displaces it, so shading matches the shape.
float morphedHeight(vec2 uv) {
  vec4 texel = texture2D(uHeightMap, uv);
  return mix(texel.g, texel.b, vMorph);
}

// heightfieldNormal (terrain.glsl) on the blended height, for a patch's flat grid (up is +y).
vec3 morphedFieldNormal(vec2 uv, float stepUv, vec3 dPdu, vec3 dPdv, float amplitude) {
  float dHdu = (morphedHeight(uv + vec2(stepUv, 0.0)) - morphedHeight(uv - vec2(stepUv, 0.0))) / (2.0 * stepUv);
  float dHdv = (morphedHeight(uv + vec2(0.0, stepUv)) - morphedHeight(uv - vec2(0.0, stepUv))) / (2.0 * stepUv);
  vec3 up = vec3(0.0, 1.0, 0.0);
  vec3 normal = normalize(cross(dPdv + up * dHdv * amplitude, dPdu + up * dHdu * amplitude));
  return faceforward(normal, up, -normal);
}

varying vec3 vNormal;
varying vec3 vWorldPosition;
varying vec2 vUv;
// 1 where this fragment came from a displaced (real-height) vertex, 0
// where it's one of the fixed, never-displaced vertices — only used for
// vertex positioning now (chunk.vert.glsl); the fragment-shader logic
// below keys off vIsTopSurface instead, see its own comment.
varying float vDisplace;
// 1 for the top surface, 0 for walls/the bottom cap — never mixed within
// one triangle (smoothMesh.ts), unlike vDisplace above, so the elevation
// ramp below can switch its height source with no interpolation seam.
varying float vIsTopSurface;

// vegetationSettings.ts zoneShare: plants thin toward the chunk's peaks and at shores (its nearest water, as placement).
float plantZoneShare(float raw, vec2 chunkUv) {
  float relief = max(uElevationMax - uElevationMin, 1e-6);
  float aboveWater = (raw - waterLevelAt(chunkUv)) / relief;
  float peak = 1.0 - smoothstep(uPlantZones.x, uPlantZones.x + uPlantZones.y, (raw - uElevationMin) / relief);
  float shore = aboveWater < 0.0 ? 0.0 : smoothstep(uPlantZones.z, uPlantZones.w, aboveWater);
  return peak * shore;
}

// Texture repetition removal (Quilez, "Texture Repetition", technique 3): two reads at offsets picked by a smooth noise
// index, blended; technique 1's nine reads cost about 3.7 ms of GPU a frame in walk mode (measured 2026-12-01).
float tileIndexNoise(vec2 uv, vec2 cellBase) {
  vec2 cell = floor(uv);
  vec2 f = fract(uv);
  vec2 u = f * f * (3.0 - 2.0 * f);
  vec2 i = mod(cell + cellBase, 4096.0); // whole tile indices, so it stays fixed to the ground far from the origin
  return mix(mix(hash1(i), hash1(i + vec2(1.0, 0.0)), u.x), mix(hash1(i + vec2(0.0, 1.0)), hash1(i + vec2(1.0, 1.0)), u.x), u.y);
}
vec3 grassCardTile(vec2 uv, vec2 cellBase) {
  vec2 dx = dFdx(uv);
  vec2 dy = dFdy(uv);
  float index = tileIndexNoise(uv * 0.5 + fract(cellBase * 0.5), floor(cellBase * 0.5)) * 8.0; // one index cell per two tiles
  float pattern = floor(index);
  float blend = fract(index);
  vec2 offsetA = sin(vec2(3.0, 7.0) * pattern);
  vec2 offsetB = sin(vec2(3.0, 7.0) * (pattern + 1.0));
  vec3 colorA = textureGrad(uGrassCard, uv + offsetA, dx, dy).rgb;
  vec3 colorB = textureGrad(uGrassCard, uv + offsetB, dx, dy).rgb;
  vec3 difference = colorA - colorB;
  return mix(colorA, colorB, smoothstep(0.2, 0.8, blend - 0.1 * (difference.x + difference.y + difference.z)));
}
// Value noise from a camera-relative position plus its whole cell, so it stays fixed to the ground far from the origin;
// faded where a cell gets smaller than a pixel, so it never sparkles (band-limiting).
float tuftNoise(vec2 local, vec2 base) {
  vec2 cell = floor(local);
  vec2 f = fract(local);
  vec2 u = f * f * (3.0 - 2.0 * f);
  vec2 i = mod(cell + base, 4096.0);
  float a = hash1(i), b = hash1(i + vec2(1.0, 0.0)), c = hash1(i + vec2(0.0, 1.0)), d = hash1(i + vec2(1.0, 1.0));
  float n = mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * 2.0 - 1.0;
  float footprint = max(length(dFdx(local)), length(dFdy(local)));
  return n * (1.0 - smoothstep(0.35, 0.7, footprint));
}
bool uGrassCard_on() { return uGrassCardMeters > 0.0 && textureSize(uGrassCard, 0).x > 1; }

void main() {
  // A cut side's wall is only ever seen from outside; from inside it stands behind the ground, and far away the depth
  // buffer can't tell them apart, so it streaked through hills (measured, 2026-11-04). Culled by the camera's side.
  if (vIsTopSurface < 0.5) {
    float halfSize = 0.5 * uChunkSize;
    vec2 fromEdge = abs(abs(vWorldPosition.xz) - halfSize);
    if (min(fromEdge.x, fromEdge.y) < uChunkSize * 0.001) {
      bool onXSide = fromEdge.x < fromEdge.y;
      float side = onXSide ? sign(vWorldPosition.x) : sign(vWorldPosition.z);
      float cameraAlong = onXSide ? uCameraPosition.x : uCameraPosition.z;
      if (cameraAlong * side < halfSize) discard;
    }
  }
  // Renormalized because interpolating across a triangle shortens it.
  vec3 normal = normalize(vNormal);
  vec3 rockNormal = normal; // the landform's normal, for the rock (set on the top surface below)
  bool isPatch = uBakeSamples > 0.5;
  vec2 textureUv = isPatch ? borderedTextureUv(vUv, uBakeSamples, uBorderTexels) : vUv;
  float textureScale = isPatch ? (uBakeSamples - 1.0) / (uBakeSamples + 2.0 * uBorderTexels) : 1.0;
  float elevationRaw = isPatch ? morphedHeight(textureUv) : sampleHeight(textureUv);

  if (vIsTopSurface > 0.5) {
    // Central-difference gradient, the same technique fragment.glsl (the
    // planet) already uses, just against a flat patch instead of a sphere —
    // no tangent-basis complexity needed here. Reads at the texture's own
    // resolution, independent of this mesh's own (now much coarser) vertex
    // density, which is the actual point of this fix: perceived detail
    // scales with the heightmap, not the triangle count.
    // Patches: one of their own texels ([B55]). Voxel: 32 of 1024 texels ([B34]), at least 2.
    float stepUv = isPatch ? texelStepUv(uBakeSamples) : max(uGradientStepUv, uHeightMapTexelSize * 2.0);
    // The chunk's tangents: u runs along x and v along z, each spanning
    // uPatchWorldSize; raw elevation maps to world height via uMaxHeight, the same
    // conversion chunk.vert.glsl's displacement applies.
    vec3 dPdu = vec3(uPatchWorldSize / textureScale, 0.0, 0.0);
    vec3 dPdv = vec3(0.0, 0.0, uPatchWorldSize / textureScale);
    vec3 localNormal = isPatch
      ? morphedFieldNormal(textureUv, stepUv * textureScale, dPdu, dPdv, uMaxHeight)
      : heightfieldNormal(uHeightMap, textureUv, stepUv * textureScale, uHeightMapGreenChannel, dPdu, dPdv, vec3(0.0, 1.0, 0.0), uMaxHeight);
    normal = normalize(mat3(modelMatrix) * localNormal); // world space, as in chunk.vert.glsl
    // Rock follows the landform's slope, not every fine bump: per-pixel slope flecked the rock across all detail, which
    // smeared into stripes (measured 2026-11-08: the blotches vanish with rock off). Read from the whole chunk's map.
    vec2 rockUv = vWorldPosition.xz / uChunkSize + 0.5;
    rockNormal = normalize(mat3(modelMatrix) * heightfieldNormal(uChunkHeightMap, rockUv, ROCK_SLOPE_STEP_UV, uHeightMapGreenChannel, vec3(uChunkSize, 0.0, 0.0), vec3(0.0, 0.0, uChunkSize), vec3(0.0, 1.0, 0.0), uMaxHeight));
  }

  vec3 lightDir = normalize(uLightDirection);

  // The same wrap lighting as the planet (terrain.glsl's softDiffuse), so the
  // Wrap control means the same in both views. The chunk keeps its own light
  // elevation, since a shared one left it in the dark.
  float diffuse = softDiffuse(normal, lightDir, uDiffuseWrap) * uLightIntensity;
  float castShadow = 1.0;

  vec3 viewDir = normalize(uCameraPosition - vWorldPosition);
  vec3 halfVector = normalize(lightDir + viewDir);
  float specAngle = max(dot(normal, halfVector), 0.0);
  float specular = pow(specAngle, uShininess) * uSpecularStrength * uLightIntensity;

  // TODO(DS): texelStep chosen by eye, same placeholder-spacing convention
  // as fragment.glsl's own sampleOffset — not derived from resolution.
  // Top-surface only, same as the normal block above and for the same
  // reason: the heightmap shadow march assumes a real top-down uv, which
  // only the top surface has.
  if (uShadowsEnabled > 0.5 && vIsTopSurface > 0.5) {
    // Starts from the chunk texture's own height, so a finer patch can't shadow itself.
    vec2 chunkUv = mix(uPatchUvMin, uPatchUvMax, vUv);
    vec4 chunkTexel = texture2D(uChunkHeightMap, chunkUv);
    float chunkElevationRaw = mix(chunkTexel.r, chunkTexel.g, uHeightMapGreenChannel);
    float shadow = heightmapShadow(uChunkHeightMap, chunkUv, lightDir, chunkElevationRaw, 0.01, uChunkSize, uMaxHeight, uHeightMapGreenChannel);
    diffuse *= shadow;
    specular *= shadow;
    castShadow = shadow;
  }

  vec3 surfaceColor = uBaseColor;
  float shine = 1.0; // the life types' highlight strength over the ground's
  vec3 fill = fillLight(normal, normalize(mat3(modelMatrix) * vec3(0.0, 1.0, 0.0)), uFillColor, uAmbient);
  vec3 up = normalize(mat3(modelMatrix) * vec3(0.0, 1.0, 0.0));
  float mossAmount = 0.0;
  float mossSuitability = 0.0;
  float mossHueTurn = 0.0;
  float mossBrightness = 1.0;
#ifdef BAKED_COLOR
  if (vIsTopSurface > 0.5) {
    vec2 patchUv = (vWorldPosition.xz / uChunkSize + 0.5 - uPatchUvMin) / (uPatchUvMax - uPatchUvMin);
    vec2 bakedUv = vec2(patchUv.x, 1.0 - patchUv.y); // the bake looks down with -z up
    vec4 baked = texture2D(uPatchColorMap, bakedUv);
    surfaceColor = baked.rgb * baked.rgb;
    shine = baked.a * SHINE_RANGE;
    vec4 moss = texture2D(uPatchMossMap, bakedUv);
    mossAmount = moss.r;
    mossSuitability = moss.g;
    mossHueTurn = (moss.b - 0.5) * MOSS_HUE_RANGE;
    mossBrightness = moss.a * 2.0;
  } else if (uColorByElevation > 0.5) {
    float wallFraction = ((vWorldPosition.y / uMaxHeight - uHeightBase) - uElevationMin) / max(0.0001, uElevationMax - uElevationMin);
    surfaceColor = terrainRampColor(wallFraction, uRampColors, uRampPositions, int(uRampCount));
  }
#else
  if (uColorByElevation > 0.5) {
    // Top surface: elevationRaw, sampled from the heightmap, full detail.
    // Walls/bottom cap: a plain mapping of the fragment's own real world
    // height, a separate value entirely, not blended with the top's — see
    // vIsTopSurface's own comment above for why this doesn't seam.
    float sideElevationRaw = (vWorldPosition.y / uMaxHeight) - uHeightBase;
    float effectiveElevationRaw = vIsTopSurface > 0.5 ? elevationRaw : sideElevationRaw;
    float elevationFraction = (effectiveElevationRaw - uElevationMin) / max(0.0001, uElevationMax - uElevationMin);
    vec3 ramp = terrainRampColor(elevationFraction, uRampColors, uRampPositions, int(uRampCount));
    vec3 rockColor = uRockCount > 0.5 ? terrainRampColor(elevationFraction, uRockColors, uRockPositions, int(uRockCount)) : ramp;
    // Only the top surface: the walls keep the land ramp.
    surfaceColor = vIsTopSurface > 0.5 ? landSurfaceColor(ramp, rockColor, rockNormal, mat3(modelMatrix) * vec3(0.0, 1.0, 0.0), uRockSlope, uRockSoftness) : ramp;
  }
  // Life's colors over the ground (the material function's albedo lerp): algae, then moss.
  // Life on the top surface (lifeLayers.glsl): its cover and colors, after the ground color so its edge can follow the
  // ground's own texture.
  float algaeCover = 0.0;
  vec3 algaeColor = vec3(0.0);
  float algaeBrightness = 1.0;
  if (uBiomeOn > 0.5 && vIsTopSurface > 0.5) {
    vec2 lifeUv = vWorldPosition.xz / uChunkSize + 0.5;
    vec4 algaeVariants = max(lifeSampleSmooth(uLifeAlgae, lifeUv, 512.0), 0.0); // biome/lifeGrid.ts LIFE_GRID_SIZE
    vec4 mossVariants = max(lifeSampleSmooth(uLifeMoss, lifeUv, 512.0), 0.0);
    float algaeAmount = dot(algaeVariants, vec4(1.0));
    mossAmount = dot(mossVariants, vec4(1.0));
    // The cell's look is its variants' mix, weighted by abundance.
    vec4 algaeWeights = algaeVariants / max(algaeAmount, 1e-5);
    vec4 mossWeights = mossVariants / max(mossAmount, 1e-5);
    vec4 algaeHue = uAlgaeHue + vec4(dot(algaeWeights, uAlgaeVariantHue), 0.0, 0.0, 0.0);
    mossHueTurn = dot(mossWeights, uMossVariantHue);
    algaeBrightness = max(uAlgaeMask.x + dot(algaeWeights, uAlgaeVariantBrightness), 0.0);
    mossBrightness = max(uMossMask.x + dot(mossWeights, uMossVariantBrightness), 0.0);
    // The landform's normal, as rock reads it: life follows real slopes and shade, not every small bump.
    float upness = dot(rockNormal, up);
    // This pixel's own temperature, moisture and sunlight, by the grid's rules (lifeInputs.frag.glsl), with hollows
    // wetter (water gathers in recessed ground, Unity's Concavity; the wetness index).
    float relief = max(uElevationMax - uElevationMin, 1e-6);
    vec4 lake = texture2D(uChunkLakeLevels, lifeUv);
    float waterLevel = max(lake.b <= uSeaLevel ? uSeaLevel : -1.0e9, lake.r);
    float aboveWater = (elevationRaw - waterLevel) / relief;
    float slope = sqrt(max(1.0 - upness * upness, 0.0)) / max(upness, 0.05);
    float waterline = aboveWater < 0.0 ? 1.5 : exp(-aboveWater / 0.03);
    float hollowWetness = max(lifeSampleSmooth(uLifeInputs, lifeUv, 512.0).g - uLifeClimate.w, 0.0); // the grid's hollows, beyond rain
    float moisture = aboveWater < 0.0 ? 1.5 : clamp(uLifeClimate.w / (1.0 + slope * 3.0) + waterline + hollowWetness * 0.3, 0.0, 1.0);
    float temperature = uLifeClimate.x - uLifeClimate.y * clamp((elevationRaw - uSeaLevel) / max(uElevationMax - uSeaLevel, 1e-6), 0.0, 1.0) - uLifeClimate.z;
    float sunlight = max(dot(rockNormal, normalize(uLifeSun)), 0.0);
    vec3 lifeInputs = vec3(temperature, moisture, sunlight);
    float groundDetail = 1.0 - rgbToHsv(max(surfaceColor, 0.0)).z; // darker ground fills first (the height blend's base layer)
    float algaeWetness = lifeShoreWetness(waterline, lifeSampleSmooth(uLifeShore, lifeUv, 512.0).r, uShoreReach, uChunkSize * 1000.0);
    vec3 algaeInputs = vec3(temperature, algaeWetness, sunlight); // aquatic: near water, by height and distance
    algaeCover = lifeLayer(algaeAmount, upness, groundDetail, lifeSuitability(algaeInputs, uAlgaeTemperature, uAlgaeMoisture, uAlgaeSun), algaeHue, uAlgaeShade, uAlgaeMask, algaeColor);
    mossSuitability = lifeSuitability(lifeInputs, uMossTemperature, uMossMoisture, uMossSun);
  }

  // Never fully opaque, so the ground's color texture always shows through. Inferred, TUNABLE.
  algaeCover *= uAlgaeShown;
  surfaceColor = mix(surfaceColor, lifeTint(surfaceColor, algaeColor, algaeBrightness), algaeCover * LIFE_MAX_COVER);
  shine = mix(1.0, uAlgaeVelvet.w, algaeCover);
#ifdef BAKE_COLOR
#ifdef BAKE_MOSS
  gl_FragColor = vec4(clamp(mossAmount, 0.0, 1.0), mossSuitability, mossHueTurn / MOSS_HUE_RANGE + 0.5, mossBrightness * 0.5);
#else
  gl_FragColor = vec4(sqrt(max(surfaceColor, 0.0)), shine / SHINE_RANGE);
#endif
  return;
#endif
#endif
  // Moss over the ground, drawn live in both paths: its breakup is a pattern of meters, finer than the bake.
  if (uBiomeOn > 0.5 && uMossShown > 0.5 && vIsTopSurface > 0.5) {
    vec3 mossColor;
    float mossDetail = lifeBreakup(vWorldPosition.xz * 1000.0, uMossShade.z); // chunk-local meters: large-scale breakup of its areas
    float mossCover = lifeLayer(mossAmount, dot(rockNormal, up), mossDetail, mossSuitability, uMossHue + vec4(mossHueTurn, 0.0, 0.0, 0.0), uMossShade, uMossMask, mossColor);
    surfaceColor = mix(surfaceColor, lifeTint(surfaceColor, mossColor, mossBrightness), mossCover * LIFE_MAX_COVER);
    shine *= mix(1.0, uMossVelvet.w, mossCover);
  }
  // The land's wall always runs from the base up to the ground; water sits on top of it (chunkWaterWall.frag.glsl).
  if (uGrassAmount > 0.0 && vIsTopSurface > 0.5) {
    vec2 grassUv = vWorldPosition.xz / uChunkSize + 0.5;
    // As the blades' edge (grass.vert.glsl GRASS_EDGE_LOW, EDGE_BAND, EDGE_NOISE): the same noise and band, so blades
    // never stand on bare ground at the edge.
    float grassSuits = texture2D(uGrassMap, grassUv).b * plantZoneShare(elevationRaw, grassUv) * smoothstep(uGrassSlopeCos.x, uGrassSlopeCos.y, dot(rockNormal, up));
    grassSuits += 0.12 * clamp(perlinNoise(vWorldPosition.xz * 1000.0 / 6.0, 3.0) * 1.4, -1.0, 1.0);
    // The blades' own rule (grass.vert.glsl): their count times their height share, so the ground shows grass only where
    // blades stand, never where they have thinned to nothing.
    float grassCover = smoothstep(0.2 - 0.5 * uGrassEdgeFade, 0.2 + 0.5 * uGrassEdgeFade, grassSuits) * smoothstep(0.2 - 0.5 * uGrassEdgeFade, 0.2 + 2.0 * uGrassEdgeFade, grassSuits) * uGrassAmount;
    float far = smoothstep(uGrassFade.x, uGrassFade.y, distance(uCameraPosition, vWorldPosition));
    float hueMix = clamp(0.5 + 1.2 * perlinNoise(vWorldPosition.xz * 1000.0 / 25.0, 0.0), 0.0, 1.0);
    // The real grass's picture, tiled without visible repeats; its mipmaps fade it to the grass's true average far away
    // (blades, weeds and their gradients). The broad hue patches tint it, as they tint the blades.
    vec3 hueTint = mix(uGrassTint, uGrassTintB, hueMix) / max(0.5 * (uGrassTint + uGrassTintB), vec3(1e-3));
    vec3 grassColor = uGrassCard_on() ? mix(grassCardTile(vFromEye.xz * 1000.0 / uGrassCardMeters + uGrassCardOrigin.xy, uGrassCardOrigin.zw) * hueTint, mix(uGrassTip, uGrassTipB, hueMix), far * FAR_TIP_SHARE) : mix(mix(uGrassTint, uGrassTintB, hueMix), mix(uGrassTip, uGrassTipB, hueMix), far * FAR_TIP_SHARE);
    // Tufts and patches a few meters across (darker and lighter, a touch of the second hue), so a far meadow keeps a grassy
    // grain the eye can see, as the blades' centimeter detail averages away (Dana: trees read far, grass should too).
    vec2 fromEye = vFromEye.xz * 1000.0;
    float tufts = 0.6 * tuftNoise(fromEye / TUFT_METERS + uGrassTuftOrigin.xy, uGrassTuftOrigin.zw) + 0.4 * tuftNoise(fromEye / PATCH_METERS + uGrassTuftOrigin2.xy, uGrassTuftOrigin2.zw);
    grassColor *= 1.0 + TUFT_CONTRAST * tufts;
    surfaceColor = mix(surfaceColor, grassColor, grassCover * mix(GRASS_UNDER, 1.0, far) * GRASS_TINT);
  }
  // Far forests (as engines show them past the trees' draw distance): the ground takes the canopy color where plants grow.
  if (uCanopyFade.y > 0.0 && vIsTopSurface > 0.5) { // the ground only: walls repeat the top edge's uv down
    vec2 canopyUv = vWorldPosition.xz / uChunkSize + 0.5; // chunk uv, as placement and the life grid
    vec4 canopy = texture2D(uCanopyMap, canopyUv);
    canopy.a *= plantZoneShare(elevationRaw, canopyUv);
    float far = smoothstep(uCanopyFade.x, uCanopyFade.y, distance(uCameraPosition, vWorldPosition));
    surfaceColor = mix(surfaceColor, canopy.rgb, canopy.a * far * CANOPY_TINT);
  }
  if (uPatchDebug > 0.5) surfaceColor = mix(surfaceColor, uPatchColor, 0.6);
  if (uDensityDebug > 0.5) {
    vec2 densityUv = vWorldPosition.xz / uChunkSize + 0.5;
    vec2 plants = texture2D(uPlantDensity, densityUv).rg * plantZoneShare(elevationRaw, densityUv);
    vec3 tint = plants.r > 0.02 ? vec3(0.1, 0.75, 0.25) : vec3(0.95, 0.8, 0.2);
    surfaceColor = mix(surfaceColor * 0.35, tint, clamp(max(plants.r, plants.g) * 1.5, 0.0, 1.0));
  }

  specular *= shine; // each life type's shine
  vec3 litColor = surfaceColor * (fill + diffuse) + specular;
  // Unity Toon Shader's blend (UniversalToonBodyDoubleShadeWithFeather.hlsl): the base is the surface times the light,
  // not darkened by angle, and the shade its own color. Half-Lambert from the smooth landform normal, Unity's default
  // vertex normal, so fine bumps don't fleck it.
  if (uShadeStep > 0.0) {
    float halfLambert = (0.5 * dot(rockNormal, lightDir) + 0.5) * castShadow;
    float shadeMask = toonShadeMask(halfLambert, uShadeStep, uShadeFeather);
    // The lit side keeps half its angle-based lighting, so ground detail still reads (Unity's base is flat; the half is
    // inferred, TUNABLE), and both sides take the ambient fill, so Ambient light works with Shading on.
    vec3 baseColor = surfaceColor * (fill + mix(uLightIntensity, diffuse, TOON_DETAIL)) + specular;
    vec3 shade = shadeColor(surfaceColor, uShadeHueTurn, uShadeLift, uShadeChroma) + surfaceColor * fill;
    litColor = mix(baseColor, shade, shadeMask);
  }
  litColor = keepNightChroma(litColor, surfaceColor, uLightIntensity);
  litColor = applyRockShadow(litColor, uShadeHueTurn, uShadeChroma, uShadeFeather, dot(normal, lightDir)); // the rocks' cast shadows
  gl_FragColor = vec4(applyHaze(litColor, vWorldPosition, uCameraPosition, uLightDirection), 1.0);
}
