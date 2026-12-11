import type { NoiseLayer } from '../map/heightmap';
import type { usePlanetControls } from '../planet/planetControls';
import type { PipelineStage } from '../ui/pipelineStages';
import type { ViewMode } from '../voxel/landChunk';

// The demo's director: runs an act's steps by pressing the app's own controls, so the panels show each change.

// What the app hands the demo page (App.tsx's onDemoReady), refreshed every render, for what no panel button does.
export interface DemoControls {
  blankPlanet: () => void; // a bare default planet, nothing saved
  openPlanet: (name: string) => Promise<boolean>; // a saved template (or project) by name, reloaded fresh
  loadChunk: (name: string) => boolean; // a saved chunk of the open planet, by name
  showChunkOutline: () => void; // the open chunk's square on the planet, as a drawn selection leaves it
  setView: (mode: ViewMode) => void;
  setStage: (stage: PipelineStage) => void;
  setTimelineExpanded: (expanded: boolean) => void; // the timeline's tracks shown, or minimized
  planet: ReturnType<typeof usePlanetControls>;
  layers: NoiseLayer[];
  setLayers: (layers: NoiseLayer[]) => void;
  selectLayer: (id: string) => void;
  setErosionEnabled: (enabled: boolean) => void;
  lightIntensity: number;
  setLightIntensity: (value: number) => void;
  treesStart: number; // the Trees bar's start, a world year
}

export class DemoCancelled extends Error {}

const HOVER_MS = 350; // a press shows the button's hover, then its pressed look, as a click would
const PRESS_MS = 150;
const SCROLL_MS = 400;

// The text a button shows, without its tooltip's.
const ownText = (element: Element) =>
  [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent).join('').trim();

export class DemoRun {
  cancelled = false;
  speed = 1; // keys 1 to 4 while it runs: every wait and slide runs this many times faster, from the next tick
  paused = false; // Space while an act runs: every wait holds until it is cleared
  step = 'Setting up'; // what the act is doing, shown while paused
  onPause: (() => void) | null = null; // an act's own pause for what runs outside the script (act 6's Play)
  onResume: (() => void) | null = null;
  readonly controls: () => DemoControls | null;
  constructor(controls: () => DemoControls | null) {
    this.controls = controls;
  }

  // Waits in short ticks, counting only unpaused time; a stop ends it at the next tick.
  async wait(ms: number): Promise<void> {
    let left = ms; // in the act's own time; each tick spends real time times the speed
    do {
      if (this.cancelled) throw new DemoCancelled();
      const tick = this.paused ? 100 : Math.min(100, left / this.speed);
      await new Promise((resolve) => window.setTimeout(resolve, tick));
      if (this.cancelled) throw new DemoCancelled();
      if (!this.paused) left -= tick * this.speed;
    } while (left > 0 || this.paused);
  }

  mark(step: string): void {
    this.step = step;
  }

  private header(title: string): HTMLButtonElement {
    const found = [...document.querySelectorAll<HTMLButtonElement>('.ui-accordion-header')].find((header) => header.querySelector('span')?.textContent === title);
    if (!found) throw new Error(`Demo: no section "${title}"`);
    return found;
  }

  private async show(element: Element): Promise<void> {
    element.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    await this.wait(SCROLL_MS);
  }

  // Clicks with the button's own hover and pressed looks first (design.css's states, copied in demo.css).
  private async click(element: HTMLElement): Promise<void> {
    await this.show(element);
    element.classList.add('demo-hover');
    await this.wait(HOVER_MS);
    element.classList.add('demo-press');
    await this.wait(PRESS_MS);
    element.classList.remove('demo-hover', 'demo-press');
    element.click();
  }

  async openSection(title: string): Promise<void> {
    const header = this.header(title);
    if (header.querySelector('.ui-accordion-chevron--open')) return this.show(header);
    await this.click(header);
  }

  // Every open section closed, inner ones first, without the pressed looks (a reset, before recording).
  closeAllSections(): void {
    const open = [...document.querySelectorAll<HTMLButtonElement>('.ui-accordion-header')].filter((header) => header.querySelector('.ui-accordion-chevron--open'));
    for (const header of open.reverse()) if (header.isConnected) header.click();
  }

  // A section's header switch turned on, if it isn't.
  async switchOn(label: string): Promise<void> {
    this.mark(label.replace(' on or off', ' on'));
    const toggle = document.querySelector<HTMLButtonElement>(`button[role="switch"][aria-label="${label}"]`);
    if (!toggle) throw new Error(`Demo: no switch "${label}"`);
    if (toggle.getAttribute('aria-checked') !== 'true') await this.click(toggle);
  }

  // A switch row inside a section (a labeled toggle, not a header switch) turned on, if it isn't.
  async rowSwitchOn(section: string, label: string): Promise<void> {
    this.mark(`${label} on`);
    await this.openSection(section);
    const row = [...document.querySelectorAll('.ui-toggle-row')].find((candidate) => candidate.querySelector('.ui-toggle-label')?.textContent === label);
    const toggle = row?.querySelector<HTMLButtonElement>('button[role="switch"]');
    if (!toggle) throw new Error(`Demo: no switch row "${label}"`);
    if (toggle.getAttribute('aria-checked') !== 'true') await this.click(toggle);
  }

  // A button by its label inside a section (opened first).
  async press(section: string, label: string): Promise<void> {
    this.mark(`${section} › ${label}`);
    await this.openSection(section);
    await this.wait(0);
    const body = this.header(section).closest('.ui-accordion')?.querySelector('.ui-accordion-content');
    const button = [...(body?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find((candidate) => ownText(candidate) === label);
    if (!button) throw new Error(`Demo: no "${label}" in "${section}"`);
    await this.click(button);
  }

  // Presses a button several times, a pause after each so the result shows.
  async pressTimes(section: string, label: string, times: number, pauseMs: number): Promise<void> {
    for (let i = 0; i < times; i++) {
      await this.press(section, label);
      this.mark(`${section} › ${label}, ${i + 1} of ${times}`);
      await this.wait(pauseMs);
    }
  }

  // The app's controls, or a stop when the page lost them.
  get app(): DemoControls {
    const controls = this.controls();
    if (!controls) throw new Error('Demo: the app is not ready');
    return controls;
  }

  // A header switch set at once, with no pressed look (setting up an act before recording).
  setSwitchNow(label: string, value: boolean): void {
    const toggle = document.querySelector<HTMLButtonElement>(`button[role="switch"][aria-label="${label}"]`);
    if (toggle && (toggle.getAttribute('aria-checked') === 'true') !== value) toggle.click();
  }

  // Waits until a condition holds (a section rendered, a chunk loaded), up to a limit.
  async until(check: () => boolean, limitMs = 15000): Promise<void> {
    const start = performance.now();
    while (!check() && performance.now() - start < limitMs) await this.wait(200);
  }

  // A view strip segment (Planet, Split, Tree; the chunk's shows its name), pressed.
  async view(label: string): Promise<void> {
    this.mark(`${label} view`);
    const button = [...document.querySelectorAll<HTMLButtonElement>('.view-mode-btn')].find((candidate) => candidate.textContent?.trim() === label);
    if (!button) throw new Error(`Demo: no view "${label}"`);
    await this.click(button);
  }

  // A button by its accessible name (an icon button, the walk button), pressed.
  async pressNamed(name: string): Promise<void> {
    this.mark(name);
    const button = [...document.querySelectorAll<HTMLButtonElement>('button[aria-label]')].find((candidate) => candidate.getAttribute('aria-label')?.startsWith(name));
    if (!button) throw new Error(`Demo: no button "${name}"`);
    await this.click(button);
  }

  // Moves a slider (by its row's label, or a range input's accessible name) to a share of its track, in a few
  // steps over the time given, as a hand drag would. Few steps: each step may rebuild what it drives.
  async slide(label: string, share: number, ms: number, steps = 8): Promise<void> {
    const row = [...document.querySelectorAll('.ui-slider-row')].find((candidate) => candidate.querySelector('.ui-slider-label')?.textContent?.trim().startsWith(label));
    const input = row?.querySelector<HTMLInputElement>('input[type="range"]') ?? document.querySelector<HTMLInputElement>(`input[type="range"][aria-label="${label}"]`);
    if (!input) throw new Error(`Demo: no slider "${label}"`);
    this.mark(`${label} slider`);
    await this.show(input);
    const min = Number(input.min);
    const max = Number(input.max);
    const from = Number(input.value);
    const to = min + share * (max - min);
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    for (let i = 1; i <= steps; i++) {
      setValue.call(input, String(from + ((to - from) * i) / steps));
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await this.wait(ms / steps);
    }
  }

  // Calls a setter in steps from one value to another, for values no slider on screen shows (light while walking).
  async ease(set: (value: number) => void, from: number, to: number, ms: number, steps = 30): Promise<void> {
    for (let i = 1; i <= steps; i++) {
      set(from + ((to - from) * i) / steps);
      await this.wait(ms / steps);
    }
  }

  // The World Clock's year box: typed, then committed as on leaving the field.
  async typeYear(year: number): Promise<void> {
    this.mark(`Year ${year}`);
    const field = document.querySelector<HTMLInputElement>('.world-clock .erosion-timeline-readout input');
    if (!field) throw new Error('Demo: no year box');
    await this.show(field);
    field.focus();
    field.value = String(year);
    await this.wait(600);
    field.blur();
  }

  // The World Clock's transport button by its tooltip (Play, Pause, Stop).
  async transport(name: string): Promise<void> {
    this.mark(name);
    const button = [...document.querySelectorAll<HTMLButtonElement>('.world-clock .timeline-transport-btn')].find((candidate) => candidate.querySelector('.ui-tooltip')?.textContent === name);
    if (!button) throw new Error(`Demo: no "${name}" button`);
    await this.click(button);
  }

  // The clock's transport button offering an action (Play, Pause, Stop), if it does now.
  private clockButton(name: string): HTMLButtonElement | undefined {
    return [...document.querySelectorAll<HTMLButtonElement>('.world-clock .timeline-transport-btn')].find((candidate) => candidate.querySelector('.ui-tooltip')?.textContent === name);
  }

  clockOffers(name: string): boolean {
    return this.clockButton(name) !== undefined;
  }

  // The clock's transport pressed at once (no pressed look), only when it currently offers that action.
  transportNow(name: string): boolean {
    const button = this.clockButton(name);
    button?.click();
    return button !== undefined;
  }
}
