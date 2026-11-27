import type { LightingSettings } from '../scene/sceneControls';
import { migrateSavedChunks, type SavedChunk } from '../voxel/savedChunks';
import { DEFAULT_BIOME_SETTINGS, migrateBiome, type BiomeSettings } from '../biome/plantTypes';
import { DEFAULT_PROP_SETTINGS, migrateProps, type PropSettings } from '../props/propSettings';
import { DEFAULT_COLOR_GRADE, migrateColorGrade, type ColorGradeSettings } from '../scene/colorGrade';
import { ruleTurn, randomAtmosphereColors, DEFAULT_ATMOSPHERE_SETTINGS, migrateAtmosphere, type AtmosphereSettings } from '../atmosphere/atmosphereSettings';
import { DEFAULT_SPIN, type SpinSettings } from '../scene/planetSpin';
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { DEFAULT_COLOR_STOPS, type ColorStop } from './colorRamp';
import type { HeightDistribution } from './seaLevel';
import { AUTO_MAX_ERROR_PIXELS, CURRENT_DETAIL_VERSION, migrateResolution } from './patch';

// Generates a Low/Mid/High palette that reads as one lit terrain ramp
// rather than three unrelated colors. What makes them "make sense together"
// (Dana, 2026-10-14) is the hue relationship, not a fixed lightness order:
// color-harmony theory says a related hue is a hue-wheel rotation, with
// "analogous" reading as one family rather than clashing the way an
// arbitrary jump would — Mid is picked at a rotation from Low, never an
// independent random hue. HSL, not RGB, since hue rotation only makes sense
// in a cylindrical color space. See REFERENCES.md.
//
// Low is NOT forced darker than Mid (Dana, 2026-10-14: "low doesnt always
// need to be darker... i need the colors to make sense together") — real
// terrain palettes go both ways depending on what Low represents: dark soil
// in the Swiss "Atlas II" scheme, but pale water in any scheme that colors
// a coastline, and both are equally real. Its lightness is left free to
// land anywhere Mid's own range can, so which one reads darker varies
// rather than being fixed.
//
// The rotation itself was too narrow in the first version (20-45°) and
// read as one same-ish shade three times over (Dana, 2026-10-14: "all the
// same shade which is very boring") — the actual Atlas II reference this
// cites moves green through yellow-green to white, a noticeably wider swing
// than that. Widened to 45-110° to actually match the source, not just
// cite it; still one-directional around the wheel, so it stays a family
// rather than a clash, just a far more visible one.
function randomTerrainPalette(): { low: string; mid: string; high: string; baseHue: number; highHue: number } {
  const baseHue = Math.random() * 360;
  const midHue = (baseHue + 45 + Math.random() * 65) % 360;
  // High previously reused midHue directly, so Low and High were only ever
  // the same 45-110° apart as Low-to-Mid — at High's heavy desaturation
  // that gap doesn't read as different at all (Dana, 2026-10-14: "the top
  // and bottom colors still match"). A third rotation, further along the
  // same direction, same convention as the low->mid step, not a new rule —
  // the full sweep is now Low -> Mid -> High, each visibly distinct, the
  // way Atlas II actually goes green -> yellow-green -> white as three
  // real steps rather than two.
  const highHue = (midHue + 20 + Math.random() * 40) % 360;
  const low = new THREE.Color().setHSL(baseHue / 360, 0.35 + Math.random() * 0.35, 0.25 + Math.random() * 0.35);
  const mid = new THREE.Color().setHSL(midHue / 360, 0.35 + Math.random() * 0.35, 0.3 + Math.random() * 0.35);
  // Pale and desaturated no matter which hues were picked, or how Low and
  // Mid landed — every real hypsometric ramp's peaks trend toward white,
  // not a saturated color. The one lightness rule left fixed, since this
  // one wasn't contested.
  const high = new THREE.Color().setHSL(highHue / 360, 0.05 + Math.random() * 0.1, 0.9 + Math.random() * 0.07);
  return { low: `#${low.getHexString()}`, mid: `#${mid.getHexString()}`, high: `#${high.getHexString()}`, baseHue, highHue };
}

// The water's ramp by the land's rules, in the hues the land left unused: its base hue sits in the middle of the arc
// from the land's top hue back round to its base, and each deeper stop turns a small analogous step. Shallow is light,
// deep darker and more saturated (the bathymetric convention), mirroring the land's pale peaks. Ranges inferred, TUNABLE.
function randomWaterPalette(landBaseHue: number, landHighHue: number): ColorStop[] {
  const unusedArc = (landBaseHue - landHighHue + 360) % 360;
  const waterHue = (landHighHue + unusedArc * (0.35 + Math.random() * 0.3)) % 360;
  const step = 15 + Math.random() * 25;
  const lightnesses = [0.72 + Math.random() * 0.1, 0.55 + Math.random() * 0.1, 0.4 + Math.random() * 0.1, 0.25 + Math.random() * 0.1];
  const saturations = [0.35 + Math.random() * 0.2, 0.45 + Math.random() * 0.2, 0.55 + Math.random() * 0.2, 0.6 + Math.random() * 0.25];
  const positions = [0, 0.3, 0.65, 1];
  return positions.map((position, i) => {
    const hue = (waterHue + step * i) % 360;
    return { position, color: `#${new THREE.Color().setHSL(hue / 360, saturations[i], lightnesses[i]).getHexString()}` };
  });
}

// The rock ramp from the land ramp at the same heights: the land's hue, less saturated and a little darker, as bare rock
// reads against soil and plants, so rock on snow is a light gray, not near-black.
const ROCK_SATURATION_SHARE = 0.5; // inferred, TUNABLE
const ROCK_LIGHTNESS_SHARE = 0.8; // inferred, TUNABLE
function randomRockPalette(land: { low: string; mid: string; high: string }): ColorStop[] {
  return ([[0, land.low], [0.5, land.mid], [1, land.high]] as const).map(([position, hex]) => {
    const hsl = new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 });
    return { position, color: `#${new THREE.Color().setHSL(hsl.h, hsl.s * ROCK_SATURATION_SHARE, hsl.l * ROCK_LIGHTNESS_SHARE).getHexString()}` };
  });
}

// TODO(DS): arbitrary placeholder conversion — the UI shows/accepts a
// narrative-scale planet radius in km (the tool's premise, per Dana), mapped
// down to the small render-space units the scene actually uses. 1 scene
// unit = 300 km is a made-up round number chosen to land near the previous
// hardcoded default (~20 scene units) at an Earth-ish 6000km — not derived
// from anything. Revisit once there's a real scene-scale convention.
export const KM_PER_SCENE_UNIT = 300;

// Sea level and water look (shaders/water/water.glsl). seaLevel is a raw height, the value both views read
// from the height texture, so the planet and the chunk draw the same coastline.
export interface WaterSettings {
  enabled: boolean;
  seaLevel: number;
  // The water's color ramp by depth: position 0 is the shore, 1 the deepest water.
  colorStops: ColorStop[];
  // The depth in meters where light falls to 37% (Beer-Lambert), at walking scale. See clarityDepthShare in seaLevel.ts.
  clarityMeters: number;
  // How wide the shore foam is, as a share of the deepest water's depth. 0 is off.
  foamWidth: number;
  // How many of Seascape's wave octaves the chunk shows, 1 (simple, stylized) to 5 (the original).
  waveDetail: number;
  // How much larger than Seascape's own waves (about 40 m) the waves are, so they read at chunk scale.
  waveScale: number;
  // How strong the sun's highlight is, as a share of Seascape's own (1).
  shine: number;
  // How strongly the sky is reflected at a slant (Fresnel), as a share of Seascape's own (1).
  reflection: number;
  // The sea's visible waves at chunk scale: panning ripple layers (chunkWater.frag.glsl, waterRipple).
  rippleSpeed: number; // ripple tiles per second of the wind's clock
  rippleStrength: number;
  // Lakes' own look, the same controls as the sea's. The ramp runs from the shore (0) to deep water (1) by real depth
  // through absorption (Beer-Lambert): position = 1 - exp(-depth / lakeClarityMeters).
  lakeColorStops: ColorStop[];
  lakeClarityMeters: number;
  lakeFoamWidth: number;
  lakeWaveDetail: number;
  lakeWaveScale: number;
  lakeShine: number;
  lakeReflection: number;
  // The lakes' visible waves at chunk scale: panning ripple layers (chunkWater.frag.glsl, lakeRipple).
  lakeRippleSpeed: number; // ripple tiles per second of the wind's clock
  lakeRippleStrength: number;
}

export const DEFAULT_WATER_SETTINGS: WaterSettings = {
  enabled: false,
  seaLevel: 0,
  // inferred, TUNABLE: art direction for alien worlds, not real seawater.
  colorStops: [
    { position: 0, color: '#8ff0e0' },
    { position: 0.15, color: '#3fc9cf' },
    { position: 0.45, color: '#2286c0' },
    { position: 1, color: '#1d5a9e' },
  ],
  clarityMeters: 20, // 1 / Kd(490) of clear ocean, Jerlov type IB (about 0.05 per meter). TUNABLE
  foamWidth: 0.05, // inferred, TUNABLE
  waveDetail: 3,
  waveScale: 4, // inferred, TUNABLE
  shine: 0.3, // hand-set, TUNABLE (Dana, 2026-10-27: Seascape's own glare was far too strong)
  reflection: 1,
  rippleSpeed: 0.1, // inferred, TUNABLE, as the lakes'
  rippleStrength: 0.6, // inferred, TUNABLE, as the lakes'
  // Lakes start with the sea's look.
  lakeColorStops: [
    { position: 0, color: '#8ff0e0' },
    { position: 0.15, color: '#3fc9cf' },
    { position: 0.45, color: '#2286c0' },
    { position: 1, color: '#1d5a9e' },
  ],
  lakeClarityMeters: 20,
  lakeFoamWidth: 0.05,
  lakeWaveDetail: 3,
  lakeWaveScale: 4,
  lakeShine: 0.3,
  lakeReflection: 1,
  lakeRippleSpeed: 0.1, // inferred, TUNABLE: the old fixed 0.02 read as still
  lakeRippleStrength: 0.6, // the old fixed strength (Dana: strong enough to read at a distance)
};

// What the water reflects at a slant, until the atmosphere step sets a real sky. inferred, TUNABLE.
export const WATER_SKY_COLOR = '#a9cdea';
// How tight the sun's glint on water is (Blinn-Phong exponent), glossier than land. inferred, TUNABLE.
export const WATER_SHININESS = 200;

// Saves from before the water ramp stored a shallow and a deep color; they become a two-stop ramp.
// Saves from before Clarity was in meters held a share of the deepest water, which has no meters to convert to.
function migrateWater(saved: (Partial<WaterSettings> & { shallowColor?: string; deepColor?: string; clarity?: number; lakeColor?: string }) | undefined): WaterSettings {
  if (!saved) return DEFAULT_WATER_SETTINGS;
  const { shallowColor, deepColor, clarity: _oldClarity, lakeColor: _oldLakeColor, ...rest } = saved;
  const colorStops =
    rest.colorStops ??
    (shallowColor && deepColor
      ? [
          { position: 0, color: shallowColor },
          { position: 1, color: deepColor },
        ]
      : DEFAULT_WATER_SETTINGS.colorStops);
  // Saves from before lakes had their own look start with the sea's.
  const sea = { ...DEFAULT_WATER_SETTINGS, ...rest, colorStops };
  return {
    ...sea,
    lakeColorStops: rest.lakeColorStops ?? colorStops,
    lakeClarityMeters: rest.lakeClarityMeters ?? sea.clarityMeters,
    lakeFoamWidth: rest.lakeFoamWidth ?? sea.foamWidth,
    lakeWaveDetail: rest.lakeWaveDetail ?? sea.waveDetail,
    lakeWaveScale: rest.lakeWaveScale ?? sea.waveScale,
    lakeShine: rest.lakeShine ?? sea.shine,
    lakeReflection: rest.lakeReflection ?? sea.reflection,
  };
}

// Every field this hook owns that's meant to be per-project, not global app
// state — these were never wired into save/load at all until now, so
// switching projects silently leaked one planet's Display/Radius/colors
// into the next (Dana, 2026-10-14: "it didn't save my colors to the
// project... the new project colors remained"). One shape, shared by the
// hook's own defaults, resetToDefaults(), and firebase/storage.ts's saved
// document, so there's one place this list lives, not three.
export interface PlanetSettings {
  radiusKm: number;
  baseColor: string;
  displayMode: string;
  heightScale: number;
  // The Resolution slider: the largest screen-space error in pixels a patch
  // may have (planet/planetPatches.ts); lower is sharper, 8 is automatic.
  maxErrorPixels: number;
  // 4 once maxErrorPixels is in pixels. Older saves stored a multiplier (3) or the legacy fields below,
  // see migrateResolution in planet/patch.ts.
  detailVersion: number;
  meshSegments?: number;
  detailPerFace?: boolean;
  colorByElevation: boolean;
  // The whole ramp, every stop equal — see planet/colorRamp.ts. Replaces the
  // old fixed colorMid/colorHigh pair (2026-10-20, ROADMAP.md Stage 07.4).
  colorStops: ColorStop[];
  // True once colorStops holds the whole ramp. Saves from before that left
  // the lowest stop out (it was always baseColor), see migrateColorStops.
  rampHasBase: boolean;
  shadowsEnabled: boolean;
  // Off: the land is drawn flat (height 0); layers, paint and the Height value are kept. Absent in older saves: on.
  terrainEnabled?: boolean;
  // Strength of the fine detail that appears as you zoom in ([B51]). Absent in older saves.
  detailAmount?: number;
  // Display detail picked automatically, the slider ignored, as Unity's Pixel
  // Error and games' Auto quality default to. Absent in older saves.
  autoDetail?: boolean;
  // Absent in older saves, which load with water off.
  water?: WaterSettings;
  // Absent in older saves, which load with the default atmosphere (and their water's wind, if any).
  atmosphere?: AtmosphereSettings;
  // How the planet turns when left alone. Absent in older saves, which load with the default spin.
  spin?: SpinSettings;
  // Rock on steep ground. Absent in older saves, which load with the default rock.
  rock?: RockSettings;
  // Life on the chunk (biome/plantTypes.ts). Absent in older saves, which load the defaults.
  biome?: BiomeSettings;
  // Props on the chunk (props/propSettings.ts). Absent in older saves, which load the defaults.
  props?: PropSettings;
  // The color grade (scene/colorGrade.ts). Absent in older saves, which load neutral.
  colorGrade?: ColorGradeSettings;
  // The scene's lighting (scene/sceneControls.ts). Absent in older saves, which load the defaults.
  lighting?: LightingSettings;
  // Saved chunks (voxel/savedChunks.ts). Absent in older saves, which start with the main chunk.
  savedChunks?: SavedChunk[];
}

// The grade by the same color wheel rules as the sky: gain tints toward the land's hue, lift toward a rule partner, and
// split toning puts the highlights on the land's hue and the shadows on a rule partner. Amounts inferred, TUNABLE.
function randomColorGrade(previous: ColorGradeSettings, landBaseHue: number): ColorGradeSettings {
  const tint = (turn: number, saturation: number) => `#${new THREE.Color().setHSL((((landBaseHue / 360 + turn) % 1) + 1) % 1, saturation, 0.5).getHexString()}`;
  const highlightHue = ((landBaseHue + 180) % 360) - 180;
  return {
    ...previous,
    lift: { color: tint(ruleTurn(), 0.6), amount: (Math.random() * 2 - 1) * 0.015 },
    gamma: { color: '#ffffff', amount: (Math.random() * 2 - 1) * 0.05 },
    gain: { color: tint(0, 0.5), amount: (Math.random() * 2 - 1) * 0.05 },
    saturation: 0.95 + Math.random() * 0.2,
    split: { hue: highlightHue, shadowOffset: Math.round(ruleTurn() * 360), strength: 0.05 + Math.random() * 0.15, balance: 0 },
  };
}

// Rock on steep ground (shaders/terrain/landLayers.glsl, landSurfaceColor): its own ramp by height, where it starts and how
// softly. slope is the steepness 1 - cos(angle): 0.25 is about 41 degrees.
export interface RockSettings {
  enabled: boolean;
  stops: ColorStop[];
  slope: number;
  softness: number;
}
export const DEFAULT_ROCK_SETTINGS: RockSettings = {
  enabled: true,
  stops: [
    { position: 0, color: '#6f6862' },
    { position: 1, color: '#a49b93' },
  ], // inferred, TUNABLE
  slope: 0.25, // inferred, TUNABLE
  softness: 0.1, // inferred, TUNABLE
};

export const DEFAULT_PLANET_SETTINGS: PlanetSettings = {
  radiusKm: 6000,
  baseColor: '#c9dbea', // TODO(DS): lighter placeholder, per Dana's 2026-09-16 request
  displayMode: 'shaded', // 'shaded' | 'wireframe' | 'voxel'
  heightScale: 15,
  maxErrorPixels: AUTO_MAX_ERROR_PIXELS,
  detailVersion: CURRENT_DETAIL_VERSION,
  colorByElevation: false,
  colorStops: DEFAULT_COLOR_STOPS,
  rampHasBase: true,
  shadowsEnabled: false,
  detailAmount: 0.03, // inferred, TUNABLE
  autoDetail: true,
  water: DEFAULT_WATER_SETTINGS,
  atmosphere: DEFAULT_ATMOSPHERE_SETTINGS,
  spin: DEFAULT_SPIN,
};

// A saved project from before colorStops existed only has the old
// colorMid/colorHigh fields (firebase/storage.ts casts whatever Firestore
// actually returns to PlanetSettings without checking its real shape at
// runtime, so an old document's data doesn't just vanish, it's still there,
// just not reflected in this file's own type above). Old field names kept
// loose/untyped here on purpose — they're migration input, not part of the
// shape this project writes going forward.
function migrateColorStops(settings: PlanetSettings & { colorMid?: string; colorHigh?: string }): ColorStop[] {
  let stops: ColorStop[];
  if (Array.isArray(settings.colorStops) && settings.colorStops.length > 0) stops = settings.colorStops;
  else if (settings.colorMid || settings.colorHigh) {
    stops = [
      { position: 0.5, color: settings.colorMid ?? DEFAULT_COLOR_STOPS[1].color },
      { position: 1.0, color: settings.colorHigh ?? DEFAULT_COLOR_STOPS[2].color },
    ];
  } else return DEFAULT_COLOR_STOPS;
  // An older ramp left out its first stop, which was always the base color at 0.
  return settings.rampHasBase ? stops : [{ position: 0, color: settings.baseColor }, ...stops];
}

// Owns the planet-specific appearance controls — radius, base color, and
// display mode — distinct from scene/sceneControls.ts's lighting/grid, which
// aren't the planet itself. See ISSUES.md, 2026-09-22.
// The scene's lighting is saved with the planet, so it comes in from scene/sceneControls.ts.
export function usePlanetControls(scene: { lighting: LightingSettings; applyLighting: (saved: Partial<LightingSettings> | undefined) => void }) {
  const [radiusKm, setRadiusKm] = useState(DEFAULT_PLANET_SETTINGS.radiusKm);
  const [baseColor, setBaseColor] = useState(DEFAULT_PLANET_SETTINGS.baseColor);
  const [displayMode, setDisplayMode] = useState(DEFAULT_PLANET_SETTINGS.displayMode);
  // Overall terrain height — shared directly by the planet's own
  // displacement and the land chunk's voxel/smooth height (Dana, 2026-09-23:
  // "it's overall height... the chunk is eventually a part of the planet
  // we're viewing as a flat piece" — the same number, not two separately
  // scaled ones). A percentage of whichever context it's applied to
  // (radius for the planet, footprint size for the chunk — see
  // SceneCanvas.tsx/voxel/landChunk.ts), not an absolute scene-unit value —
  // that's what keeps the same number proportionally correct on both,
  // despite the planet and a chunk being wildly different absolute sizes
  // (Dana, 2026-09-24: "can the height be in %?"). 15 matches the old
  // radius*0.15 auto-derivation at any radius now, not just the default
  // one. See ISSUES.md, 2026-09-24.
  const [heightScale, setHeightScale] = useState(DEFAULT_PLANET_SETTINGS.heightScale);
  const [terrainEnabled, setTerrainEnabled] = useState(true);
  // The Resolution slider, see PlanetSettings.maxErrorPixels.
  const [maxErrorPixels, setMaxErrorPixels] = useState(DEFAULT_PLANET_SETTINGS.maxErrorPixels);
  // Elevation color ramp (shaders/terrain/terrain.glsl) — off by default so nothing
  // changes until turned on. A labelled placeholder for Stage 11's real
  // height+climate+biome shader, not that shader itself (Dana, 2026-10-13:
  // "color slope... control of colors for min, max, mid"). See ROADMAP.md.
  // Low is baseColor above, not its own state — a dedicated low-elevation
  // picker duplicated what Base color already means (Dana, 2026-10-13:
  // "the base color should just serve as the low elevation color").
  const [colorByElevation, setColorByElevation] = useState(DEFAULT_PLANET_SETTINGS.colorByElevation);
  const [colorStops, setColorStops] = useState<ColorStop[]>(DEFAULT_PLANET_SETTINGS.colorStops);
  const [rock, setRock] = useState<RockSettings>(DEFAULT_ROCK_SETTINGS);
  const [colorGrade, setColorGrade] = useState<ColorGradeSettings>(DEFAULT_COLOR_GRADE);
  const [biome, setBiome] = useState<BiomeSettings>(DEFAULT_BIOME_SETTINGS);
  const [props, setProps] = useState<PropSettings>(DEFAULT_PROP_SETTINGS);
  const [savedChunks, setSavedChunks] = useState<SavedChunk[] | null>(null); // null until seeded (voxel/savedChunks.ts)
  const [settingsLoads, setSettingsLoads] = useState(0); // counts project loads, so the Main chunk opens after each
  // Heightmap self-shadowing — land chunk only for now, see shaders/
  // terrain.glsl for why the planet's curved surface is a separate step.
  const [shadowsEnabled, setShadowsEnabled] = useState(DEFAULT_PLANET_SETTINGS.shadowsEnabled);
  const [detailAmount, setDetailAmount] = useState(DEFAULT_PLANET_SETTINGS.detailAmount ?? 0);
  const [autoDetail, setAutoDetail] = useState(DEFAULT_PLANET_SETTINGS.autoDetail ?? true);
  // The planet terrain's real elevation range, as SceneCanvas last computed
  // it. Read-only here (not saved), it's what the ramp's meters calibrate to.
  const [elevationRange, setElevationRange] = useState({ min: -0.5, max: 0.5 });
  const [water, setWater] = useState<WaterSettings>(DEFAULT_WATER_SETTINGS);
  const [atmosphere, setAtmosphere] = useState<AtmosphereSettings>(DEFAULT_ATMOSPHERE_SETTINGS);
  const [spin, setSpin] = useState<SpinSettings>(DEFAULT_SPIN);
  // The planet's height distribution, for the land share readout. Read-only, not saved.
  const [heightDistribution, setHeightDistribution] = useState<HeightDistribution | null>(null);

  // The sea level Roughness fades toward (null with water off), settled 150 ms after a drag pauses, since it re-bakes the terrain.
  const shoreSeaLevelNow = water.enabled ? water.seaLevel : null;
  const [shoreSeaLevel, setShoreSeaLevel] = useState<number | null>(shoreSeaLevelNow);
  useEffect(() => {
    const timeoutId = setTimeout(() => setShoreSeaLevel(shoreSeaLevelNow), 150);
    return () => clearTimeout(timeoutId);
  }, [shoreSeaLevelNow]);

  function updateSpin(changes: Partial<SpinSettings>) {
    setSpin((previous) => ({ ...previous, ...changes }));
  }
  function updateAtmosphere(changes: Partial<AtmosphereSettings>) {
    setAtmosphere((previous) => ({ ...previous, ...changes }));
  }

  function updateWater(changes: Partial<WaterSettings>) {
    setWater((previous) => ({ ...previous, ...changes }));
  }

  function randomizeColors() {
    const palette = randomTerrainPalette();
    setBaseColor(palette.low);
    setColorStops([
      { position: 0, color: palette.low },
      { position: 0.5, color: palette.mid },
      { position: 1.0, color: palette.high },
    ]);
    // One roll sets every color from the land's hue (Dana, 2026-11-08): the sea and lakes in the hues the land left
    // unused, the rock from the land's own, and the sky turned from it by a color rule.
    updateWater({ colorStops: randomWaterPalette(palette.baseHue, palette.highHue), lakeColorStops: randomWaterPalette(palette.baseHue, palette.highHue) });
    setRock((previous) => ({ ...previous, stops: randomRockPalette(palette) }));
    setColorGrade((previous) => randomColorGrade(previous, palette.baseHue));
    // Life's hues turned from the land's by the color rules, each type its own.
    const lifeTurn = () => Math.round((((ruleTurn() * 360 + 180) % 360) + 360) % 360 - 180);
    setBiome((previous) => ({
      ...previous,
      algae: { ...previous.algae, look: { ...previous.algae.look, hueTurn: lifeTurn() } },
      moss: { ...previous.moss, look: { ...previous.moss.look, hueTurn: lifeTurn() } },
    }));
    setAtmosphere((previous) => randomAtmosphereColors(previous, palette.baseHue / 360));
  }

  const drawnAtmosphere = useMemo(() => (atmosphere.climateEnabled ? atmosphere : { ...atmosphere, liquid: 'Dry' }), [atmosphere]);

  // Every field above, as the one PlanetSettings shape — what
  // projectSettings/saveProject.ts actually persists.
  function currentSettings(): PlanetSettings {
    return { radiusKm, baseColor, displayMode, heightScale, maxErrorPixels, detailVersion: CURRENT_DETAIL_VERSION, colorByElevation, colorStops, rampHasBase: true, shadowsEnabled, detailAmount, autoDetail, water, atmosphere, spin, rock, colorGrade, biome, props, lighting: scene.lighting, terrainEnabled, ...(savedChunks ? { savedChunks } : {}) }; // Firestore rejects undefined fields
  }

  // Restores a saved project's settings — every setter in one call, so a
  // loaded project replaces all of these at once rather than one at a time.
  // migrateColorStops handles an old save with no colorStops field yet.
  function applySettings(settings: PlanetSettings) {
    setRadiusKm(settings.radiusKm);
    setBaseColor(settings.baseColor);
    setDisplayMode(settings.displayMode);
    setHeightScale(settings.heightScale);
    setMaxErrorPixels(migrateResolution(settings));
    setColorByElevation(settings.colorByElevation);
    setColorStops(migrateColorStops(settings));
    setRock({ ...DEFAULT_ROCK_SETTINGS, ...settings.rock });
    setColorGrade(migrateColorGrade(settings.colorGrade));
    setBiome(migrateBiome(settings.biome));
    setProps(migrateProps(settings.props));
    setShadowsEnabled(settings.shadowsEnabled);
    setTerrainEnabled(settings.terrainEnabled ?? true);
    setDetailAmount(settings.detailAmount ?? DEFAULT_PLANET_SETTINGS.detailAmount ?? 0);
    setAutoDetail(settings.autoDetail ?? true);
    setWater(migrateWater(settings.water));
    setAtmosphere(migrateAtmosphere(settings.atmosphere, (settings.water as { wind?: number } | undefined)?.wind));
    setSpin({ ...DEFAULT_SPIN, ...settings.spin });
    scene.applyLighting(settings.lighting);
    setSavedChunks(migrateSavedChunks(settings.savedChunks));
    setSettingsLoads((count) => count + 1);
  }

  // A project with nothing saved yet (new, or an old save from before this
  // existed) gets the real defaults, not whatever the previously-open
  // planet happened to leave behind.
  function resetToDefaults() {
    applySettings(DEFAULT_PLANET_SETTINGS);
  }

  return {
    radiusKm,
    setRadiusKm,
    radiusScene: radiusKm / KM_PER_SCENE_UNIT, // what SceneCanvas actually renders with
    baseColor,
    setBaseColor,
    displayMode,
    setDisplayMode,
    heightScale,
    setHeightScale,
    terrainEnabled,
    setTerrainEnabled,
    // What the scene draws with the section switches applied: flat, base-colored land when Terrain is off, a dry planet
    // when Climate is.
    drawnHeightScale: terrainEnabled ? heightScale : 0,
    drawnColorByElevation: terrainEnabled && colorByElevation, // flat land shows the base color, as the lowest ground would
    drawnAtmosphere,
    maxErrorPixels,
    setMaxErrorPixels,
    // What the planet actually draws with: automatic unless Auto detail is off.
    effectiveMaxErrorPixels: autoDetail ? AUTO_MAX_ERROR_PIXELS : maxErrorPixels,
    autoDetail,
    setAutoDetail,
    colorByElevation,
    setColorByElevation,
    colorStops,
    setColorStops,
    rock,
    updateRock: (changes: Partial<RockSettings>) => setRock((previous) => ({ ...previous, ...changes })),
    colorGrade,
    updateColorGrade: (changes: Partial<ColorGradeSettings>) => setColorGrade((previous) => ({ ...previous, ...changes })),
    lighting: scene.lighting,
    biome,
    updateBiome: (changes: Partial<BiomeSettings>) => setBiome((previous) => ({ ...previous, ...changes })),
    props,
    savedChunks,
    setSavedChunks,
    settingsLoads,
    updateProps: (changes: Partial<PropSettings>) => setProps((previous) => ({ ...previous, ...changes })),
    shadowsEnabled,
    setShadowsEnabled,
    detailAmount,
    setDetailAmount,
    elevationRange,
    setElevationRange,
    water,
    updateWater,
    atmosphere,
    updateAtmosphere,
    spin,
    updateSpin,
    shoreSeaLevel,
    heightDistribution,
    setHeightDistribution,
    randomizeColors,
    currentSettings,
    applySettings,
    resetToDefaults,
  };
}
