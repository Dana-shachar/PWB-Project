<!-- nav:start -->
[🗺️ Roadmap →](docs/ROADMAP.md)

<details>
<summary>📂 <b>All docs</b></summary>

- **🏠 README**, start here: what the project is and how it works *(you are here)*
- [🗺️ Roadmap](docs/ROADMAP.md), where it stands and what comes next
- [📐 Spec](docs/SPEC.md), what the system is, and the decisions behind it
- [🐛 Issues](docs/ISSUES.md), bugs, open and fixed
- [🌿 Biome plan](docs/BIOME-PLAN.md), life on the planet and how it evolves
- [🎬 Demo plan](docs/DEMO-PLAN.md), the final demo, act by act
- [🏞️ River plan](docs/RIVER-PLAN.md), the chunk rivers (paused)
- [🧵 Skirts bug](docs/SKIRTS-BUG.md), a solved case study, kept for its diagnostics
- [📅 Weekly pushes](docs/WEEKLY-PUSHES.md), the graded weekly reports
- [📚 References](docs/REFERENCES.md), every outside source and what was taken from it
- [🧭 Code index](docs/CODE-INDEX.md), where every part of the code lives

</details>
<!-- nav:end -->

# Procedural World Building

`Last updated: 2026-12-14`

*A generator for alien planets and the life on them, built for Cornell Tech's DESIGN 6197/4197. It runs in the browser.*

![Walk mode by a lake on Flora: evolved trees and shrubs, ground plants and glowing fireflies under a lilac sky.](docs/screenshots/2026-12-14-walk-lake-evolved-forest.png)
*Walking through an evolved forest by a lake, 2026-12-14.*

---

## 🌍 The project

> 📌 **Concept:** you play creator. You set a planet's starting conditions, then watch what grows from them. Each planet is an experiment, a way to find worlds you wouldn't have thought to design by hand.

**The loop**
1. **Set the starting conditions:** terrain layers, climate and a color palette, or roll them at random.
2. **The systems run:** the land erodes, water settles, and life grows where the conditions allow, then evolves over time.
3. **Explore the result:** from the planet in orbit down to walking among its plants.

> [!NOTE]
> **Research question:** how can experimenting with a planet's initial conditions lead people to imagine and create worlds they would not have thought of on their own?

**What makes it procedural**
- Nothing is placed by hand: every hill, lake, plant and color comes from rules, noise and simulation.
- Plants are grown from genes, and their species adapt to where they live over millions of years.
- Randomize rolls a few hidden drivers (how stormy, how thick the air) and derives the sliders from them, so a rolled world is coherent. Locked choices stay put.

**What it generates, by scale**

| scale | what is generated |
|---|---|
| 🪐 Planet | terrain from masked noise layers, erosion, seas and lakes, climate, haze, clouds and moons |
| 🏔️ Region | a close-up chunk of the land, sharpening as you approach, with its own water and tides |
| 🌿 Ground | moss and algae competing for space, grass, rocks, trees and shrubs |
| 🌱 Plant | species grown from genes, seen one by one in the Tree view |
| ⏳ Time | a timeline: generations that are born, age and die, and evolution by adaptation |

---

## 🖼️ A look around

*One view of each system. Each one's story is in its weekly report.*

<table>
<tr><td width="50%"><img src="docs/screenshots/2026-11-01-cloud-world-from-orbit.png" alt="A water world from orbit, clouds along its tilted equator"><br><sub>A water world from orbit, clouds along its tilted equator</sub></td><td width="50%"><img src="docs/screenshots/2026-11-03-erosion-filter.png" alt="Erosion carving gullies and ridges across a continent"><br><sub>Erosion carving gullies and ridges across a continent</sub></td></tr>
<tr><td width="50%"><img src="docs/screenshots/2026-11-01-river-network.png" alt="Rivers and lakes found from the eroded land"><br><sub>Rivers and lakes found from the eroded land</sub></td><td width="50%"><img src="docs/screenshots/2026-10-26-chunk-water.png" alt="A close-up chunk: waves, sun glints, shore foam"><br><sub>A close-up chunk: waves, sun glints, shore foam</sub></td></tr>
<tr><td width="50%"><img src="docs/screenshots/2026-11-11-chunk-biome-evolution.png" alt="Moss and algae evolving on the ground"><br><sub>Moss and algae evolving on the ground</sub></td><td width="50%"><img src="docs/screenshots/2026-11-11-chunk-rocks.png" alt="Rocks placed by rule, in walk mode"><br><sub>Rocks placed by rule, in walk mode</sub></td></tr>
<tr><td width="50%"><img src="docs/screenshots/2026-11-17-tree-view-trees-and-shrubs.png" alt="The Tree view: a planet's species, grown from genes"><br><sub>The Tree view: a planet's species, grown from genes</sub></td><td width="50%"><img src="docs/screenshots/2026-12-14-app-timeline-5-million-years.png" alt="The timeline: trees evolving over 5 million years"><br><sub>The timeline: trees evolving over 5 million years</sub></td></tr>
</table>

---

## 🎨 Visual inspiration

*A taste of the references; all of them, and what was taken from each, are in [`REFERENCES.md`](docs/REFERENCES.md).*

The direction sits between No Man's Sky's bold alien palettes and Sable's soft, simple shapes. The concept leans on Ian Cheng's *Emissaries* (simulations that play themselves) and Karl Sims's *Panspermia* (evolved alien plants).

<table>
<tr><td width="33%"><img src="docs/references/nms-planet-collage.png" alt="<b>No Man's Sky</b>: one strong hue per planet"><br><sub><b>No Man's Sky</b>: one strong hue per planet</sub></td><td width="33%"><img src="docs/references/sable-violet-cliffs.png" alt="<b>Sable</b>: haze stacks the land in soft layers"><br><sub><b>Sable</b>: haze stacks the land in soft layers</sub></td><td width="33%"><img src="docs/references/gris-red-desert.png" alt="<b>Gris</b>: one hue in many values"><br><sub><b>Gris</b>: one hue in many values</sub></td></tr>
<tr><td width="33%"><img src="docs/references/monument-valley-violet-shadows.png" alt="<b>Monument Valley</b>: unexpected shadow colors, here set by rule"><br><sub><b>Monument Valley</b>: unexpected shadow colors, here set by rule</sub></td><td width="33%"><img src="docs/references/nms-glowing-alien-flora.png" alt="<b>No Man's Sky</b>: alien plant forms, never Earth species"><br><sub><b>No Man's Sky</b>: alien plant forms, never Earth species</sub></td><td width="33%"><img src="docs/references/everything-objects.png" alt="<b>Everything</b>: one world, seen at every scale"><br><sub><b>Everything</b>: one world, seen at every scale</sub></td></tr>
</table>

---

## 🏛️ How it works

*What the system does, then how the code carries it out.*

![What it does: starting conditions, terrain, water and air, life, time, then exploring, each stage feeding the next.](docs/diagrams/overview-2026-12-14.svg)

Every control takes the same route through the code: the interface, `App.tsx`, the feature's own hook, the planet view on the graphics card, then the screen. The yellow line follows a noise slider all the way to the 3D planet.

<p><img src="docs/diagrams/architecture-2026-12-14-part1.svg" alt="Layers 1 and 2: the interface and the wiring in App.tsx." width="100%"><br><img src="docs/diagrams/architecture-2026-12-14-part2.svg" alt="Layer 3: one hook per feature, and cloud storage." width="100%"><br><img src="docs/diagrams/architecture-2026-12-14-part3.svg" alt="Layers 4 and 5: the planet view and what is on screen." width="100%"></p>

*[The whole diagram in one piece](docs/diagrams/architecture-2026-12-14.svg). Every function is in [`CODE-INDEX.md`](docs/CODE-INDEX.md).*

---

## 🤖 How it was made

*Built with Claude Code*

- **Roles:** 
	- set the concept, the design and every decision; 
	- Claude researched sources, proposed plans and wrote the code.
- **The cycle:** 
	- every feature went plan → my approval → code → my test → docs → commit. Nothing was built before I approved it.
- **Sourced, not invented:** 
	- every method had to come from a named paper, engine or tested code (all in [`REFERENCES.md`](docs/REFERENCES.md)). Guessed methods weren't allowed, and guessed numbers are flagged as tunable.
- **Tested by eye and by measurement:** 
	- I judged every look in the app; performance problems were measured before they were fixed (the debug layers came from this).
- **The docs are the record:** 
	- [`SPEC.md`](docs/SPEC.md) holds every decision and why, and [`ISSUES.md`](docs/ISSUES.md) every bug and its fix, so the project's history can be traced.

---

## 🧭 Find your way

*Where to go for what. Every doc also opens with links to the others.*

| I want to… | open |
|---|---|
| run the app | in `app/`: `npm install`, then `npm run dev`, then open the address it prints |
| see what's done and what's next | [`ROADMAP.md`](docs/ROADMAP.md) |
| understand a decision and why it was made | [`SPEC.md`](docs/SPEC.md) |
| look up a bug, open or fixed | [`ISSUES.md`](docs/ISSUES.md) |
| follow the plan for life on the planet | [`BIOME-PLAN.md`](docs/BIOME-PLAN.md) |
| see the final demo's story | [`DEMO-PLAN.md`](docs/DEMO-PLAN.md) |
| read the weekly reports | [`WEEKLY-PUSHES.md`](docs/WEEKLY-PUSHES.md) |
| find a source | [`REFERENCES.md`](docs/REFERENCES.md) |
| find where something lives in the code | [`CODE-INDEX.md`](docs/CODE-INDEX.md) |
| the paused river plan, or a solved bug's diagnostics | [`RIVER-PLAN.md`](docs/RIVER-PLAN.md), [`SKIRTS-BUG.md`](docs/SKIRTS-BUG.md) |

The stack: React, TypeScript and three.js, with the terrain, water, sky and plants drawn by GLSL shaders on the graphics card, and planets saved to Firebase. The repo doubles as an Obsidian vault.

<details>
<summary>📦 <b>Repo structure</b></summary>

*The README sits at the root; every other doc lives in `docs/`. The whole repo doubles as an Obsidian vault.*

```
.
├── README.md                 this file
├── docs/                     ROADMAP, SPEC, ISSUES, plans, CODE-INDEX, REFERENCES, WEEKLY-PUSHES
│   ├── screenshots/          shots linked from the docs, named by date
│   └── diagrams/             the architecture diagram
├── .obsidian/                vault config; any .md in the repo is part of the vault
├── firebase.json, .firebaserc, firestore.rules   Firebase config and security rules
└── app/                      the Vite, React, TypeScript and Three.js project
    ├── public/               icons (the licensed fonts are not included)
    └── src/
        ├── App.tsx           composition root: wires each feature's hook into the layout
        ├── design.css        design tokens and every component's styles
        ├── map/              layer model, the GPU heightmap bake, the 2D map and brush
        ├── biome/            the life grid: moss and algae competing per cell
        ├── vegetation/       trees, shrubs and grass on the chunk; tree evolution in a worker
        ├── trees/            species and the Tree view
        ├── props/            rocks
        ├── clock/            the timeline and its tracks
        ├── atmosphere/       the sky and clouds
        ├── demo/             the demo page that plays the acts
        ├── planet/           planet patches, their lifecycle, and planet settings
        ├── scene/            planet view, shared renderer, camera, grid, gumball, lighting
        ├── voxel/            close-up chunk: meshing in a background worker, its own view
        ├── erosion/          GPU erosion solver and the scrub timeline
        ├── rivers/           the planet's water: pit fill, stream power, lakes by climate, the river network
        ├── ui/               panels, design-system components, icons
        ├── shaders/          GLSL, loaded as text
        ├── firebase/         client, anonymous sign-in, reads and writes
        └── projectSettings/  saving, loading and naming projects
```

</details>

<details>
<summary>🧩 <b>Code organization conventions</b></summary>

*How the app is split up, and the rules in force.*

Patterns come from Dana's own `active-geometry-project`, not the class repo's Entity/World OOP pattern, which was tried and abandoned early.

### 🗂️ File by feature, not by component

*One file per feature or concern. Not one per UI component, and not large multi-purpose files either.*

Related small pieces are grouped by the feature they serve, so one file can hold several related panel-building functions rather than each getting its own. This overrides the class's usual one-component-per-file convention.

| folder under `app/src/` | holds |
|---|---|
| `ui/` | React-rendered panels and the shared component set |
| `scene/` | the Three.js scene, camera, renderer, grid, and the gumball |
| `planet/` | the planet's geometry and shader, terrain patches and their lifecycle |
| `map/` | the heightmap pipeline, the shared noise ranges table, and its 2D preview, including the brush |
| `voxel/` | the land chunk: its two render styles and its own viewport |
| `erosion/` | the grid-based erosion solver, its state hook and the scrub timeline |
| `rivers/` | the planet's water from erosion: the drainage hook, its GPU pass and worker, lakes and the river network |
| `shaders/` | GLSL, loaded as text |
| `firebase/` | the client, anonymous auth, and reads and writes |
| `projectSettings/` | saving, loading and naming projects, built on `firebase/` |

Three placements are worth knowing, because they look wrong otherwise:

- **The gumball sits in `scene/`, not `ui/`.** 
	- It is an imperative class driven by the render loop rather than a React component, so it belongs with the Three.js code it is coupled to.
- **`map/` is not nested under `planet/`** 
	- even though it paints the planet's surface. It produces a texture the 3D scene consumes, which makes it its own subsystem rather than part of the planet.
- **`firebase/` is named for the technology, `projectSettings/` for the feature.** 
	- One talks to the service; the other is what is built on it.

### 🧵 `App.tsx` is a composition root

*It calls each feature's hook and wires the results into JSX. Nothing else.*

It never holds a feature's own state or handlers. When a feature gains state, it gets its own hook in its own folder at that moment, rather than accumulating in `App.tsx` and being split out later. See `[B11]` in `ISSUES.md` for the time that went wrong.

### 🎨 One CSS file

*`app/src/design.css` is the single source of truth, imported once.*

Tokens, layout and every component's rules live there. No per-component stylesheets. It expects licensed Helvetica files in `app/public/fonts/`, which are not in this repo for licensing reasons; without them the interface falls back to a system sans-serif.

### 🧮 Shaders

*Hand-written GLSL on real geometry, loaded as plain text.*

Shader source loads through Vite's `?raw` import rather than adding a GLSL plugin. Files with no `main()` are shared modules, concatenated ahead of whichever shader needs them, which is how the layer stack is reused.

### 📐 TypeScript

*`.tsx` everywhere, even without JSX, so nothing needs renaming later.*

> ❓ **Open:** the pure-logic files in `scene/` that will structurally never contain JSX are still `.ts`. Either rename them for consistency or keep the distinction deliberate.

### 🏷️ Placeholder values

*Anything arbitrary is flagged `// TODO(DS)` so it can be found later.*

Colors, lighting and distances with no design rationale yet are greppable and tracked for the tokenization pass in Stage 14.

</details>

---

## 🙏 Credits

*Outside code and assets used in the app. Every method and paper behind the systems is in [`REFERENCES.md`](docs/REFERENCES.md).*

**Libraries**
- three.js (MIT), React (MIT), Firebase (Apache 2.0), Vite (MIT).
- EZ-Tree, Dan Greenheck (MIT): the trunks and limbs of every tree and shrub, driven by the species' genes.

**Code adapted into the shaders**
- 3D Perlin and simplex noise, Stefan Gustavson and Ian McEwan of Ashima Arts (MIT).
- Fast and Gorgeous Erosion Filter, Rune Skovbo Johansen, in its 3D port by Estqes (Mozilla Public License 2.0).
- "Seascape", Alexander Alekseev (TDM), 2014 (CC BY-NC-SA 3.0): the water's waves and color.
- Quick_Grass, SimonDev (MIT): the grass blades and their wind.
- The sky dome gradient, from three.js's `webgl_lights_hemisphere` example (MIT).

**Assets**
- `waternormals.jpg`, from the three.js examples (assumed MIT, as part of the three.js repo): the small ripples on the water.
- Helvetica for the interface, licensed and not included in the repo.
