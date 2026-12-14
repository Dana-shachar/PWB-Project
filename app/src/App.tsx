import { liquidNamed } from './rivers/riverClimate';
import { useDrainage } from './rivers/drainageControls';
import type * as THREE from 'three';
import type { TerrainPatch } from './planet/patch';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SceneCanvas, type SceneCanvasHandle } from './scene/SceneCanvas';
import { useSceneControls } from './scene/sceneControls';
import { useSharedGumball } from './scene/sharedGumball';
import { useSharedViewportRenderer } from './scene/sharedViewportRenderer';
import { usePlanetControls } from './planet/planetControls';
import { clarityDepthShare } from './planet/seaLevel';
import { randomSpin } from './scene/planetSpin';
import { Panel } from './ui/Panel';
import { RightPanel } from './ui/RightPanel';
import { usePanelResize, useDockHeightResize } from './ui/panelResize';
import { PIPELINE_STAGES, type PipelineStage } from './ui/pipelineStages';
import { useNoiseLayers } from './map/noiseLayers';
import { MapView } from './map/MapView';
import { useBrush } from './map/2Dbrush';
import { useCurrentUser } from './firebase/currentUser';
import { useSaveProject } from './projectSettings/saveProject';
import { useSettingsHistory } from './projectSettings/settingsHistory';
import type { SavedErosionRun } from './firebase/storage';
import { engineRainfall, planetErosionPasses, useErosion, useErosionAutoRun } from './erosion/erosionControls';
import { randomClimate } from './atmosphere/atmosphereSettings';
import { ErosionPanel } from './ui/panels/ErosionPanel';
import { erosionTrack, useErosionAtYear } from './erosion/erosionClock';
import { spanTracks, trackEnd, useWorldClock, type ClockTrack } from './clock/worldClock';
import { KEY_MOMENTS } from './vegetation/plantEvolution';
import { WorldClockDock } from './clock/WorldClockDock';
import { TreeViewCanvas } from './trees/TreeViewCanvas';
import { landMiddleColor } from './biome/plantTypes';
import { useLandChunk } from './voxel/landChunk';
import { LandChunkCanvas, type LandChunkCanvasHandle } from './voxel/LandChunkCanvas';
import { ViewModeControl } from './voxel/ViewModeControl';
import { DebugViewControl } from './voxel/DebugViewControl';
import { useAreaSelect } from './voxel/areaSelect';
import { SaveChunkIcon, SelectAreaIcon } from './ui/icons';
import { useSavedChunks } from './voxel/savedChunks';
import { TimingReadout } from './scene/TimingReadout';
import { PlantsReadout } from './vegetation/PlantsReadout';
import { Toast } from './ui/Toast';
import type { DemoControls } from './demo/demoDirector';

const INITIAL_LAYER_ID = 'layer-1';

// Composition root only — every feature owns its own state/logic in its own
// hook; this file just calls them and wires the results into the UI tree.
// Never add state or handler logic directly here — see ISSUES.md,
// 2026-09-22, for why (App.tsx had become a five-feature monolith before
// this split), and README.md's code-organization section for the standing
// rule this now codifies.
interface AppProps {
  onDemoReady?: (controls: DemoControls) => void; // only the demo page (demo.html) passes it; saving is then off
}

function App({ onDemoReady }: AppProps = {}) {
  const currentUser = useCurrentUser(); // signs in anonymously on load — see firebase/useCurrentUser.ts
  const sceneHandleRef = useRef<SceneCanvasHandle>(null);
  const landChunkHandleRef = useRef<LandChunkCanvasHandle>(null);
  // Each pane's own layout box (.planet-viewport/.land-chunk-viewport below)
  // doubles as its viewport rect for the one shared renderer, and as the DOM
  // element its own OrbitControls listens on — see scene/
  // sharedViewportRenderer.ts for why neither canvas owns these anymore.
  const planetViewportRef = useRef<HTMLDivElement>(null);
  const chunkViewportRef = useRef<HTMLDivElement>(null);
  const treeViewportRef = useRef<HTMLDivElement>(null);

  const sceneControls = useSceneControls();
  const planetControls = usePlanetControls(sceneControls);
  // The planet's toon shade for the trees, the same settings the ground and rocks use ([S83]).
  const shadeSource = planetControls.drawnAtmosphere;
  const treeShade = useMemo(
    () => ({ shadeStep: shadeSource.shadeEnabled ? shadeSource.shadeStep : 0, shadeFeather: shadeSource.shadeFeather, shadeLift: shadeSource.shadeLift, shadeChroma: shadeSource.shadeChroma, shadeHueTurn: planetControls.atmosphere.shadowHue }),
    [shadeSource.shadeEnabled, shadeSource.shadeStep, shadeSource.shadeFeather, shadeSource.shadeLift, shadeSource.shadeChroma, planetControls.atmosphere.shadowHue],
  );
  const waterClarityShare = clarityDepthShare(planetControls.water.clarityMeters, planetControls.water.seaLevel, planetControls.elevationRange.min, planetControls.drawnHeightScale);
  const noiseLayers = useNoiseLayers(INITIAL_LAYER_ID);
  // Terrain Randomize also rolls how the planet spins (scene/planetSpin.ts) and its climate.
  const randomizeWorld = () => {
    noiseLayers.randomizeTerrain();
    planetControls.updateSpin(randomSpin());
    planetControls.updateAtmosphere(randomClimate());
  };
  const brush = useBrush(sceneHandleRef);
  // Declared before the land chunk, which consumes its result: erosion runs
  // on the patch the chunk is showing, and that patch reaches it as a prop
  // through the panel rather than the two hooks depending on each other.
  const chunkRainfall = engineRainfall(planetControls.drawnAtmosphere.rainfall, planetControls.drawnAtmosphere.liquid);
  const erosion = useErosion(sceneHandleRef, noiseLayers.layers, brush.paintVersion, planetControls.water.seaLevel, chunkRainfall);
  const landChunk = useLandChunk(
    sceneHandleRef,
    noiseLayers.layers,
    planetControls.displayMode,
    planetControls.drawnHeightScale,
    erosion.result,
    planetControls.detailAmount,
    planetControls.shoreSeaLevel,
    planetControls.radiusKm,
  );
  const { progress: waterProgress, revision: waterRevision, carvingPending } = useDrainage(sceneHandleRef, liquidNamed(planetControls.drawnAtmosphere.liquid).flows, erosion.baseLevel, erosion.enabled ? planetErosionPasses(erosion.durationYears) : 0, erosion.strength, planetControls.drawnAtmosphere, planetControls.heightDistribution, { strength: erosion.enabled ? erosion.strength : 0, shape: erosion.filterShape });
  erosion.filterHoldRef.current = carvingPending;
  useErosionAutoRun(erosion, landChunk.patch, erosion.baseLevel, chunkRainfall, noiseLayers.layers, brush.paintVersion, planetControls.displayMode);
  // Selection mode: drag a square on the planet to choose the land chunk's area (voxel/areaSelect.ts).
  const areaSelect = useAreaSelect(sceneHandleRef, landChunk, planetControls.radiusKm);
  // The chunk's patches bake through the planet view's heightmap pipeline.
  const bakeChunkPatch = (patch: TerrainPatch, target: THREE.WebGLRenderTarget, root: TerrainPatch) => sceneHandleRef.current?.bakePatchInto(patch, target, root) ?? false;
  const advanceChunkBase = (root: TerrainPatch, texelBudget: number) => sceneHandleRef.current?.advanceChunkBaseUpgrade(root, texelBudget) ?? { texels: 0, switched: false, pending: false };
  const chunkBaseTexture = () => sceneHandleRef.current?.getChunkBaseTexture() ?? null;
  const chunkPreview = () => sceneHandleRef.current?.getChunkPreview() ?? null;
  // Declared after erosion/landChunk, which it persists alongside layers and
  // paint — see projectSettings/saveProject.ts.
  const project = useSaveProject({
    currentUser,
    sceneHandleRef,
    layers: noiseLayers.layers,
    setLayers: noiseLayers.setLayers,
    setSelectedLayerIds: noiseLayers.setSelectedLayerIds,
    strokeHistory: brush.strokeHistory,
    setStrokeHistory: brush.setStrokeHistory,
    erosion,
    landChunk,
    planetControls,
    readOnly: onDemoReady !== undefined,
  });
  // One undo timeline for settings and paint strokes (projectSettings/settingsHistory.ts).
  useSettingsHistory({
    layers: noiseLayers.layers,
    setLayers: noiseLayers.setLayers,
    planetSettings: planetControls.currentSettings(),
    applyPlanetSettings: planetControls.applySettings,
    erosionSettings: erosion.savedSettings(),
    applyErosionSettings: (settings) => erosion.loadSavedRun(settings as SavedErosionRun),
    planetId: project.currentPlanetId,
    strokeCount: brush.strokeHistory.length,
    undoStroke: brush.undo,
    redoStroke: brush.redo,
  });
  const sharedGumball = useSharedGumball(sceneHandleRef, landChunkHandleRef, landChunk.viewMode);
  // One real renderer for both panes, reusing sharedGumball's own mountRef
  // (.app-viewport) as the container rather than attaching a second ref to
  // the same element. This is also what makes a patch's baked GPU texture
  // usable directly by the land chunk's own material again — see
  // scene/sharedViewportRenderer.ts and ISSUES.md, [B32].
  const sharedViewportRenderer = useSharedViewportRenderer(sharedGumball.mountRef);
  // Saved chunks: the Chunk segment's menu, saved in selection mode (voxel/savedChunks.ts).
  const savedChunks = useSavedChunks({
    list: planetControls.savedChunks,
    setList: planetControls.setSavedChunks,
    patch: landChunk.patch,
    chunkSize: landChunk.chunkSize,
    loadArea: areaSelect.loadArea,
    chunkShown: landChunk.viewMode === 'landChunk' || landChunk.viewMode === 'split',
    isChunkSettled: () => landChunkHandleRef.current?.isSettled() ?? false,
    getCameraView: () => landChunkHandleRef.current?.getCameraView() ?? null,
    setCameraView: (view, sizeKm) => landChunkHandleRef.current?.setCameraView(view, sizeKm),
    sharedRenderer: sharedViewportRenderer,
    notify: project.notify,
    settingsLoads: planetControls.settingsLoads,
  });
  const chunkAlreadySaved = savedChunks.activeId !== null;
  const showSaveChunk = (landChunk.viewMode === 'planet' || landChunk.viewMode === 'split') && (areaSelect.selecting || areaSelect.frameVersion > 0);
  const { setColorGrade } = sharedViewportRenderer;
  useEffect(() => setColorGrade(planetControls.colorGrade), [planetControls.colorGrade]); // eslint-disable-line react-hooks/exhaustive-deps
  // Drives the shared Radius/Size slider (ui/Panel.tsx) — whichever pane is
  // singly in view/selected, or null (disabled) when both are selected in
  // Split, since that slider is view-specific, not a joint control.
  const activeViewContext =
    landChunk.viewMode === 'tree'
      ? null
      : landChunk.viewMode !== 'split'
      ? landChunk.viewMode
      : sharedGumball.selectedPanes.length === 1
        ? sharedGumball.selectedPanes[0]
        : null;
  // "Expand" (ui/NoisePanel.tsx) replaces the 3D viewport's content with the
  // full-size noise canvas instead of opening a dark overlay on top of
  // everything — both side panels stay visible either way (Dana, 2026-09-24:
  // "should instead replace the 3D viewport's content, keeping both side
  // panels visible"). Lives here, not in NoisePanel, since it changes what
  // this component renders in .app-viewport, not just something local to
  // the right panel.
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const primaryLayerId = noiseLayers.selectedLayerIds[noiseLayers.selectedLayerIds.length - 1];
  // Drag-to-resize (ui/panelResize.ts) — width only ever changes via an
  // explicit drag, never auto-adjusted by content (Dana, 2026-09-30). Both
  // panels share the same lowered 280px min/starting width (Dana,
  // 2026-09-30: "add the same fix to the right panel - inc 280 min").
  const leftPanel = usePanelResize(280, 'left', 280);
  const rightPanel = usePanelResize(280, 'right', 280);
  // The left panel's pipeline-stage menu — the structural response to
  // "reads as 3D software, not a procedural system" feedback (see
  // ROADMAP.md's Procedural System Feedback section). activeStage drives
  // which stage's detail RightPanel shows; stageEnabled is independent —
  // any combination can be on at once (feeds the future Timeline/gating,
  // not built yet). Terrain starts enabled since it's the only stage with
  // real content today.
  const [activeStage, setActiveStage] = useState<PipelineStage>('terrain');
  // Contextual menu: the Tree view opens the Biome stage, where the Trees section lives.
  useEffect(() => {
    if (landChunk.viewMode === 'tree') setActiveStage('biome');
  }, [landChunk.viewMode]);
  const [stageEnabled, setStageEnabled] = useState<Record<PipelineStage, boolean>>(() =>
    Object.fromEntries(PIPELINE_STAGES.map((stage) => [stage.key, stage.key === 'terrain'])) as Record<PipelineStage, boolean>,
  );
  function handleToggleStageEnabled(stage: PipelineStage, value: boolean) {
    setStageEnabled((previous) => ({ ...previous, [stage]: value }));
  }

  // The timeline under every section (design.css's .app-timeline-dock), a full-width strip below the panels as in
  // After Effects and Houdini's playbar; minimized by default, its height dragged when expanded.
  const worldClock = useWorldClock();
  // While Play runs, the biome holds its year and regrows once on pause.
  const lifeYear = Math.min(worldClock.heldYear ?? worldClock.year ?? planetControls.biome.years, planetControls.biome.years);
  // Each dock opens fitted to its content (plus the 1px top border) and drags taller like a side panel; never shorter.
  const [dockFitHeight, setDockFitHeight] = useState(0);
  const clockDock = useDockHeightResize(0, 0);
  const dockRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const content = dockRef.current?.firstElementChild as HTMLElement | null | undefined;
    if (!content) return;
    const observer = new ResizeObserver(() => setDockFitHeight(content.offsetHeight + 1));
    observer.observe(content);
    return () => observer.disconnect();
  }, [worldClock.expanded]);
  const vegetation = planetControls.biome.vegetation;
  const clockTracks: ClockTrack[] = [
    {
      id: 'biome',
      label: 'Biome',
      start: 0,
      length: planetControls.biome.years,
      minLength: 1,
      maxLength: 1_000_000,
      setLength: (years) => planetControls.updateBiome({ years }),
      cachedRanges: [],
      stale: false,
      // A regrowth in progress, filling from the start toward the playhead's year.
      progress: landChunk.lifeProgress ? { toYear: lifeYear, share: landChunk.lifeProgress.share, secondsLeft: landChunk.lifeProgress.secondsLeft, label: 'Growing life' } : null,
      about: 'Algae and moss: they spread, compete and evolve over these years',
      offNote: planetControls.biome.enabled ? undefined : 'Biome is off: turn it on in the left menu',
    },
    // Trees and shrubs on one track, from their own start (Trees section).
    // Every time-relevant system has a track; one whose section is off greys out (Dana, 2026-12-10).
    ...[{
          id: 'trees',
          label: 'Trees',
          start: vegetation.treesStart,
          length: vegetation.treesYears,
          minLength: 1,
          maxLength: 5_000_000, // evolution over millions of years (BIOME-PLAN stage 6)
          setLength: (treesYears: number) => planetControls.updateBiome({ vegetation: { ...vegetation, treesYears } }),
          cachedRanges: [],
          stale: false,
          // Evolved forms being built for the key moment at the playhead: Play waits for them (WorldClockDock.tsx).
          progress: landChunk.eraBuild ? { toYear: Math.min(Math.max(worldClock.year ?? 0, vegetation.treesStart), vegetation.treesStart + vegetation.treesYears), share: landChunk.eraBuild.share, secondsLeft: landChunk.eraBuild.secondsLeft, label: landChunk.eraBuild.label } : null,
          // A mark per tree era: each generation born after one carries newly mutated genes (plantEvolution.ts).
          marks: Array.from({ length: KEY_MOMENTS }, (_, i) => vegetation.treesStart + ((i + 1) * vegetation.treesYears) / KEY_MOMENTS), // where evolved forms change
          about: 'Trees and shrubs: they sprout, grow, age, die and are replaced. Each mark starts a new era, where their genes mutate',
          offNote: !planetControls.biome.enabled ? 'Biome is off: turn it on in the left menu' : !(vegetation.trees.enabled || vegetation.shrubs.enabled) ? 'Trees and shrubs are off: turn them on in Biome' : undefined,
        }],
    erosionTrack(erosion),
  ];
  // The playhead's year for the whole clock; unset, it sits at the last track's end.
  const clockYear = worldClock.year ?? Math.max(1, ...spanTracks(clockTracks).map(trackEnd));
  const treeYear = Math.min(Math.max(clockYear - vegetation.treesStart, 0), vegetation.treesYears);
  useErosionAtYear(erosion, worldClock.heldYear ?? worldClock.year);
  // The demo page's handle on the app: refreshed every render so its calls use current state.
  if (onDemoReady) {
    onDemoReady({
      blankPlanet: () => {
        project.clearCanvas();
        landChunk.setViewMode('planet');
        setActiveStage('terrain');
      },
      openPlanet: async (name) => {
        const named = project.projects.filter((summary) => summary.name === name);
        const found = named.find((summary) => summary.template) ?? named[0];
        return found ? project.openSaved(found.id) : false;
      },
      loadChunk: (name) => {
        const chunk = savedChunks.list.find((each) => each.name === name);
        if (chunk) savedChunks.load(chunk.id);
        return chunk !== undefined;
      },
      showChunkOutline: () => sceneHandleRef.current?.setAreaOutline(landChunk.patch),
      setView: landChunk.setViewMode,
      setTimelineExpanded: worldClock.setExpanded,
      setStage: setActiveStage,
      planet: planetControls,
      layers: noiseLayers.layers,
      setLayers: noiseLayers.setLayers,
      selectLayer: (id) => noiseLayers.setSelectedLayerIds([id]),
      setErosionEnabled: erosion.setEnabled,
      lightIntensity: sceneControls.lightIntensity,
      setLightIntensity: sceneControls.setLightIntensity,
      treesStart: vegetation.treesStart,
    });
  }

  return (
    <div className="app-shell">
      <Toast notice={project.saveNotice} onDismiss={project.dismissSaveNotice} />
    <div className="app-layout">
      <Panel
        erosionSection={
          <ErosionPanel
            enabled={erosion.enabled}
            onEnabledChange={erosion.setEnabled}
            durationYears={erosion.durationYears}
            onDurationYearsChange={erosion.setDurationYears}
            strength={erosion.strength}
            onStrengthChange={erosion.setStrength}
            filterShape={erosion.filterShape}
            onFilterShapeChange={erosion.updateFilterShape}
            waterProgress={waterProgress}
            meshResolution={planetControls.displayMode === 'voxel' ? landChunk.resolution : null}
            result={erosion.result}
          />
        }
        ambientLight={sceneControls.ambientLight}
        onAmbientLightChange={sceneControls.setAmbientLight}
        lightDirX={sceneControls.lightDirX}
        onLightDirXChange={sceneControls.setLightDirX}
        lightFollowsCamera={sceneControls.lightFollowsCamera}
        onLightFollowsCameraChange={sceneControls.setLightFollowsCamera}
        lightDirY={sceneControls.lightDirY}
        onLightDirYChange={sceneControls.setLightDirY}
        lightDirZ={sceneControls.lightDirZ}
        onLightDirZChange={sceneControls.setLightDirZ}
        chunkLightDirZ={sceneControls.chunkLightDirZ}
        onChunkLightDirZChange={sceneControls.setChunkLightDirZ}
        lightIntensity={sceneControls.lightIntensity}
        onLightIntensityChange={sceneControls.setLightIntensity}
        specularStrength={sceneControls.specularStrength}
        onSpecularStrengthChange={sceneControls.setSpecularStrength}
        shininess={sceneControls.shininess}
        onShininessChange={sceneControls.setShininess}
        diffuseWrap={sceneControls.diffuseWrap}
        onDiffuseWrapChange={sceneControls.setDiffuseWrap}
        gridSpacing={sceneControls.gridSpacing}
        onGridSpacingChange={sceneControls.setGridSpacing}
        gridVisible={sceneControls.gridVisible}
        onGridVisibleChange={sceneControls.setGridVisible}
        walkFieldOfView={sceneControls.walkFieldOfView}
        onWalkFieldOfViewChange={sceneControls.setWalkFieldOfView}
        radiusKm={planetControls.radiusKm}
        onRadiusKmChange={planetControls.setRadiusKm}
        baseColor={planetControls.baseColor}
        onBaseColorChange={planetControls.setBaseColor}
        displayMode={planetControls.displayMode}
        onDisplayModeChange={planetControls.setDisplayMode}
        onRandomizeTerrain={randomizeWorld}
        colorByElevation={planetControls.colorByElevation}
        onColorByElevationChange={planetControls.setColorByElevation}
        colorStops={planetControls.colorStops}
        onColorStopsChange={planetControls.setColorStops}
        rock={planetControls.rock}
        biome={planetControls.biome}
        onBiomeChange={planetControls.updateBiome}
        props={planetControls.props}
        onPropsChange={planetControls.updateProps}
        lifeProgress={landChunk.lifeProgress}
        terrainEnabled={planetControls.terrainEnabled}
        onTerrainEnabledChange={planetControls.setTerrainEnabled}
        onRockChange={planetControls.updateRock}
        colorGrade={planetControls.colorGrade}
        onColorGradeChange={planetControls.updateColorGrade}
        onRandomizeColors={planetControls.randomizeColors}
        shadowsEnabled={planetControls.shadowsEnabled}
        onShadowsEnabledChange={planetControls.setShadowsEnabled}
        activeViewContext={activeViewContext}
        canUndo={brush.strokeHistory.length > 0}
        onUndo={brush.undo}
        canRedo={brush.redoStack.length > 0}
        onRedo={brush.redo}
        onReset={project.handleReset}
        projects={project.projects}
        currentPlanetId={project.currentPlanetId}
        currentPlanetName={project.currentPlanetName}
        onSelectProject={project.handleSelectProject}
        onNewProject={project.handleNewProject}
        onRenameById={project.handleRenameById}
        editingTemplate={project.editingTemplate}
        onEditTemplate={project.handleEditTemplate}
        onCreateTemplate={project.handleCreateTemplate}
        onNewFromTemplate={project.handleNewFromTemplate}
        onSaveProject={project.handleSave}
        lastSavedAt={project.lastSavedAt}
        onRenameProject={project.handleRenameInline}
        onDeleteProject={project.handleDeleteProject}
        chunkResolution={landChunk.resolution}
        onChunkResolutionChange={landChunk.setResolution}
        maxErrorPixels={planetControls.maxErrorPixels}
        onMaxErrorPixelsChange={planetControls.setMaxErrorPixels}
        autoDetail={planetControls.autoDetail}
        onAutoDetailChange={planetControls.setAutoDetail}
        chunkSize={landChunk.chunkSize}
        onChunkSizeChange={areaSelect.resizeArea}
        selectingArea={areaSelect.selecting}
        heightScale={planetControls.heightScale}
        planetElevationRange={planetControls.elevationRange}
        chunkElevationRange={{ min: landChunk.elevationMin, max: landChunk.elevationMax }}
        water={planetControls.water}
        waterClarityShare={waterClarityShare}
        spin={planetControls.spin}
        onSpinChange={planetControls.updateSpin}
        onWaterChange={planetControls.updateWater}
        atmosphere={planetControls.atmosphere}
        onAtmosphereChange={planetControls.updateAtmosphere}
        heightDistribution={planetControls.heightDistribution}
        activeStage={activeStage}
        onStageChange={setActiveStage}
        stageEnabled={stageEnabled}
        onToggleStageEnabled={handleToggleStageEnabled}
        width={leftPanel.width}
      />
      <div className="viewport-divider" onMouseDown={leftPanel.startResize} />
      {/* Planet and land-chunk panes are always mounted — the view-mode
          button (top-right) only toggles CSS visibility, never unmounts
          either — so switching modes doesn't rebuild the Three.js scene,
          reset the camera, or lose state (Dana, 2026-09-23). See
          ROADMAP.md, Stage 07. Click a pane to give the shared gumball
          (scene/sharedGumball.ts) its camera, shift+click to add the other
          pane too. Each canvas's own ResizeObserver picks up its pane's
          actual size. */}
      <div className={'app-viewport' + (isMapExpanded ? ' app-viewport--map-expanded' : '')} ref={sharedGumball.mountRef}>
        {isMapExpanded ? (
          <div className="map-expanded-viewport">
            <div className="noise-canvas-overlay-header">
              <span>Noise canvas</span>
              <button type="button" className="panel-text-btn" onClick={() => setIsMapExpanded(false)}>
                Collapse
              </button>
            </div>
            {/* Caps how wide the canvas grows in this much larger viewport
                area — MapView itself fills 100% of whatever contains it. */}
            <div className="map-expanded-canvas-wrap">
              <MapView
                layers={noiseLayers.layers}
                selectedLayerId={primaryLayerId}
                brushRadiusPx={brush.brushRadiusPx}
                brushValue={brush.brushValue}
                feather={brush.feather}
                sceneHandleRef={sceneHandleRef}
                onStrokeComplete={brush.handleStrokeComplete}
                paintVersion={brush.paintVersion}
              />
            </div>
          </div>
        ) : (
          <>
            <div
              ref={planetViewportRef}
              className={
                'planet-viewport' +
                (landChunk.viewMode === 'landChunk' || landChunk.viewMode === 'tree' ? ' viewport-pane--hidden' : '') +
                (landChunk.viewMode === 'split' && sharedGumball.selectedPanes.includes('planet') ? ' viewport-pane--selected' : '')
              }
              style={landChunk.viewMode === 'split' ? { flexGrow: 0, flexShrink: 0, flexBasis: `${landChunk.splitRatio * 100}%` } : undefined}
              onClick={(event) => sharedGumball.handlePaneClick('planet', event)}
              onPointerDown={areaSelect.onPointerDown}
              onPointerMove={areaSelect.onPointerMove}
              onPointerUp={areaSelect.onPointerUp}
            >
              <SceneCanvas
                ref={sceneHandleRef}
                viewportRef={planetViewportRef}
                sharedRenderer={sharedViewportRenderer}
                radius={planetControls.radiusScene}
                maxErrorPixels={planetControls.effectiveMaxErrorPixels}
                baseColor={planetControls.baseColor}
                ambientLight={sceneControls.ambientLight}
                shadowHue={planetControls.atmosphere.shadowHue}
                lightDirX={sceneControls.lightDirX}
                lightDirY={sceneControls.lightDirY}
                lightDirZ={sceneControls.lightDirZ}
                lightIntensity={sceneControls.lightIntensity}
                specularStrength={sceneControls.specularStrength}
                shininess={sceneControls.shininess}
                diffuseWrap={sceneControls.diffuseWrap}
                displayMode={planetControls.displayMode}
                gridSpacing={sceneControls.gridSpacing}
                gridVisible={sceneControls.gridVisible}
                layers={noiseLayers.layers}
                heightScale={planetControls.drawnHeightScale}
                detailAmount={planetControls.detailAmount}
                colorByElevation={planetControls.drawnColorByElevation}
                colorStops={planetControls.colorStops}
                rock={planetControls.rock}
                onElevationRangeChange={planetControls.setElevationRange}
                onHeightDistributionChange={planetControls.setHeightDistribution}
                water={planetControls.water}
                waterClarityShare={waterClarityShare}
                spin={planetControls.spin}
                atmosphere={planetControls.drawnAtmosphere}
                lightFollowsCamera={sceneControls.lightFollowsCamera}
                shoreSeaLevel={planetControls.water.enabled ? erosion.baseLevel : null}
              />
            </div>
            {landChunk.viewMode === 'split' && <div className="viewport-divider" onMouseDown={landChunk.startResize} />}
            <div
              ref={chunkViewportRef}
              className={
                'land-chunk-viewport' +
                (landChunk.viewMode === 'planet' || landChunk.viewMode === 'tree' ? ' viewport-pane--hidden' : '') +
                (landChunk.viewMode === 'split' && sharedGumball.selectedPanes.includes('landChunk') ? ' viewport-pane--selected' : '')
              }
              onClick={(event) => sharedGumball.handlePaneClick('landChunk', event)}
            >
              <LandChunkCanvas
                biome={planetControls.biome}
                lifeYear={lifeYear}
                treeYear={treeYear}
                propSettings={planetControls.props}
                onLifeProgress={landChunk.setLifeProgress}
                onEraBuild={landChunk.setEraBuild}
                debugView={landChunk.debugView}
                ref={landChunkHandleRef}
                viewportRef={chunkViewportRef}
                sharedRenderer={sharedViewportRenderer}
                geometry={landChunk.geometry}
                ambientLight={sceneControls.ambientLight}
                shadowHue={planetControls.atmosphere.shadowHue}
                lightDirX={sceneControls.lightDirX}
                lightDirY={sceneControls.lightDirY}
                lightDirZ={sceneControls.chunkLightDirZ}
                lightIntensity={sceneControls.lightIntensity}
                specularStrength={sceneControls.specularStrength}
                shininess={sceneControls.shininess}
                diffuseWrap={sceneControls.diffuseWrap}
                gridSpacing={sceneControls.gridSpacing}
                gridVisible={sceneControls.gridVisible}
                walkFieldOfView={sceneControls.walkFieldOfView}
                baseColor={planetControls.baseColor}
                heightMap={landChunk.heightMap}
                heightMapResolution={landChunk.heightMapResolution}
                heightMapGreenChannel={planetControls.displayMode !== 'voxel'}
                chunkSize={landChunk.chunkSize}
                maxHeight={landChunk.maxHeight}
                heightBase={landChunk.heightBase}
                colorByElevation={planetControls.drawnColorByElevation}
                colorStops={planetControls.colorStops}
                rock={planetControls.rock}
                elevationMin={landChunk.elevationMin}
                elevationMax={landChunk.elevationMax}
                shadowsEnabled={planetControls.shadowsEnabled}
                patch={landChunk.patch}
                patchesEnabled={planetControls.displayMode !== 'voxel'}
                bakeVersion={landChunk.bakeVersion + waterRevision + erosion.filterRevision}
                frameVersion={areaSelect.frameVersion}
                maxErrorPixels={planetControls.effectiveMaxErrorPixels}
                bakePatch={bakeChunkPatch}
                advanceChunkBase={advanceChunkBase}
                chunkBaseTexture={chunkBaseTexture}
                chunkPreview={chunkPreview}
                lakesOn={erosion.enabled && !carvingPending}
                radiusKm={planetControls.radiusKm}
                groundHeights={landChunk.groundHeights}
                water={planetControls.water}
                waterClarityShare={waterClarityShare}
                atmosphere={planetControls.drawnAtmosphere}
                lightFollowsCamera={sceneControls.lightFollowsCamera}
                waterDeepest={planetControls.elevationRange.min}
              />
            </div>
            {/* The Tree view: one tree species on a turntable, tuned by its genes (Biome, Trees). */}
            <div ref={treeViewportRef} className={'land-chunk-viewport' + (landChunk.viewMode === 'tree' ? '' : ' viewport-pane--hidden')}>
              <TreeViewCanvas viewportRef={treeViewportRef} sharedRenderer={sharedViewportRenderer} species={planetControls.biome.treeSpecies} landColor={landMiddleColor(planetControls.colorStops)} shade={treeShade} wind={planetControls.drawnAtmosphere.wind} />
            </div>
            <ViewModeControl
              viewMode={landChunk.viewMode}
              onChange={landChunk.setViewMode}
              savedChunks={savedChunks}
              beside={landChunk.viewMode !== 'planet' && landChunk.viewMode !== 'tree' && <DebugViewControl debugView={landChunk.debugView} onChange={landChunk.setDebugView} />}
              leading={
                landChunk.viewMode !== 'landChunk' && (
                  <>
                  <button
                    type="button"
                    className={'view-mode-btn view-mode-btn--icon ui-tooltip-anchor' + (areaSelect.selecting ? ' view-mode-btn--on' : '')}
                    onClick={areaSelect.toggleSelecting}
                    aria-pressed={areaSelect.selecting}
                    aria-label="Select Area"
                  >
                    <SelectAreaIcon />
                    <span className="ui-tooltip">Select Area: drag a square on the planet for the land chunk</span>
                  </button>
                  {showSaveChunk && (
                    <span className="ui-tooltip-anchor view-mode-chevron-anchor">
                      <button type="button" className="view-mode-btn view-mode-btn--icon" aria-label="Save chunk" disabled={chunkAlreadySaved} onClick={savedChunks.saveCurrent}>
                        <SaveChunkIcon />
                      </button>
                      <span className="ui-tooltip">{chunkAlreadySaved ? 'This area is already a saved chunk' : 'Save chunk: keep this area in the Chunk menu'}</span>
                    </span>
                  )}
                  </>
                )
              }
            />
            {landChunk.debugView === 'timing' && landChunk.viewMode !== 'planet' && landChunk.viewMode !== 'tree' && <TimingReadout />}
            {landChunk.debugView === 'density' && landChunk.viewMode !== 'planet' && landChunk.viewMode !== 'tree' && <PlantsReadout />}
            {areaSelect.sizeLabel && (
              <div className="area-size-label" style={{ left: areaSelect.sizeLabel.x, top: areaSelect.sizeLabel.y }}>
                {Math.round(areaSelect.sizeLabel.km).toLocaleString()} km
              </div>
            )}
          </>
        )}
      </div>
      <div className="viewport-divider" onMouseDown={rightPanel.startResize} />
      <RightPanel
        atmosphere={planetControls.atmosphere}
        onAtmosphereChange={planetControls.updateAtmosphere}
        biome={planetControls.biome}
        onBiomeChange={planetControls.updateBiome}
        biomeColorStops={planetControls.colorStops}
        activeStage={activeStage}
        layers={noiseLayers.layers}
        selectedLayerIds={noiseLayers.selectedLayerIds}
        onLayerClick={noiseLayers.handleLayerClick}
        onAddLayer={noiseLayers.addLayer}
        onDeleteLayer={noiseLayers.deleteLayer}
        onToggleLayerVisible={noiseLayers.toggleLayerVisible}
        onRenameLayer={noiseLayers.renameLayer}
        onReorderLayer={noiseLayers.reorderLayer}
        onUpdateSelectedLayer={noiseLayers.updateSelectedLayer}
        onUpdateLayers={noiseLayers.updateLayers}
        onRandomizeTerrain={randomizeWorld}
        brushRadiusPx={brush.brushRadiusPx}
        onBrushRadiusPxChange={brush.setBrushRadiusPx}
        brushValue={brush.brushValue}
        onBrushValueChange={brush.setBrushValue}
        feather={brush.feather}
        onFeatherChange={brush.setFeather}
        sceneHandleRef={sceneHandleRef}
        onStrokeComplete={brush.handleStrokeComplete}
        paintVersion={brush.paintVersion}
        heightScale={planetControls.heightScale}
        onHeightScaleChange={planetControls.setHeightScale}
        detailAmount={planetControls.detailAmount}
        onDetailAmountChange={planetControls.setDetailAmount}
        isMapExpanded={isMapExpanded}
        onMapExpandedChange={setIsMapExpanded}
        width={rightPanel.width}
      />
    </div>
    {worldClock.expanded && <div className="app-timeline-dock-handle" onMouseDown={clockDock.startResize} />}
      <div
        ref={dockRef}
        className="app-timeline-dock app-timeline-dock--fit"
        style={{ height: worldClock.expanded ? Math.max(clockDock.height, dockFitHeight) : dockFitHeight }}
      >
          <WorldClockDock
            tracks={clockTracks}
            year={clockYear}
            onYearChange={worldClock.setYear}
            playing={worldClock.playing}
            onPlayingChange={(playing) => worldClock.setHeldYear(playing ? clockYear : null)}
            expanded={worldClock.expanded}
            onExpandedChange={worldClock.setExpanded}
          />
      </div>
    </div>
  );
}

export default App;
