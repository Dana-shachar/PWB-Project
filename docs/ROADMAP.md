# Roadmap

`Last updated: 2026-12-01`

*Where the project stands and what gets built next, by stage and feature.*

> [!NOTE]
> Current status only. Weekly reports are in `WEEKLY-PUSHES.md`. Architecture and decisions are in `SPEC.md`; bugs are in `ISSUES.md`. Outside sources are in `REFERENCES.md`. Repo layout is in `README.md`.

> [!IMPORTANT]
> **Start from here (2026-12-14):** *read `.claude/CLAUDE.md`, then this block, then `docs/CODE-INDEX.md`. Open every plan with a "Read first:" line.*
>
> **State.** Steps 1 to 3 of the timeline plan are committed. Committed 2026-12-14: step 5, the Evolution switch covering trees, reworked so nothing stutters or flickers:
> - Key moments: evolved forms are built only at 5 points across the Trees bar (`KEY_MOMENTS`, `keyMomentOf`, `keyEra` in `vegetation/plantEvolution.ts`); identical moments share one build; builds are kept, at most 30 (`MAX_ERA_BUILDS`), least recently used evicted.
> - Play waits at a key moment while its forms build, behind the design system's `ProgressBar` in the dock's footer ("Evolving trees: key moment 2 of 5, form 18 of 20"); builds get 30 ms of each frame while pending (`ERA_BUILD_BUDGET_MS`, `eraBuild`, `reportEraBuild` in `treeScatter.ts`; `eraBuild` state in `voxel/landChunk.ts`; the Trees track's `progress` in `App.tsx`; the wait in `clock/WorldClockDock.tsx`).
> - Every plant takes its key moment's form near and far; each evolved form has its own far pictures at 128 px sides (`EVOLVED_CELL_PIXELS` in `vegetation/impostor.ts`). This fixed a flicker loop measured at about 7,800 switches a second (190 plants) and 620 mixed crossfades, now 0.
> - Only changed instance buffers are re-uploaded during a sweep.
> - The Evolution switch and Mutation rate moved to the left Biome section (`ui/Panel.tsx`); Variation and Shuffle stay in the right panel.
>
> **Next, in order (Dana, 2026-12-14):**
> 1. ✅ Committed 2026-12-14 with its docs pass (`[S104]`; `[B251]` to `[B253]` fixed).
> 2. **Rebuild tree and shrub evolution as adaptation**, the plan in `BIOME-PLAN.md` stage 6, starting with its step 1 (research on trait trade-offs). The current drift model pulled back to the design shows no visible change; Dana: adaptation was the point from the start.
> 3. Then this plan's steps 6 to 8 below (the Tree view follows the year, the hint toast, grass follows the year).
>
> **Loose ends:** 🔴 `[B254]`, two different trunks fading at one spot, not measured. ❓ Biome Years is 4,966 in Dana's saved planet, most likely set by Claude's test clicks: back to 200 or her pick.
>
> **Testing.** Test on a template in the app (it saves nothing until Save is clicked), never on Dana's saved planet. Main chunk, walk mode, minimap jumps (the density debug view shows forests). Type years in the dock's year box. Reload after code changes. Keep measuring runs short.
>
> **Rules learned.** Time on the clock is always in years. Measure what share of plants actually changes before judging a look. Evolution is adaptation: variants compete for water, sun, warmth, space and light, and more time brings more difference; colors adapt loosely, the planet is alien. Before building a system, check the spec for a sibling system doing the same job (moss's `[S87]`).
---

## 🧭 Direction

*What the final shows, and the references that steer it.*

- **Vertical slice (Dana, 2026-11-08; revised 2026-11-14).** General development stops. The final (Dec 2) is a recorded video of the demo, so each feature needs to work well enough to record along one camera path, not everywhere. Variety comes from one deep planet (Flora) plus two planets rerolled from the same systems (terrain template, palette, climate, plant genes), not three separately built planets. Rocks are shared by all.
  - **Living chunk (priority):** moss and algae as a ground color by wetness and slope; one plant family whose shape is a set of numeric genes, grown in small steps over the World Clock and mutated per planet (Karl Sims, *Panspermia*).
  - **Lava:** volcano cones added to the height, a lava shader (glowing cracks in a cooling crust). Evolution: lava cooling, cones building.
  - **Ice:** an ice shader, icebergs at sea level. Evolution: ice spreading or thawing.
  - ❌ Cut: desert canyons and sandstorms (too hard procedurally), water world (needs a new set of elements). Rivers are paused on `rivers-fork` (`[B145]` to `[B155]`, `RIVER-PLAN.md`).
- **References.** Ian Cheng, *Emissaries* (simulations that play themselves); Karl Sims, *Panspermia*. Look: No Man's Sky's one strong hue per planet, softened by Gris and Sable's layered landscapes, with Monument Valley's unexpected shading colors set by rules (`[S42]`, images in `docs/references/`).
- **Settled, don't re-argue.** Gully Size is capped at 1.5 (`GULLY_SIZE_MAX`). Erosion starts off on load. The outline stays off until a square is drawn. Selection turns off on release, and a new square opens framed.

## ➡️ Next in order

*One step at a time; a later step waits for the one before.*

> [!IMPORTANT]
> **Plan to the final (Dana, 2026-11-14).** This order replaces the list below where they differ.
> 1. 🟡 **Ground moss look:** ✅ large coverage areas from sun, shade and moisture, broken up by large-scale noise (`[S95]`, Breakup size and amount). ⏸️ Deferred: the layered moss skirt where ground meets rock (CryEngine's layered moss for Ryse: shells pushed out, their border pushed back into the rock; smoothed normals; base band near the camera only). ❌ Moss on rocks as a tint, small clumps. Rocks are plain toon facets; surface texture to revisit.
> 2. 🟡 **World Clock** (first, then trees, which evolve on it; `[S96]`). ✅ Play for the trees, the biome holding until pause (2026-12-01). ✅ v1 (2026-11-16): one world year, the biome as its first track (length dragged on the dock, synced with Years), life grown to the playhead's year, erosion a track on the clock (2026-11-17, replacing its own timeline), both docks on one layout (Stop and Play/Pause, Unit, After Effects' time zoom, ticks with units). ⏸️ Deferred until after trees (Dana, 2026-11-16): stored eras, one 8-bit snapshot per era of everything shown (algae, moss and trees together, so the format is built once), which turn on Play for the final video and make scrubbing instant; nearest-era snapping first, a crossfade only if playback looks jumpy. Then the "Running a timeline simulation..." popup (needs a modal in the `ui-design` skill). Reruns only when a simulation setting moves.
> 3. 🟡 **Grass** (`[S100]`, 2026-11-30): ✅ blades near the camera from the density map, weeds, the grass color on the ground. Open: `[B232]`, a reach past 50 m if wanted.
> 4. 🟡 **Trees** (`[S97]`). ✅ On the World Clock in generations with old and dying stages (2026-12-01, `[S103]`). 🟡 Evolution on at 5 key moments (2026-12-14, `[S104]`); to be rebuilt as adaptation (`BIOME-PLAN.md` stage 6). ✅ Species from EZ-Tree (MIT) with our 3D leaf parts, gradients and toon shader, the Tree view, three-level randomizing with locks (2026-11-17). ✅ Joints, umbrella pads, Vary at the Mutation rate, the Tip color up close (2026-11-17). Next: the order in the Start block; detail by distance (under 2 pixels not drawn, canopy masses far away); sun shadows. ⏸️ Flowers after trees, in the same species engine (Dana, 2026-11-17).
> 5. ⚪ **Variety:** two more planets rerolled from Flora's systems.
> 6. ⚪ **Only if time:** agents as populations on the grid (they change the planet on their own between eras), a volcanic region (cones and a lava shader) on a planet.
>
> **Next, in order (Dana, 2026-12-10): the timeline for every section, and evolution on it.**
> *Read first: `SPEC.md` `[S96]`, `[S103]`, `[S104]`, `[S87]`; `REFERENCES.md` Houdini DOP networks, Unreal Sequencer, Blender simulation zone, Cordonnier 2017. Researched 2026-12-10: Houdini, Blender, Unreal, Thrive, Keiwan's Evolution (sources in chat, added to `REFERENCES.md` at commit).*
> 🧭 Decided: the timeline only changes the time; each system's settings stay in its own section (Evolution in Biome, as Erosion in its own), as Houdini keeps a simulation's settings on its node; every view shows the world at the timeline's year. Built on what exists: `WorldClockDock`, `TrackBar` (`disabled`, `cachedRanges`, `stale`), `TimelineFooter`, `Toast`, `evolvedGenes`, `eraOf`. One step per test.
> 1. ✅ **The timeline in every section, minimized by default** (2026-12-11, `[S96]`).
> 2. ✅ **A track per time-relevant system, greyed out when its section is off** (2026-12-11).
> 3. ✅ **The timeline explains itself** (2026-12-11). The era marks are too thin to hover, so the Trees name's tooltip explains them.
> 4. ❌ **Ready state on the Biome track:** dropped. The biome stores no years (every change regrows it from bare ground), so a ready band would claim years that aren't kept; its progress band already shows the real state.
> 5. ✅ **The Evolution switch covers trees** (2026-12-14, `[S104]`). `vegetation/treeScatter.ts`: `EVOLUTION_ON` removed; `update()` takes `evolve` (passed from `settings.biome.evolve` in `voxel/LandChunkCanvas.tsx`), kept in a new field `evolving`; `eraEntry` reads it; a change sets `erasChanged` so plants swap in place. The TEMP `[era build]` logs removed. `[B251]`: not reproduced 2026-12-09 (plants build in 2 to 52 ms; a jump across 24 eras took about 4 s; Play across the bar never paused more than 0.14 s).
> 6. ⚪ **The Tree view follows the timeline's year.** `trees/TreeViewCanvas.tsx`: new props `treeYear`, `evolve`, `mutationRate` (from `App.tsx`); each species shows `evolvedGenes(species, eraOf(treeYear, shrub), mutationRate)` at the Age slider's age, as the chunk builds it; a readout beside Age names the era ("Era 2"). Editing still edits the design; every era evolves from it.
> 7. ⚪ **A hint toast.** New `clock/timeHint.ts`, `useTimeHint`: changing an Evolution control, Vary, or a tree setting that plays out over time (Starts and Ends at year, Spread, adding a species) shows "This changes over time: open the timeline and press Play", through the existing `Toast`. Once per session per topic (proposed, not sourced).
> 8. ⚪ **Grass follows the year.** Cordonnier 2017: grass is a density from its vigor, shaded by taller layers in proportion to their density, so grass fills open ground first and thins as the forest grows. Built on `[B250]`: the trees' density and canopy maps (`vegetation/treeScatter.ts`) count only the plants standing at the year, so grass thins only under standing trees. Time the maps' rebuild first.
> 9. Docs at commit: `SPEC.md`, `ISSUES.md` (`[B250]`), `CODE-INDEX.md`.
>
> **After that:**
> 1. ⚪ Drag the Trees bar's start on the dock (`clock/TrackBar.tsx`, an optional `setStart` on `ClockTrack`).
> 2. Lag: the pixel ratio cap at 1.5x with the grade's composer (`[B249]`); the ground pixel shader's unused features compiled out per patch, measured first; no read-backs while walking (`[B220]`); ground triangle levels 8 to 10 (hide test first); a 60 s walking measurement after the tab returns from the background; free unused firefly clouds (measured alone).
> 3. ⚠️ A dying plant still casts its full shadow until it is gone. ⏸️ The look past the Trees bar's end (Dana: fine for now).

1. ✅ **Water on the chunk** (2026-11-08, `[B158]` to `[B161]`). ❓ Keep the unrequested breaching (`selectiveBreach`)?
2. ✅ **Stylized shading** (2026-11-08): slope rock (`[B163]`), rule-based palettes, layered haze, settings undo.
3. ✅ **Bugs first** (Dana's requests of 11-08): `[B171]` drips and `[B157]` flicker fixed; walk speed scales with eye height (`[B165]`).
4. 🟡 **Color and shading** (Dana, 2026-11-10): ✅ color grade (`[S82]`), ✅ toon shading (`[S83]`), ✅ shading fix A (smooth normal, unmodulated base; awaiting Dana's look). Next:
   1. ✅ Shading fix B: the shade is the ground's own hue turned by Shadow hue, with less chroma.
   2. ✅ Rock colors from the land ramp at each height.
   3. ⚪ If the lit side reads too flat, keep fine bumps in the lit color. A second, darker shade (Unity's 2nd shade) if depth is missing.
   4. ⚪ The grade per view: only the chunk graded, the planet drawn after the grade (Unity's per-camera post processing; check its docs first).
5. ✅ **Flora planet terrain** (template Flora): plains, hills and mountain regions by layer masks, sea level set by Dana.
6. 🟡 **Biome evolution** (Dana, 2026-11-10; the full plan and its research live in `BIOME-PLAN.md`): life on a grid run like erosion, never individual plants in the simulation; plants drawn as real geometry near the camera and as a tint from afar. Evolution and succession layered: eras unlock forms, the grid places them. Sources in `REFERENCES.md` (Cordonnier 2017, Sims 1991, Horizon Zero Dawn, EZ-Tree).
   1. ✅ **Life grid and pioneer layers (test 1)** (2026-11-10, `[S85]`; built as below except the year comes from a Years slider until the World Clock is revised). Generation 0, algae and moss, plus humus, as per-cell densities stepped one year per GPU pass; the year comes from the World Clock, a long jump runs to the settled state, nothing stored (replayed like erosion).
      - Viability per type: each input scored −1 to 1 by its own ranges (Cordonnier's hat function), the worst wins (Liebig's law); above 0 grows into free space, below 0 dies back.
      - Inputs: moisture (drainage, lakes, Climate rainfall), temperature (Climate's, minus altitude and pole cooling, two tunable sliders in Climate), sunlight (facing the scene's sun, times the cast shadow; no day and night cycle).
      - Dead matter to humus at a rate scaled by moisture and temperature (LPJ, Sitch et al. 2003; 📌 Dana to download the paper for the formula).
      - One global grid (drainage resolution) for the planet's far tint, a finer grid on the chunk seeded from it.
      - Shader: a layer per life type with its own color, pattern and scale (algae a glossy film at waterlines, moss clumpy cushions), coverage spreading by a noise threshold (Unreal's HeightLerp). Biome section: switch, per-type colors and pattern scale, growth rate; Randomize colors picks the colors.
      - Files: new `biome/plantTypes.ts`, `biome/lifeGrid.ts`, `biome/biomeControls.ts`, `shaders/biome/lifeStep.frag.glsl`; `landLayers.glsl`, `chunk.frag.glsl`, `planetPatch.frag.glsl`, `LandChunkCanvas.tsx`, `planetPatchMesh.ts`, `planetControls.ts`, `Panel.tsx`, `App.tsx`.
   2. ⚪ **Bare ground (test 2).** The land ramp becomes soil and rock; green appears only where life grows.
   3. 🟡 **Genes and eras.** ✅ Evolution of algae and moss (2026-11-11, `[S87]`): 4 variants per type compete per cell, an era replaces the least abundant by a mutant of the most, Variation and Mutation rate sliders, Shuffle. Still to do: A genome per planet (the plant generator's parameters plus colors, visible as sliders), Sims's mutation per era (rate m and amount d, shown), eras unlocking stages (pioneers, then grass, shrubs, trees and flowers), divergence from Earth by wide starting ranges, and a reroll per planet with locks.
   4. ⚪ **Grass, shrubs and trees.** New types on the grid (Cordonnier: count, height and age per cell, self-thinning, shade of lower layers), drawn near the camera from the grid's density on the GPU (Horizon Zero Dawn), a few generated variants each with lower-detail versions further away; their own tint from afar.
   5. ⚪ **Agents** (pollinators, animals): later, reading and writing the grid (Ecormier-Nocca 2021 to read).
6. ⚪ **Living chunk:** moss and algae, then the plant family on the World Clock. Sources to start from: parametric L-systems (`nylki/lindenmayer`, MIT; *The Algorithmic Beauty of Plants*), space colonization, genes mutated per Sims 1991; EZ-Tree considered for earth-like trees (check its license).
7. ⚪ **Shadows** towards Monument Valley: lifted, tinted by the sky, depth read as color (biggest effect, Dana). Research Monument Valley's shading first.
8. ⚪ **Per-planet color grade** (lift, gamma, gain, saturation from the palette roll).
9. 🟡 **Rocks and props:** ✅ rocks on the chunk (2026-11-11, `[S91]` to `[S94]`): per-patch placement by rules, convex-hull shapes, palette colors, real shadows. Still: 🔴 scattering (`[B189]`), 🔴 slight shadow flicker (`[B191]`), ❌ moss on rocks (dropped), ✅ softer shapes (20 to 40 hull points). Not cost-effective now (Dana): holes, overhangs, arches. Height-field formations (mesas, terraces, spires) later.
10. ⚪ **Lava planet**, then ⚪ **Ice planet** (depends on water the most).

## ❓ Open decisions

*Dana's to decide; ask, don't assume.*

- ❓ The vertical slice's planet list and her real deadline.
- ❓ Keep `voxel/chunkLodRanges.ts` (CDLOD ranges, unused) for `[B166]`, or delete it.
- ❓ Whether to commit `README.md` (concept, research question, future features, walk mode mention); delete the old handover file and its screenshots.
- ❓ A real moon orbiting the planet (plan given, waiting): a 3D moon sharing the sky moons' look, later with the chunk's sky moons and tides following it.
- ❓ Endless-looking chunk: fade its edges into the haze now, or real terrain to the horizon at lower detail later.
- ❓ Swirl as Musgrave's Coriolis twist (researched, waiting).
- ❓ Memory savings (agreed in principle, none has a go): free the JS copy of the map after upload, a half-float map, reuse the worker's arrays, keep only land nodes.
- ❓ A clearer name for Moisture need: Wetness for moss and a flipped Shore distance for algae (recommended), or Wetness for both.
- ❓ Evolution sliders per type (Variation and Mutation rate in each type's section, recommended) or shared as now.
- ❓ A Lifespan gene per species; two forest sliders (Forest cover, Clearings).
- ❓ Lava and Ice planets left out of the demo (recommended).
- ❓ The demo page's acts (plan given 2026-12-01): who picks the close-up spots (recommended: Claude), acts 6 and 7 as one walk (recommended) or two, act 0 kept as is (recommended). The acts: Flora built from a blank planet with values sliding to Flora's, eased camera moves to details, act 6 in walk mode with Space playing the trees.
- ❓ Ambient occlusion on the fill light only: computed live or baked with the height map (the performance rules favor baked).

## ⏸️ Deferred and open bugs

*Details live in `ISSUES.md`; this is the list to pick from.*

- ⏸️ Walk mode, not seen since `[B171]`; reopen if they return: `[B156]`, `[B164]` (if it returns: a safe zone at the highest tide line and a Tide slider), `[B165]` (real fix noted), `[B166]` (fix researched, Cesium's load order), `[B168]`, `[B170]`.
- ⏸️ Deferred by Dana: `[B121]` gully walls, soft close-ups (fine gully detail at patch bake is the real fix), `[B124]` freeze, `[B110]` water corners (await her look).
- ⏸️ `[B82]` Cast shadow toggle does nothing in Chunk view: deferred by Dana as unimportant (2026-11-10).
- 🔴 Open: `[B172]` stripes on the side wall up close, `[B122]` grain line (per-pixel grain approved; measure the frame cost first), `[B54]`, `[B55]`, `[B57]`, `[B58]` stalling, `[B59]`, `[B60]`, `[B64]`, `[B67]`, `[B68]`, `[B81]`.
- 🔴 Open: `[B176]` a tear across the chunk after Terrain off and on (check with the Patches debug view, `[S90]`); `[B177]` Terrain off leaves the chunk a sheet with no slab.
- ⏸️ Later (Dana, 2026-11-11): biome evolution fully on the GPU (totals, winner and mutation in shaders, genes in a small texture, a GPU hash for randomness, Jarzynski and Olano 2020). Removes the era read-back waits, which are most of a regrowth's ~6 s; evolved colors would change. Worth it once grass and trees lengthen runs.
- ⏸️ Later (possibility, Dana 2026-11-11): cache grown life results by a fingerprint of their inputs and settings (browser storage), so reopening a project skips the regrowth. Not needed while a run takes about 6 s; the main concern is planning every slider and feature for its cost (`.claude/CLAUDE.md`).
- ⏸️ Later: erosion units (Dana approved; bring options first), liquids eroding differently, the chunk's water from the virtual-pipes engine, storms and rain or snow particles, cataclysms (a tsunami), planet-type profiles, large-scale color variation in the land shader.

## 📌 Small todos

*Small, agreed, not urgent.*

- 📌 Light follows camera defaults to on, which swings rock shadows on pan (`[B186]`): default it off in `scene/sceneControls.ts` (Dana flips it per project for now).
- 📌 Chunk depth and chunk resolution are not saved with the planet (lighting now is, `[S88]`).
- 📌 Tree view: with several species the turntable turns the whole row, so trees hide behind each other at some angles; arrange them in a ring (2026-11-17).
- 📌 The wider section gap around dividers (`panel-section-divider--spaced`) is on the Biome panel only; offered for the Atmosphere and Erosion panels, Dana hasn't answered (2026-11-16).
- 📌 Leftovers in code: `chunkDepth` and `changeDepth` in `landChunk.ts`, `uWaterDeepest` in the wall shader, `chunkBaseDepth`'s unused parameter. The Height slider's meters in Chunk view understate what's drawn.
- 📌 Brighter fill light: Dana liked the colors and wants it brighter (⚠️ the luminance scaling can push shadows toward a very saturated sky color).
- 📌 Moon look (plan waiting for a go): stronger glow, less halo distance, more inner glow, in `drawMoon`; the Texture slider's hover text still describes the old scale.
- 📌 The regular Slider has no visible keyboard focus state; foam lace sizes are untuned; water reads too clear in shallows at any Clarity.
- 📌 Firebase key: restrict it in Google Cloud Console (Websites, `http://localhost:*/*` and any hosted address); set the six `VITE_FIREBASE_*` values on any deploy host.
- 📌 Before submitting for class: a copy of the `ui-design` skill in the repo (placement Dana's call); run instructions in the final README; every doc opens with a row of links to the others.
- 📌 The grid sits inside the grade; engines draw editor helpers after post processing (needs the depth buffer copied first). Hold unless the per-view grade leaves it tinted.
- 💡 Not planned: a warm bounce light opposite the sun; `renderer.debug.onShaderError` on screen; `checkShaders` in the build.

## 🧪 How to test

*Running the app and reaching its objects from Chrome.*

- Run from `app/` with `npx vite` (localhost:5173). After a `.glsl` edit, `node scripts/checkShaders.mjs`; type check with `npx tsc --noEmit -p tsconfig.app.json`. After a new three.js import, restart with `npx vite --force`. Hard reload after shader or worker edits.
- Test planet: New Planet 04 (land, sea and a big lake square); erosion must be on for lakes. New Planet 05 has no ocean, for erosion tests. Autosave writes to the open project about 3 s after a change, so put back any setting you change; two open tabs can overwrite each other.
- Dana tests in Claude's Chrome tab: never move her camera or reload without saying so; editing a file the page loaded reloads it.
- From the browser: walk the React tree from `#root` for `memoizedProps.sharedRenderer.renderer`, the `HeightmapPipeline` (has `ensureChunkBase`), and the chunk's gumball target (has `toggleWalkMode`, `cameraControls`). Hook `ChunkPatchRenderer.prototype.update` by importing its module URL (with its `?t=` tag) from `performance.getEntriesByType('resource')`; for the walk camera, a one-frame hook on `renderer.render`.
- For a bug Dana sees but you can't reproduce, install a per-frame recorder in your tab, let her reproduce it there, then read the log. Keep GPU reads in it rare.
- The walk button's position moves with the window size: screenshot before clicking. Avoid the Chrome tool's `scroll`; dispatch `WheelEvent`s from `javascript_tool`. Chrome pauses drawing between tool calls, so a long frame gap there isn't a stall.
- Measured already: a slider change takes about 1 s (680 ms of it the 4096 map); a selection about 720 ms; filter walls reach 85 degrees at Gully Size 1. Not yet seen by Dana's own eye, all tunable: lake ripples at `LAKE_RIPPLE_STRENGTH` 0.6, Eye height's 200 m top, lake tides (`LAKE_TIDE_BOOST` 4).
- ⚠️ Risks: the planet's cloud shader samples noise up to about 18 times a pixel (lower Detail if it lags); planet waves may show float precision blockiness very close up.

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
> - **Fixed: black slit across the surface.** Lighting rebuilt its surface direction from map coordinates, which jump at the wrap line. It now works from each point's 3D position (2026-10-13).
> - **Fixed: terrain tearing at the poles.** The map's wrap line crosses both pole faces, so triangles sat astride it and read from both ends of the map. Each pole face is now split along that line (2026-10-13).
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
> - Random, Perlin, Simplex and Voronoi, plus None. All verified against canonical sources rather than reproduced from memory, which caught a wrong constant (2026-09-14).

#### 03.2 · Multi-layer stack & blend modes · 100%

*Stacking noise layers and blending them.*

> **✅ Done**
> - Photoshop-style stack up to 16 layers: add, delete, drag to reorder, rename, per-layer visibility (2026-09-16 to 09-30).
> - Seven blend modes, verified against Gaea's Combine node docs (2026-09-16).
> - Multi-select with batch edit. Editing a control applies to every selected layer (2026-09-23).

#### 03.3 · Modifier architecture · 100%

*Optional modifiers that layer onto any generator.*

> **✅ Done**
> - **🧭 Modifiers are toggles, not types.** Domain warp, Octaves, Ridged and Terrace are independent toggles layered onto any base generator in Gaea's fixed order, rather than mutually exclusive types each secretly hardcoded to Perlin. Old saved layers migrate on load (2026-09-30).
> - **🧭 Per-layer Height is its own channel**, separate from Opacity and Blend Mode. Opacity governs the 2D composite; Height contributes to real elevation. See `ISSUES.md` for why they collapsed into one number at first.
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
> - **🧭 Shape and elevation are separate channels.** Shape drives the 2D canvas and painting; elevation is a purely additive per-layer sum that drives real height. Stored as float so elevation can go negative (2026-09-24).
> - **🧭 Height is a percentage of its context**, not absolute scene units, so one value reads sensibly against both the planet's radius and the chunk's much smaller footprint (2026-09-24).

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

🧭 The chunk is a terrain patch drawn flat: the same unit the planet is made of, not a separate pipeline sampling a shared map. A patch is a cube face, a rectangle on it, and a depth, with its own heightmap. Follows how globe renderers work, where the whole surface is tiles and detail comes from descending rather than from bigger textures. Sources in `REFERENCES.md`.

> **✅ Done**
> - The chunk reads its own patch, so its Resolution reaches real detail instead of enlarging a small window of a shared map (2026-10-13).
> - **🧭 Resolution and footprint are separate.** Resolution is how finely a patch's ground is measured; depth is which ground it covers (2026-10-13).
> - **Picking.** Double-clicking the planet chooses which piece the chunk shows, replacing a hardcoded spot (2026-10-13).
> - **The planet itself now renders as patches too** (`[B28]` in `ISSUES.md`), not just the chunk: camera-distance-based subdivision (CDLOD-style), per-patch baking, same-face seam balancing plus edge skirts. Built 2026-10-17, not yet visually verified by Dana. Cross-face seam balancing was built 2026-10-21 (untested). A patches-aware Wireframe mode is a known, deferred gap.
>
> **📋 To do**
> - **❓ Footprint control.** How much ground the chunk covers has no control in the panel yet. Naming and placement are Dana's call. Not the same as the gumball's zoom, which moves the camera.
> - **A patches-aware Wireframe overlay**, deferred, see `[B28]`. Cross-face seam balancing is built, awaiting Dana's test.
> - **`USE_PLANET_PATCHES` is back on** (2026-10-19), the near-black-render/freeze regression didn't reproduce once actually tested; see `[B28]`'s own notes. Fixed along the way: the chunk/planet light-direction mismatch, the Scene panel's too-dark defaults, and choppy loading (patch bakes now budgeted per frame).
> - **The patch seams** (`[B28]`): both causes fixed. A half-texel edge misalignment, and different vertex counts across an LOD boundary, the latter built in testable stages (Stage 1, the top edge alone, 2026-10-20; Stages 2+3, all four edges plus the corner case, 2026-10-20/21), verified watertight by an automated topology check across representative stitch-flag combinations. Still open: whether a patch should rebuild when a *neighbor's* depth changes later, not just on its own first build, Dana's call. See `[B28]` for the full technical detail.

#### 07.2 · Voxel meshing pipeline · 90%

*Turning terrain into blocky cube geometry for the land chunk.*

> **✅ Done**
> - **🧭 Cube/culled-face meshing, not Marching Cubes**, since the goal is a blocky look and Marching Cubes produces the opposite.
> - **🧭 Meshed on the CPU in a Worker**, so the main thread stays responsive. GPU compute deferred, as it would mean migrating the whole app's renderer.
> - **🧭 Column-based rather than a 3D grid.** With no caves, one height per column is a complete representation, which is square rather than cubic in cost and is what lifted the resolution ceiling (2026-09-23).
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
> - **🧭 The chunk shades through the planet's lighting model** rather than Three.js's standard material, so the Scene controls mean the same thing in both views and the intensity-rescaling hacks are gone (2026-10-13).
> - **Gradient color-ramp picker** (2026-10-20): a real multi-stop editor for the elevation ramp (`ui/panels/ColorRampEditor.tsx`), replacing the old fixed low/mid/high three-stop control, the Blender Color Ramp convention (drag a stop, click the bar to add one, delete the selected one), up to 8 stops total. Shared by the planet (old mesh and patches) and the land chunk alike, one ramp, same as before. See `ISSUES.md`.
> - **Delete UX fixed the same day** (Dana: "deleting needs to be by hitting delete (backspace) or dragging that color away"): the delete button alone wasn't enough. Added Backspace/Delete (a document-level listener, not the handle's own focus, since a click doesn't reliably focus a button in every browser) and drag-the-handle-away-from-the-bar (`DELETE_DRAG_DISTANCE`, the same convention Blender/After Effects use for removing a stop/keyframe), with a faded/shrunk handle while a drag is far enough to delete on release. The delete button itself stays too, not replaced.
> - **Pin-style handles, 2026-10-21**: the circular handles became Figma-style pins sitting above the bar, filled with each stop's own real color, doubling as the drag handle; clicking one (not dragging it) opens a native color picker for that stop directly.
> - **Five fixes from testing, same day:**
>   - The drag-away-to-delete pin used to dim and shrink mid-drag, then vanish abruptly on release, Dana: "would be better if it just disappeared (fade)." Now it tints with a warning-colored ring during the drag (no dimming, the real color stays visible) and only fades on the actual release-triggered removal, same fade applied everywhere a stop is deleted (drag-away, the list's delete button, Backspace).
>   - The color-code list's text didn't follow this design system's own font convention at all (`font: <weight> var(--font-size-sm) var(--font-ui)`, used without exception everywhere else), it used a monospace font with no explicit size, falling back to the browser default. Fixed to match exactly.
>   - The code format selector and color list now sit above the gradient bar, not below it.
>   - Clicking a row in the color list now opens that stop's own color picker directly, not just selects it.
>   - Switching the code format to RGB/HSL no longer repeats the format name in the code itself (e.g. `91, 159, 101`, not `rgb(91, 159, 101)`), the dropdown already says which format it is.
> - **Reorganized again, same day** (Dana: "it doesnt make sense for the base color to be separate from the rest... when ramp is active all colors should show as a part of it"): base color is no longer a standalone preview control above the list, it's just the list's own first row (position 0%), same template, same click-to-open-picker, as every stop. When "Color by elevation" is off, the ramp doesn't apply at all, so `ColorRampEditor` now takes a `rampActive` prop and renders *only* a plain base-color picker in that case, not the ramp machinery. The whole control (toggle, editor, randomize button) now lives in its own nested "Color" accordion inside Planet, not loose in Planet's own body.
> - **Two more from the same pass:**
>   - The format selector's own displayed value rendered in the browser's native text color instead of this design system's white, a real cross-browser `<select>` quirk affecting *every* dropdown in the app, not just this one, fixed at the shared `.ui-select` rule (`appearance: none` plus an explicit custom dropdown arrow, since that property removes the native one too), not patched locally.
>   - The position column had no label at all, Dana: "i'm also missing an indication for the elevation of the color." Added a small "Elevation" header above it.
> - **Scene section grouped** (2026-10-28): Light, Shadows, Shine, Grid and View, each under a bold title and a hairline divider.
> - **Walk mode, 2026-10-28:** long-press to walk (a still press of 250 ms walks forward, dragging then steers; a quick drag only looks), replacing click-to-walk; a Speed slider (×0.5 to ×5, raised to ×10 on 2026-10-30) under the gumball's Zoom, shown only while walking; the eye never sinks below the ground (`[B73]`).
> - **A column list of every color, plus pin-style indicators** (2026-10-21, Dana: "i would want to see all picked colors in a column with their color code," then, from a reference screenshot, "turn the color circles into ramp indicators, so they double as a color and adjusting the ramp... clicking on them the color picker should pop up"):
>   - New `.ui-ramp-list` below the bar: one row per color (base + every stop, ascending by position), each showing a swatch, its code (hex/RGB/HSL, picked via a shared format selector, `formatColorCode()`), and its position. Clicking a row selects that stop, same selection the bar's own pins use.
>   - The old plain circular handles are now Figma-style pins: a rounded-square head (filled with that stop's real color, not a generic indicator) with a small pointed tail touching the bar, sitting above it instead of hanging below. Selected pin gets an accent ring plus a light inset square.
>   - A plain click on a pin (distinguished from a drag by total pointer movement, `CLICK_MOVEMENT_THRESHOLD`) now opens that stop's own native color picker directly, via one shared hidden `<input type="color">` triggered programmatically, not a custom popup, the same real `<input>` `ui/UIElements.tsx`'s own `ColorPicker` already uses elsewhere. The earlier single "currently selected" `ColorPicker` above the bar stays too, now a secondary, always-available way to edit the same selection, not the only one.
>   - Also fixed in passing: `.ui-ramp-list-row`'s hover/selected background referenced an undefined `--color-input-bg` token (silently did nothing), corrected to the real `--color-input-fill`.
>
> **📋 To do**
> - **🧭 Build order, approved 2026-10-21.** Each step is tested by Dana before the next starts. Every new feature gets its controls in design-system components, and the noise menu gets new nested sections: Mask inside each layer next to Modifiers, Plateau at the Terrain level.
>   1. 🟡 **Finish the planet patches**: cross-face balancing, and screen-space-error detail with a Resolution bias and a triangle budget (`[B38]`, `[B39]`, `[S32]`). Built, awaiting Dana's on-screen test.
>   2. 🟡 **Layer masks** (in progress): grayscale mask with Source, Invert, Coverage %, Softness and a Shuffle button (built, untested), one mechanism for calm zones and merged terrain types (`[S31]`).
>   3. 🟡 **Bounded heights:** half built 2026-10-30: Randomize sets Height from frequency, a broad base plus masked layers (`[S35]`). Still to do: a smooth soft limit on total elevation, Randomize sets Height from frequency, a broad base layer plus a mask layer, and detail added by zoom depth against a fixed normalization total. Shape shifting a little with zoom is acceptable (Dana).
>   4. ⚪ **Plateau shaping**, modeled on Gaea's Clamp: Max level, Operation (Clamp or Clip) and Falloff, as a final step in its own Terrain-level section. Flat areas sit at a steady height so water later makes continents.
>   5. ⚪ **Real height scale:** Height as a percent of radius plus a separate Exaggeration dial, ramp meters use true relief.
>   6. ✅ **Undo/redo for settings** (built 2026-11-08, see 06.4), so every control is wired (`[S30]`). It tracks settings and the paint stroke log only, never baked heights or results, the way erosion data is handled.
>   7. ⚪ **Planet cast shadows last.**
> - **⚪ Cast shadows for the planet.** Land chunk side already built (`terrain.glsl`'s `heightmapShadow`, see `[B35]`). 🧭 Planned, not built, last in the build order above: reuse that march per patch, with the light converted into the patch's own flat frame (📚 Snyder and Nowrouzezahrai 2008). ⚠️ Shadows would stop at patch borders and ignore the planet's curvature, which could read as new seams, so judge by eye before considering a horizon map.
> - **⏸️ Camera auto-framing.** Not a priority, since the gumball's zoom compensates.
> - **🟡 Base color is now an ordinary ramp stop** (Dana, 2026-10-21: starts at 0 but can be dragged, "pretty standard"). The ramp is one list of equal stops (2 to 8, one color if just one is wanted via Base color). Base color is only the flat color used when Color by elevation is off. Old saves convert on load via `rampHasBase`. Built, not yet tested. Also: swatches have a minimum width and the elevation field hugs its number.
> - **🟡 From Dana's 2026-10-21 testing, all built, untested**, logged in `ISSUES.md`: Resolution seems fake past about 1024 (`[B45]`), the Frequency cap of 20 (`[B46]`), Resolution changes rebuilding the whole planet (`[B47]`), the mask problems (`[B48]`, redesigned) and tooltips (`[B49]`).
> - **🧭 Undo/redo for every action, not just paint strokes** (Dana, 2026-10-21: Cmd+Z must not leave a deleted ramp color gone). Agreed, not built: one shared snapshot history, see `[S30]` in `SPEC.md`. Actions that change the planet's look come first. Randomize and Shuffle are each one undo step. Last in the build order above, tracking settings and the stroke log only.
> - **🟡 Tooltips built** (2026-10-21, untested, `[B49]`): black through a new design-system token, wrapped, and kept inside the window by one shared placement function.
> - **🟡 Noise slider ranges widened, built** (Dana approved 2026-10-21, untested). Frequency 0.1 to 500 on a log scale, Octaves 1 to 12, Persistence 0 to 1.5, Lacunarity 1 to 6, Warp 0 to 10, Terrace 2 to 64, layer Height -10 to 10, seed unchanged at 0 to 1000. Rule from Dana: Randomize follows these ranges and is never hardcoded (`[S35]`). The Slider has a log scale option. Layer Height -10 to 10 is an unsourced audit recommendation, to revisit after the total is normalized. 🧭 Unit decision (Dana fine with it): a layer's Height has no unit today, so when the bounded-heights step is built it is shown as a percent of the planet's maximum elevation, -100 to 100.
> - **🟡 Noise engine built** (Dana, 2026-10-21, `[S36]`, untested): Hoskins' float-only hash replaces the sin-based one (constants typed from memory, to verify), octaves fade by sample spacing (`NYQUIST_FADE_MIN` 0.25 and `NYQUIST_FADE_MAX` 0.95 as tunable values, applied before the Ridged fold), and the sum is normalized by the full series so coarse octaves stay identical at every depth. The seed is now a whole-cell lattice shift, which fixed a float loss that may have caused some stair-stepping. No local origin per patch is needed at depth 8. Saved planets look different, accepted.
>   - ⚪ Second pass, approved: fade Ridged, Terrace, domain warp and Voronoi. Amplitude fade alone is not enough after a nonlinear step, so the plan fades the octave before it and softens step edges only as wide as the sample spacing (Terrace best supported, warp and Voronoi inferred, all tunable). Dana: no change to the intended hard look.
>   - Build order now: Dana tests this batch, then fixes, docs and a commit, then the second pass, the fractal type selector, bounded heights, plateau shaping, height in meters, undo/redo and planet shadows.
> - **🟡 Missing standard noise controls built** (Dana, 2026-10-21, untested): noise Offset, Stretch X, Y and Z, Voronoi Jitter and Distance, warp scale, warp octaves, and ridged Offset and Gain, each in the shared ranges table with tooltips. Rotation is skipped. A clamp on a layer's output belongs to the bounded-heights step.
> - **❓ Fractal type selector** (awaiting Dana's go; a setting inside the Octaves modifier, not a separate modifier: Octaves sets how many stacked copies there are, the type sets how they combine): Blender's Multifractal, Hybrid, Hetero terrain and Ridged multifractal recurrences are documented, and Hybrid and Hetero give smooth valleys and rough peaks, a regional variation from one control. Billow and Strata formulas are not documented, so they are left out. These types are unbounded and need renormalizing, which ties into the bounded-heights step.
> - **⚪ Audit the Erosion sliders' ranges** after this round (Dana, 2026-10-21). Not started.
> - **🟡 Mask redesign built** (Dana, 2026-10-21, untested, `[S31]`, `[B48]`): each layer owns its mask pattern (type, seed, frequency, with Coverage, Softness, Invert and Shuffle), there is no layer picker, and the Mask section left the noise menu. Several selected layers are edited together with the same values. Coverage is a percentile of the pattern on a 64 by 64 grid per cube face. Old masks migrate, taking the old source's type, seed and frequency but not its modifiers. ⚠️ The mask pattern has no octave fade, so a high mask frequency may shimmer at a distance.
> - **🟡 Design-system additions built** (2026-10-21, untested): a reusable popup, accordion tooltips and a mask icon. ⚪ A generic preview thumbnail is not built, since there is no per-layer picture to show and it needs its own render. ❓ Dana: do you want it as a later design-system item?
> - **🟡 Mask editing on the layer row built** (decided 2026-10-21, untested): a mask icon beside the eye, lit in the accent color when the layer has a mask, opens a popup (`ui/MaskControls.tsx`) with the mask pattern, Seed, Frequency, Invert, Coverage, Softness and Shuffle. The title names the layer, or says how many layers are being edited. The old source guard is gone, see `[B41]`. A group mask or mask layer may come later, see the ideas section.
> - **🧭 Height becomes meters** (decided 2026-10-21, `[S33]`): a max elevation in meters plus a display-only Exaggeration, replacing `[S15]` when the height scale step is built.
> - **🟡 Patch cache and refinement built** (`[B44]`, 2026-10-21, untested): hidden patches are cached, not discarded, a replaced patch stays drawn until its replacements are built, and merging back happens farther out than splitting. ⚠️ Risks: neighbors can differ by up to 3 depth levels while old patches are retiring (skirts should hide it, unseen), and at Resolution 2048 the working set exceeds the cache, so rotating still rebuilds. The over-budget distance lowering has no hysteresis.
> - **🟡 Planet plumbing built** (`[B45]`, `[B47]`, 2026-10-21, untested): every patch bake already passed its sample spacing, so the octave fade takes effect. A Resolution change refines or coarsens patches in place and a radius change still flushes. A patch bakes 65 samples until depth 5, then 129, then 257, within a texel cap (`PATCH_BAKE_SAMPLES_MIN`, `PATCH_BAKE_SAMPLES_MAX`, `PATCH_BAKE_GROW_FROM_DEPTH` of 6, cache cap 4 million texels), Dana's unsourced inference, so all tunable. Verified in a Node harness: no holes, 66 of 66 patches held on refine, nothing baked on coarsening. ⚠️ Risks: brief cracks mid-change and between neighbors at different depths (skirts only), and Resolution 2048 memory is bounded only by the triangle budget.
> - **🟡 Higher-resolution baking by depth** is built as part of the planet plumbing above. The mesh grid stays at most 64 vertices, so the extra samples sharpen lighting, color and bump, not geometry.
> - **⚪ Frustum culling for planet patches.** Only horizon culling is built, so patches outside the camera's view still build at full detail.
> - **⏸️ Patch-aware Wireframe** stays deferred (Dana, 2026-10-21: "we're doing shaded for now").
> - **🟡 Planet detail follows screen-space error, Resolution is a detail bias** (Dana, 2026-10-21), `[B38]`, `[B45]`, `[B47]`, `[S32]`: zoom sharpens automatically, the slider (0.25x to 8x, default 1x) pushes further where pixels warrant it, and zoomed out costs nothing. Replaced the uniform minimum floor, which forced up to 384 patches at startup. Built, untested. First in the build order above.
> - **🟡 Stale stitching fixed, awaiting test** (`[B39]`): a kept patch now rebuilds its geometry when its neighbors' detail changes (`planet/PlanetPatchRenderer.ts`). Cross-face balancing is still to build, not conditional.
> - **🟡 Ramp elevation in meters** (2026-10-21), built, not yet approved. Stops now show and accept elevation in m, calibrated to the terrain's real range times Height % of Radius/Size. ❓ Open, Dana's call: the result reads as hundreds of km because the terrain is drawn about 100× Earth's proportions. Either keep it literal, or adopt vertical exaggeration (📚 CesiumJS's convention: real elevations, visual stretch only) with a new max-elevation setting. Also blocked on `[B36]`/`[B37]` in `ISSUES.md`.
> - **🧭 Realistic planetary height scale** (Dana, 2026-10-21: the scale is too much to reflect a planet, so the noise must match). Direction: normalize all height noise to a planet scale to tame extremes (it looks like a virus), and give the planet large-scale variance with masks, plateaus and merged terrain types. Folded into build order steps 2 to 5 above. The terrain is drawn at about 100× Earth's relief ratio. 📚 Earth is about 0.14% and Mars about 0.6%. Sources in `REFERENCES.md`.
> - **🟡 Planet and Terrain merged into "Planet Terrain"** (Dana, 2026-10-21: "all terrain does is trigger the contextual left menu for noise gen terrain"). Built, not yet tested. The Terrain stage row is gone, and any click on the Planet Terrain header shows the noise controls and highlights it as the active stage. ❓ Terrain's Enabled toggle went away with its row. Whether it should come back, and where, is unconfirmed.
> - **~~❓ The ramp's position shows as a bare 0-100%, not a real elevation number~~** (superseded by the line above) (Dana, 2026-10-21: "how's % reflect elevation? i need actual numbers").
>   - That percentage is a fraction of the planet's real elevation range, but that range (`sharedUniformsRef.current.elevationMin/Max`) currently only exists inside `scene/SceneCanvas.tsx`, it was never plumbed up to the React UI layer (`ui/Panel.tsx`/`ui/panels/ColorRampEditor.tsx`) at all.
>     - Real next step: expose the live range up to the panel (the existing `getElevationRange()` imperative-handle method already returns it, the gap is wiring it into UI state, not computing it fresh), then decide the actual open question, Dana's call: show the raw dimensionless elevation value, or convert it into a real physical unit (height is already tracked as a % of context elsewhere in this app, `heightScale`/`radius`/`effectiveHeightScale`, see `voxel/landChunk.ts` and `scene/SceneCanvas.tsx` for the existing conversion).
>   - Not started.

#### 07.5 · Shared gumball · 95%

*One navigation widget that drives one or two views.*

> **✅ Done**
> - One instance driving one or two cameras. Click a pane to target it, shift-click to drive both. Each target carries its own reference distance, so zoom scales correctly for either scale (2026-09-23).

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
░░░░░░░░░░ 0%

*Classifying each point of the terrain into a biome from its own conditions.*

🧭 Biome classification from elevation, slope and climate, the way Minecraft's multi-noise source or a Whittaker diagram does. Split from the old combined Color/Biome stage once color turned out to need its own shader.

> **📋 To do**
> - Everything.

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
> - Color by climate and biome (moss and algae by wetness and slope come first, see Next in order).

---

## Stage 12 · Population
░░░░░░░░░░ 0%

*Placing trees, rocks and settlements by rule rather than by hand.*

🧭 Rule-driven placement of trees, rocks, water and eventually settlements from the terrain's own data, typically by Poisson-disc sampling for natural spacing. Not hand-painted. Depends on Biome.

> **📋 To do**
> - Everything.

---

## Stage 13 · Events / Natural Disasters
░░░░░░░░░░ 0%

*Floods, droughts, eruptions and earthquakes, each a run of the erosion engine.*

🧭 The direct answer to the project's concept: very different worlds, each with natural disasters you can generate. Each disaster is a parameterized run of Erosion's engine rather than its own effect. A flood is extreme localized hydraulic erosion; drought is wind and thermal; an eruption is radial uplift; an earthquake is a fault discontinuity. Blocked on Stage 08's engine.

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
> - **Sections:** every section is an accordion, closed by default; on/off switches sit in headers (Atmosphere, Water, Moons, each modifier) or on a title line (Grid); the modifier tabs became nested sections; nested sections lost their left line (2026-10-30).
> - **New design-system pieces:** the hue slider (Shadow hue, styled as the color ramp's bar, on its own row), the lock icon (at the row's edge), the bare switch and the title line with a switch; color swatches aligned on the right; Clouds and Moons header switches; each moon's own Texture, Halo and Inner glow, inline when there is one moon (2026-10-30).
> - **Navigation:** Space + drag pans in both views, beside Shift + drag (2026-10-30).

---

# 💡 Potential Features / Ideas

*Not scheduled. Reference material so it does not live only in chat.*

- **Voxel rendering generalized beyond the chunk**, including the planet itself.
- **Heightmap resolution as a user control.** Currently one fixed size for the whole shared pipeline.
- **Topography-line overlay**, contour lines on the surface as a guide. Standard in this category of tool.
- **❌ No node-based UI.** Explicit decision. The panel structure is correct; not building a node graph like World Machine or Gaea.
- **Group mask.** Layers would gain groups: a folder row in the layer list that layers can be dragged into. The group row gets its own mask icon, opening the same mask popup, and the mask applies to everything inside the group. 📚 Photoshop's convention, with sources in `REFERENCES.md`. Not scheduled.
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
- **⚪ Saved planet setups** (Dana, 2026-10-21: "desert planet, jungle planet, gas planet... procedurally created"). A setup is one saved bundle of settings (noise layers, height, color) that can be loaded in one click, and the generated ones come from the same "continuous axes" idea in the line below, not hand-authored. ❓ Whether to save color palettes as their own thing first: a palette is just a named ramp (the same stop list the ramp editor already edits), so a setup would point at one. Recommended yes, small and independent, once the ramp has settled. Not designed.
- **Rule-driven placement** of water and vegetation, once Biome exists.
- **Gating**, disabling a stage until its input exists.

---

## Narrative Ideas

*Early brainstorm, 2026-09-02. Storytelling as another procedural system rather than authored content.*

- **Population growth.** Place population, choose a starting development level, let it progress along the timeline.
- **AI backstory.** A language model writes a backstory for each planet from its procedural settings. Not built.
- **Apocalyptic scenarios**: nuclear strike with configurable radius and fallout, meteor impact, climate change as slow degradation, ice age, volcanic eruption.

---

# 🧭 Code index

*The code map moved to `CODE-INDEX.md`, which is updated with every milestone and before every handover.*
