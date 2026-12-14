<!-- nav:start -->
[← 🌿 Biome plan](BIOME-PLAN.md) · [🏠 README](../README.md) · [🏞️ River plan →](RIVER-PLAN.md)

<details>
<summary>📂 <b>All docs</b></summary>

- [🏠 README](../README.md), start here: what the project is and how it works
- [🗺️ Roadmap](ROADMAP.md), where it stands and what comes next
- [📐 Spec](SPEC.md), what the system is, and the decisions behind it
- [🐛 Issues](ISSUES.md), bugs, open and fixed
- [🌿 Biome plan](BIOME-PLAN.md), life on the planet and how it evolves
- **🎬 Demo plan**, the final demo, act by act *(you are here)*
- [🏞️ River plan](RIVER-PLAN.md), the chunk rivers (paused)
- [🧵 Skirts bug](SKIRTS-BUG.md), a solved case study, kept for its diagnostics
- [📅 Weekly pushes](WEEKLY-PUSHES.md), the graded weekly reports
- [📚 References](REFERENCES.md), every outside source and what was taken from it
- [🧭 Code index](CODE-INDEX.md), where every part of the code lives

</details>
<!-- nav:end -->

# Demo Plan

`Last updated: 2026-12-02`

*The final demo: one story from a blank planet to walking in an evolving forest, and what is still to build for it.*

> [!NOTE]
> The thread: one seed grows a whole world, and the view zooms from the planet down to a single plant and watches it change over time. Each act shows a level is procedural (made from rules and numbers, not drawn) and scalable (the same systems at every size).

---

## 🎙️ Narration

*What Dana says over the 3:30 video at the final review, by section, as approved 2026-12-02.*

**Intro**
- This is a generator for alien planets and the life on them. You play creator: you set a planet's starting conditions, then watch what grows from them. Each planet works like an experiment, a way to discover worlds you wouldn't have imagined designing by hand. Everything you'll see is procedural, from the whole planet down to a single plant at eye level.

**Planets**
- The terrain is built from layers of noise. Each layer carries its own mask that decides where on the planet it applies, so continents, mountains and plains sit apart the way real terrain does.
- An erosion filter then carves branching gullies and ridges.
- Water colored by its depth, waves driven by the wind and tides pulled by the moons. The climate sets how wet and hot the world is, and the atmosphere wraps it in haze and clouds. Randomize rolls a few hidden drivers, like how rugged or how stormy a world is, so every new planet comes out coherent.

**Flora planet**
- An example of a hospitable planet I made. I set its ground, its climate and its colors, then grew life from those conditions: first algae and moss, then grass, trees and shrubs.

**Tree builder**
- Every plant starts as a species. You can build one by hand or randomize it and then tweak it. The trunk, the branches, the leaves and the kind of plant are all generated from a set of genes.
- Every plant also goes through its life stages, from sprout to adult to old. Vary mutates a species' genes into a related variant, so you can build a whole family of species that will later evolve and mutate over time.

**Walk mode**
- After building the trees, they're placed procedurally on the ground.
- Each plant grows according to sunlight, moisture and slope.
- Each tree species and its variants claim their own territory and grow in stands, dense hearts with clearings between them, clustered tight or loose by their genes.
- Every tree is at its own stage of life: sprouts, adults, old trees and dying ones, each replaced by the next generation.

**World Clock and debug layers**
- The World Clock is how the planet moves through long stretches of time, with the goal of imitating evolution.
- For now, the trees' life cycles are built: press Play and they grow, age, die and are replaced by new ones, across a thousand years.
- *(debug view)* Behind the scenes, I used debug layers to keep a world this size running.
- The patch view shows how the ground loads in pieces that gain detail as you come closer, the plant map shows where plants are placed, and the timing view shows what each part costs to draw.

---

## 🎬 The story, act by act

*Each act: what to show, then what it proves. Status signs as in the docs conventions.*

**0. A blank planet** ✅
- Show: a fresh project or a blank template, the default planet, then Randomize two or three times.
- Proves: the same system generates different planets.

**1. The planet from noise layers** ✅
- Show: switch on the terrain's noise layers one at a time; the shape changes live.
- Proves: procedural at planet scale.

**2. The planet's systems** ✅
- Show: erosion, climate (heat and rain), water and sea level, the atmosphere (sky, clouds, moons) and tides.
- Proves: layered simulations, each built on the last.

**3. From planet to chunk** ✅
- Show: Select Area, drag a square; it becomes the land chunk, the same ground at far finer detail.
- Proves: scalable, the same data refined down to meters.

**4. From terrain to biome** ✅
- Show: Biome on; algae by water, moss by wetness and slope, grass where the climate fits; then trees and shrubs placed by territories, stands and clearings.
- Proves: life follows from the terrain and climate.

**5. Species made of genes** ✅
- Show: the Tree view, its families, gene sliders, Vary, and one species at its three ages.
- Proves: every plant is generated from numbers, so a species can change.

**6. Growth and evolution over time** 🟡
- Show: play the World Clock; the life grid grows, forests spread out from their stands, plants grow from young to adult.
- Built: the World Clock with the life grid and erosion as tracks.
- Built (2026-12-01): trees and shrubs on the clock in generations, born, grown, old and dead (`[S103]`). Species mutating over time is described as next, not shown.
- Built (2026-12-01): Play moves the trees from the playhead to the Trees bar's end in 20 s; the biome holds its look and regrows once on pause, so its own growth is shown by typing years.
- ⚠️ The far forest color ignores the year (`[B250]`): record this act near the ground.
- Proves: the world changes over time, the project's center.

**7. Walking in it** ✅
- Show: walk mode, side panels hidden (the eye button, H); walk through the forest, then let night fall: glow, fireflies, night colors.
- Proves: from the whole planet down to standing in the grass, all generated.

**8. Back out** ✅
- Show: leave walk mode, zoom out to the planet; optionally reroll to show the same pipeline making a new world.

---

## ▶️ The demo page

*`localhost:5173/demo.html`: each act scripted to run on its own, pressing the app's own controls, so it can be recorded as if built on screen.*

1. Pick an act from the menu and wait for its setup; frame the camera if needed, start recording, press Space.
2. Space pauses and resumes (the pause line names the step); 1 to 4 or the buttons at the top set the speed (0.5x to 4x) while it runs.
3. Esc stops the act and brings the menu back (in walk mode, the first Esc leaves walk mode); the menu also returns when an act ends.
4. Nothing is saved on the page, so Flora and every project stay as they are.

> [!IMPORTANT]
> 🟡 Dana, 2026-12-01: the acts as built don't yet show the world being made. Planned, waiting for her picks: Flora built from a blank planet with every value sliding to its saved number, camera moves that zoom in on details, and the World Clock played in walk mode. See the handover in `ROADMAP.md`.

## 🗂️ Using the templates

*Templates live in Project Settings: Create template, Edit template, New from template.*

1. Act 0 runs on a blank template or a fresh project.
2. Acts 1 to 8 run on Dana's template (Flora), opened with New from template so the original stays untouched: the autosave writes to whatever project is open.
3. The order shows both sides: the blank start proves it is procedural, the template proves it can be art-directed.

---

## 🧭 Before the demo

*In order. Bugs and their details live in `ISSUES.md`.*

1. ✅ Commit what is built.
2. ⚪ Walking smoothness: the height-copy stalls and constant plant detail switching (`[B239]`, `[B220]`).
3. ✅ Trees and shrubs on the World Clock (act 6). The far forest color still ignores the year (`[B250]`).
4. ⚪ The gray band after a map landing (`[B214]`), seen in act 7.
5. ⚪ A fixed route rehearsed: the planet seed, the square to select, the walking spot.

> [!IMPORTANT]
> ❓ Lava and Ice planets are not built. Recommended: leave them out and mention them as planned.

> [!IMPORTANT]
> ⚠️ The biome's life grid still regrows on a clock change (seconds); trees change in place in milliseconds. Smooth playback of both needs the stored eras deferred on the roadmap.
