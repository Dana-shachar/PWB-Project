import type { LifeProgress } from '../voxel/landChunk';
import { DRAW_DISTANCE_RANGE } from '../vegetation/vegetationSettings';
import { LIQUIDS, liquidNamed, rainfallMax, referenceTemperature } from '../rivers/riverClimate';
import { useState, type ReactNode } from 'react';
import { Slider, Toggle, Select, Accordion, EditableText, IconButton, ColorPicker, HueSlider, DualHueSlider, SectionTitle, Dial, LinkMenu, ProgressBar } from './UIElements';
import { splitHueTrackGradient, splitSwatch, type ColorGradeSettings } from '../scene/colorGrade';
import type { SpinSettings } from '../scene/planetSpin';
import { AREA_SIZE_MAX_KM, AREA_SIZE_MIN_KM } from '../voxel/areaSelect';
import { PIPELINE_STAGES, type PipelineStage } from './pipelineStages';
import type { ProjectSummary } from '../firebase/storage';
import { DiceIcon, PaletteIcon, UndoIcon, RedoIcon, ResetIcon } from './icons';
import { ColorRampEditor } from './panels/ColorRampEditor';
import type { ColorStop } from '../planet/colorRamp';
import type { RockSettings, WaterSettings } from '../planet/planetControls';
import type { BiomeSettings } from '../biome/plantTypes';
import type { PropSettings } from '../props/propSettings';
import { PropsPanel } from './panels/PropsPanel';
import { colorLockProps, randomAtmosphere, type AtmosphereSettings } from '../atmosphere/atmosphereSettings';
import { depthToRampPosition, landRampFloor, landShareAt, rampPositionToDepth, type HeightDistribution } from '../planet/seaLevel';
import { MAX_MAX_ERROR_PIXELS, maxErrorPixelsToResolution, MIN_MAX_ERROR_PIXELS, resolutionToMaxErrorPixels } from '../planet/patch';
import { shadeColorFor, shadeHueTrackGradient } from '../scene/fillLight';

// 'voxel' only affects the land-chunk view for now — a display style, not a
// chunk-only feature (Dana, 2026-09-23), but the planet doesn't render
// blocky yet; selecting it there currently has no visible effect.
const DISPLAY_MODE_OPTIONS = [
  { value: 'shaded', label: 'Shaded' },
  { value: 'wireframe', label: 'Wireframe' },
  { value: 'voxel', label: 'Voxel' },
];

interface PanelProps {
  erosionSection: ReactNode; // the Erosion section, nested in Climate where rainfall is set (ErosionPanel)
  // Scene controls
  ambientLight: number;
  onAmbientLightChange: (value: number) => void;
  lightDirX: number;
  onLightDirXChange: (value: number) => void;
  lightFollowsCamera: boolean;
  onLightFollowsCameraChange: (value: boolean) => void;
  lightDirY: number;
  onLightDirYChange: (value: number) => void;
  lightDirZ: number;
  onLightDirZChange: (value: number) => void;
  // The land chunk's own elevation, independent of the planet's — see
  // scene/sceneControls.ts, ISSUES.md [B28]. Every other light setting
  // stays shared between the two views, only this one doesn't.
  chunkLightDirZ: number;
  onChunkLightDirZChange: (value: number) => void;
  lightIntensity: number;
  onLightIntensityChange: (value: number) => void;
  specularStrength: number;
  onSpecularStrengthChange: (value: number) => void;
  shininess: number;
  onShininessChange: (value: number) => void;
  diffuseWrap: number;
  onDiffuseWrapChange: (value: number) => void;
  gridSpacing: number;
  onGridSpacingChange: (value: number) => void;
  gridVisible: boolean;
  onGridVisibleChange: (value: boolean) => void;
  walkFieldOfView: number;
  onWalkFieldOfViewChange: (value: number) => void;
  spin: SpinSettings;
  onSpinChange: (changes: Partial<SpinSettings>) => void;
  // Planet controls
  radiusKm: number;
  onRadiusKmChange: (value: number) => void;
  baseColor: string;
  onBaseColorChange: (value: string) => void;
  displayMode: string; // 'shaded' | 'wireframe' | 'voxel'
  onDisplayModeChange: (value: string) => void;
  onRandomizeTerrain: () => void;
  // Elevation color ramp (shaders/terrain/terrain.glsl) — folded directly into the
  // Planet section under Base color, not a separate accordion (Dana,
  // 2026-10-13: "these shouldn't be separated" the first time, then "why
  // the f was this moved to the right" when it landed in the Terrain
  // pipeline stage instead of here — "it should go here", the Planet
  // section alongside Display/Radius/Resolution/Base color).
  colorByElevation: boolean;
  onColorByElevationChange: (value: boolean) => void;
  colorStops: ColorStop[];
  onColorStopsChange: (stops: ColorStop[]) => void;
  rock: RockSettings;
  biome: BiomeSettings;
  onBiomeChange: (changes: Partial<BiomeSettings>) => void;
  props: PropSettings;
  onPropsChange: (changes: Partial<PropSettings>) => void;
  lifeProgress: LifeProgress | null; // the life grid's regrowth, null when idle
  terrainEnabled: boolean; // off: the land is drawn flat
  onTerrainEnabledChange: (enabled: boolean) => void;
  onRockChange: (changes: Partial<RockSettings>) => void;
  colorGrade: ColorGradeSettings;
  onColorGradeChange: (changes: Partial<ColorGradeSettings>) => void;
  onRandomizeColors: () => void;
  // Heightmap self-shadowing — a lighting feature, stays with Scene/Lighting.
  shadowsEnabled: boolean;
  onShadowsEnabledChange: (value: boolean) => void;
  // Which pane the shared Radius/Size slider currently drives — 'planet' or
  // 'landChunk' when exactly one is in view/selected, null when both panes
  // are selected in Split (a view-specific control, not a joint one like
  // lighting/zoom — Dana, 2026-09-23/24: "only joint controls should be
  // enabled... not individual view specific ones"). See App.tsx.
  activeViewContext: 'planet' | 'landChunk' | null;
  // Edit controls
  canUndo: boolean;
  onUndo: () => void;
  canRedo: boolean;
  onRedo: () => void;
  onReset: () => void;
  // Project settings
  projects: ProjectSummary[];
  currentPlanetId: string | null; // null briefly, until the initial load/auto-create resolves
  currentPlanetName: string | null;
  onSelectProject: (id: string) => void;
  onNewProject: () => void;
  onRenameById: (id: string, name: string) => void;
  editingTemplate: boolean;
  onEditTemplate: (id: string) => void;
  onCreateTemplate: () => void;
  onNewFromTemplate: (templateId: string) => void;
  onSaveProject: () => void;
  lastSavedAt: number | null;
  onRenameProject: (name: string) => void;
  onDeleteProject: (id: string) => void;
  // Land chunk (Stage 07)
  chunkResolution: number;
  onChunkResolutionChange: (value: number) => void;
  chunkSize: number;
  onChunkSizeChange: (value: number) => void;
  selectingArea: boolean; // selection mode shows the chunk's Size here even in the planet view
  // What the color ramp's meters calibrate to: each view's real elevation
  // range, scaled by the same Height % the terrain is displaced with.
  heightScale: number;
  planetElevationRange: { min: number; max: number };
  chunkElevationRange: { min: number; max: number };
  // Sea level and water look (planet/planetControls.ts), and the planet's heights for the land share readout.
  water: WaterSettings;
  waterClarityShare: number;
  onWaterChange: (changes: Partial<WaterSettings>) => void;
  atmosphere: AtmosphereSettings;
  onAtmosphereChange: (changes: Partial<AtmosphereSettings>) => void;
  heightDistribution: HeightDistribution | null;
  // Planet Resolution: a detail bias, 1 is automatic (planet/planetPatches.ts).
  maxErrorPixels: number;
  onMaxErrorPixelsChange: (value: number) => void;
  // Planet display detail: automatic, or the Resolution slider when off.
  autoDetail: boolean;
  onAutoDetailChange: (value: boolean) => void;
  // Pipeline-stage menu — the structural response to "reads as 3D software,
  // not a procedural system" feedback (Dana, 2026-09-30/2026-10-07; see
  // ROADMAP.md's Procedural System Feedback section). activeStage/
  // onStageChange select which one stage's detail RightPanel shows
  // (exclusive); stageEnabled/onToggleStageEnabled are independent — any
  // combination can be on at once, feeding the future Timeline control.
  activeStage: PipelineStage;
  onStageChange: (stage: PipelineStage) => void;
  stageEnabled: Record<PipelineStage, boolean>;
  onToggleStageEnabled: (stage: PipelineStage, value: boolean) => void;
  // User-resizable, not content-driven — see ui/panelResize.ts and App.tsx's
  // resize handle. Applied as an inline style, not CSS, since it's a
  // per-instance drag state, not a fixed design-token value.
  width: number;
}

// One pipeline-stage row — two independent controls, same decoupled
// select-vs-expand split already built for the Modifier tabs
// (ui/NoisePanel.tsx): clicking the label selects this stage (exclusive —
// drives what RightPanel shows); the chevron independently expands a small
// quick-settings area inline, starting with just an Enabled toggle (feeds
// gating/the future Timeline, not tied to selection at all).
function PipelineStageRow({
  label,
  active,
  expanded,
  enabled,
  onSelect,
  onToggleExpand,
  onToggleEnabled,
}: {
  label: string;
  active: boolean;
  expanded: boolean;
  enabled: boolean;
  onSelect: () => void;
  onToggleExpand: () => void;
  onToggleEnabled: (value: boolean) => void;
}) {
  return (
    <div className="pipeline-stage-row">
      <div className={'pipeline-stage-header' + (active ? ' pipeline-stage-header--active' : '')}>
        <button type="button" className="pipeline-stage-label" onClick={onSelect}>
          {/* A plain dot, not a filled box — the "enabled" signal moved
              here once the header itself stopped having its own
              background/border (Dana, 2026-10-07: accordions should read
              as plain full-width strips, not look like dropdown menus). */}
          {enabled && <span className="pipeline-stage-enabled-dot">●</span>}
          {label}
        </button>
        <button
          type="button"
          className={'pipeline-stage-chevron' + (expanded ? ' pipeline-stage-chevron--open' : '')}
          onClick={onToggleExpand}
        >
          ▾
        </button>
      </div>
      {expanded && (
        <div className="pipeline-stage-quick-settings">
          <Toggle label="Enabled" value={enabled} onChange={onToggleEnabled} />
        </div>
      )}
    </div>
  );
}

// Left-side control panel, divided into titled sections — ported from
// active-geometry-project's right-panel pattern (section() + ag-panel-section:
// a bold titled group, sections separated by a divider), mirrored to the left
// per this project's layout. Lighting slider ranges are also ported directly
// (ambient 0-0.5/step 0.01, light X/Y -10-10/step 0.1) — the two things NOT
// borrowed (no convention exists for them in active-geometry) are the color
// picker and the grid-spacing range, both flagged where they're defined.
//
// "Project Settings" and "Edit" are collapsible (Dana, 2026-09-22 — they
// don't need to stay visible all the time), unlike Scene/Planet controls.

export function Panel({
  erosionSection,
  ambientLight,
  onAmbientLightChange,
  lightDirX,
  onLightDirXChange,
  lightFollowsCamera,
  onLightFollowsCameraChange,
  lightDirY,
  onLightDirYChange,
  lightDirZ,
  onLightDirZChange,
  chunkLightDirZ,
  onChunkLightDirZChange,
  lightIntensity,
  onLightIntensityChange,
  specularStrength,
  onSpecularStrengthChange,
  shininess,
  onShininessChange,
  diffuseWrap,
  onDiffuseWrapChange,
  gridSpacing,
  onGridSpacingChange,
  gridVisible,
  onGridVisibleChange,
  walkFieldOfView,
  onWalkFieldOfViewChange,
  spin,
  onSpinChange,
  radiusKm,
  onRadiusKmChange,
  baseColor,
  onBaseColorChange,
  displayMode,
  onDisplayModeChange,
  onRandomizeTerrain,
  colorByElevation,
  onColorByElevationChange,
  colorStops,
  onColorStopsChange,
  rock,
  biome,
  onBiomeChange,
  props,
  onPropsChange,
  lifeProgress,
  terrainEnabled,
  onTerrainEnabledChange,
  onRockChange,
  colorGrade,
  onColorGradeChange,
  onRandomizeColors,
  shadowsEnabled,
  onShadowsEnabledChange,
  activeViewContext,
  canUndo,
  onUndo,
  canRedo,
  onRedo,
  onReset,
  projects,
  currentPlanetId,
  currentPlanetName,
  onSelectProject,
  onNewProject,
  onRenameById,
  editingTemplate,
  onEditTemplate,
  onCreateTemplate,
  onNewFromTemplate,
  onSaveProject,
  lastSavedAt,
  onRenameProject,
  onDeleteProject,
  chunkResolution,
  onChunkResolutionChange,
  chunkSize,
  onChunkSizeChange,
  selectingArea,
  heightScale,
  planetElevationRange,
  water,
  waterClarityShare,
  onWaterChange,
  atmosphere,
  onAtmosphereChange,
  heightDistribution,
  chunkElevationRange,
  maxErrorPixels,
  onMaxErrorPixelsChange,
  autoDetail,
  onAutoDetailChange,
  activeStage,
  onStageChange,
  stageEnabled,
  onToggleStageEnabled,
  width,
}: PanelProps) {
  // Which stage rows have their own quick-settings expanded — independent
  // per row (unlike the Modifier tabs' single-open exclusivity), matching
  // how the rest of this panel's Accordions already behave (Project
  // Settings and Edit can both be open at once).
  const [expandedStages, setExpandedStages] = useState<Set<PipelineStage>>(new Set());
  // Raw height to the planet's meters, the same conversion the color ramp uses for the planet.
  const planetMetersPerHeight = (heightScale / 100) * radiusKm * 1000;
  // With water on, the land ramp starts below sea level (planet/seaLevel.ts, landRampFloor).
  const viewElevationRange = activeViewContext === 'landChunk' ? chunkElevationRange : planetElevationRange;
  const showChunkSize = activeViewContext === 'landChunk' || selectingArea;
  const landRampRange = water.enabled
    ? { min: Math.max(viewElevationRange.min, landRampFloor(water.seaLevel, planetElevationRange.min)), max: viewElevationRange.max }
    : viewElevationRange;
  // Raw depth from sea level down to the planet's lowest ramp point, which the water ramp spans.
  const waterDepthRange = Math.max(0.0001, water.seaLevel - planetElevationRange.min);

  function toggleExpanded(stage: PipelineStage) {
    setExpandedStages((previous) => {
      const next = new Set(previous);
      if (next.has(stage)) next.delete(stage);
      else next.add(stage);
      return next;
    });
  }

  return (
    <div className="panel-outer" style={{ width }}>
      <div className="panel-content">
        <div className="panel-section">
          <Accordion title="Project Settings">
            {/* Click-to-edit — replaces the old prompt-based Rename button,
                auto-saves under the new name via the existing debounced save. */}
            <EditableText className="project-name-text" value={currentPlanetName ?? ''} onCommit={onRenameProject} />
            {/* A nested accordion, not a dropdown — naming and switching live
                separately now (Dana, 2026-09-22: the two were conflated in
                one dropdown and it wasn't working well). `nested` styles it
                as subordinate to "Project Settings" (Dana, 2026-09-23 — the
                two read as equal-weight siblings without it). Same row style
                as the Layers list (ui/NoisePanel.tsx), click a row to load it. */}
            <Accordion title="My Projects" nested>
              {projects.filter((project) => !project.template).map((project) => (
                <div
                  key={project.id}
                  className={'noise-layer-row' + (project.id === currentPlanetId && !editingTemplate ? ' noise-layer-row--selected' : '')}
                  onClick={() => onSelectProject(project.id)}
                >
                  <span onDoubleClick={(event) => event.stopPropagation()}>
                    <EditableText className="noise-layer-row-label" activateOn="doubleClick" value={project.name} onCommit={(name) => onRenameById(project.id, name)} />
                  </span>
                  {/* Deleting the last remaining planet is allowed, unlike the
                      Layers list's delete — handleDeleteProject() auto-creates
                      a fresh blank one, so there's no "zero planets" state to
                      guard against. */}
                  <button
                    type="button"
                    className="panel-text-btn panel-text-btn--delete"
                    onClick={(event) => {
                      event.stopPropagation(); // don't also trigger the row's onSelectProject
                      onDeleteProject(project.id);
                    }}
                  >
                    ×
                  </button>
                </div>
              ))}
              {/* An action on the projects list, not a peer of it — belongs
                  inside "My Projects" (Dana, 2026-09-23). */}
              <button type="button" className="panel-text-btn panel-text-btn--start" onClick={onNewProject}>
                + Empty Project
              </button>
              {/* A new project copied from a template; picking one creates it, the template stays untouched. */}
              <LinkMenu
                label="+ Project from template"
                options={projects.filter((project) => project.template).map((project) => ({ value: project.id, label: project.name }))}
                onPick={onNewFromTemplate}
                description="Creates a new project copied from a template and opens it. The template itself doesn't change."
                emptyNote="No templates yet: make one in Templates below."
              />
            </Accordion>
            {/* Templates: planets kept as starting points (Dana, 2026-11-10). Editing one turns autosave off. */}
            <Accordion title="Templates" nested>
              {editingTemplate && (
                <p className="ui-note">Editing template: {currentPlanetName}. Autosave is off; press Save Template to keep changes.</p>
              )}
              {projects.filter((project) => project.template).map((project) => (
                <div
                  key={project.id}
                  className={'noise-layer-row' + (project.id === currentPlanetId && editingTemplate ? ' noise-layer-row--selected' : '')}
                  onClick={() => onEditTemplate(project.id)}
                >
                  <span onDoubleClick={(event) => event.stopPropagation()}>
                    <EditableText className="noise-layer-row-label" activateOn={project.id === currentPlanetId && editingTemplate ? 'click' : 'doubleClick'} value={project.name} onCommit={(name) => onRenameById(project.id, name)} />
                  </span>
                  <button
                    type="button"
                    className="panel-text-btn panel-text-btn--delete"
                    onClick={(event) => {
                      event.stopPropagation();
                      onDeleteProject(project.id);
                    }}
                  >
                    ×
                  </button>
                </div>
              ))}
              <button type="button" className="panel-text-btn panel-text-btn--start" onClick={onCreateTemplate}>
                + Template from Open Planet
              </button>
            </Accordion>
            <button type="button" className="noise-add-layer-btn panel-btn-hug" onClick={onSaveProject}>
              {editingTemplate ? 'Save Template' : 'Save'}
            </button>
            <p className="ui-note">{lastSavedAt === null ? 'Not saved yet this session' : `Last saved ${formatSaveTime(lastSavedAt)}`}</p>
          </Accordion>
        </div>

        <div className="panel-section-divider" />

        <div className="panel-section">
          <Accordion title="Edit">
            <div className="panel-btn-row">
              {/* Mirrors the Cmd+Z/Ctrl+Z shortcut (see map/2Dbrush.ts) —
                  undoes the single most recent paint stroke, regardless of
                  which layer it's on. */}
              <IconButton icon={<UndoIcon />} label="Undo" onClick={onUndo} disabled={!canUndo} />
              {/* Mirrors Cmd+Shift+Z/Ctrl+Shift+Z — replays the most recently
                  undone stroke. */}
              <IconButton icon={<RedoIcon />} label="Redo" onClick={onRedo} disabled={!canRedo} />
              {/* Clears the current planet back to blank without switching
                  which saved planet is open — different from "+ New Project"
                  above. */}
              <IconButton icon={<ResetIcon />} label="Reset" onClick={onReset} />
            </div>
          </Accordion>
        </div>

        <div className="panel-section-divider" />

        <div className="panel-section">
          <Accordion title="Scene">
            {/* Each part of Scene is its own nested accordion (Dana, 2026-11-10). */}
            <Accordion title="Light" nested>
            <Slider
              label="Light intensity"
              value={lightIntensity}
              onChange={onLightIntensityChange}
              min={0}
              max={3}
              step={0.05}
              description="The key light's own strength. Raising this while Ambient light stays low is what separates a lit surface from shadow — the standard key-against-fill ratio."
            />
            <Toggle
              label="Light follows camera"
              value={lightFollowsCamera}
              onChange={onLightFollowsCameraChange}
              description="On: the light turns with the camera, so whatever you look at is lit. Off: the light stays fixed like a distant sun, so the planet has a day side and a night side."
            />
            <Slider
              label="Light X"
              value={lightDirX}
              onChange={onLightDirXChange}
              min={-10}
              max={10}
              step={0.1}
              description="Where the light sits left to right. Low values graze the terrain and cast long shading; high values light it flat on."
            />
            <Slider
              label="Light Y"
              value={lightDirY}
              onChange={onLightDirYChange}
              min={-10}
              max={10}
              step={0.1}
              description="Where the light sits up and down."
            />
            {/* The one light setting that doesn't stay shared between the
                planet and the chunk (Dana, 2026-10-20) — the chunk is a
                flat patch always facing one fixed direction, so an
                elevation tuned for the planet (where some point on the
                sphere always faces the light) can leave it dim; everything
                else above/below still rebinds to the same shared value
                either way. */}
            <Slider
              label="Light elevation"
              value={activeViewContext === 'landChunk' ? chunkLightDirZ : lightDirZ}
              onChange={activeViewContext === 'landChunk' ? onChunkLightDirZChange : onLightDirZChange}
              min={-10}
              max={10}
              step={0.1}
              description="How high the light sits above the terrain. Near 0 is a grazing, low sun, which casts the longest shadows and shows the most relief — the look of a landscape photo near sunrise."
            />
            <Slider
              label="Wrap"
              value={diffuseWrap}
              onChange={onDiffuseWrapChange}
              min={0}
              max={1}
              step={0.01}
              description="How far the light wraps around the surface past the lit edge. 0 is hard, plain lighting; 1 is soft, with no fully dark side. Same in the planet and the chunk."
            />
            {/* A lighting feature (terrain blocking light from reaching
                terrain behind it), not a terrain-generation one, so it sits
                here rather than with the elevation color ramp, which moved
                to the Terrain stage instead (ui/NoisePanel.tsx) — see
                shaders/terrain/terrain.glsl. */}
            <Toggle
              label="Cast shadows"
              value={shadowsEnabled}
              onChange={onShadowsEnabledChange}
              description="Terrain blocks the light from reaching terrain behind it, the way real relief does. Land chunk only for now — the planet's curved surface is a separate follow-up."
            />
            <Slider
              label="Ambient light"
              value={ambientLight}
              onChange={onAmbientLightChange}
              min={0}
              max={1}
              step={0.01}
              description="The fill light. How bright the unlit side stays. Lower means deeper shadows; 0 makes anything facing away from the light go black."
            />
            </Accordion>
            <Accordion title="Shine" nested>
            <Slider
              label="Specular"
              value={specularStrength}
              onChange={onSpecularStrengthChange}
              min={0}
              max={1}
              step={0.01}
              description="How bright the highlight is where the surface catches the light directly. 0 removes it."
            />
            <Slider
              label="Shininess"
              value={shininess}
              onChange={onShininessChange}
              min={2}
              max={128}
              step={1}
              precision={0}
              description="How tight the highlight is. Low values spread it into a soft sheen; high values pull it into a small, sharp glint."
            />
            </Accordion>
            <Accordion title="Shading" nested headerSwitch={{ value: atmosphere.shadeEnabled, onChange: (shadeEnabled) => onAtmosphereChange({ shadeEnabled }), label: 'Toon shading on or off' }}>
            {/* Toon shading on the land chunk (Unity Toon Shader's model, landLayers.glsl); saved with the planet's atmosphere. */}
            <HueSlider
              label="Shadow hue"
              value={atmosphere.shadowHue}
              onChange={(shadowHue) => onAtmosphereChange({ shadowHue })}
              trackBackground={shadeHueTrackGradient(colorStops[Math.floor(colorStops.length / 2)]?.color ?? '#808080', atmosphere.shadeChroma)}
              swatchColor={shadeColorFor(colorStops[Math.floor(colorStops.length / 2)]?.color ?? '#808080', atmosphere.shadowHue, atmosphere.shadeChroma, atmosphere.shadeLift).getStyle()}
              {...colorLockProps(atmosphere, 'shadowHue', onAtmosphereChange)}
              description="Turns the shade's hue away from each ground's own color, by this many degrees round the color wheel (the swatch and track show it on the land's middle color). It also tints the sky fill."
            />
            <Slider label="Shade step" value={atmosphere.shadeStep} onChange={(shadeStep) => onAtmosphereChange({ shadeStep })} min={0} max={1} step={0.01} precision={2} description="Where the land chunk's light turns to shade: higher puts more of the ground in shade. 0 turns toon shading off." />
            <Slider label="Shade softness" value={atmosphere.shadeFeather} onChange={(shadeFeather) => onAtmosphereChange({ shadeFeather })} min={0} max={1} step={0.01} precision={2} description="How soft the edge between light and shade is: 0 is a hard line." />
            <Slider label="Shade lift" value={atmosphere.shadeLift} onChange={(shadeLift) => onAtmosphereChange({ shadeLift })} min={0} max={1.5} step={0.01} precision={2} description="How bright the shade stays: 1 is as bright as the ground's own color, 0 black." />
            <Slider label="Shade chroma" value={atmosphere.shadeChroma} onChange={(shadeChroma) => onAtmosphereChange({ shadeChroma })} min={0} max={1.5} step={0.01} precision={2} description="How much color the shade keeps: 0 is gray, 1 the ground's own strength. Its hue is the ground's, turned by Shadow hue." />
            </Accordion>
            {/* The planet's color grade, a post pass over the whole frame (scene/colorGrade.ts), saved with the planet. */}
            <Accordion title="Color Grade" nested headerSwitch={{ value: colorGrade.enabled, onChange: (enabled) => onColorGradeChange({ enabled }), label: 'Color grade on or off' }}>
            <DualHueSlider
              label="Split toning"
              value={colorGrade.split.hue}
              secondOffset={colorGrade.split.shadowOffset}
              onChange={(hue) => onColorGradeChange({ split: { ...colorGrade.split, hue } })}
              onSecondOffsetChange={(shadowOffset) => onColorGradeChange({ split: { ...colorGrade.split, shadowOffset } })}
              trackBackground={splitHueTrackGradient(colorGrade.split.strength)}
              swatchColor={splitSwatch(colorGrade.split.hue, colorGrade.split.strength)}
              secondSwatchColor={splitSwatch(colorGrade.split.hue + colorGrade.split.shadowOffset, colorGrade.split.strength)}
              description="Tints the bright tones toward the large handle's hue and the dark tones toward the small one's."
            />
            <Slider label="Split strength" value={colorGrade.split.strength} onChange={(strength) => onColorGradeChange({ split: { ...colorGrade.split, strength } })} min={0} max={1} step={0.01} precision={2} description="How strong both split tints are: 0 is none." />
            <Slider label="Balance" value={colorGrade.split.balance} onChange={(balance) => onColorGradeChange({ split: { ...colorGrade.split, balance } })} min={-1} max={1} step={0.01} precision={2} description="Where the dark tones' tint gives way to the bright tones': lower favors the bright tint, higher the dark." />
            <ColorPicker label="Lift" value={colorGrade.lift.color} onChange={(color) => onColorGradeChange({ lift: { ...colorGrade.lift, color } })} />
            <Slider label="Lift amount" value={colorGrade.lift.amount} onChange={(amount) => onColorGradeChange({ lift: { ...colorGrade.lift, amount } })} min={-1} max={1} step={0.01} precision={2} description="Raises or lowers the dark tones; the color above tints them." />
            <ColorPicker label="Gamma" value={colorGrade.gamma.color} onChange={(color) => onColorGradeChange({ gamma: { ...colorGrade.gamma, color } })} />
            <Slider label="Gamma amount" value={colorGrade.gamma.amount} onChange={(amount) => onColorGradeChange({ gamma: { ...colorGrade.gamma, amount } })} min={-1} max={1} step={0.01} precision={2} description="Brightens or darkens the middle tones; the color above tints them." />
            <ColorPicker label="Gain" value={colorGrade.gain.color} onChange={(color) => onColorGradeChange({ gain: { ...colorGrade.gain, color } })} />
            <Slider label="Gain amount" value={colorGrade.gain.amount} onChange={(amount) => onColorGradeChange({ gain: { ...colorGrade.gain, amount } })} min={-1} max={1} step={0.01} precision={2} description="Brightens or darkens the bright tones; the color above tints them." />
            <Slider label="Saturation" value={colorGrade.saturation} onChange={(saturation) => onColorGradeChange({ saturation })} min={0} max={2} step={0.01} precision={2} description="How colorful the whole frame is: 0 is gray, 1 unchanged." />
            </Accordion>
            <Accordion title="Grid" nested headerSwitch={{ value: gridVisible, onChange: onGridVisibleChange, label: 'Grid lines on or off' }}>
            {/* TODO(DS): grid spacing range not borrowed from active-geometry — it has no shader-plane grid */}
            <Slider
              label="Grid spacing"
              value={gridSpacing}
              onChange={onGridSpacingChange}
              min={1}
              max={50}
              step={1}
              precision={0}
            />
            </Accordion>
            <Accordion title="View" nested>
            {/* Walk mode's vertical view angle; 20 to 150 is Unity's documented sample slider range. */}
            <Slider
              label="Walk field of view"
              value={walkFieldOfView}
              onChange={onWalkFieldOfViewChange}
              min={20}
              max={150}
              step={1}
              precision={0}
            />
            {/* The planet's display quality, kept with the view settings and
                automatic by default (Unity's Pixel Error, Cesium's
                maximumScreenSpaceError), not with the terrain. */}
            <Toggle
              label="Auto detail"
              value={autoDetail}
              onChange={onAutoDetailChange}
              description="Picks how sharply the planet is drawn for you, sharpening as you zoom in. Turn off to set the Resolution yourself."
            />
            {!autoDetail && (
              <Slider
                label="Resolution"
                value={Math.round(maxErrorPixelsToResolution(maxErrorPixels))}
                onChange={(value) => onMaxErrorPixelsChange(resolutionToMaxErrorPixels(value))}
                min={maxErrorPixelsToResolution(MAX_MAX_ERROR_PIXELS)}
                max={maxErrorPixelsToResolution(MIN_MAX_ERROR_PIXELS)}
                step={1}
                precision={0}
                scale="log"
                description="How sharply the planet is drawn. Higher is sharper. It still sharpens as you zoom in; this adds more on top, or less for a low-resolution look up close."
              />
            )}
            </Accordion>
          </Accordion>
        </div>

        <div className="panel-section-divider" />

        <div className="panel-section">
          {/* Chunk folded in here, not its own section (Dana, 2026-10-07:
              "planet - size, resolution (sphere/ land chunk), color") — one
              Planet accordion, not a separate always-open "Chunk" section. */}
          {/* Also the Terrain pipeline stage, its old row merged in here
              (Dana, 2026-10-21): any header click shows the noise controls. */}
          <Accordion title="Planet Terrain" onHeaderClick={() => onStageChange('terrain')} active={activeStage === 'terrain'} headerSwitch={{ value: terrainEnabled, onChange: onTerrainEnabledChange, label: 'Terrain on or off' }}>
            {/* Same action as the Layers section's own Randomize (Dana,
                2026-10-13: "add a random seed button at the top of the
                planet section") — reseeds every layer at once, so it's
                reachable from here too without hunting through the Terrain
                stage. */}
            <button type="button" className="noise-add-layer-btn ui-tooltip-anchor" onClick={onRandomizeTerrain}>
              <DiceIcon /> Randomize
              <span className="ui-tooltip">Reseeds every layer's noise type, frequency, modifiers and more</span>
            </button>
            <Select
              label="Display"
              value={displayMode}
              onChange={onDisplayModeChange}
              options={DISPLAY_MODE_OPTIONS}
              description="Shaded is the real lit surface. Wireframe overlays the mesh's edges on top. Voxel gives the land chunk a blocky, cube-by-cube style (the planet doesn't render voxel yet)."
            />
            {/* One shared slider, not two — Radius (planet) and Size (chunk)
                are the same kind of control (the view's physical scale), so
                it relabels/rebinds to whichever pane is actually in view or
                selected instead of showing both at once (Dana, 2026-09-23/24:
                "the slider should actually change depending on the view").
                Disabled, not hidden, when both panes are selected in Split —
                it's a view-specific control, not a joint one. Falls back to
                the Radius binding while disabled so it doesn't blank out. */}
            {/* Selection mode shows the chunk's Size even in the planet view, so the square can be sized there. */}
            <Slider
              label={showChunkSize ? 'Size' : 'Radius'}
              unit="km"
              value={showChunkSize ? chunkSize : radiusKm}
              onChange={showChunkSize ? onChunkSizeChange : onRadiusKmChange}
              min={showChunkSize ? AREA_SIZE_MIN_KM : 1000}
              max={showChunkSize ? AREA_SIZE_MAX_KM : 100000}
              step={showChunkSize ? 1 : 100}
              precision={0}
              disabled={activeViewContext === null && !selectingArea}
              scale={showChunkSize ? 'log' : 'linear'}
              description={
                showChunkSize
                  ? 'How much ground the land chunk covers, in kilometers, the width of its square on the planet. Detail only comes from Resolution below, not from this.'
                  : "The planet's physical radius, in kilometers. Select the planet or chunk pane to control that view's own scale."
              }
            />
            {activeViewContext !== 'landChunk' && (
              <>
                {/* The planet turning on its own when left alone; dragging pauses it (scene/planetSpin.ts). */}
                <Dial label="Spin direction" value={spin.direction} onChange={(direction) => onSpinChange({ direction })} description="Which way the spin's axis leans." />
                <Slider label="Spin angle" unit="°" value={spin.tilt} onChange={(tilt) => onSpinChange({ tilt })} min={0} max={180} step={1} precision={0} disabled={activeViewContext === null} description="How far the planet's spin axis leans from straight up: 0 is upright, 23 is Earth's tilt, 98 Uranus's, on its side, 180 upside down." />
                <Slider label="Spin speed" unit="°/s" value={spin.speed} onChange={(speed) => onSpinChange({ speed })} min={0} max={30} step={0.5} precision={1} description="How fast the planet turns on its own when you leave it alone, in degrees per second. 0 stops it. Dragging pauses it; it starts again a few seconds after you let go." />
              </>
            )}
            {/* The voxel chunk's mesh Resolution; smooth detail follows Scene's Auto detail. */}
            {activeViewContext === 'landChunk' && displayMode === 'voxel' && (
              <Slider
                label="Resolution"
                value={chunkResolution}
                onChange={onChunkResolutionChange}
                min={8}
                max={2048}
                step={8}
                precision={0}
                description="How finely the land chunk's own ground is measured. Independent of Size above, so you can zoom into a low-resolution patch and still see it as low-resolution."
              />
            )}
            {/* The land's colors, a plain title matching the Water section's (Dana, 2026-10-27); Randomize colors covers both. */}
            <div className="panel-section-divider" />
            <span className="panel-section-title">Color</span>
            {/* Rotates a hue, it doesn't pick three independent random RGB
                values — see planetControls.ts's randomTerrainPalette() for
                the conventions this follows. At the top (Dana, 2026-10-21). */}
            <button type="button" className="noise-add-layer-btn ui-tooltip-anchor" onClick={onRandomizeColors}>
              <PaletteIcon /> Randomize colors
              <span className="ui-tooltip">Rotates a related hue for the land, and picks the water's ramp from the hues the land left unused</span>
            </button>
            {/* Gates the land ramp (Dana, 2026-10-14). */}
            <Toggle
              label="Color by elevation"
              value={colorByElevation}
              onChange={onColorByElevationChange}
              description="Blends the gradient ramp below by height instead of the flat Base color alone. Off by default."
            />
            <ColorRampEditor
              baseColor={baseColor}
              onBaseColorChange={onBaseColorChange}
              stops={colorStops}
              onStopsChange={onColorStopsChange}
              rampActive={colorByElevation}
              /* Same view branching as Radius/Size: the chunk's own range and
                 footprint when it's in view, otherwise the planet's. */
              elevationRange={landRampRange}
              elevationScaleMeters={(heightScale / 100) * (activeViewContext === 'landChunk' ? chunkSize : radiusKm) * 1000}
            />
            {/* Rock on steep ground: its own ramp by height, where it starts and how softly (landLayers.glsl, 2026-11-08). */}
            <div className="panel-section-divider" />
            <SectionTitle title="Rock" headerSwitch={{ value: rock.enabled, onChange: (enabled) => onRockChange({ enabled }), label: 'Slope rock on or off' }} />
            <Slider
              label="Slope"
              value={Math.round((Math.acos(1 - rock.slope) * 180) / Math.PI)}
              onChange={(degrees) => onRockChange({ slope: 1 - Math.cos((degrees * Math.PI) / 180) })}
              min={0}
              max={90}
              step={1}
              precision={0}
              unit="°"
              disabled={!colorByElevation}
              description="How steep the ground must be before it shows rock: 0 is all rock, 90 only sheer walls."
            />
            <Slider
              label="Softness"
              value={rock.softness}
              onChange={(softness) => onRockChange({ softness })}
              min={0.01}
              max={0.5}
              step={0.01}
              precision={2}
              disabled={!colorByElevation}
              description="How gradually the land turns to rock as it steepens: low is a crisp edge, high a wide blend."
            />
            <ColorRampEditor
              baseColor={rock.stops[0]?.color ?? '#ffffff'}
              onBaseColorChange={() => {}}
              stops={rock.stops}
              onStopsChange={(stops) => onRockChange({ stops })}
              rampActive={colorByElevation}
              elevationRange={landRampRange}
              elevationScaleMeters={(heightScale / 100) * (activeViewContext === 'landChunk' ? chunkSize : radiusKm) * 1000}
            />
          </Accordion>
        </div>

        <div className="panel-section-divider" />

        <div className="panel-section">
          {/* Water: the sea and the lakes, each with its own look (Dana, 2026-10-27; Ocean 2026-11-03; Water with Sea and Lakes 2026-11-08). */}
          <Accordion
            title="Water"
            description="The sea, which fills everything below sea level on the planet and in the land chunk, and the lakes."
            headerSwitch={{ value: water.enabled, onChange: (enabled) => onWaterChange({ enabled }), label: 'Water on or off' }}
          >
            <Accordion title="Sea" nested>
            {/* Sea level is stored as a raw height so both views share one coastline; shown in planet meters. */}
            <Slider
              label={heightDistribution ? `Sea level · ${Math.round(landShareAt(heightDistribution, water.seaLevel) * 100)}% land` : 'Sea level'}
              value={water.seaLevel * planetMetersPerHeight}
              onChange={(meters) => onWaterChange({ seaLevel: meters / Math.max(planetMetersPerHeight, 0.0001) })}
              min={Math.floor((heightDistribution?.min ?? planetElevationRange.min) * planetMetersPerHeight)}
              max={Math.ceil((heightDistribution?.max ?? planetElevationRange.max) * planetMetersPerHeight)}
              step={1}
              precision={0}
              unit="m"
              disabled={!water.enabled}
              description="The height the water fills up to, in the planet's meters. The share of the surface left as land is shown in the label."
            />
            <Slider
              label="Clarity"
              value={water.clarityMeters}
              onChange={(clarityMeters) => onWaterChange({ clarityMeters })}
              min={1}
              max={200}
              step={1}
              precision={0}
              unit="m"
              scale="log"
              disabled={!water.enabled}
              description="The depth in meters where the water has absorbed about two thirds of the light. Higher shows more of the seabed: about 5 is murky coast, 20 clear ocean."
            />
            <Slider
              label="Foam"
              value={water.foamWidth}
              onChange={(foamWidth) => onWaterChange({ foamWidth })}
              min={0}
              max={0.2}
              step={0.005}
              precision={3}
              disabled={!water.enabled}
              description="How much foam: along the shore (as a share of the deepest water), on wave crests, and in scattered whitecaps you can see from far away. Shore foam on the planet shows only when zoomed in close. 0 turns it off."
            />
            <Slider
              label="Wave detail"
              value={water.waveDetail}
              onChange={(waveDetail) => onWaterChange({ waveDetail })}
              min={1}
              max={5}
              step={1}
              precision={0}
              disabled={!water.enabled}
              description="How many layers of waves the water shows: 1 is simple and graphic, 5 is the original detailed sea."
            />
            <Slider
              label="Wave size"
              value={water.waveScale}
              onChange={(waveScale) => onWaterChange({ waveScale })}
              min={1}
              max={30}
              step={0.5}
              precision={1}
              disabled={!water.enabled}
              description="How large the waves are: 1 is about 40 m long, as in the original sea. The planet shows the same waves, which appear as you zoom in."
            />
              <Slider
                label="Ripple speed"
                value={water.rippleSpeed}
                onChange={(rippleSpeed) => onWaterChange({ rippleSpeed })}
                min={0}
                max={1}
                step={0.01}
                precision={2}
                disabled={!water.enabled}
                description="How fast the sea's ripples move, on the wind's clock. 0 holds them still."
              />
              <Slider
                label="Ripple strength"
                value={water.rippleStrength}
                onChange={(rippleStrength) => onWaterChange({ rippleStrength })}
                min={0}
                max={2}
                step={0.01}
                precision={2}
                disabled={!water.enabled}
                description="How strongly the ripples tilt the sea's surface, so how much they show. 0 turns them off."
              />
            <Slider
              label="Shine"
              value={water.shine}
              onChange={(shine) => onWaterChange({ shine })}
              min={0}
              max={1}
              step={0.01}
              precision={2}
              disabled={!water.enabled}
              description="How bright the sun's highlight on the water is. 1 is the original sea's glare, 0 turns it off."
            />
            <Slider
              label="Reflection"
              value={water.reflection}
              onChange={(reflection) => onWaterChange({ reflection })}
              min={0}
              max={2}
              step={0.01}
              precision={2}
              disabled={!water.enabled}
              description="How strongly the water reflects the sky, mostly when seen at a slant. 1 is the original sea, 0 turns it off."
            />
            </Accordion>
            <Accordion title="Lakes" nested>
              <Slider
                label="Clarity"
                value={water.lakeClarityMeters}
                onChange={(lakeClarityMeters) => onWaterChange({ lakeClarityMeters })}
                min={1}
                max={200}
                step={1}
                precision={0}
                unit="m"
                scale="log"
                disabled={!water.enabled}
                description="The depth in meters where a lake has absorbed about two thirds of the light, measured from its own surface. Higher shows more of the lake bed."
              />
              <Slider
                label="Foam"
                value={water.lakeFoamWidth}
                onChange={(lakeFoamWidth) => onWaterChange({ lakeFoamWidth })}
                min={0}
                max={0.2}
                step={0.005}
                precision={3}
                disabled={!water.enabled}
                description="How much foam on the lakes: along the shore, on wave crests and in scattered whitecaps. 0 turns it off."
              />
              <Slider
                label="Wave detail"
                value={water.lakeWaveDetail}
                onChange={(lakeWaveDetail) => onWaterChange({ lakeWaveDetail })}
                min={1}
                max={5}
                step={1}
                precision={0}
                disabled={!water.enabled}
                description="How many layers of waves the lakes show: 1 is simple and graphic, 5 is the original detailed sea."
              />
              <Slider
                label="Wave size"
                value={water.lakeWaveScale}
                onChange={(lakeWaveScale) => onWaterChange({ lakeWaveScale })}
                min={1}
                max={30}
                step={0.5}
                precision={1}
                disabled={!water.enabled}
                description="How large the lakes' waves are: 1 is about 40 m long, as in the original sea."
              />
              <Slider
                label="Ripple speed"
                value={water.lakeRippleSpeed}
                onChange={(lakeRippleSpeed) => onWaterChange({ lakeRippleSpeed })}
                min={0}
                max={1}
                step={0.01}
                precision={2}
                disabled={!water.enabled}
                description="How fast the lakes' ripples move, on the wind's clock. 0 holds them still."
              />
              <Slider
                label="Ripple strength"
                value={water.lakeRippleStrength}
                onChange={(lakeRippleStrength) => onWaterChange({ lakeRippleStrength })}
                min={0}
                max={2}
                step={0.01}
                precision={2}
                disabled={!water.enabled}
                description="How strongly the ripples tilt the lakes' surface, so how much they show. 0 turns them off."
              />
              <Slider
                label="Shine"
                value={water.lakeShine}
                onChange={(lakeShine) => onWaterChange({ lakeShine })}
                min={0}
                max={1}
                step={0.01}
                precision={2}
                disabled={!water.enabled}
                description="How bright the sun's highlight on the lakes is. 1 is the original sea's glare, 0 turns it off."
              />
              <Slider
                label="Reflection"
                value={water.lakeReflection}
                onChange={(lakeReflection) => onWaterChange({ lakeReflection })}
                min={0}
                max={2}
                step={0.01}
                precision={2}
                disabled={!water.enabled}
                description="How strongly the lakes reflect the sky, mostly when seen at a slant. 1 is the original sea, 0 turns it off."
              />
            </Accordion>
            <Accordion title="Color" nested>
              <span className="panel-section-title">Sea</span>
              {/* The land's ramp editor, by depth: the first stop is the shore, the last the deepest water. */}
              <ColorRampEditor
                baseColor={water.colorStops[0]?.color ?? '#ffffff'}
                onBaseColorChange={() => {}}
                stops={water.colorStops}
                onStopsChange={(colorStops) => onWaterChange({ colorStops })}
                rampActive
                elevationRange={{ min: 0, max: waterDepthRange }}
                elevationScaleMeters={planetMetersPerHeight}
                positionLabel="Depth (m)"
                positionToMeters={(position) => rampPositionToDepth(position, waterClarityShare) * waterDepthRange * planetMetersPerHeight}
                metersToPosition={(meters) => depthToRampPosition(meters / Math.max(waterDepthRange * planetMetersPerHeight, 0.0001), waterClarityShare)}
              />
              <div className="panel-section-divider" />
              <span className="panel-section-title">Lakes</span>
              {/* By real depth through absorption: position = 1 - exp(-depth / Clarity), so 0 is the shore and 1 deep water. */}
              <ColorRampEditor
                baseColor={water.lakeColorStops[0]?.color ?? '#ffffff'}
                onBaseColorChange={() => {}}
                stops={water.lakeColorStops}
                onStopsChange={(lakeColorStops) => onWaterChange({ lakeColorStops })}
                rampActive
                elevationRange={{ min: 0, max: 1 }}
                elevationScaleMeters={1}
                positionLabel="Depth (m)"
                positionToMeters={(position) => -water.lakeClarityMeters * Math.log(1 - Math.min(position, 0.999))}
                metersToPosition={(meters) => 1 - Math.exp(-Math.max(meters, 0) / Math.max(water.lakeClarityMeters, 0.01))}
              />
            </Accordion>
          </Accordion>
        </div>

        <div className="panel-section-divider" />

        <div className="panel-section">
          {/* Climate: how much of the liquid there is, which sets the lakes, rivers and erosion (Dana, 2026-11-08). */}
          <Accordion
            title="Climate"
            headerSwitch={{ value: atmosphere.climateEnabled, onChange: (climateEnabled) => onAtmosphereChange({ climateEnabled }), label: 'Climate on or off' }}
            description="The rain, heat and liquid that decide how much water the planet has: its lakes, rivers and erosion."
          >
            <Select
              label="Liquid"
              value={atmosphere.liquid}
              onChange={(liquid) => onAtmosphereChange({ liquid, rainfall: liquidNamed(liquid).typicalRainfall, temperature: referenceTemperature(liquidNamed(liquid)) })}
              options={LIQUIDS.map(({ name }) => ({ value: name, label: name }))}
              description="What falls as rain and runs in the rivers and lakes. Dry has none, and cold water freezes."
            />
            <Slider
              label="Rainfall"
              value={atmosphere.rainfall}
              onChange={(rainfall) => onAtmosphereChange({ rainfall })}
              min={1}
              max={rainfallMax(liquidNamed(atmosphere.liquid))}
              step={1}
              precision={0}
              unit="mm"
              scale="log"
              description="How much of the liquid falls in a year. More fills lakes and swells rivers."
            />
            <Slider
              label="Temperature"
              value={atmosphere.temperature}
              onChange={(temperature) => onAtmosphereChange({ temperature })}
              min={liquidNamed(atmosphere.liquid).minC}
              max={liquidNamed(atmosphere.liquid).maxC}
              step={1}
              precision={0}
              unit="°C"
              description="Runs across the range this liquid stays liquid. Hotter evaporates more, so lakes shrink and rivers fade."
            />
            <Slider label="Peak cooling" unit="°C" value={atmosphere.peakCooling} onChange={(peakCooling) => onAtmosphereChange({ peakCooling })} min={0} max={300} step={1} precision={0} description="How much colder the highest ground is than the shore. Life's temperature reads it." />
            <Slider label="Pole cooling" unit="°C" value={atmosphere.poleCooling} onChange={(poleCooling) => onAtmosphereChange({ poleCooling })} min={0} max={150} step={1} precision={0} description="How much colder the poles are than the equator. Life's temperature reads it." />
            {erosionSection}
          </Accordion>
        </div>

        <div className="panel-section-divider" />

        <div className="panel-section">
          {/* The planet's air: its general controls here; wind, clouds and the moon on the right (Dana, 2026-10-27). */}
          <Accordion
            title="Atmosphere"
            onHeaderClick={() => onStageChange('atmosphere')}
            active={activeStage === 'atmosphere'}
            headerSwitch={{ value: atmosphere.enabled, onChange: (enabled) => onAtmosphereChange({ enabled }), label: 'Atmosphere on or off' }}
            description="The planet's air: sky, haze, clouds and glow."
          >
            <div className="panel-btn-row">
              <button type="button" className="noise-add-layer-btn" onClick={() => onAtmosphereChange(randomAtmosphere(atmosphere))} disabled={!atmosphere.enabled}>
                <DiceIcon /> Randomize
              </button>
            </div>
            <Slider
              label="Haze"
              value={atmosphere.haze}
              onChange={(haze) => onAtmosphereChange({ haze })}
              min={0}
              max={12}
              step={0.01}
              precision={2}
              disabled={!atmosphere.enabled}
              description="How thick the air is: distant ground fades into the horizon color. 0 is clear."
            />
            <Slider
              label="Layers"
              value={atmosphere.hazeLayers}
              onChange={(hazeLayers) => onAtmosphereChange({ hazeLayers })}
              min={0}
              max={6}
              step={1}
              precision={0}
              disabled={!atmosphere.enabled}
              description="Splits the haze into soft bands, so ridges at each distance read as their own flat layer. 0 is a smooth fade."
            />
            <Slider
              label="Glow"
              value={atmosphere.glow}
              onChange={(glow) => onAtmosphereChange({ glow })}
              min={0}
              max={6}
              step={0.01}
              precision={2}
              disabled={!atmosphere.enabled}
              description="How strongly the planet's edge glows from space, in the sky color."
            />
            <div className="panel-section-divider" />
            <span className="panel-section-title">Color</span>
            <ColorPicker label="Horizon" value={atmosphere.horizonColor} onChange={(horizonColor) => onAtmosphereChange({ horizonColor })} {...colorLockProps(atmosphere, 'horizonColor', onAtmosphereChange)} />
            <ColorPicker label="Sky" value={atmosphere.zenithColor} onChange={(zenithColor) => onAtmosphereChange({ zenithColor })} {...colorLockProps(atmosphere, 'zenithColor', onAtmosphereChange)} />
          </Accordion>
        </div>

        <div className="panel-section-divider" />

        <div className="panel-section">
          {/* Props on the land chunk (props/rockScatter.ts): rocks for now. */}
          <Accordion
            title="Props"
            headerSwitch={{ value: props.enabled, onChange: (enabled) => onPropsChange({ enabled }), label: 'Props on or off' }}
            description="Rocks on the land chunk, placed by rules: below cliffs, along shores, in fields with clear stretches."
          >
            <PropsPanel props={props} onPropsChange={onPropsChange} colorStops={colorStops} />
          </Accordion>
        </div>

        <div className="panel-section-divider" />

        <div className="panel-section">
          {/* Terrain and the Climate System are selected from their own sections above; Erosion lives in the Climate System's right panel. */}
          {/* Life on the chunk (biome/lifeGrid.ts): its section here, the granular ranges in the right panel. */}
          <Accordion
            title="Biome"
            onHeaderClick={() => onStageChange('biome')}
            active={activeStage === 'biome'}
            headerSwitch={{ value: biome.enabled, onChange: (enabled) => onBiomeChange({ enabled }), label: 'Life on or off' }}
            description="Life on the land chunk, grown on a grid from bare ground by light, water and temperature."
          >
            <Slider label="Years" value={biome.years} onChange={(years) => onBiomeChange({ years })} min={1} max={1000000} scale="log" step={1} precision={0} description="How long life has grown on the square. A long span settles toward where life can last." />
            <Slider label="Growth rate" value={biome.growthRate} onChange={(growthRate) => onBiomeChange({ growthRate })} min={0.001} max={1} scale="log" step={0.001} precision={3} description="How fast life spreads into free ground where it thrives, per year." />
            {/* Trees and shrubs on the chunk (vegetation/treeScatter.ts): where they grow comes from the life grid. */}
            <Accordion title="Vegetation" nested description="Trees and shrubs on the land chunk, where light, water and temperature let them grow.">
              <Slider label="Tree line" value={biome.vegetation.treeLine} onChange={(treeLine) => onBiomeChange({ vegetation: { ...biome.vegetation, treeLine } })} min={0.3} max={1} step={0.01} precision={2} description="Where plants start thinning toward the peaks, as a share of this chunk's own height range. Above it they fade out gradually." />
              <Slider label="Shore gap" value={biome.vegetation.shoreGap} onChange={(shoreGap) => onBiomeChange({ vegetation: { ...biome.vegetation, shoreGap } })} min={0} max={0.05} step={0.001} precision={3} description="How high above the water plants reach full density, as a share of this chunk's relief. Below it they thin toward the shore." />
              <div className="panel-section-divider" />
              {(['trees', 'shrubs'] as const).map((key, index) => {
                const layer = biome.vegetation[key];
                const setLayer = (changes: Partial<typeof layer>) => onBiomeChange({ vegetation: { ...biome.vegetation, [key]: { ...layer, ...changes } } });
                const name = key === 'trees' ? 'Trees' : 'Shrubs';
                return (
                  <div key={key}>
                    {index > 0 && <div className="panel-section-divider" />}
                    <SectionTitle title={name} headerSwitch={{ value: layer.enabled, onChange: (enabled) => setLayer({ enabled }), label: `${name} on or off` }} />
                    <Slider label="Density" value={layer.density} onChange={(density) => setLayer({ density })} min={0} max={1} step={0.01} precision={2} disabled={!layer.enabled} description={`How much of the ground ${key} cover where they thrive. 1 is a closed canopy.`} />
                    <Slider label="Draw distance" value={layer.drawDistance} onChange={(drawDistance) => setLayer({ drawDistance })} min={DRAW_DISTANCE_RANGE[0]} max={DRAW_DISTANCE_RANGE[1]} scale="log" step={0.01} precision={2} unit="km" disabled={!layer.enabled} description={`How far from the camera ${key} are drawn. Shorter is faster; haze hides far ones anyway.`} />
                  </div>
                );
              })}
            </Accordion>
            {lifeProgress !== null && (
              <div className="panel-progress">
                <ProgressBar label="Growing life" share={lifeProgress.share} secondsLeft={lifeProgress.secondsLeft} />
              </div>
            )}
          </Accordion>
        </div>

        <div className="panel-section-divider" />

        <div className="panel-section">
          {PIPELINE_STAGES.filter((stage) => stage.key !== 'terrain' && stage.key !== 'atmosphere' && stage.key !== 'biome').map((stage) => (
            <PipelineStageRow
              key={stage.key}
              label={stage.label}
              active={activeStage === stage.key}
              expanded={expandedStages.has(stage.key)}
              enabled={stageEnabled[stage.key]}
              onSelect={() => onStageChange(stage.key)}
              onToggleExpand={() => toggleExpanded(stage.key)}
              onToggleEnabled={(value) => onToggleStageEnabled(stage.key, value)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// Today's saves show the time; older ones the date too.
function formatSaveTime(time: number): string {
  const date = new Date(time);
  const clock = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  return date.toDateString() === new Date().toDateString() ? clock : `${date.toLocaleDateString()} ${clock}`;
}
