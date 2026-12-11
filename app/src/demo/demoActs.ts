import type { ViewMode } from '../voxel/landChunk';
import type { DemoRun } from './demoDirector';

export interface DemoAct {
  number: number;
  title: string; // as DEMO-PLAN.md names the act
  setup?: (run: DemoRun) => void | Promise<void>; // the act's starting state, before Space
  play?: (run: DemoRun) => Promise<void>; // unset: not scripted yet
}

const RESULT_MS = 3500; // how long each result stays on screen. TUNABLE
const DEMO_PLANET = 'Flora'; // the template acts 1 to 8 open, fresh each time (nothing is saved on the demo page)
const DEMO_CHUNK = 'Main chunk';
const BIOME_LAYERS = ['Algae on or off', 'Moss on or off', 'Grass on or off', 'Trees on or off', 'Shrubs on or off'];
const saved: { seaLevel?: number } = {}; // Flora's own values, read before an act's setup changes them

// Flora reopened from its saved state, every section closed, in the view given.
async function openFlora(run: DemoRun, view: ViewMode): Promise<void> {
  run.closeAllSections();
  run.app.setStage('terrain'); // no panel left over from the last act
  run.app.setTimelineExpanded(false);
  if (!(await run.app.openPlanet(DEMO_PLANET))) throw new Error(`Demo: no planet "${DEMO_PLANET}"`);
  await run.wait(2000);
  run.app.setView(view);
  await run.wait(1500);
}

// Flora's Main chunk in the Chunk view.
async function openMain(run: DemoRun): Promise<void> {
  await openFlora(run, 'planet');
  if (!run.app.loadChunk(DEMO_CHUNK)) throw new Error(`Demo: no saved chunk "${DEMO_CHUNK}"`);
  await run.wait(1500);
  run.app.setView('landChunk');
  await run.wait(8000);
}

export const DEMO_ACTS: DemoAct[] = [
  {
    number: 0,
    title: 'A blank planet',
    setup: (run) => {
      run.controls()?.blankPlanet();
      run.closeAllSections();
    },
    // A bare planet, then each system turned on and rolled: terrain, its colors and the sea's, the air. Moons are left
    // out: they show only in the chunk's sky.
    play: async (run) => {
      await run.wait(1500);
      await run.pressTimes('Planet Terrain', 'Randomize', 3, RESULT_MS);
      await run.rowSwitchOn('Planet Terrain', 'Color by elevation');
      await run.wait(1500);
      await run.pressTimes('Planet Terrain', 'Randomize colors', 2, RESULT_MS);
      await run.switchOn('Water on or off');
      await run.wait(RESULT_MS);
      await run.press('Planet Terrain', 'Randomize colors');
      await run.wait(RESULT_MS);
      await run.switchOn('Atmosphere on or off');
      await run.wait(1500);
      await run.pressTimes('Atmosphere', 'Randomize', 2, RESULT_MS);
      // Whole new worlds with every system on.
      await run.pressTimes('Planet Terrain', 'Randomize', 2, RESULT_MS);
      await run.press('Planet Terrain', 'Randomize colors');
      await run.wait(RESULT_MS);
    },
  },
  {
    number: 1,
    title: 'The planet from noise layers',
    // Flora with every noise layer hidden and the later systems off; each layer then comes in, bottom first.
    setup: async (run) => {
      await openFlora(run, 'planet');
      run.app.planet.updateWater({ enabled: false });
      run.app.planet.updateAtmosphere({ enabled: false });
      run.app.setErosionEnabled(false);
      run.app.setLayers(run.app.layers.map((layer) => ({ ...layer, visible: false })));
      run.app.setStage('terrain');
    },
    play: async (run) => {
      await run.wait(1500);
      await run.openSection('Layers');
      for (const { id, name } of run.app.layers) {
        run.mark(`Layer ${name}`);
        run.app.selectLayer(id);
        run.app.setLayers(run.app.layers.map((layer) => (layer.id === id ? { ...layer, visible: true } : layer)));
        await run.wait(RESULT_MS);
      }
      await run.wait(1500);
    },
  },
  {
    number: 2,
    title: "The planet's systems",
    // Flora's terrain bare; then erosion, climate, the sea rising to its level, the air and its clouds.
    setup: async (run) => {
      await openFlora(run, 'planet');
      saved.seaLevel = run.app.planet.water.seaLevel;
      run.app.setErosionEnabled(false);
      run.app.planet.updateWater({ enabled: false });
      run.app.planet.updateAtmosphere({ enabled: false, climateEnabled: false });
      run.app.setStage('terrain');
    },
    play: async (run) => {
      await run.wait(1500);
      await run.switchOn('Climate on or off');
      await run.wait(2000);
      await run.openSection('Climate');
      await run.switchOn('Erosion on or off');
      run.mark('Erosion running');
      await run.wait(10000); // erosion runs, its progress on the panel
      await run.switchOn('Water on or off');
      const water = run.app.planet.water;
      const lowest = run.app.planet.elevationRange.min;
      run.mark('Sea rising');
      await run.ease((seaLevel) => run.app.planet.updateWater({ seaLevel }), lowest, saved.seaLevel ?? water.seaLevel, 5000, 12);
      await run.wait(RESULT_MS);
      await run.switchOn('Atmosphere on or off');
      await run.wait(RESULT_MS);
      await run.openSection('Atmosphere');
      await run.until(() => !!document.querySelector('button[aria-label="Clouds on or off"]'), 3000);
      await run.switchOn('Clouds on or off');
      await run.wait(RESULT_MS);
    },
  },
  {
    number: 3,
    title: 'From planet to chunk',
    // Select Area, the Main chunk's square, then the chunk beside the planet and on its own.
    setup: async (run) => {
      await openFlora(run, 'planet');
    },
    play: async (run) => {
      await run.wait(1500);
      await run.pressNamed('Select Area');
      await run.wait(1500);
      if (!run.app.loadChunk(DEMO_CHUNK)) throw new Error(`Demo: no saved chunk "${DEMO_CHUNK}"`);
      await run.wait(500);
      run.app.showChunkOutline();
      await run.wait(5000);
      await run.view('Split');
      await run.wait(8000);
      run.app.setView('landChunk');
      await run.wait(8000);
    },
  },
  {
    number: 4,
    title: 'From terrain to biome',
    // The Main chunk bare of life; then algae, moss, grass, trees and shrubs, one at a time.
    setup: async (run) => {
      await openMain(run);
      run.app.setStage('biome');
      await run.until(() => !!document.querySelector('button[aria-label="Algae on or off"]'), 5000);
      for (const label of BIOME_LAYERS) {
        run.setSwitchNow(label, false);
        await run.wait(400); // each switch's change lands before the next, or a later one overwrites it
      }
    },
    play: async (run) => {
      await run.wait(1500);
      for (const label of BIOME_LAYERS) {
        await run.switchOn(label);
        await run.wait(label === 'Trees on or off' ? 9000 : 6000);
      }
    },
  },
  {
    number: 5,
    title: 'Species made of genes',
    // The Tree view: a species' shape genes moved, Vary, then one species through its ages.
    setup: async (run) => {
      await openFlora(run, 'tree');
      run.app.setStage('biome');
    },
    play: async (run) => {
      await run.wait(1500);
      await run.openSection('Trees');
      await run.openSection('Shape');
      await run.slide('Height', 0.85, 2500, 5);
      await run.wait(2500);
      await run.slide('Gnarl', 0.7, 2500, 5);
      await run.wait(2500);
      await run.slide('Limb angle', 0.75, 2500, 5);
      await run.wait(2500);
      for (let i = 0; i < 2; i++) {
        await run.pressNamed('Vary');
        await run.wait(RESULT_MS);
      }
      await run.slide('Age', 0, 1500, 4);
      await run.wait(1500);
      await run.slide('Age', 1, 9000, 20);
      await run.wait(2000);
    },
  },
  {
    number: 6,
    title: 'Growth and evolution over time',
    // The Main chunk at the Trees bar's start, then Play: forests sprout, grow, age and regrow over 20 s.
    setup: async (run) => {
      await openMain(run);
      run.app.setTimelineExpanded(true);
      await run.until(() => !!document.querySelector('.world-clock'), 5000);
      await run.typeYear(run.app.treesStart);
    },
    play: async (run) => {
      await run.wait(1500);
      await run.transport('Play');
      // A pause holds the clock too, and resumes it only if it paused it.
      let heldPlay = false;
      run.onPause = () => (heldPlay = run.transportNow('Pause'));
      run.onResume = () => heldPlay && run.transportNow('Play');
      run.mark('Playing the trees');
      // Play takes its own 20 s whatever the Speed: wait until the clock offers Play again.
      await run.wait(1000);
      await run.until(() => !run.clockOffers('Pause'), 40000);
      run.onPause = run.onResume = null;
      run.mark('The biome catching up');
      await run.wait(6000); // the biome catches up once Play ends
    },
  },
  {
    number: 7,
    title: 'Walking in it',
    // The Main chunk by day. Walk in (the walk button), hide the panels (H) and pick the spots by hand; Space
    // then brings dusk into night over 25 s.
    setup: async (run) => {
      await openMain(run);
      run.app.setLightIntensity(1);
    },
    play: async (run) => {
      run.mark('Night falling');
      await run.ease(run.app.setLightIntensity, run.app.lightIntensity, 0, 25000, 50);
    },
  },
  {
    number: 8,
    title: 'Back out',
    // Wherever act 7 ended: out of walk mode, back to the whole planet by day, then one new world.
    setup: (run) => {
      run.app.setStage('terrain');
      run.app.setTimelineExpanded(false);
    },
    play: async (run) => {
      await run.wait(1500);
      const walk = document.querySelector('button[aria-label="Walk mode"][aria-pressed="true"], button[aria-label="Walk mode"].gumball-btn--active');
      if (walk) {
        await run.pressNamed('Walk mode');
        await run.wait(3000);
      }
      await run.ease(run.app.setLightIntensity, run.app.lightIntensity, 1, 3000, 15);
      await run.view('Planet');
      await run.wait(6000);
      await run.press('Planet Terrain', 'Randomize');
      await run.wait(RESULT_MS);
      await run.press('Planet Terrain', 'Randomize colors');
      await run.wait(RESULT_MS);
    },
  },
];
