# Procedural World Building

`Last updated: 2026-12-02`

## 🌍 The project

*What this is, the idea behind it, and what inspired it.*

> 📌 **Concept:** A generator for alien planets and the life on them. You play creator: you set a planet's starting conditions, then watch what grows from them. Each planet works like an experiment, a way to discover worlds you wouldn't have imagined designing by hand.
> - **The planet:** terrain from layers of noise, each masked to its own region, then eroded; a sea and lakes colored by depth, with waves and tides; a climate; an atmosphere of haze and clouds.
> - **Life:** algae, moss, grass, shrubs and trees, placed where the planet's conditions allow. Every plant species is grown from its own set of genes, and its variants are mutations of them.
> - **Time:** on the World Clock, trees and shrubs live in generations that are born, grow, age, die and are replaced.
> - **Scale:** everything is procedural, from the whole planet down to a single plant at eye level, explored on foot in walk mode.
>
> **Research question:** How can experimenting with a planet's initial conditions lead people to imagine and create worlds they would not have thought of on their own?
>
> **Visual inspiration:** exploration games such as *No Man's Sky*, *Sable* and *Everything*, the invented worlds of books such as *Dune* and *Mission of Gravity*, and Karl Sims's *Panspermia*. The inspiration is aesthetic only; every source is in [`REFERENCES.md`](docs/REFERENCES.md).
>
> **Next:** species that evolve from era to era, then animals.

### 🤖 How it was made

*Built with Claude Code, an AI coding assistant, under a fixed process.*

- **Roles:** I set the concept, the design and every decision; Claude researched sources, proposed plans and wrote the code.
- **The cycle:** every feature went plan → my approval → code → my test → docs → commit. Nothing was built before I approved it.
- **Sourced, not invented:** every method had to come from a named paper, engine or tested code (all in [`REFERENCES.md`](docs/REFERENCES.md)). Guessed methods weren't allowed, and guessed numbers are flagged as tunable.
- **Tested by eye and by measurement:** I judged every look in the app; performance problems were measured before they were fixed (the debug layers came from this).
- **The docs are the record:** [`SPEC.md`](docs/SPEC.md) holds every decision and why, and [`ISSUES.md`](docs/ISSUES.md) every bug and its fix, so the project's history can be traced.

---

Cornell Tech, DESIGN 6197/4197. A procedural tool for building alien planets and growing life on them, running in the browser: React, TypeScript and three.js, with the terrain, water, sky and plants generated in GLSL shaders on the graphics card, and planets saved to Firebase. This README is written for anyone with zero context on the project, what it is, and where everything lives. Kept up to date as the project changes, not a dated log.

**To run it:** in `app/`, run `npm install`, then `npm run dev`, and open the address it prints (usually `http://localhost:5173`).

![Walk mode by a lake on Flora: evolved trees and shrubs, ground plants and glowing fireflies under a lilac sky.](docs/screenshots/2026-12-14-walk-lake-evolved-forest.png)
*Current state, 2026-12-14: walking through an evolved forest by a lake.*

![The whole app: section panels on both sides, the chunk in the middle, and the timeline below with the Trees bar running 5 million years in 5 key moments.](docs/screenshots/2026-12-14-app-timeline-5-million-years.png)
*The app with the timeline open: trees evolve over 5 million years, marked at 5 key moments.*

**The other docs, all in `docs/`, and when to open them:**
> 🗺️ **[`ROADMAP.md`](docs/ROADMAP.md)**, current build status, organized by stage/feature. Start here to see what's done and what's next.
>
> 📐 **[`SPEC.md`](docs/SPEC.md)**, what the system is: architecture and the decisions that define it.
>
> 🐛 **[`ISSUES.md`](docs/ISSUES.md)**, what is broken, what was broken and why.
>
> 🌿 **[`BIOME-PLAN.md`](docs/BIOME-PLAN.md)**, the plan for life on the planet: moss, grass, trees and how they evolve.
>
> 🎬 **[`DEMO-PLAN.md`](docs/DEMO-PLAN.md)**, the final demo, act by act.
>
> 🏞️ **[`RIVER-PLAN.md`](docs/RIVER-PLAN.md)**, the chunk rivers' build plan (paused).
>
> 🧵 **[`SKIRTS-BUG.md`](docs/SKIRTS-BUG.md)**, a solved case study: the hillside "drips", with the diagnostics to reuse if they return.
>
> 📅 **[`WEEKLY-PUSHES.md`](docs/WEEKLY-PUSHES.md)**, the syllabus's graded weekly report, chronological.
>
> 🧭 **[`CODE-INDEX.md`](docs/CODE-INDEX.md)**, where every part of the code lives, by file and function name.
>
> 📚 **[`REFERENCES.md`](docs/REFERENCES.md)**, every outside source the project relies on, grouped as conceptual, visual and computational.

---

## 🏛️ How it works

*Five layers, and every control travels down them in the same order.*

You move a control in the interface. `App.tsx` passes it to that feature's own hook, which holds the new value. The planet view then recomputes the terrain on the graphics card, and the views redraw. The yellow path traces one example, a noise slider, all the way to the 3D planet.

![Architecture: the interface, the wiring in App.tsx, one hook per feature, the planet view that owns the heavy work, and the views on screen.](docs/diagrams/architecture-2026-12-14.svg)

For every function and the chains between files, open [`CODE-INDEX.md`](docs/CODE-INDEX.md).

**Randomize with hidden drivers.** Randomize doesn't roll each slider on its own. It rolls a few hidden drivers (how stormy, how thick the air, how the clouds gather) and derives the related sliders from them, so a world comes out coherent: a stormy one is windy, cloudy and ragged at once.
Locked colors stay put and the other colors are built around them, so you can keep what you like and reroll the rest ([`SPEC.md`](docs/SPEC.md), `[S45]`).

---

## 📦 Repo structure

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

---

## 🧩 Code organization conventions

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

- **The gumball sits in `scene/`, not `ui/`.** It is an imperative class driven by the render loop rather than a React component, so it belongs with the Three.js code it is coupled to.
- **`map/` is not nested under `planet/`**, even though it paints the planet's surface. It produces a texture the 3D scene consumes, which makes it its own subsystem rather than part of the planet.
- **`firebase/` is named for the technology, `projectSettings/` for the feature.** One talks to the service; the other is what is built on it.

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

---

## 📚 References and inspiration

*Every outside source, with what was taken from it, lives in `REFERENCES.md`.*

That covers the noise implementations used directly in the code, the methods behind the planet's terrain, and the tools and papers that shaped the pipeline's structure. Kept in one file so a source is cited once rather than repeated across docs.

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
