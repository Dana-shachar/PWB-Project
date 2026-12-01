import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { defaultCameraPosition, MIN_CAMERA_ALTITUDE } from './camera';
import { EYE_HEIGHT_METERS } from './walkMode';
import { eyeIconSvg, PERSON_ICON_SVG } from '../ui/icons';

type ViewPreset = 'top' | 'front' | 'side' | 'perspective';

// One camera/controls pair the gumball can drive. A single shared instance
// can target 1 (a specific viewport pane, clicked) or 2 of these at once
// (shift+click both — see scene/sharedGumball.ts) — every action loops over
// however many are currently set via setTargets(). `referenceDistance` is
// this target's own "100% zoom"/reset distance (e.g. the planet's
// DEFAULT_CAMERA_DISTANCE vs. the land chunk's own much smaller
// distance, a ratio of its Size) — without it, zoom/reset used one fixed distance
// for every target regardless of scale, so the chunk's zoom slider could
// only ever move it farther away, never closer (Dana, 2026-09-23: "zoom
// isn't working for the chunk"). See ISSUES.md, 2026-09-23.
export interface GumballTarget {
  camera: THREE.PerspectiveCamera;
  cameraControls: OrbitControls;
  referenceDistance: number;
  // A planet target's radius and radius plus highest terrain: its zoom then
  // runs on height above the surface, log-scaled ([B51]).
  surface?: () => { planetRadius: number; surfaceRadius: number };
  // Moves the orbit target to the ground at the view's center, so the slider
  // and reset zoom toward the ground, not a buried point ([B56]).
  pivotToGround?: () => void;
  // Switches this target's walk mode (person view) and returns whether it is now on.
  toggleWalkMode?: () => boolean;
  // Whether it is walking now, so Esc leaving walk mode also resets the button.
  isWalking?: () => boolean;
  // Sets walk mode's speed, a multiple of a person's walking pace.
  setWalkSpeed?: (multiplier: number) => void;
  // Sets walk mode's eye height above the ground, in meters.
  setEyeHeight?: (meters: number) => void;
  // The walk map (voxel/chunkMap.ts): its latest image, the walker's spot and facing, and the chunk's width.
  // element: the map's box, where the target draws the map's image onto the shared canvas (voxel/chunkMap.ts).
  walkMap?: (element: HTMLElement | null) => { x: number; z: number; yaw: number; chunkSize: number } | null;
  // Puts the walker at a spot on the chunk, in world units.
  teleport?: (x: number, z: number) => void;
}

const MIN_ZOOM_LEVEL = 10;
const MAX_ZOOM_LEVEL = 400;
const MIN_WALK_SPEED = 0.1; // Dana, 2026-11-29: ×0.1 to ×5 (the lowest was too fast on flat ground). TUNABLE
const MAX_WALK_SPEED = 5;
// The Speed slider runs 0 to 100 on a log scale, so the slow end stays fine-grained.
const walkSpeedAt = (position: number) => MIN_WALK_SPEED * (MAX_WALK_SPEED / MIN_WALK_SPEED) ** (position / 100);
const walkSpeedPosition = (multiplier: number) => (100 * Math.log(multiplier / MIN_WALK_SPEED)) / Math.log(MAX_WALK_SPEED / MIN_WALK_SPEED);
// While walking, the Zoom slider sets the eye height instead (Dana): a person's at 0, up to a low flight at 100, on a
// log scale so the low end has room. The top is inferred, TUNABLE.
const EYE_HEIGHT_MIN_METERS = 1.7;
const EYE_HEIGHT_MAX_METERS = 2000; // raised from 200 (Dana, 2026-11-04). TUNABLE
const WALK_MAP_PIXELS = 360; // the map canvas's own resolution, drawn at the control's width
const WALK_MAP_DOT_PIXELS = 7;
const WALK_MAP_FACING_PIXELS = 22;
const eyeHeightAt = (level: number) => EYE_HEIGHT_MIN_METERS * (EYE_HEIGHT_MAX_METERS / EYE_HEIGHT_MIN_METERS) ** (level / 100);

// Zoom level to distance. Without a surface it is a percent of the reference
// distance; with one, height above the surface steps evenly on a log scale
// from 10% (10x the reference) through 100% (the reference) to the closest
// allowed height at 400%.
function levelToDistance(target: GumballTarget, level: number): number {
  if (!target.surface) return (target.referenceDistance * 100) / level;
  const { planetRadius, surfaceRadius } = target.surface();
  const anchors = zoomAnchors(target.referenceDistance, planetRadius, surfaceRadius);
  const [fromLevel, toLevel, fromHeight, toHeight] =
    level <= 100 ? [MIN_ZOOM_LEVEL, 100, anchors.far, anchors.reference] : [100, MAX_ZOOM_LEVEL, anchors.reference, anchors.closest];
  const share = (level - fromLevel) / (toLevel - fromLevel);
  return surfaceRadius + fromHeight * (toHeight / fromHeight) ** share;
}

function distanceToLevel(target: GumballTarget, distance: number): number {
  if (!target.surface) return (target.referenceDistance * 100) / distance;
  const { planetRadius, surfaceRadius } = target.surface();
  const anchors = zoomAnchors(target.referenceDistance, planetRadius, surfaceRadius);
  const height = Math.max(anchors.closest, distance - surfaceRadius);
  const [fromLevel, toLevel, fromHeight, toHeight] =
    height >= anchors.reference ? [MIN_ZOOM_LEVEL, 100, anchors.far, anchors.reference] : [100, MAX_ZOOM_LEVEL, anchors.reference, anchors.closest];
  return fromLevel + (toLevel - fromLevel) * (Math.log(height / fromHeight) / Math.log(toHeight / fromHeight));
}

// Heights above the surface at zoom 10%, 100% and 400%.
function zoomAnchors(referenceDistance: number, planetRadius: number, surfaceRadius: number) {
  return {
    far: referenceDistance * 10 - surfaceRadius,
    reference: Math.max(referenceDistance - surfaceRadius, planetRadius * MIN_CAMERA_ALTITUDE * 2),
    closest: planetRadius * MIN_CAMERA_ALTITUDE,
  };
}

interface AxisConfig {
  key: 'x' | 'y' | 'z';
  colorVar: string; // CSS custom property name, e.g. '--color-axis-x'
  label: string;
  worldDir: THREE.Vector3;
}

const AXIS_CONFIGS: AxisConfig[] = [
  { key: 'x', colorVar: '--color-axis-x', label: 'X', worldDir: new THREE.Vector3(1, 0, 0) },
  { key: 'y', colorVar: '--color-axis-y', label: 'Y', worldDir: new THREE.Vector3(0, 1, 0) },
  { key: 'z', colorVar: '--color-axis-z', label: 'Z', worldDir: new THREE.Vector3(0, 0, 1) },
];

// Orientation/navigation widget: SVG axes indicator that rotates live with
// the camera, plus a zoom slider and view preset buttons (TOP/FRONT/SIDE/
// PERSPECTIVE) + RESET. Ported from active-geometry-project's gumball.js —
// a plain class with imperative DOM (like the original), not a React
// component, since translating the calibration math through React state/JSX
// would be the likeliest way to accidentally break something already solved.
//
// Deliberate differences from the original (see Roadmap.md):
// - No shared `settings` object — zoomLevel is this class's own field.
// - Positioned top-right (was bottom-right, then bottom-left in the original).
// - View presets are a <select> dropdown, not 4 separate buttons (too much space).
// - Has dispose() — the original never needed to tear down its DOM.
// - Drives a LIST of targets, not one fixed camera (2026-09-23) — one shared
//   instance across the planet and land-chunk viewports (see
//   scene/sharedGumball.ts), retargeted via setTargets() rather than one
//   instance per viewport, so there's only ever one visible widget and
//   shift+click-both drives both cameras from the same controls. The axis
//   indicator and zoom-slider display always reflect targets[0] only — you
//   can't visually show two orientations/distances in one widget, even
//   while driving both.
//
// Usage: const gumball = new Gumball(targets, mountElement);
//        call gumball.update() every frame, gumball.dispose() on cleanup.
export class Gumball {
  private targets: GumballTarget[];
  // One in-progress view-preset snap animation per target, parallel array
  // to `targets` (index-matched) — null where that target isn't mid-snap.
  private snapTargets: (THREE.Vector3 | null)[] = [];
  private readonly armLength = 28;
  private readonly labelOffset = 38;
  private readonly centerX = 40;
  private readonly centerY = 40;
  private readonly snapSpeed = 0.08;
  private zoomLevel: number;
  private zoomInput: HTMLInputElement | null = null;
  private zoomLabel: HTMLSpanElement | null = null;
  // The Eye height slider's position while walking, 0 to 100, starting at walk mode's default eye height.
  private eyeLevel = (100 * Math.log(EYE_HEIGHT_METERS / EYE_HEIGHT_MIN_METERS)) / Math.log(EYE_HEIGHT_MAX_METERS / EYE_HEIGHT_MIN_METERS);
  private walkSpeedRow: HTMLDivElement | null = null;
  private walkSpeedInput: HTMLInputElement | null = null;
  private walkBtn: HTMLButtonElement | null = null;
  // Hidden while walking, which shows only Eye height, Speed and the walk button (Dana, 2026-11-04).
  private axesSvg: SVGSVGElement | null = null;
  private viewSelect: HTMLSelectElement | null = null;
  private resetBtn: HTMLButtonElement | null = null;
  // Walking (Dana, 2026-11-04): the walk icon sits beside the sliders, with the chunk's map under them.
  private walkLayout: HTMLDivElement | null = null;
  // Walking only: the eye button above the walk controls hides the side panels for a demo (Dana, 2026-12-01), as PCC's eye.
  private panelsRow: HTMLDivElement | null = null;
  private panelsBtn: HTMLButtonElement | null = null;
  private panelsHidden = false;
  private slidersColumn: HTMLDivElement | null = null;
  private viewRow: HTMLDivElement | null = null;
  private mapCanvas: HTMLCanvasElement | null = null;
  private walking = false;
  private container: HTMLDivElement;
  private svgElements: Record<string, { line: SVGLineElement; text: SVGTextElement }> = {};

  // mountElement: the 3D viewport's own container, not document.body — keeps
  // the widget confined to the viewport (position: absolute against it) so
  // it doesn't drift onto whatever sits beside the viewport, e.g. the
  // right-side NoisePanel added 2026-09-14.
  constructor(targets: GumballTarget[], mountElement: HTMLElement) {
    this.targets = targets;
    this.snapTargets = targets.map(() => null);
    const primary = targets[0];
    const initialDistance = primary.camera.position.distanceTo(primary.cameraControls.target);
    this.zoomLevel = Math.round(distanceToLevel(primary, initialDistance));
    this.container = this.buildPanel();
    mountElement.appendChild(this.container);
  }

  // Hidden over a view it doesn't drive (the Tree view), never recreated.
  setHidden(hidden: boolean): void {
    this.container.style.display = hidden ? 'none' : '';
  }

  // Switches which camera(s) this instance drives — the widget itself is
  // never recreated, just repointed. Any in-progress snap animation is
  // abandoned and every previous target's controls are re-enabled, so
  // nothing is left stuck mid-snap or disabled after a retarget.
  setTargets(targets: GumballTarget[]): void {
    // A click in the pane re-sets the same target; that must not end a walk.
    const unchanged = targets.length === this.targets.length && targets.every((target, idx) => target === this.targets[idx]);
    if (this.walking && unchanged) return;
    // A walk in progress ends on its own target before the gumball moves on.
    if (this.walking) this.targets[0]?.toggleWalkMode?.();
    this.walking = false;
    for (const target of this.targets) {
      target.cameraControls.enabled = true;
    }
    this.targets = targets;
    this.snapTargets = targets.map(() => null);
    this.refreshWalkButton();
  }

  private buildPanel(): HTMLDivElement {
    const container = document.createElement('div');
    container.className = 'gumball-container';

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('width', '80');
    svg.setAttribute('height', '80');
    svg.setAttribute('class', 'gumball-svg');

    const rootStyle = getComputedStyle(document.documentElement);
    for (const config of AXIS_CONFIGS) {
      const color = rootStyle.getPropertyValue(config.colorVar).trim();

      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', String(this.centerX));
      line.setAttribute('y1', String(this.centerY));
      line.setAttribute('stroke', color);
      line.setAttribute('stroke-width', '2');
      line.setAttribute('stroke-linecap', 'round');
      // Explicit, not just inherited from the parent svg's class — a
      // rendered stroke still captured drag events otherwise.
      line.setAttribute('pointer-events', 'none');
      svg.appendChild(line);

      const text = document.createElementNS(svgNS, 'text');
      text.setAttribute('fill', color);
      text.setAttribute('font-size', '11');
      text.setAttribute('font-family', 'monospace');
      text.setAttribute('font-weight', 'bold');
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('dominant-baseline', 'central');
      text.setAttribute('pointer-events', 'none');
      text.textContent = config.label;
      svg.appendChild(text);

      this.svgElements[config.key] = { line, text };
    }
    container.appendChild(svg);
    this.axesSvg = svg;

    // Zoom slider
    const zoomRow = document.createElement('div');
    zoomRow.className = 'gumball-zoom-row';

    const zoomLabel = document.createElement('span');
    zoomLabel.textContent = 'Zoom';
    zoomLabel.className = 'gumball-zoom-label';
    this.zoomLabel = zoomLabel;

    this.zoomInput = document.createElement('input');
    this.zoomInput.type = 'range';
    this.zoomInput.min = String(MIN_ZOOM_LEVEL);
    this.zoomInput.max = String(MAX_ZOOM_LEVEL);
    this.zoomInput.step = '1';
    this.zoomInput.value = String(this.zoomLevel);
    this.zoomInput.className = 'gumball-zoom-input';
    this.zoomInput.addEventListener('input', this.handleZoomInput);

    zoomRow.appendChild(zoomLabel);
    zoomRow.appendChild(this.zoomInput);
    this.walkLayout = document.createElement('div');
    this.walkLayout.className = 'gumball-walk-layout';
    this.slidersColumn = document.createElement('div');
    this.slidersColumn.className = 'gumball-sliders';
    this.slidersColumn.appendChild(zoomRow);
    this.walkLayout.appendChild(this.slidersColumn);
    this.panelsRow = document.createElement('div');
    this.panelsRow.className = 'gumball-panels-row';
    this.panelsRow.style.display = 'none';
    this.panelsBtn = document.createElement('button');
    this.panelsBtn.className = 'gumball-btn gumball-btn--square';
    this.panelsBtn.addEventListener('click', this.togglePanels);
    this.panelsRow.appendChild(this.panelsBtn);
    container.appendChild(this.panelsRow);
    this.setPanelsHidden(false);
    window.addEventListener('keydown', this.handlePanelsKey);
    container.appendChild(this.walkLayout);

    // Walk speed, under Zoom, shown only while walking (Dana, 2026-10-28).
    this.walkSpeedRow = document.createElement('div');
    this.walkSpeedRow.className = 'gumball-zoom-row';
    this.walkSpeedRow.style.display = 'none';
    const walkSpeedLabel = document.createElement('span');
    walkSpeedLabel.textContent = 'Speed';
    walkSpeedLabel.className = 'gumball-zoom-label';
    this.walkSpeedInput = document.createElement('input');
    this.walkSpeedInput.type = 'range';
    this.walkSpeedInput.min = '0';
    this.walkSpeedInput.max = '100';
    this.walkSpeedInput.step = '1';
    this.walkSpeedInput.value = String(walkSpeedPosition(1));
    this.walkSpeedInput.className = 'gumball-zoom-input';
    this.walkSpeedInput.title = `Walk speed, ×${MIN_WALK_SPEED} to ×${MAX_WALK_SPEED}`;
    this.walkSpeedInput.addEventListener('input', this.handleWalkSpeedInput);
    this.walkSpeedRow.appendChild(walkSpeedLabel);
    this.walkSpeedRow.appendChild(this.walkSpeedInput);
    this.slidersColumn.appendChild(this.walkSpeedRow);

    // View preset dropdown — was 4 separate buttons, took up too much
    // screen space (Dana, 2026-09-14).
    const viewSelect = document.createElement('select');
    viewSelect.className = 'gumball-view-select';
    const placeholderOption = document.createElement('option');
    placeholderOption.value = '';
    placeholderOption.textContent = 'View...';
    placeholderOption.disabled = true;
    placeholderOption.selected = true;
    viewSelect.appendChild(placeholderOption);
    const presets: ViewPreset[] = ['top', 'front', 'side', 'perspective'];
    for (const preset of presets) {
      const option = document.createElement('option');
      option.value = preset;
      option.textContent = preset.toUpperCase();
      viewSelect.appendChild(option);
    }
    viewSelect.addEventListener('change', () => {
      this.snapToView(viewSelect.value as ViewPreset);
    });
    // The walk mode button (person icon) sits left of the View select, in one row.
    const viewRow = document.createElement('div');
    viewRow.className = 'gumball-view-row';
    this.walkBtn = document.createElement('button');
    this.walkBtn.className = 'gumball-btn gumball-btn--square';
    this.walkBtn.title = 'Walk mode';
    this.walkBtn.setAttribute('aria-label', 'Walk mode');
    this.walkBtn.innerHTML = PERSON_ICON_SVG;
    this.walkBtn.addEventListener('click', this.handleWalkClick);
    viewRow.appendChild(this.walkBtn);
    viewRow.appendChild(viewSelect);
    this.viewSelect = viewSelect;
    this.viewRow = viewRow;
    container.appendChild(viewRow);
    // The walk map: click a spot to stand there.
    this.mapCanvas = document.createElement('canvas');
    this.mapCanvas.className = 'gumball-walk-map';
    this.mapCanvas.width = WALK_MAP_PIXELS;
    this.mapCanvas.height = WALK_MAP_PIXELS;
    this.mapCanvas.style.display = 'none';
    this.mapCanvas.title = 'Click to stand there';
    this.mapCanvas.addEventListener('click', this.handleMapClick);
    container.appendChild(this.mapCanvas);
    this.refreshWalkButton();

    // Reset view button
    const resetBtn = document.createElement('button');
    resetBtn.textContent = 'RESET VIEW';
    resetBtn.className = 'gumball-btn';
    resetBtn.addEventListener('click', () => this.resetScene());
    container.appendChild(resetBtn);
    this.resetBtn = resetBtn;

    return container;
  }

  // Walk mode is for the chunk only: enabled when the chunk is the one target.
  private refreshWalkButton(): void {
    if (!this.walkBtn) return;
    this.walkBtn.disabled = !(this.targets.length === 1 && this.targets[0].toggleWalkMode);
    this.walkBtn.classList.toggle('gumball-btn--active', this.walking);
    if (this.walkSpeedRow) this.walkSpeedRow.style.display = this.walking ? '' : 'none';
    if (this.axesSvg) this.axesSvg.style.display = this.walking ? 'none' : '';
    if (this.mapCanvas) this.mapCanvas.style.display = this.walking ? '' : 'none';
    // The walk icon moves beside the sliders while walking, and back beside the View menu after.
    if (this.walkBtn && this.walkLayout && this.slidersColumn && this.viewRow) {
      if (this.walking) this.walkLayout.insertBefore(this.walkBtn, this.slidersColumn);
      else this.viewRow.insertBefore(this.walkBtn, this.viewRow.firstChild);
      this.walkLayout.classList.toggle('gumball-walk-layout--walking', this.walking);
      this.viewRow.style.display = this.walking ? 'none' : ''; // emptied while walking
    }
    if (this.resetBtn) this.resetBtn.style.display = this.walking ? 'none' : '';
    if (this.panelsRow) this.panelsRow.style.display = this.walking ? '' : 'none';
    if (!this.walking && this.panelsHidden) this.setPanelsHidden(false); // the side panels come back on leaving walk mode
    // The view presets are for the planet only: on the chunk, Side put the camera inside the ground (Dana, 2026-11-04).
    const onChunk = this.targets.some((target) => !!target.toggleWalkMode);
    if (this.viewSelect) this.viewSelect.style.display = onChunk ? 'none' : '';
    // On the chunk, Reset View takes the View menu's place beside the walk icon (Dana, 2026-11-04).
    if (this.resetBtn && this.viewRow) {
      if (onChunk && this.resetBtn.parentElement !== this.viewRow) this.viewRow.appendChild(this.resetBtn);
      else if (!onChunk && this.resetBtn.parentElement === this.viewRow) this.viewRow.after(this.resetBtn);
      this.resetBtn.classList.toggle('gumball-btn--in-row', onChunk);
    }
    // The Zoom row becomes Eye height while walking, and goes back to the zoom it had on leaving.
    if (this.zoomInput && this.zoomLabel) {
      this.zoomLabel.textContent = this.walking ? 'Eye height' : 'Zoom';
      this.zoomInput.min = String(this.walking ? 0 : MIN_ZOOM_LEVEL);
      this.zoomInput.max = String(this.walking ? 100 : MAX_ZOOM_LEVEL);
      this.zoomInput.value = String(this.walking ? this.eyeLevel : this.zoomLevel);
      this.zoomInput.title = this.walking ? `Eye height, ${EYE_HEIGHT_MIN_METERS} to ${EYE_HEIGHT_MAX_METERS} m` : '';
    }
  }

  // A click on the map stands the walker at the same spot on the chunk.
  private handleMapClick = (event: MouseEvent) => {
    const target = this.targets.length === 1 ? this.targets[0] : undefined;
    const map = target?.walkMap?.(this.mapCanvas);
    if (!target?.teleport || !map || !this.mapCanvas) return;
    const rect = this.mapCanvas.getBoundingClientRect();
    const u = (event.clientX - rect.left) / rect.width;
    const v = (event.clientY - rect.top) / rect.height;
    target.teleport((u - 0.5) * map.chunkSize, (v - 0.5) * map.chunkSize);
  };

  // Draws the walker's dot and a short mark for where they face, over the map's image.
  private drawWalkMap(): void {
    const map = this.targets.length === 1 ? this.targets[0].walkMap?.(this.mapCanvas) : null;
    const context = this.mapCanvas?.getContext('2d');
    if (!map || !context) return;
    const size = WALK_MAP_PIXELS;
    context.clearRect(0, 0, size, size); // the map's image shows through from the canvas below
    const dotX = (map.x / map.chunkSize + 0.5) * size;
    const dotY = (map.z / map.chunkSize + 0.5) * size;
    const accent = getComputedStyle(this.container).getPropertyValue('--color-accent').trim() || '#e5c11f';
    context.strokeStyle = accent;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(dotX, dotY);
    context.lineTo(dotX - Math.sin(map.yaw) * WALK_MAP_FACING_PIXELS, dotY - Math.cos(map.yaw) * WALK_MAP_FACING_PIXELS);
    context.stroke();
    context.fillStyle = accent;
    context.beginPath();
    context.arc(dotX, dotY, WALK_MAP_DOT_PIXELS, 0, Math.PI * 2);
    context.fill();
  }

  private handleWalkSpeedInput = () => {
    if (!this.walkSpeedInput) return;
    const multiplier = walkSpeedAt(parseFloat(this.walkSpeedInput.value));
    for (const target of this.targets) target.setWalkSpeed?.(multiplier);
  };

  // Hides or shows both side panels; the 3D view fills the window, walk controls and map stay.
  private setPanelsHidden(hidden: boolean): void {
    this.panelsHidden = hidden;
    document.body.classList.toggle('side-panels-hidden', hidden);
    if (!this.panelsBtn) return;
    const label = hidden ? 'Show side panels' : 'Hide side panels';
    this.panelsBtn.innerHTML = eyeIconSvg(!hidden);
    this.panelsBtn.title = `${label} (H)`;
    this.panelsBtn.setAttribute('aria-label', label);
    this.panelsBtn.setAttribute('aria-pressed', String(hidden));
    this.panelsBtn.classList.toggle('gumball-btn--active', hidden);
  }

  private togglePanels = () => this.setPanelsHidden(!this.panelsHidden);

  // H toggles the side panels while walking, as PCC's eye; never while typing in a field.
  private handlePanelsKey = (event: KeyboardEvent) => {
    if (!this.walking || event.key.toLowerCase() !== 'h' || event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) return;
    this.togglePanels();
  };

  private handleWalkClick = () => {
    const toggle = this.targets.length === 1 ? this.targets[0].toggleWalkMode : undefined;
    if (!toggle) return;
    this.walking = toggle();
    this.refreshWalkButton();
  };

  private handleZoomInput = () => {
    if (!this.zoomInput) return;
    if (this.walking) {
      this.eyeLevel = parseFloat(this.zoomInput.value);
      for (const target of this.targets) target.setEyeHeight?.(eyeHeightAt(this.eyeLevel));
      return;
    }
    this.zoomLevel = parseFloat(this.zoomInput.value);
    for (const target of this.targets) {
      const { camera, cameraControls } = target;
      target.pivotToGround?.();
      const targetDistance = levelToDistance(target, this.zoomLevel);
      const orbitDirection = camera.position.clone().sub(cameraControls.target).normalize();
      camera.position.copy(cameraControls.target).addScaledVector(orbitDirection, targetDistance);
    }
  };

  resetScene(): void {
    for (const target of this.targets) {
      const { camera, cameraControls, referenceDistance } = target;
      camera.position.copy(defaultCameraPosition(referenceDistance));
      camera.up.set(0, 1, 0);
      cameraControls.target.set(0, 0, 0);
      cameraControls.update();
      target.pivotToGround?.();
    }
  }

  snapToView(preset: ViewPreset): void {
    this.targets.forEach(({ camera, cameraControls }, index) => {
      const orbitDist = camera.position.distanceTo(cameraControls.target);
      const diagDist = orbitDist / Math.sqrt(3);

      // Offset each preset by the current orbit target so the camera always
      // frames whatever the orbit is centered on, not the world origin.
      const orbitCenter = cameraControls.target;
      const presetMap: Record<ViewPreset, { position: THREE.Vector3; up: THREE.Vector3 }> = {
        top: { position: new THREE.Vector3(0, orbitDist, 0).add(orbitCenter), up: new THREE.Vector3(0, 0, -1) },
        front: { position: new THREE.Vector3(0, 0, orbitDist).add(orbitCenter), up: new THREE.Vector3(0, 1, 0) },
        side: { position: new THREE.Vector3(orbitDist, 0, 0).add(orbitCenter), up: new THREE.Vector3(0, 1, 0) },
        perspective: {
          position: new THREE.Vector3(diagDist, diagDist, diagDist).add(orbitCenter),
          up: new THREE.Vector3(0, 1, 0),
        },
      };

      const snapTarget = presetMap[preset];
      camera.up.copy(snapTarget.up); // set immediately — avoids gimbal lock during the lerp
      this.snapTargets[index] = snapTarget.position;
      cameraControls.enabled = false; // block orbit input during snap
    });
  }

  update(): void {
    const primary = this.targets[0];

    // Esc leaves walk mode without the button, so the button follows the target.
    const isWalking = this.targets.length === 1 && !!primary?.isWalking?.();
    if (isWalking !== this.walking) {
      this.walking = isWalking;
      this.refreshWalkButton();
    }

    // Recompute zoomLevel from the primary target's actual current
    // distance every frame, so the slider stays in sync whether zoom
    // changed via the slider, scroll-wheel dolly, or a view-preset snap.
    // Only the primary target's state is ever displayed — the widget can't
    // show two distances/orientations at once even while driving both.
    const currentDistance = primary.camera.position.distanceTo(primary.cameraControls.target);
    this.zoomLevel = Math.max(MIN_ZOOM_LEVEL, Math.min(MAX_ZOOM_LEVEL, Math.round(distanceToLevel(primary, currentDistance))));

    if (this.zoomInput && !this.walking && document.activeElement !== this.zoomInput) {
      const zoomStr = String(this.zoomLevel);
      if (this.zoomInput.value !== zoomStr) this.zoomInput.value = zoomStr;
    }

    // Smooth snap animation — each target lerps independently.
    this.targets.forEach(({ camera, cameraControls }, index) => {
      const snapTarget = this.snapTargets[index];
      if (!snapTarget) return;
      camera.position.lerp(snapTarget, this.snapSpeed);
      cameraControls.update();
      if (camera.position.distanceTo(snapTarget) < 0.001) {
        camera.position.copy(snapTarget);
        this.snapTargets[index] = null;
        cameraControls.enabled = true;
      }
    });

    if (this.walking) this.drawWalkMap();

    // SVG axes update — columns 0/1 of matrixWorld are the camera's
    // world-space right/up vectors; project each world axis onto them to
    // get 2D screen coordinates (SVG Y is inverted vs. math Y). Primary
    // target only, same reasoning as the zoom display above.
    const worldMatrix = primary.camera.matrixWorld.elements;
    const cameraSide = new THREE.Vector3(worldMatrix[0], worldMatrix[1], worldMatrix[2]);
    const cameraUp = new THREE.Vector3(worldMatrix[4], worldMatrix[5], worldMatrix[6]);

    for (const config of AXIS_CONFIGS) {
      const screenX = config.worldDir.dot(cameraSide);
      const screenY = config.worldDir.dot(cameraUp);

      const armEndX = this.centerX + screenX * this.armLength;
      const armEndY = this.centerY - screenY * this.armLength;
      const letterX = this.centerX + screenX * this.labelOffset;
      const letterY = this.centerY - screenY * this.labelOffset;

      const { line, text } = this.svgElements[config.key];
      line.setAttribute('x2', armEndX.toFixed(1));
      line.setAttribute('y2', armEndY.toFixed(1));
      text.setAttribute('x', letterX.toFixed(1));
      text.setAttribute('y', letterY.toFixed(1));
    }
  }

  dispose(): void {
    window.removeEventListener('keydown', this.handlePanelsKey);
    this.panelsBtn?.removeEventListener('click', this.togglePanels);
    document.body.classList.remove('side-panels-hidden');
    this.zoomInput?.removeEventListener('input', this.handleZoomInput);
    this.mapCanvas?.removeEventListener('click', this.handleMapClick);
    this.container.remove();
  }
}
