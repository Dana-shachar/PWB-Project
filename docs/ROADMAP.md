<!-- nav:start -->
[← 🏠 README](../README.md) · [🏠 README](../README.md) · [📐 Spec →](SPEC.md)

<details>
<summary>📂 <b>All docs</b></summary>

- [🏠 README](../README.md), start here: what the project is and how it works
- **🗺️ Roadmap**, where it stands and what comes next *(you are here)*
- [📐 Spec](SPEC.md), what the system is, and the decisions behind it
- [🐛 Issues](ISSUES.md), bugs, open and fixed
- [🌿 Biome plan](BIOME-PLAN.md), life on the planet and how it evolves
- [🎬 Demo plan](DEMO-PLAN.md), the final demo, act by act
- [🏞️ River plan](RIVER-PLAN.md), the chunk rivers (paused)
- [🧵 Skirts bug](SKIRTS-BUG.md), a solved case study, kept for its diagnostics
- [📅 Weekly pushes](WEEKLY-PUSHES.md), the graded weekly reports
- [📚 References](REFERENCES.md), every outside source and what was taken from it
- [🧭 Code index](CODE-INDEX.md), where every part of the code lives

</details>
<!-- nav:end -->

# Roadmap

`Last updated: 2026-12-14`

*Where the project stands and what gets built next, by stage and feature.*

> [!NOTE]
> Current status only. Decisions: `SPEC.md`. Bugs: `ISSUES.md`. Sources: `REFERENCES.md`. Weekly reports: `WEEKLY-PUSHES.md`.

> [!IMPORTANT]
> **Start from here (2026-12-14)**
> *Read `.claude/CLAUDE.md`, then this block, then `docs/CODE-INDEX.md`. Open every plan with a "Read first:" line.*
>
> **State**
> - ✅ Trees and shrubs evolve by adaptation over 5 million years, shown at 5 key moments (`[S104]`).
> - 🟡 Stronger shape changes built, not yet judged by Dana.
> - 🟡 Play slowdown `[B255]` fixed, not remeasured.
>
> **Loose ends**
> - 🔴 `[B254]` two trunks fading at one spot.
> - 🔴 `[B257]` dark stripes in walk mode; a diagnosis is proposed.
> - ❓ Biome Years is 4,966 on the Flora template: back to 200, or Dana's pick.
> - ❓ The Ends at year box clips long numbers; widening it changes every design-system slider.

---

## 🧭 Direction

*What the final shows, and the references that steer it.*

**Vertical slice** (Dana, 2026-11-08, revised 11-14)
- The final is a recorded video of the demo: each feature only needs to work along one camera path.
- One deep planet (Flora) plus two rerolled from the same systems, not three hand-built planets.
- Living chunk first: moss, grass, trees and shrubs that evolve on the timeline.
- ❌ Cut: desert canyons, sandstorms, a water world. Rivers paused on `rivers-fork` (`RIVER-PLAN.md`).

**References**
- Ian Cheng, *Emissaries*; Karl Sims, *Panspermia*.
- Look: No Man's Sky's one hue per planet, Gris and Sable's layered landscapes, Monument Valley's rule-set shading (`[S42]`, images in `docs/references/`).

**Settled, don't re-argue**
- Time on the clock is always in years.
- Evolution is adaptation: the best adapted win, nothing pulls back to the design.
- Before building a system, check the spec for a sibling doing the same job (moss's `[S87]`).
- Gully Size caps at 1.5. Erosion starts off on load. The outline stays off until a square is drawn.

---

## ➡️ Next in order

*One step at a time; a later step waits for the one before (Dana, 2026-12-14).*

1. 🟡 **Dana judges the stronger tree shapes.**
2. ⚪ **Keep rule for evolved forms** (`[B256]`): keep the current key moment and the previous one's stand-ins, drop the 30 cap; prove with two Play runs.
3. ⚪ **Zoom out while dragging** a bar's end past the timeline's edge (`[B258]`).
4. ⚪ **Lineage view** in the Tree view (`BIOME-PLAN.md` stage 6, step 5).
5. ⚪ **The Tree view follows the timeline's year,** showing each species' form at that key moment.
6. ⚪ **A hint toast:** changing a setting that plays out over time says "open the timeline and press Play", once per session.
7. ⚪ **Grass follows the year:** it thins under standing trees (Cordonnier 2017, `[B250]`).
8. ⚪ **Variety:** two more planets rerolled from Flora's systems.
9. ⚪ **Only if time:** agents on the grid; a volcanic region.

**After that**
- ⚪ Drag the Trees bar's start on the dock.
- ⚪ Lag: pixel ratio cap (`[B249]`), unused ground shader features compiled out, no read-backs while walking (`[B220]`).
- ⚠️ A dying plant casts its full shadow until it is gone.

**Later, by feature**
- ⏸️ Moss: the layered moss skirt where ground meets rock (CryEngine's Ryse moss).
- ⏸️ Timeline: stored eras for instant scrubbing; a "Running a simulation" popup.
- 🟡 Grass (`[S100]`): `[B232]`; a reach past 50 m if wanted.
- ⚪ Trees: detail by distance, sun shadows. ⏸️ Flowers, in the same species engine.
- ⚪ Biome: bare ground (the land ramp as soil and rock, green only where life grows); a genome per planet with a reroll and locks.
- ⚪ Color: a second, darker toon shade if depth is missing; the grade per view; a per-planet grade.
- ⚪ Shadows toward Monument Valley: lifted and tinted by the sky.
- 🟡 Rocks: 🔴 scattering `[B189]`, 🔴 shadow flicker `[B191]`; formations (mesas, spires) later.
- ⚪ Lava planet, then Ice planet.

---

## ❓ Open decisions

*Dana's to decide; ask, don't assume.*

- ❓ Keep `voxel/chunkLodRanges.ts` (unused) for `[B166]`, or delete it.
- ❓ Keep the chunk water's unrequested breaching (`selectiveBreach`).
- ❓ A real moon orbiting the planet (plan given).
- ❓ Endless-looking chunk: fade the edges into haze, or real terrain to the horizon.
- ❓ Swirl as Musgrave's Coriolis twist (researched).
- ❓ Memory savings (agreed in principle): free the map's JS copy, a half-float map, reuse worker arrays.
- ❓ Moisture need renamed: Wetness for moss, Shore distance for algae (recommended).
- ❓ Evolution sliders per life type (recommended) or shared.
- ❓ A Lifespan gene per species; Forest cover and Clearings sliders.
- ❓ Lava and Ice planets left out of the demo (recommended).
- ❓ The demo's acts: Claude picks the close-ups, acts 6 and 7 as one walk (both recommended).
- ❓ Ambient occlusion on the fill light: live or baked (baked recommended).

---

## ⏸️ Deferred and open bugs

*Details live in `ISSUES.md`; this is the list to pick from.*

- ⏸️ Walk mode, not seen since `[B171]`: `[B156]`, `[B164]`, `[B165]`, `[B166]`, `[B168]`, `[B170]`.
- ⏸️ Deferred by Dana: `[B121]` gully walls, `[B124]` freeze, `[B110]` water corners, `[B82]` cast shadow toggle in Chunk view.
- 🔴 Open: `[B172]`, `[B122]`, `[B54]`, `[B55]`, `[B57]`, `[B58]`, `[B59]`, `[B60]`, `[B64]`, `[B67]`, `[B68]`, `[B81]`, `[B176]`, `[B177]`.
- ⏸️ Biome evolution fully on the GPU (Jarzynski and Olano 2020), once runs get long.
- ⏸️ Cache grown life by a fingerprint of its inputs, so reopening skips the regrowth.
- ⏸️ Erosion units, liquids eroding differently, storms and rain, cataclysms, planet-type profiles.

---

## 📌 Small todos

*Small, agreed, not urgent.*

- 📌 Light follows camera should default to off (`[B186]`).
- 📌 Chunk depth and resolution aren't saved with the planet.
- 📌 The spaced section gap is on the Biome panel only; offered for Atmosphere and Erosion, no answer yet.
- 📌 Unused code: `chunkDepth`, `changeDepth`, `uWaterDeepest`, `chunkBaseDepth`'s unused parameter.
- 📌 A brighter fill light (⚠️ can push shadows toward a saturated sky color).
- 📌 Moon look: stronger glow, less halo (plan waiting); the Texture slider's hover text is outdated.
- 📌 The Slider has no visible keyboard focus state; water reads too clear in shallows.
- 📌 Firebase key: restrict it in Google Cloud Console; set the `VITE_FIREBASE_*` values on any deploy host.
- 📌 Before submitting: the `ui-design` skill copied into the repo; every doc opens with links to the others.
- 💡 Not planned: a warm bounce light; shader errors on screen; `checkShaders` in the build.

---

## 🧪 How to test

*Running the app and reaching its objects from Chrome.*

**Where**
- On a template in the app (it saves nothing until Save), never on Dana's saved planet.
- The Main chunk, from the saved chunks menu; walk mode; minimap jumps (the density debug view shows forests).
- Type years in the dock's year box.

**Commands**
- Run from `app/` with `npx vite` (localhost:5173). After a new three.js import, `npx vite --force`.
- After a `.glsl` edit: `node scripts/checkShaders.mjs`. Type check: `npx tsc --noEmit -p tsconfig.app.json`.
- Hard reload after shader or worker edits.

**From the browser**
- Walk the React tree from `#root` for `memoizedProps.sharedRenderer.renderer`, the `HeightmapPipeline` (has `ensureChunkBase`) and the chunk's gumball target (has `toggleWalkMode`).
- For a bug Dana sees but you can't reproduce, install a per-frame recorder in your tab and let her reproduce it there. Keep GPU reads rare.
- Avoid the Chrome tool's `scroll`; dispatch `WheelEvent`s instead. Chrome pauses drawing between tool calls, so a long frame gap there isn't a stall.

**Measured already**
- A slider change takes about 1 s; a selection about 720 ms.
- ⚠️ The planet's clouds sample noise up to 18 times a pixel; lower Detail if it lags.

---

**Overall** ▓▓▓▓▓▓░░░░ 62%

Stages run in build order, and earlier ones finish before later ones start. Features are numbered under their stage, so 07.3 is the third feature of Stage 07. Each carries a bar; a stage's number averages its features. Every feature has the same three fields: **✅ Done**, **📋 To do**, **🐛 Issues to fix**.

Signs, each meaning one thing: ✅ done · 🟡 in progress · ⚪ not started · ⏸️ deferred · ❓ Dana's to decide · 💡 unconfirmed · ⚠️ risk · 🔴 open bug · 📌 small todo · 📚 from research · 🧭 a decision · 🖼️ image needed.

---

## Stage 01 · Foundation & Scene Setup
▓▓▓▓▓▓▓▓▓▓ 100%

*The scaffold, the 3D scene, and the control panel everything else hangs off.*

#### 01.1 · Project scaffold · 100%

*The project the rest of the app is built in.*

> **✅ Done**
> - Vite, React, TypeScript and Three.js, following `active-geometry-project`'s conventions rather than the class repo's OOP pattern (2026-09-09).
> - `App.tsx` is a composition root only. Each feature owns its state in its own hook (2026-09-22).

#### 01.2 · 3D scene, camera, controls, grid · 100%

*The 3D scene, its camera and controls, and the reference grid.*

> **✅ Done**
> - Scene, camera, orbit controls, and a shader-based infinite grid with spacing and visibility controls (2026-09-09 to 09-16).

#### 01.3 · Gumball navigation widget · 100%

*The on-screen widget for orienting and zooming the view.*

> **✅ Done**
> - Orientation widget with axis indicator, zoom, view presets and reset, scoped to the viewport (2026-09-09 to 09-14).

#### 01.4 · Control panel UI system · 95%

*The panel system every control sits in, and the stage menu.*

> **✅ Done**
> - Component set: `Slider`, `ColorPicker`, `Toggle`, `Select`. Sections are accordions throughout (2026-09-09 to 09-30).
>
> **🧭 Left panel is the pipeline-stage menu** · 2026-10-07
> - General settings pinned at the top, then six stage rows: Terrain, Erosion, Climate, Biome, Population, Events.
> - Clicking a row's label selects that stage and drives the right panel. Clicking its chevron expands that row's own quick settings, currently an Enabled toggle. Any combination can be enabled at once.
> - The master-detail pattern, and the structural answer to the procedural-system feedback. See that section at the end of this file.
>
> **📋 To do**
> - **Timeline control**, pinned rather than inside a stage. Plays whichever stages are enabled. Needs real simulation content first, so it lands with Erosion.
> - **Gating**, disabling a stage until its input exists. Deferred.

---

## Stage 02 · Planet Base
▓▓▓▓▓▓▓▓▓░ 90%

*The planet itself: its geometry, its scale, and how its surface is divided.*

#### 02.1 · Sphere geometry & radius control · 100%

*The base sphere and the control for its size.*

> **✅ Done**
> - Geometry rebuilds on radius change alone, stays centered at the origin, range 1,000 to 100,000 km (2026-09-14 to 09-16).

#### 02.2 · Base color, ambient light, display mode · 80%

*The planet's flat color, the ambient light and the display mode.*

> **✅ Done**
> - Base color, ambient and light direction controls, and a Shaded/Wireframe/Voxel display mode (2026-09-09).
>
> **📋 To do**
> - **❓ Color-picker theming.** Still native browser chrome. Keep native, use `react-colorful`, or hand-build.

#### 02.3 · Cube sphere · 70%

*The sphere built from six flat grids, one per cube face.*

🧭 The planet is six flat grids pushed onto a sphere rather than a longitude/latitude grid, because a lat/long grid converges at two fixed points and cannot be subdivided locally. Groundwork for detail that follows the camera. Reasoning and rejected alternatives in `ISSUES.md`.

> **✅ Done**
> - Cube-sphere geometry replaces `SphereGeometry` (2026-10-13).
> - **Fixed: black slit across the surface.** Lighting rebuilt its surface direction from map coordinates, which jump at the wrap line.
> - **Fixed: terrain tearing at the poles.** The map's wrap line crosses both pole faces, so triangles sat astride it and read from both ends of the map.
>
> **📋 To do**
> - **Planet renders as patches.** Subdividing near the camera, each patch displacing from its own heightmap. This is what removes the planet's detail ceiling. Deferred as not currently blocking.
>
> **🐛 Issues to fix**
> - **Soft blur and rough ridging at both poles.** 🔴 open, 2026-10-13. The rectangular map's own distortion rather than a mesh fault. Goes when the planet reads patches.

---

## Stage 03 · Terrain: Noise Generation
▓▓▓▓▓▓▓▓▓▓ 100%

*Generating terrain: noise types, the layer stack, and composable modifiers.*

#### 03.1 · Base noise types · 100%

*The base noise generators the terrain starts from.*

> **✅ Done**
> - Random, Perlin, Simplex and Voronoi, plus None.

#### 03.2 · Multi-layer stack & blend modes · 100%

*Stacking noise layers and blending them.*

> **✅ Done**
> - Photoshop-style stack up to 16 layers: add, delete, drag to reorder, rename, per-layer visibility (2026-09-16 to 09-30).
> - Seven blend modes, verified against Gaea's Combine node docs (2026-09-16).
> - Multi-select with batch edit. Editing a control applies to every selected layer (2026-09-23).

#### 03.3 · Modifier architecture · 100%

*Optional modifiers that layer onto any generator.*

> **✅ Done**
> - **🧭 Modifiers are toggles, not types.**
> - **🧭 Per-layer Height is its own channel**, separate from Opacity and Blend Mode.
> - Modifiers UI is one section of contained tabs, so enabling several does not produce a wall of controls (2026-09-30).

---

## Stage 04 · Terrain: Paint Authoring
▓▓▓▓▓▓▓▓▓░ 90%

*Authoring terrain by hand: the 2D canvas, the brush, and how strokes persist.*

#### 04.1 · 2D heightmap canvas · 95%

*The flat 2D map terrain is painted on.*

> **✅ Done**
> - Flat preview canvas that captures paint input, collapsible, and fills the panel width at the texture's real 2:1 proportions (2026-09-14 to 09-30).
> - Expand replaces the 3D viewport's content rather than overlaying the whole window (2026-09-24).
>
> **📋 To do**
> - **Richer brush toolset in expanded mode**: strength, size beyond radius, shape.
>
> **🐛 Issues to fix**
> - **Expand shows a black preview.** 🔴 open, 2026-10-13. Not yet diagnosed.

#### 04.2 · Brush system · 90%

*The brush used to paint on that map.*

> **✅ Done**
> - Absolute brush with a strength slider, Photoshop-style hardness feather, correct radius scaling, whole-stroke polyline rendering, and correct wrapping across the seam (2026-09-16 to 09-22).
>
> **🐛 Issues to fix**
> - **Terrain still jagged, feather subtle.** 🟡 open, tabled by Dana until after erosion. Likely the sphere's mesh resolution. See `ISSUES.md`, 2026-09-22.

#### 04.3 · Paint persistence pipeline · 95%

*Saving and replaying paint so it survives a reload.*

> **✅ Done**
> - Per-layer ping-pong paint textures with Porter-Duff compositing, pole-snapped sampling, and full stroke history saved and replayed to reconstruct exactly (2026-09-16 to 09-22).
>
> **📋 To do**
> - **Live-test stroke save and load.** Built and passing checks, not yet confirmed by reloading.

---

## Stage 05 · Terrain: Displacement & Lighting
▓▓▓▓▓▓▓▓▓▓ 95%

*Turning the heightmap into visible relief, and lighting it.*

#### 05.1 · GPU heightmap → displacement pipeline · 100%

*Turning the heightmap into real surface displacement on the GPU.*

> **✅ Done**
> - Noise renders to a texture that the planet's vertex shader samples for displacement, with CPU readback available on demand (2026-09-14).
> - **🧭 Shape and elevation are separate channels.** Shape drives the 2D canvas and painting; elevation is a purely additive per-layer sum that drives real height.
> - **🧭 Height is a percentage of its context**

#### 05.2 · Surface normal / lighting · 90%

*How the surface is lit and shaded.*

> **✅ Done**
> - Analytic tangent basis, so the normal is smooth and independent of mesh resolution, perturbed by the heightmap's own gradient for fine detail (2026-09-16).
>
> **📋 To do**
> - **💡 Flat/faceted display option**, alongside Shaded and Wireframe. Wanted as a style choice, not built.

---

## Stage 06 · Project Persistence
▓▓▓▓▓▓▓▓▓▓ 95%

*Keeping a project between sessions, and undoing within one.*

🧭 Firebase (Auth and Firestore) rather than browser-only storage, anonymous now with real sign-in later. Painting is saved as a chronological stroke log rather than a baked image, which is what makes it retraceable and makes undo fall out almost free. Full reasoning in `ISSUES.md`.

#### 06.1 · Firebase setup & anonymous identity · 100%

*Connecting to Firebase and identifying each visitor without a login.*

> **✅ Done**
> - Project, SDK wiring and anonymous sign-in, verified against the Firebase console (2026-09-22).

#### 06.2 · Save/load, multi-project · 95%

*Saving and loading several named projects.*

> **✅ Done**
> - Named planets as a subcollection per user, with security rules, so several versions can be saved and switched between (2026-09-22).
> - Project Settings panel: inline-editable name, a list of saved planets to load or delete, new project, and a manual save (2026-09-23).
> - Projects are always named, never in an unnamed state.
> - Auto-save stays a debounce rather than a fixed timer, since a timer either saves needlessly or loses minutes of work right before a tick.
>
> **📋 To do**
> - **Live-test the multi-project flow** end to end.

#### 06.3 · Save/load, paint stroke logs · 90%

*Saving paint as a log of strokes.*

> **✅ Done**
> - Strokes recorded and replayed through the same path live painting uses, rather than a separate load-time renderer (2026-09-22).
> - **Fixed: replayed strokes didn't show until clicked.** A real ordering bug, fixed by reordering rather than adding a refresh signal. See `ISSUES.md`.
>
> **📋 To do**
> - **Live-test**: paint, reload, confirm it reconstructs identically.

#### 06.4 · Undo/Redo · 100%

*Stepping back and forward through paint strokes and settings changes.*

> **✅ Done**
> - Cmd+Z and Cmd+Shift+Z plus Edit-panel buttons, rebuilding from the stroke log. Covers paint strokes only (2026-09-22 to 09-23).
> - One timeline for settings and paint strokes in the order made; a settings change is recorded once a drag settles (2026-11-08).

---

## Stage 07 · Land Chunk
▓▓▓▓▓▓▓▓░░ 80%

*A detail view into one piece of the planet, flattened, beside the globe.*

A detail view into one piece of the planet, shown beside the globe, with a blocky or smooth render style. Syllabus-required, sequenced before Erosion at Dana's call.

#### 07.1 · Terrain patches · 95%

*Terrain split into patches, the unit both views are built from.*

🧭 The chunk is a terrain patch drawn flat: the same unit the planet is made of, not a separate pipeline sampling a shared map.

> **✅ Done**
> - The chunk reads its own patch, so its Resolution reaches real detail instead of enlarging a small window of a shared map (2026-10-13).
> - **🧭 Resolution and footprint are separate.** Resolution is how finely a patch's ground is measured; depth is which ground it covers (2026-10-13).
> - **Picking.** Double-clicking the planet chooses which piece the chunk shows, replacing a hardcoded spot (2026-10-13).
> - **The planet itself now renders as patches too**
>
> **📋 To do**
> - **❓ Footprint control.** How much ground the chunk covers has no control in the panel yet. Naming and placement are Dana's call. Not the same as the gumball's zoom, which moves the camera.
> - **A patches-aware Wireframe overlay**, deferred, see `[B28]`. Cross-face seam balancing is built, awaiting Dana's test.
> - **`USE_PLANET_PATCHES` is back on** (2026-10-19), the near-black-render/freeze regression didn't reproduce once actually tested; see `[B28]`'s own notes.
> - **The patch seams** (`[B28]`): both causes fixed. A half-texel edge misalignment, and different vertex counts across an LOD boundary, the latter built in testable stages (Stage 1, the top edge alone, 2026-10-20; Stages 2+3, all four edges plus the corner case, 2026-10-20/21), verified watertight by an automated topology check across representative stitch-flag combinations.

#### 07.2 · Voxel meshing pipeline · 90%

*Turning terrain into blocky cube geometry for the land chunk.*

> **✅ Done**
> - **🧭 Cube/culled-face meshing, not Marching Cubes**, since the goal is a blocky look and Marching Cubes produces the opposite.
> - **🧭 Meshed on the CPU in a Worker**, so the main thread stays responsive. GPU compute deferred, as it would mean migrating the whole app's renderer.
> - **🧭 Column-based rather than a 3D grid.**
>
> **📋 To do**
> - **Editing**, digging and adding voxels live, remeshing only the changed region.
> - **⏸️ Greedy meshing**, deferred until performance calls for it.

#### 07.3 · Smooth render style · 100%

*Drawing the land chunk as a smooth surface.*

> **✅ Done**
> - **🧭 Voxel is a display style, not the chunk's only way to render**, so Shaded and Wireframe give a smooth continuously-displaced surface (2026-09-23).
> - Extruded into a solid slab rather than a floating sheet, with a base below zero so the surface does not z-fight against it (2026-09-23, 2026-10-13).

#### 07.4 · Viewport & lighting · 90%

*The planet and chunk views, the lighting, and the color ramp.*

> **✅ Done**
> - Side-by-side panes with a draggable split and a Planet/Chunk/Split control. Both stay mounted, so switching never rebuilds either scene (2026-09-23).
> - Radius and Size are one contextual slider that rebinds to whichever pane is in view (2026-09-24).
> - **🧭 The chunk shades through the planet's lighting model**
> - **Gradient color-ramp picker** (2026-10-20)
> - **Delete UX fixed the same day**: the delete button alone wasn't enough.
> - **Pin-style handles, 2026-10-21**
> - **Reorganized again, same day**
> - **Scene section grouped** (2026-10-28): Light, Shadows, Shine, Grid and View, each under a bold title and a hairline divider.
> - **Walk mode, 2026-10-28**
> - **A column list of every color, plus pin-style indicators** (2026-10-21)
>
> **📋 To do**
> - **🧭 Build order, approved 2026-10-21.** Each step is tested by Dana before the next starts. Every new feature gets its controls in design-system components, and the noise menu gets new nested sections: Mask inside each layer next to Modifiers, Plateau at the Terrain level.
>   1. 🟡 **Finish the planet patches**: cross-face balancing, and screen-space-error detail with a Resolution bias and a triangle budget (`[B38]`, `[B39]`, `[S32]`). Built, awaiting Dana's on-screen test.
>   2. 🟡 **Layer masks** (in progress): grayscale mask with Source, Invert, Coverage %, Softness and a Shuffle button (built, untested), one mechanism for calm zones and merged terrain types (`[S31]`).
>   3. 🟡 **Bounded heights:** half built 2026-10-30: Randomize sets Height from frequency, a broad base plus masked layers (`[S35]`).
>   4. ⚪ **Plateau shaping**, modeled on Gaea's Clamp: Max level, Operation (Clamp or Clip) and Falloff, as a final step in its own Terrain-level section. Flat areas sit at a steady height so water later makes continents.
>   5. ⚪ **Real height scale:** Height as a percent of radius plus a separate Exaggeration dial, ramp meters use true relief.
>   6. ✅ **Undo/redo for settings** (built 2026-11-08, see 06.4), so every control is wired (`[S30]`). It tracks settings and the paint stroke log only, never baked heights or results, the way erosion data is handled.
>   7. ⚪ **Planet cast shadows last.**
> - **⚪ Cast shadows for the planet.** Land chunk side already built (`terrain.glsl`'s `heightmapShadow`, see `[B35]`).
> - **⏸️ Camera auto-framing.** Not a priority, since the gumball's zoom compensates.
> - **🟡 Base color is now an ordinary ramp stop** (Dana, 2026-10-21: starts at 0 but can be dragged, "pretty standard").
> - **🟡 From Dana's 2026-10-21 testing, all built, untested**, logged in `ISSUES.md`: Resolution seems fake past about 1024 (`[B45]`), the Frequency cap of 20 (`[B46]`), Resolution changes rebuilding the whole planet (`[B47]`), the mask problems (`[B48]`, redesigned) and tooltips (`[B49]`).
> - **🧭 Undo/redo for every action, not just paint strokes** (Dana, 2026-10-21: Cmd+Z must not leave a deleted ramp color gone).
> - **🟡 Tooltips built** (2026-10-21, untested, `[B49]`): black through a new design-system token, wrapped, and kept inside the window by one shared placement function.
> - **🟡 Noise slider ranges widened, built** (Dana approved 2026-10-21, untested). Frequency 0.1 to 500 on a log scale, Octaves 1 to 12, Persistence 0 to 1.5, Lacunarity 1 to 6, Warp 0 to 10, Terrace 2 to 64, layer Height -10 to 10, seed unchanged at 0 to 1000.
> - **🟡 Noise engine built** (Dana, 2026-10-21, `[S36]`, untested): Hoskins' float-only hash replaces the sin-based one (constants typed from memory, to verify), octaves fade by sample spacing (`NYQUIST_FADE_MIN` 0.25 and `NYQUIST_FADE_MAX` 0.95 as tunable values, applied before the Ridged fold), and the sum is normalized by the full series so coarse octaves stay identical at every depth.
>   - ⚪ Second pass, approved: fade Ridged, Terrace, domain warp and Voronoi. Amplitude fade alone is not enough after a nonlinear step, so the plan fades the octave before it and softens step edges only as wide as the sample spacing (Terrace best supported, warp and Voronoi inferred, all tunable).
>   - Build order now: Dana tests this batch, then fixes, docs and a commit, then the second pass, the fractal type selector, bounded heights, plateau shaping, height in meters, undo/redo and planet shadows.
> - **🟡 Missing standard noise controls built** (Dana, 2026-10-21, untested): noise Offset, Stretch X, Y and Z, Voronoi Jitter and Distance, warp scale, warp octaves, and ridged Offset and Gain, each in the shared ranges table with tooltips.
> - **❓ Fractal type selector** (awaiting Dana's go; a setting inside the Octaves modifier, not a separate modifier: Octaves sets how many stacked copies there are, the type sets how they combine): Blender's Multifractal, Hybrid, Hetero terrain and Ridged multifractal recurrences are documented, and Hybrid and Hetero give smooth valleys and rough peaks, a regional variation from one control.
> - **⚪ Audit the Erosion sliders' ranges** after this round (Dana, 2026-10-21). Not started.
> - **🟡 Mask redesign built** (Dana, 2026-10-21, untested, `[S31]`, `[B48]`): each layer owns its mask pattern (type, seed, frequency, with Coverage, Softness, Invert and Shuffle), there is no layer picker, and the Mask section left the noise menu.
> - **🟡 Design-system additions built** (2026-10-21, untested): a reusable popup, accordion tooltips and a mask icon. ⚪ A generic preview thumbnail is not built, since there is no per-layer picture to show and it needs its own render. ❓ Dana: do you want it as a later design-system item?
> - **🟡 Mask editing on the layer row built** (decided 2026-10-21, untested): a mask icon beside the eye, lit in the accent color when the layer has a mask, opens a popup (`ui/MaskControls.tsx`) with the mask pattern, Seed, Frequency, Invert, Coverage, Softness and Shuffle.
> - **🧭 Height becomes meters** (decided 2026-10-21, `[S33]`): a max elevation in meters plus a display-only Exaggeration, replacing `[S15]` when the height scale step is built.
> - **🟡 Patch cache and refinement built** (`[B44]`, 2026-10-21, untested): hidden patches are cached, not discarded, a replaced patch stays drawn until its replacements are built, and merging back happens farther out than splitting.
> - **🟡 Planet plumbing built** (`[B45]`, `[B47]`, 2026-10-21, untested): every patch bake already passed its sample spacing, so the octave fade takes effect.
> - **🟡 Higher-resolution baking by depth** is built as part of the planet plumbing above. The mesh grid stays at most 64 vertices, so the extra samples sharpen lighting, color and bump, not geometry.
> - **⚪ Frustum culling for planet patches.** Only horizon culling is built, so patches outside the camera's view still build at full detail.
> - **⏸️ Patch-aware Wireframe** stays deferred (Dana, 2026-10-21: "we're doing shaded for now").
> - **🟡 Planet detail follows screen-space error, Resolution is a detail bias** (Dana, 2026-10-21), `[B38]`, `[B45]`, `[B47]`, `[S32]`: zoom sharpens automatically, the slider (0.25x to 8x, default 1x) pushes further where pixels warrant it, and zoomed out costs nothing.
> - **🟡 Stale stitching fixed, awaiting test** (`[B39]`): a kept patch now rebuilds its geometry when its neighbors' detail changes (`planet/PlanetPatchRenderer.ts`). Cross-face balancing is still to build, not conditional.
> - **🟡 Ramp elevation in meters** (2026-10-21), built, not yet approved. Stops now show and accept elevation in m, calibrated to the terrain's real range times Height % of Radius/Size.
> - **🧭 Realistic planetary height scale** (Dana, 2026-10-21: the scale is too much to reflect a planet, so the noise must match).
> - **🟡 Planet and Terrain merged into "Planet Terrain"** (Dana, 2026-10-21: "all terrain does is trigger the contextual left menu for noise gen terrain").
> - **~~❓ The ramp's position shows as a bare 0-100%, not a real elevation number~~** (superseded by the line above) (Dana, 2026-10-21: "how's % reflect elevation? i need actual numbers").
>   - That percentage is a fraction of the planet's real elevation range, but that range (`sharedUniformsRef.current.elevationMin/Max`) currently only exists inside `scene/SceneCanvas.tsx`, it was never plumbed up to the React UI layer (`ui/Panel.tsx`/`ui/panels/ColorRampEditor.tsx`) at all.
>     - Real next step: expose the live range up to the panel (the existing `getElevationRange()` imperative-handle method already returns it, the gap is wiring it into UI state, not computing it fresh), then decide the actual open question, Dana's call: show the raw dimensionless elevation value, or convert it into a real physical unit (height is already tracked as a % of context elsewhere in this app, `heightScale`/`radius`/`effectiveHeightScale`, see `voxel/landChunk.ts` and `scene/SceneCanvas.tsx` for the existing conversion).
>   - Not started.

#### 07.5 · Shared gumball · 95%

*One navigation widget that drives one or two views.*

> **✅ Done**
> - One instance driving one or two cameras.

---

## Stage 08 · Erosion Simulation
▓▓▓▓▓▓▓░░░ 70%

*Wearing the terrain down over time, as the first real simulation in the pipeline.*

Hydraulic and thermal erosion over time, with a way to scrub its progression. Syllabus-required.

> **✅ Done**
> - **Grid-based** `[S25]`, following Mei, Decaudin and Hu, since droplets need scattered writes that WebGL handles badly.
> - **Manual trigger**, a Run button rather than live.
> - **Real controls** over water, sediment rates and duration. Not a black box.
> - **Checkpointing and scrubbing**, both a basic run and recorded-frame checkpoints to scrub through, engine-side.

> **📋 To do**
> - **Generalize as a reusable engine** `[S??]`, parameterized by intensity, duration, location and direction, so Stage 13 reuses it rather than needing separate hand-built disaster effects. The core solver exists; this reuse hasn't been built or exercised yet.
> - **Thermal erosion.** Hydraulic first, thermal second, decided 2026-09-23; thermal itself isn't built.
> - **Timeline** `[S26]` `[S27]`: the actual bottom-strip UI, a zoom-aware unit ladder and cache bar, scrubbing the recorded frames the engine already supports rather than reversing the simulation. In progress now.

---

## Stage 09 · Climate
▓▓░░░░░░░░ 20%

*Temperature, humidity and wind, which Biome needs before it can mean anything.*

🧭 Temperature, humidity, precipitation and wind across the terrain. The input Biome needs to mean anything, and a named stage in real tools and literature rather than invented here. Sequenced after Erosion, because rain-shadow effects depend on the eroded shape.

> **📋 Done and to do**
> - ✅ One climate per planet: Liquid, Rainfall, Temperature, driving rivers, lakes and erosion (`[S54]`, `[S56]`).
> - ⚪ Temperature, humidity, rain and wind that vary by place.

---

## Stage 10 · Biome
▓▓▓▓▓▓░░░░ 60%

*Life that grows where conditions suit it, and evolves over time. The full plan is `BIOME-PLAN.md`.*

🧭 Changed from classifying the terrain into biomes (a Whittaker diagram) to growing life on a grid from each cell's conditions, as Cordonnier 2017 does.

> **✅ Done**
> - Moss and algae on a life grid, competing and evolving per cell (`[S85]`, `[S87]`).
> - Grass near the camera from the density map (`[S100]`).
> - Trees and shrubs: species, generations on the timeline, evolution by adaptation (`[S97]`, `[S103]`, `[S104]`).

> **📋 To do**
> - The keep rule, lineage view and grass following the year (Next in order).
> - Bare ground: green only where life grows.

---

## Stage 11 · Color Texturing
▓▓▓▓░░░░░░ 40%

*Terrain color as a shader reading height, climate and biome.*

🧭 Terrain color as a shader reading height, climate and biome, not a flat painted value. Surfaces as a general setting rather than a pipeline row, alongside lighting and planet controls. The planet's flat base color is the placeholder for it.

> **✅ Done**
> - Color by height (the land ramp) and by slope (rock on steep ground, its own ramp), 2026-11-08.
> - Rule-based palettes: one roll sets land, sea, lakes, rock and sky from the land's hue (`[S81]`), 2026-11-08.
> - Colored shadows (the sky fill) and layered haze, 2026-10-28 to 11-08.
> - A per-planet color grade (`[S82]`) and toon shading on the chunk (`[S83]`), 2026-11-10.

> **📋 To do**
> - Color by climate and biome beyond moss and algae.

---

## Stage 12 · Population
▓▓▓▓░░░░░░ 40%

*Placing trees, rocks and settlements by rule rather than by hand.*

🧭 Rule-driven placement from the terrain's own data, not hand-painted. Depends on Biome.

> **✅ Done**
> - Rocks placed per patch by rules (`[S91]` to `[S94]`).
> - Trees, shrubs and grass placed from the life grid's density.

> **📋 To do**
> - Settlements and agents (only if time).

---

## Stage 13 · Events / Natural Disasters
░░░░░░░░░░ 0%

*Floods, droughts, eruptions and earthquakes, each a run of the erosion engine.*

🧭 The direct answer to the project's concept: very different worlds, each with natural disasters you can generate.

> **📋 To do**
> - Everything.

---

## Stage 14 · Design System & UI Polish
▓▓▓▓▓░░░░░ 50%

*Tokenizing the scattered placeholder values, and the interface polish pass.*

#### 14.1 · Design-system / config tokenization · 0%

*Moving scattered design values into named tokens.*

> **📋 To do**
> - **Centralize placeholder values.** Colors, lighting, camera distance and the rest are scattered inline, each flagged `TODO(DS)`. Tracked since 2026-09-09, not urgent.

#### 14.2 · Adjustable control panel · 100%

*Side panels whose width the user controls.*

> **✅ Done**
> - Both panels resize by dragging their inner edge, and width only ever changes on an explicit drag rather than with content (2026-09-30).

#### 14.3 · Wireframe overlay accuracy · 0%

*Making the wireframe overlay follow the displaced surface.*

> **📋 To do**
> - **Overlay doesn't track displacement.** It is built from undisplaced geometry, so it does not follow the real terrain. Fix is to give it its own shader sampling the same heightmap.

#### 14.4 · Icons and typography · 50%

*Real icons in place of emoji, and the type scale.*

> **✅ Done**
> - **Emoji icons replaced** (🎲 Randomize, 🎨 Randomize colors, 👁 visibility) with real flat SVG icons, no library (2026-10-14).

> **📋 To do**
> - **Organize typography.** Not yet scoped, needs its own plan before it's buildable (Dana, 2026-10-13: "typography needs organizing for sure").

#### 14.5 · One panel hierarchy · 100%

*Every panel built the same way (`[S47]`).*

> **✅ Done**
> - **Sections**
> - **New design-system pieces**
> - **Navigation:** Space + drag pans in both views, beside Shift + drag (2026-10-30).

---

# 💡 Potential Features / Ideas

*Not scheduled. Reference material so it does not live only in chat.*

- **Voxel rendering generalized beyond the chunk**, including the planet itself.
- **Heightmap resolution as a user control.** Currently one fixed size for the whole shared pipeline.
- **Topography-line overlay**, contour lines on the surface as a guide. Standard in this category of tool.
- **❌ No node-based UI.** Explicit decision. The panel structure is correct; not building a node graph like World Machine or Gaea.
- **Group mask.** Layers would gain groups: a folder row in the layer list that layers can be dragged into.
- **From World Machine's feature set**, kept as reference: richer selectors for masking by elevation, slope, wetness and curvature; weightmaps for material distribution; side-by-side and wipe comparison of two states; camera slots for rechecking the same vantage points; tiled builds for worlds larger than memory.

---

## 🧭 Procedural System Feedback

*Everything marked 🧭 above traces back to here, so the link between feedback and what changed stays visible.*

**The feedback**, 2026-09-30, from class: *"it's good as a software, but the procedural aspect isnt clear enough... there's a subtle difference between a 3d software to make planets and a procedural system."*

**The diagnosis.** The noise itself is already procedural. What read as a tool rather than a system is that a person has to assemble the pipeline by hand to get any result, and the stages were presented as parallel tabs rather than as one causal chain where each consumes the last one's output.

**What changed as a result**
- The pipeline and its stage list: Terrain, Erosion, Climate, Biome, Color, Population, Events. Matching convention in real tools rather than invented.
- The left panel became that pipeline, with the right panel showing the selected stage.
- Erosion is built as one reusable engine so disasters are parameter values rather than separate effects.
- Color became its own shader-driven stage.
- A Timeline, playing whichever stages are enabled.

**❓ Still open**
- **Theme generation from continuous axes.** Wetness, tectonic activity, temperature and erosion age mapped to parameter ranges by one formula, so desert or volcano are labelled regions of one space rather than hand-authored presets. The axis set and the formulas are not designed.
- **📌 Research other coloring techniques and methods for 3D world building** (Dana, 2026-10-21), so there are more interesting options than one elevation ramp. Research first, from real tools and papers, before proposing any. Not started.
- **⚪ Saved planet setups** (Dana, 2026-10-21: "desert planet, jungle planet, gas planet... procedurally created").
- **Rule-driven placement** of water and vegetation, once Biome exists.
- **Gating**, disabling a stage until its input exists.

---

## Narrative Ideas

*Early brainstorm, 2026-09-02. Storytelling as another procedural system rather than authored content.*

- **Population growth.** Place population, choose a starting development level, let it progress along the timeline.
- **AI backstory.** A language model writes a backstory for each planet from its procedural settings. Not built.
- **Apocalyptic scenarios**: nuclear strike with configurable radius and fallout, meteor impact, climate change as slow degradation, ice age, volcanic eruption.

---
