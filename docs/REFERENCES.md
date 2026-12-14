<!-- nav:start -->
[← 📅 Weekly pushes](WEEKLY-PUSHES.md) · [🏠 README](../README.md) · [🧭 Code index →](CODE-INDEX.md)

<details>
<summary>📂 <b>All docs</b></summary>

- [🏠 README](../README.md), start here: what the project is and how it works
- [🗺️ Roadmap](ROADMAP.md), where it stands and what comes next
- [📐 Spec](SPEC.md), what the system is, and the decisions behind it
- [🐛 Issues](ISSUES.md), bugs, open and fixed
- [🌿 Biome plan](BIOME-PLAN.md), life on the planet and how it evolves
- [🎬 Demo plan](DEMO-PLAN.md), the final demo, act by act
- [🏞️ River plan](RIVER-PLAN.md), the chunk rivers (paused)
- [🧵 Skirts bug](SKIRTS-BUG.md), a solved case study, kept for its diagnostics
- [📅 Weekly pushes](WEEKLY-PUSHES.md), the graded weekly reports
- **📚 References**, every outside source and what was taken from it *(you are here)*
- [🧭 Code index](CODE-INDEX.md), where every part of the code lives

</details>
<!-- nav:end -->

# 📚 References

`Last updated: 2026-12-14`

*Every outside source this project relies on, with what it is and what was taken from it. Cited once here, linked from everywhere else.*

> [!NOTE]
> Grouped as **conceptual** (ideas and framing), **visual** (look and reference imagery) and **computational** (methods, algorithms and implementations used in the tool).
>
> A source is listed only once it has actually been read and used. Something mentioned in discussion but never verified is marked ⚠️ and says so.

---

## 🧠 Conceptual

*Ideas and framing. Gathered mostly in response to the class feedback that the project read as 3D terrain software rather than a procedural system.*

**Node-graph pipelines where output flows downstream** · World Machine, Gaea · `framing`
- Changes upstream recompute everything below them live, which is what makes a pipeline causal rather than a set of parallel panels.
- The reference for the stage structure adopted here, and already this project's source for blend-mode conventions.
- *[World Machine](https://world-machine.com/) · [Gaea docs](https://docs.quadspinner.com/Guide/)*

**Climate as a named stage before Biome** · `naming and ordering`
- Confirms "Climate" rather than Atmosphere or Weather as the established name, sequenced after erosion and before biome classification.
- Settled both the stage's name and its position rather than either being invented.
- *[World Machine's wetness documentation](https://help.world-machine.com/?p=92) · [AutoBiomes](https://cgvr.cs.uni-bremen.de/papers/cgi20/AutoBiomes.pdf) · [a multi-biome pipeline](https://cgvr.cs.uni-bremen.de/theses/finishedtheses/multibiom/)*

**Biome classification from elevation, moisture and temperature** · `method`
- How a production system turns continuous values into discrete biomes. Minecraft matches five parameters per location against each biome's ideal values.
- The model for Stage 10.
- *[Red Blob Games, polygonal map generation](https://www.redblobgames.com/maps/polygon-map-generation/) · [Minecraft's noise generator](https://minecraft.fandom.com/wiki/Noise_generator)*

**Procedural planets end to end** · Sebastian Lague · `framing`
- Noise layering through biomes to water, close to this project's own scope.
- Terrain Randomize's layer roles (broad continents, ridged mountains, detail; `[S35]`). ⚠️ Recalled from the series, not re-watched.
- *[Procedural Planets playlist](https://www.youtube.com/watch?v=QN39W020LqU&list=PLFt_AvWsXl0cONs3T0By4puYy6GM22ko8)*

**Simulations that play themselves** · Ian Cheng, *Emissaries* · `framing`
- Live simulations of ecosystems and communities built on a game engine, where the story comes out of agents rather than being written.
- The project's anchor reference since the 2026-10-26 change of direction: a world you set up, then watch evolve.
- *[MoMA, Ian Cheng: Emissaries](https://www.moma.org/calendar/exhibitions/3656). Read 2026-10-26*

**Evolved alien plants** · Karl Sims, *Panspermia* · `framing`
- An animation of an alien plant life cycle, made with Sims's own artificial evolution of plant forms.
- The second anchor reference, for the evolving plants planned on the land chunk.
- *[Panspermia](https://www.karlsims.com/panspermia.html). Read 2026-10-26*

**Being anything, at any scale** · David OReilly, *Everything* (2017) · `framing`
- A simulation game where you can become any of its lifeforms and objects, from sand grains to whole galaxies, moving between scales. It plays itself when left alone, and is narrated by Alan Watts's lectures.
- Its look: simple low-poly models in soft, warm light and hazy pastel skies, and animals that roll end over end instead of walking. Its scattered objects on open, soft-colored ground sit close to this project's 2.5D direction.
- An inspiration for the concept (Dana, 2026-10-28): a world that runs on its own, seen at every scale from the planet down to the ground.
- ![](references/everything-objects.png) ![](references/everything-deer.png)
- *[Wikipedia, Everything (video game)](https://en.wikipedia.org/wiki/Everything_(video_game)); [CBC Tapestry, playing Everything](https://www.cbc.ca/radio/tapestry/philosophy-and-tech-1.4659355/playing-everything-a-video-game-explores-your-place-in-the-universe-1.4659366). Search summaries 2026-10-28, not read in full*

**Seed-driven worlds that stay coherent** · Sean Murray · `framing`
- One system producing wildly different but coherent worlds, which is the basis for generating themes from continuous axes rather than authoring them.
- ⚠️ On GDC Vault; no stable direct link found.
- *"Building Worlds Using Math(s)" and "Continuous World Generation in No Man's Sky"*

**Master-detail navigation** · `UX pattern`
- An established named pattern for complex navigation, with accordions a recognized variant of the master pane. The basis for the left panel being the pipeline.

**Timeline conventions in editors** · Premiere, After Effects · `UX pattern`
- The time ruler sits above the content, and is the only place the playhead can be dragged, so a drag can never grab the content underneath it.
- Zoom anchors on the pointer rather than on the left edge, with keys for stepping the zoom and one for fitting the whole range.
- Taken for the ruler's behavior only. Placement is not taken: this project's timeline appears with the stage that uses it rather than sitting under the viewport permanently.
- *[Premiere's timeline panel](https://ittrainingcontent.iu.edu/training/proba/files/pc/understanding-timeline-panel.html) · [why the playhead is ruler-only](https://creativecow.net/forums/thread/click-anywhere-in-timeline-to-move-playhead-cti-an/) · [timeline zoom](https://filmora.wondershare.com/video-editing-tips/premiere-pro-how-to-zoom-in-on-timeline.html). Read 2026-10-13*

---

## 🎨 Visual

**Multi-stop gradient ramp editor** · Blender Color Ramp · `UX pattern used`
- A horizontal bar; each stop has its own position and color; drag a stop to reposition it, an Add control inserts a new one, a Delete control removes the selected one; Linear is one of several interpolation modes between stops.
- The convention `ui/panels/ColorRampEditor.tsx` follows: drag along the bar, click empty space to add (sampling the ramp's own current color there), delete the selected stop, linear interpolation. Base color stays the fixed stop at position 0 (Dana, 2026-10-13), not a separate control.
- *[Blender Manual, Color Ramp Widget](https://docs.blender.org/manual/en/4.1/interface/controls/templates/color_ramp.html). Verified 2026-10-20.*

**Art direction: between No Man's Sky and Sable** · Dana's reference images, 2026-10-27 · `direction`
- Bold, alien palettes and hazy light from No Man's Sky, drawn with Sable's soft gradients and simple shapes; not photo-real, no toon outlines. Monument Valley stays the reference for color rules.

**Monument Valley, color rules** · `reference`
- Calm, limited palettes with clear rules: a few related hues per scene, soft value steps, one accent. The reference for coloring rules, kept less simple here (Dana, 2026-10-26 and 2026-10-27). No images saved yet.

**Gris** · `reference`
- Watercolor-soft gradients, large calm color fields, and color used as mood: supports the soft sky ramps and limited palettes. Color inspiration: warm coral against cool teal, pastel pink and blue skies, deep red with sage green.
- ![](references/gris-hands.png) ![](references/gris-sky.png) ![](references/gris-forest.png)
- Landscape (red desert): layered ridges fading into a pale haze toward the horizon, one hue in many values, a soft white sun. ![](references/gris-red-desert.png)

**Outer Wilds, forest planet** · `reference`
- Thick haze fading distance into the sky color (aerial perspective), a large glowing sun, planets of very different sizes.
- ![](references/outer-wilds-forest.png)

**Sable, sunset and desert** · `reference`
- Soft gradient skies pale at the horizon, strong haze on distant cliffs, a sun with a soft halo, simple soft-edged clouds, a limited palette; striped rock strata on cliffs (for terrain shading).
- ![](references/sable-sunset.png) ![](references/sable-desert.png)

**No Man's Sky, water** · `reference`
- Saturated turquoise, clear to the bottom, sharp sun sparkles.
- ![](references/nms-water.png)

**No Man's Sky, skies and palettes** · `reference`
- A pink hazy sky with a large moon; thick one-color glowing haze with silhouettes and sun bloom; complementary colors across land, clouds and water (orange land, purple clouds, lilac water).
- ![](references/nms-pink-sky.png) ![](references/nms-yellow-haze.png) ![](references/nms-complementary-palette.png)

**No Man's Sky, moons and planets in the sky** · Dana's reference images, 2026-10-27 · `reference`
- The moon style Dana wants, a mix of a flat glowing disc and a textured planet: a thin bright rim along the edge, strongest on the sun's side; washed toward the sky color so the sky shows through; bumpy, cracked relief that catches the light; soft, low-contrast lighting; high in the sky. Several bodies of different sizes and a ringed planet (image 2) are for planets in the sky later.
- ![](references/nms-moon-rim.png) ![](references/nms-ringed-moons.png) ![](references/nms-textured-moon.png)

### Terrain shading look

*Dana's reference images for the land shader layers, 2026-10-28.*

**Journey's sand shader** · Alan Zucconi · `considered`, for desert regions
- A multi-part breakdown of how Journey shades its sand. Part 5, read: a glitter of grains, each a random normal from a noise texture that glints only when it mirrors the light into the eye (`R = reflect(L, G)`, compared with the view past a threshold). Part 3 not yet read.
- Noted by Dana (2026-10-31) for the land shader, once terrain variation gives the planet desert regions.
- *[Zucconi, Journey Sand Shader, part 3](https://www.alanzucconi.com/2019/10/08/journey-sand-shader-3/) · [part 5, glitter](https://www.alanzucconi.com/?p=10059), part 5 read 2026-10-31.*

**No Man's Sky, terrain color per planet** · `reference`
- Terrain color sets each planet apart: one dominant hue per world, with accents by rule. Dana finds the colors a bit too strong, which is where the softness of Gris and Sable comes in.
- ![](references/nms-planet-collage.png) ![](references/nms-red-volcanoes.png) ![](references/nms-red-plains.png) ![](references/nms-orange-haze.png)

**Sable, layered haze** · `reference`
- Gentle, overlaid landscapes: haze and distance coloring stack the land in soft layers.
- ![](references/sable-pink-desert.png) ![](references/sable-violet-cliffs.png)

**Gris, gentle layers** · `reference`
- The gentle, overlaid style of the landscape, not its hand-painted watercolor technique.
- ![](references/gris-red-mountains.png)

**Monument Valley, unexpected shading colors** · `reference`
- Shadow colors that are harmonious yet unexpected set the scene. Monument Valley picks them by hand; here they come from a procedural rule (the Shadow hue, then the palette stage).
- ![](references/monument-valley-palette.png) ![](references/monument-valley-fog.png) ![](references/monument-valley-violet-shadows.png)

**No Man's Sky, alien flora** · `reference` (biome)
- One strong hue per planet carried into the plants, with an accent in its complement or a neighbor; plant forms are alien (bulbs, bells, spirals, tentacle crowns), never Earth species. Stylized: clean shapes, soft gradients, little photographic detail.
- ![](references/nms-glowing-alien-flora.png) ![](references/nms-alien-trees.png) ![](references/nms-tree-moss-cliffs.png)

**No Man's Sky, ground under the plants** · `reference` (biome)
- Under and between the plants the ground carries a colored, lightly textured layer (moss or algae tone) that blends softly into soil, so the soil shows through at the edges; simple, not complex. Coverage follows the land: carpets on flats and lower slopes, bare on ridges and rock.
- ![](references/nms-textured-ground-under-leaves.png) ![](references/nms-red-ground-cover.png) ![](references/nms-ground-pattern-mushrooms.png)

**No Man's Sky, rocks with grass and moss** · `reference` (biome)
- Ground cover sits around and on top of rocks where it is sheltered; rock faces stay bare.
- ![](references/nms-rocks-grass-moss.png)

**No Man's Sky, a planet close to ours** · `reference` (biome)
- Warm sky, olive and rust land, violet trees, a turquoise lake with orange shores: one palette with a complementary accent, soft painted ground color, life read from afar as color patches.
- ![](references/nms-lake-planet-style.png)

**No Man's Sky, stylized grass** · `reference` (biome)
- Thick, simple blades in two or three palette hues, clumped, with flat soft shading.
- ![](references/nms-stylized-grass.png)

**Moss, how it reads** · Moss (Polyarc), a stylized Unity scene, a photo · `reference` (biome)
- Moss has relief (rounded cushions lit on top, shaded below), a velvety surface lighter at the tips, and soft fuzzy edges into soil; clearly lighter and more saturated than the dirt it sits on. It gathers on flats, around rocks and on logs, with plants on top of it.
- ![](references/moss-game-teal-carpet.png) ![](references/moss-game-forest.png) ![](references/moss-stylized-unity-scene.png) ![](references/moss-on-log-photo.png)

**Where moss grows** · bryophyte ecology · `method planned`
- Needs a stable surface, moisture that stays, light that isn't harsh and mild temperature; richest near water, thick on trees and boulders in forests, on the shaded side of trunks and rocks (sun dries it); forest-floor moss tolerates deep shade and colonizes logs, trunks and rocks.
- *[ANBG, bryophyte habitats](https://anbg.gov.au/bryophyte/ecology-habitats.html) · [ANBG, micro-habitats](https://anbg.gov.au/bryophyte/ecology-habitats-micro.html) · [USDA Forest Service, Evans 2012](https://www.fs.usda.gov/pnw/pubs/journals/pnw_2012_evans.pdf). Read 2026-11-10*

---

## ⚙️ Computational

**Rockfall reach: the shadow angle** · Evans and Hungr 1993, via USGS and NHESS · `method used`
- Fallen rocks stop where a line from the cliff above, at the shadow angle, meets the ground; published values run 27° to 37°. Used as Props > Reach (default 30°) for rocks below cliffs (`[S91]`).
- *[USGS Yosemite rockfall report](https://pubs.usgs.gov/of/1998/ofr-98-0467); [NHESS 2011](https://nhess.copernicus.org/articles/11/819/2011/nhess-11-819-2011.pdf). Search summary 2026-11-11*

**Fall sorting on scree slopes** · Bithell et al. 2014 · `method used`
- Larger blocks roll farther, collecting at the foot of a slope, not its top. Behind rocks gathering below cliffs and boulders thinning toward the tops.
- *[Earth Surface Processes and Landforms, 2014](https://www.repository.cam.ac.uk/bitstream/1810/247016/1/Bithell_et_al-2014-Earth_Surface_Processes_and_Landforms.pdf). Search summary 2026-11-11*

**Boulder sizes follow a power law** · boulder surveys (Vesta, comets) · `method used`
- Cumulative counts fall as about D^-3: each doubling in size has about an eighth as many. Rocks are drawn from it in doubling size bands (`rockScatter.ts`); only the shape, not the real-world sizes, is taken.
- *[The boulder population of asteroid 4 Vesta](https://arxiv.org/pdf/2009.00957). Search summary 2026-11-11*

**Clustered points: the Thomas process** · Neyman-Scott cluster processes · `method used`
- Parent points, each with children spread around it by a normal distribution. Used for small rocks around boulders (`CLUSTER_SHARE`). Recalled, not re-read: flagged.

**Convex hulls for rock shapes** · three.js `ConvexGeometry` · `method used`
- The tightest flat-faced shell around a set of points; random points in a box, slab, pillar or sphere give cut rock shapes, then bent by noise (`[S94]`).
- *three.js addons, `ConvexGeometry`, read in `node_modules` 2026-11-11*

**Props sunk and aligned to the ground** · Unreal foliage (Z Offset, Align to Normal) · `method used`
- Placed props are pushed into the ground and leaned with the slope. Used for rocks: 10% of their real height, half the slope.

**Surface-stable fractal dithering** · Rune Skovbo Johansen, Dither3D (2025) · `method used`
- Dither dots stick to a surface yet stay pixel-sized: the pattern's level is picked from how fast the surface coordinates change per pixel, in powers of two with a crossfade. MPL-2.0. Only the level choice is used, written anew on 3D surface points (rocks have no UVs): the rocks' grain.
- *[runevision.com/tech/dither3d](https://runevision.com/tech/dither3d), [github.com/runevision/Dither3D](https://github.com/runevision/Dither3D). Read 2026-11-11*

**Shadow mapping in a custom shader** · three.js `ShadowMaterial` pieces · `method used`
- `shadowmap_pars_vertex`, `shadowmap_vertex`, `shadowmap_pars_fragment`, `shadowmask_pars_fragment` (`getShadowMask`) with `lights: true`; `shadowMap.autoUpdate = false` with `needsUpdate` redraws only on change. A shadow box snapped to whole shadow texels doesn't shimmer (stable shadow maps), and shadows fade at its edge (the shadow distance fade of engines). Used for rock shadows (`[S93]`).
- *three.js source in `node_modules`, read 2026-11-11*

**Precision far from the origin** · eye-relative positions · `method used`
- Float32 on the GPU loses small differences at large coordinates; computing positions relative to the eye keeps them small (three.js's flat shading uses the view position; AGI's "Precisions, Precisions" for the general method). Fixed the rocks' speckled faces (`[B183]`).

**Plant height as an arms race for light** · Falster and Westoby 2003 · `method used`
- Being tall pays only against tall neighbors (a game); height costs stem to build.
- Used: taller variants shade shorter ones; height raises water need (`[S104]`).
- *Falster and Westoby, Trends in Ecology & Evolution 18(7), 2003. [PDF](https://dmorris.lakeheadu.ca/Plantstrategies107.pdf). Search summary 2026-12-14*

**Leaf size follows climate** · Wright et al. 2017 · `method used`
- Leaves are big where warm and wet, small where nights are cold (frost) or where it is dry and sunny, from 7,670 species.
- Used: big leaves need warmth and water (`[S104]`).
- *Wright et al., Science 357, 2017. [Record](https://ri.conicet.gov.ar/handle/11336/34061). Search summary 2026-12-14*

**Crown shape by latitude, light and crowding** · Lindh et al. 2018; Wageningen 2014 · `method used`
- Narrow, tall crowns where the sun is low or growth poor, wide and top-heavy where strong; a flat top catches most light but breaks under snow and wind; crowding favors a higher crown base.
- Used: wide and irregular crowns win in the open, narrow ones with a high base in a crowd, hanging limbs on cold ground (`[S104]`).
- *[Lindh et al. 2018](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6144995/) · [Crown depth as a result of evolutionary games](https://research.wur.nl/en/publications/crown-depth-as-a-result-of-evolutionary-games-decreasing-solar-an/). Search summary 2026-12-14*

**Red pigments as light shields** · review of anthocyanins · `inspiration`
- Red pigment builds under strong light with cold; its protective role is real but contested.
- Used loosely (an alien planet): a shielding hue wins in strong light with cold, the other way in shade (`[S104]`).
- *[Review](https://pmc.ncbi.nlm.nih.gov/articles/PMC9670752). Search summary 2026-12-14*

**Many strategies competing per grid cell** · JeDi-DGVM, Pavlick et al. 2013 · `method used`
- A vegetation model that samples many growth strategies per cell; trade-offs decide whether a strategy survives the cell's climate and how it performs against the others, so selection emerges from competition. The basis for the biome's variants per cell.
- Used: 4 variants per life type share each cell's free space; a new strategy enters small, so a mutant starts from nothing (`[S87]`). Trees and shrubs too, 4 variants per species on a 32 by 32 grid (`[S104]`).
- *[Biogeosciences, 2013](https://doaj.org/article/bce8ccecaa6646aaa307f41a2509d691). Search summary 2026-11-10*

**Mutation each reproductive cycle, competition for resources** · arXiv 1905.10272 · `method planned`
- Evolving plants in a heterogeneous environment: mutations at each reproductive cycle, plants competing for resources.
- *[arXiv 1905.10272](https://web3.arxiv.org/pdf/1905.10272). Search summary 2026-11-10*

**Ecosystem on a grid, coupled with erosion** · Cordonnier et al. 2017 · `method planned`
- Plants in aggregate per cell, as ecologists' global vegetation models do, because individual plants as circles get "computationally costly" beyond about 1 km². Trees and shrubs store count, summed heights and summed ages per cell; grass only a density; dead matter turns to humus at 30% a year.
- Viability per plant type from a hat function per input (temperature with a 6.5 °C/km lapse rate, soil moisture, sun hours with terrain shadow), the lowest one wins (Liebig's law). Yearly: germination in proportion to vigor times free space if unstressed (0.24 saplings/m² for woody plants), growth by vigor, death by self-thinning (coverage above 1), stress and old age; taller layers shade lower ones.
- Used (2026-12-01): its birth, growth and death per year as the trees' and shrubs' life cycles on the World Clock, worked out per spot from the year instead of stepped (`[S103]`); death by crowding and stress not yet.
- Grass (read 2026-12-10): not counted as plants; its vigor becomes a density directly, with no growth or death of its own. Taller layers shade lower ones by reducing sun exposure in proportion to their density, so grass fills open ground and thins as trees grow. Seeds are assumed already in the soil (no spread between cells). Planned for grass on the timeline (`ROADMAP.md`).
- *Cordonnier, Galin, Gain, Benes, Guérin, Peytavie, Cani, ACM TOG 36(4) 134, 2017; PDF in the course folder. Read 2026-11-10*

**Evolving plant shapes from parameter genomes** · Sims 1991 · `method used`
- The genotype is the parameter set, the phenotype the plant grown from it: 21 genetic parameters decide how fast each segment grows, when it buds and in which direction, "grown in arbitrarily small increments for smooth simulation of development". Mutation: genes normalized to 0 to 1, each copied with probability m of adding a random ±d (he used m = 0.2, d = 0.4); two parents can be mated.
- Used: the biome's genes stored 0 to 1 and mutated by his rule, m as the Mutation rate slider, d = 0.4 (`[S87]`).
- Used: tree species' Vary by the same rule, each gene a share of its own range, at the same Mutation rate (`trees/treeGenes.ts`).
- Used (2026-12-01): m as each gene's chance to step per era in species evolution (`[S104]`).
- *[Artificial Evolution for Computer Graphics, SIGGRAPH 1991](https://www.karlsims.com/papers/SimsSiggraph91.pdf). Read 2026-11-10*

**Creep mutation** · genetic algorithms' creep operator · `method used`
- A mutation that nudges a number by a small step around its current value, instead of replacing it with a random one, so offspring stay close to their parent.
- Used: each era's gene steps, sized relative to the gene's own value (`[S104]`). Cited from recall, not re-read.

**Traits pulled toward an optimum** · Hansen 1997, the Ornstein-Uhlenbeck model · `method used`
- Trait evolution as random drift plus a pull back toward an optimum, so a lineage wanders around a stable form instead of drifting away without limit.
- Used: each era pulled a quarter of the way back toward Dana's design (`[S104]`). Cited from recall, not re-read.
- *Hansen, Stabilizing selection and the comparative analysis of adaptation, Evolution 51(5), 1997*

**Distance to the nearest seed on the GPU** · jump flooding, Rong and Tan 2006 · `method used`
- Each cell keeps the nearest seed found so far, checking 8 neighbors at a step that halves each pass, so a 512 grid needs 9 passes.
- Algae's distance to water (`lifeShore.frag.glsl`, `[B179]`). Cited from recall, not re-read.
- *Rong and Tan, "Jump Flooding in GPU with Applications to Voronoi Diagram and Distance Transform", I3D 2006*

**Summing a texture on the GPU before reading it** · GPU reduction, GPU Gems 2, ch. 31 · `method used`
- Each output pixel sums a block of the input, so only a small texture is read back to the CPU.
- The biome's era totals, both types in one 64 by 32 read (`lifeSum.frag.glsl`, `[B178]`). Cited from recall, not re-read.
- *Harris, "Mapping Computational Concepts to GPUs", GPU Gems 2, ch. 31, 2005*

**Procedural trees from parameters** · EZ-Tree (Dan Greenheck) · `method used`
- MIT, npm `@dgreenheck/ez-tree` 1.1.0, three.js; a tree mesh generated at runtime from a seed and parameters (branch levels, per-level angle, children, gnarliness, length, radius, taper; twist, force; leaf count, size, angle). Source read 2026-11-16: no built-in detail levels; leaves are photo cards placed by public methods (`generateLeaves`, `generateLeaf`), each tilted from its branch by the leaf angle about its x axis.
- Used: the trunk and limbs as built; our species genes set its options; a subclass takes over `generateLeaf` so our 3D leaf parts grow at its spots; our toon shader replaces its materials (`trees/`).
- Used for shrubs: its three bush presets (`bush_1` to `bush_3`: almost no trunk, limbs from the ground) are the starts of the Mound, Vase and Spreading families; its growth force (a direction and a strength divided by each section's radius) is the Bend gene, so Weeping hangs. Its trellis hook (`calculateTrellisForce`, called once per section) is our ground: a limb heading into the ground turns level, as nothing in EZ-Tree knows where the ground is.
- *[github.com/dgreenheck/ez-tree](https://github.com/dgreenheck/ez-tree). README read 2026-11-10, source 2026-11-16*

**Wind on vegetation: main and detail bending** · Tiago Sousa (Crytek), GPU Gems 3 ch. 16, 2007 · `method used`
- Wind is split in two: a main bend that leans the whole plant along the wind, more with height, and a detail bend that moves the leaves. Each instance has its own stiffness; the wind's variation over time is done outside the shader.
- Main bend (listing 16-3): `bf = h · bendScale + 1; bf = bf²; bf = bf² − bf`; the position moves along the wind by `wind · bf`, then is rescaled to its original distance from the plant's base, so the motion stays a limited swing.
- Detail bend (listing 16-2): phases from the object's position, a per-leaf phase and the vertex position; four triangle waves at frequencies 1.975, 0.793, 0.375, 0.193, each smoothed by `x²(3 − 2x)` (listing 16-1); edges move along the normal, leaves up and down, scaled by painted edge and leaf stiffness.
- Used (`shaders/trees/tree.vert.glsl`): both bends, except edges move along one direction per leaf instead of each vertex's normal (our parts are tubes closing to a point). Waves are long in time and space: the fastest frequency (1.975) is left out, the period grows with leaf size (as a pendulum, 1/√length, after Zioma's heavier-is-slower rule), the phase changes little along a leaf (`WAVE_SPAN`), and wind grows the sway more than its speed (at most 1.2 times). Gusts (the wind variation Crysis does on the CPU, SpeedTree's gust settings) are two slow smoothed waves multiplied. High-wind protections blend in smoothly from force 8 to 20, never switching: leaves bend only near the base, gusts ease from 4 to 2.5 times, the lean caps at `MAX_LEAN` of the tree's height. Past force 12 the wind's effect tapers (`windShare`). Dana preferred gradual bending at forces 8 to 12 to rigid leaves (2026-11-17).
- *[GPU Gems 3, ch. 16](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-16-vegetation-procedural-animation-and-shading-crysis). Read 2026-11-17*

**Procedural tree wind as a random process** · Renaldas Zioma (EA DICE), GPU Gems 3 ch. 6, 2007 · `method used`
- Tree motion is treated as random rather than simulated; a heavier, less elastic tree gets a smaller amplitude and lower frequency.
- The trunk is the main cue from afar, the branches up close. The trunk's motion is a sum of chosen frequency bands: a lean away from the wind, a spring-back that overshoots when the wind drops, and higher-frequency noise for the small branches; a smaller motion across the wind and a slight twist. Each branch gets a random phase so branches don't move in step.
- Used: the stiffness rule behind each tree's sway (stouter trees bend less). Proposed next: its trunk motion, so plants never stand still between gusts.
- *[GPU Gems 3, ch. 6](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-6-gpu-generated-procedural-wind-animations-trees). Read in full 2026-11-27 (pasted by Dana)*

**Drawing relative to the camera** · Unreal Engine (Large World Coordinates), Cesium · `method used`
- 32-bit floats lose precision far from the origin, so vertices jitter from frame to frame. Unreal's rendering docs recommend shader math in translated (camera-relative) world space; Cesium's `czm_translateRelativeToEye` makes positions relative to the eye to remove jitter at large coordinates.
- Used (`[B218]`): plants, pictures and rocks are drawn camera-relative: the base through `modelViewMatrix`, built in double precision on the CPU, then the small moves added.
- *[Unreal, Large World Coordinates rendering](https://dev.epicgames.com/documentation/unreal-engine/large-world-coordinates-rendering-in-unreal-engine-5) · [Cesium, czm_translateRelativeToEye](https://cesium.com/downloads/cesiumjs/releases/b28/Documentation/czm_translateRelativeToEye.html). Searched 2026-11-27*

**Caching a landscape's shading in textures** · Unreal Engine, runtime virtual texturing · `method used`
- The landscape's expensive material layers are drawn once into virtual texture pages, redrawn only where something changes, and the visible landscape reads them; about 25% more memory, usually faster (Epic's docs, forum reports).
- Used (`[S99]`, `[B219]`): each chunk patch bakes its ground color and the moss's slow inputs; fine detail stays live near the camera.
- *[Unreal, Runtime Virtual Texturing](https://dev.epicgames.com/documentation/en-us/unreal-engine/runtime-virtual-texturing-in-unreal-engine). Search summary 2026-11-28*

**Dynamic resolution** · Unreal, Unity · `considered, not used`
- Both measure recent GPU frame times against a budget and scale render resolution, with smoothing and a fast drop on spikes. Not used: it treats the symptom; the ground's cost was fixed at its cause (`[B219]`).
- *[Unreal](https://dev.epicgames.com/documentation/en-us/unreal-engine/dynamic-resolution-in-unreal-engine) · [Unity](https://docs.unity3d.com/2022.3/Documentation/Manual/DynamicResolution.html). Search summary 2026-11-28*

**One clock per frame for animation** · MDN, `requestAnimationFrame` · `method used`
- Animate from the frame's own timestamp passed to the callback; reading `performance.now()` mid-frame doesn't keep animations in sync.
- Used: every view's `onFrame(frameTime)`; the plants' wind and the walk camera share it.
- *[MDN, requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame). Read 2026-11-28*

**GPU time and blocked frames in the browser** · `EXT_disjoint_timer_query_webgl2`, Long Animation Frames API · `method used`
- A timer query around a frame gives its GPU time, read a few frames later; on Chrome over Metal single draws can't be timed. Long Animation Frames entries name the scripts in a blocked frame. Both checked live in Chrome 158.
- Used: Debug view → Timing (`scene/frameProfiler.ts`).

**Plant distributions: kernels, clustering, self-thinning** · Lane and Prusinkiewicz 2002; Beneš 2002; Deussen et al. 1998 · `read, for stage B`
- Lane and Prusinkiewicz: plants placed one at a time from a probability field that each placed plant deforms by a kernel (inhibit near, promote farther for clumps), one kernel per species pair, largest plants first; sizes few large, more medium, most small; measured by the Hopkins index (1 random, above 1 clumped).
- Beneš: seeds land within a radius of the parent, which clusters a species; a negative feedback keeps the simulation stable.
- Deussen: halftoning a density map gives even, uniform spreads (what our dither does); individual-based self-thinning gives realistic size hierarchies.
- Used so far: the age shares (few old, most young). Clumping to choose in stage B, after checking how shipped engines do it.
- *Course folder PDFs: "Generating Spatial Distributions for Multilevel Models of Plant" (§2, §4), Benes-2002 (§3.2), "Realistic modeling and rendering of plant ecosystems" (§4.1). Read 2026-11-27*

**Foliage reads the drawn terrain's height from a capture** · Unreal runtime virtual textures; the Terra grass demo; the UE5 Procedural Grass plugin · `method used`
- The landscape's height is drawn from above into a texture that foliage samples in its vertex shader, so plants sit on the ground as drawn without the CPU knowing its fine height.
- Used (`[S98]`): the shown patches drawn from above into two wrapping windows (`voxel/groundCapture.ts`), read by plants and rocks. ⚠️ Links not recorded when read (2026-11-25); to add at the next docs pass.

**Beaufort wind speed** · WMO formula `v = 0.836 · B^1.5` m/s · `method used`
- Used: the Atmosphere's Wind (Beaufort 0 to 12) becomes a share of force 12's speed for the trees' sway (`windShare` in `trees/treeLook.ts`). Recalled, not re-read.

**Selective bloom** · three.js `UnrealBloomPass`, example `webgl_postprocessing_unreal_bloom_selective` · `method used`
- Only objects on a bloom layer glow: everything else is swapped to black for one draw, that image is blurred, and the blur is added over the frame. Reported pitfalls with transparent backgrounds and render target formats.
- Used (`trees/treeBloom.ts`): leaves and fireflies on layer 1; the leaves draw only their glow in that pass, so only the glow spreads. Unlike the example, only the pass's blurred halo (its `renderTargetsHorizontal[0]`) is added, since its final step adds the halo onto the sharp input too, and the view already has the sharp glow: added twice, glowing parts clipped to white. The glow image is half the view's resolution, as engines build bloom from a smaller image. Measured in the Tree view at 120 Hz: at full resolution 13 of 240 frames took over 12 ms, at half none, the same as with bloom off. The three.js source read from the installed package, 2026-11-17.
- *[UnrealBloomPass docs](https://threejs.org/docs/pages/UnrealBloomPass.html) · [selective bloom thread](https://discourse.threejs.org/t/selective-unrealbloompass-issues/9331). Search results 2026-11-17*

**Texture repetition removal** · Quilez, "Texture Repetition" · `method used`
- Technique 1 samples a tile's picture at each neighboring cell's random offset (9 reads); technique 3 picks two of eight offset patterns by a smooth noise index and blends them (2 reads).
- Used: the far grass picture on the ground (`grassCardTile` in `shaders/terrain/chunk.frag.glsl`), technique 3 since 2026-12-01 (technique 1 cost about 3.7 ms a frame).
- *[Quilez, "Texture Repetition"](https://iquilezles.org/articles/texturerepetition/). Recalled, not re-read: flagged.*

**Non-blocking GPU read-back** · MDN, "WebGL best practices" · `method used`
- Read into a pixel buffer, set a fence, poll it, then copy out. In Chrome the final copy still waits behind the GPU process's queued work.
- Used: `readTargetAsync` in `scene/gpuRead.ts`, without three.js's readable-type check (a synchronous `getParameter`).
- *[MDN, WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) · [WebKit bug 235002](https://bugs.webkit.org/show_bug.cgi?id=235002). Search results 2026-11-30.*

**Stateless particles** · Lutz Latta, "Building a Million Particle System" (GDC 2004) · `method used`
- A particle's state is worked out from its birth time and its own random numbers each frame, with nothing stored or updated on the CPU.
- Used: each firefly's lives (flare, fade, dark, then its next spot) in `trees/treeLights.ts`. Recalled, not re-read: flagged.

**Thinning an inhomogeneous point process** · Lewis and Shedler, 1979 · `method used`
- Points drawn at a bounding rate, each kept with probability rate here over the bound, give a point process of any varying rate.
- Used: plants kept by their species' cluster intensity (`clusterIntensity` in `vegetation/treeScatter.ts`). Recalled, not re-read: flagged.

**Simplex noise** · three.js `examples/jsm/math/SimplexNoise.js`, after Gustavson, "Simplex noise demystified" · `method used`
- Smooth seeded 2D noise on the CPU, shipped with three.js.
- Used: species territories and forest stands (`territoryShares`, `standFactor` in `vegetation/treeScatter.ts`). Source read from the installed package, 2026-11-30.

**Floating lights as points** · three.js `Points`, `threejs-fireflies` · `method used`
- A points cloud with a custom shader, additive blending and depth writing off, drifting by a time uniform.
- Used for fireflies around canopies (`trees/treeLights.ts`), near the camera only, most of them just outside the canopy's box as an ellipsoid.

**Shrub growth forms** · university extension guides (UF/IFAS EP433, Ohio State "Plant Growth Habits") · `method used`
- Shrubs are described by form: mounded or round, vase, spreading, upright, weeping or cascading, and prostrate or creeping. The terms overlap between guides.
- Used: the six shrub families (`SHRUB_FAMILY_OPTIONS` in `trees/treeGenes.ts`).
- *[UF/IFAS EP433](https://www.scribd.com/document/617203605/EP433-14291644) · [Ohio State, Plant Growth Habits](https://erie.osu.edu/sites/erie/files/imce/Program_Pages/ANR/Plant%20Growth%20Habits.pdf). Search results 2026-11-17*
- *[threejs-fireflies](https://uithub.com/thebenezer/threejs-fireflies) · [Points glow thread](https://discourse.threejs.org/t/three-points-glowing-effect-neon/1193). Search results 2026-11-17*

**Detail by screen size** · Unity `LODGroup` · `method used`
- A model switches detail by how much of the screen it covers, not by raw distance.
- Used: each leaf part's tip color fades by camera distance in tree sizes (`DETAIL_NEAR`, `DETAIL_FAR` in `trees/treeLook.ts`, tunable).
- *Unity manual, LOD Group. Recalled, not re-read*

**Per-tree hue variation** · SpeedTree in Unity and Unreal · `planned`
- Each tree's color is shifted a random amount toward a set hue, keyed to where it stands, to break up a forest of one model.
- Planned for scattering trees, so a wood of one species doesn't look cloned.
- *[Unity SpeedTreeImporter.hueVariation](https://docs.unity3d.com/2023.1/Documentation/ScriptReference/SpeedTreeImporter-hueVariation.html) · [Unreal SpeedTree Colour Variation node](https://kumquat-chameleon-a2p4.squarespace.com/blog/quick-dev-tip-76-ue4-ue5-speed-tree-colour-variation-node). Search results read 2026-11-17*

**Tubes along a curve** · three.js `TubeGeometry` · `method used`
- Rings placed along a curve on its Frenet frames (the curve's tangent, normal and binormal at each point).
- Used: tendrils, curls, clubs, cups and frond ribs, with a radius that changes along the length so they taper, the way EZ-Tree tapers its branches (`trees/leafParts.ts`).
- *three.js r185 source, `TubeGeometry` and `Curve.computeFrenetFrames`. Recalled, not re-read*

**Stylized foliage: canopy clumps, spherical normals, toon ramp** · polycount, 80 Level, Blender anime foliage · `method used`
- Leaf normals bent toward a sphere around the canopy (per group for definition), two-sided leaves, a cel ramp with little noise.
- Used: the tree shader bends leaf normals toward the canopy's center and toon shades with the app's own shade mask (`shaders/trees/`).
- *[polycount](https://polycount.com/discussion/comment/2676975) · [80 Level](https://origin.80.lv/articles/stylized-nature-vegetation-animation-shaders) · [Blender anime foliage](https://trungduyng.substack.com/p/tutorial-blender-anime-foliage-pipeline). Search summary 2026-11-16*

**Woods versus scattered trees by seed dispersal** · USDA grid model, Unreal's Average Spread Distance · `method planned`
- Short dispersal gives clumped stands, long dispersal at low density gives scattered trees; Unreal's foliage tool uses the same lever (low spread is clumpy).
- Planned: a Spread gene per species when trees go on the chunk.
- *[USDA grid model](https://research.fs.usda.gov/download/treesearch/2094.pdf) · [Epic, open world tools reference](https://dev.epicgames.com/documentation/unreal-engine/open-world-tools-property-reference-in-unreal-engine). Search summary 2026-11-16*

**Foliage simulation by instances** · Unreal Engine Procedural Foliage Tool · `reference`
- Steps of aging and seeding, spread distance, collision radius with overlap priority, shade radius, "can grow in shade", scale by age: the engine form of plants as competing circles, per instance.
- *[Procedural Foliage Tool](https://dev.epicgames.com/documentation/unreal-engine/procedural-foliage-tool-in-unreal-engine). Read 2026-11-10*

**Procedural grass** · Wohllaib, "Procedural Grass in Ghost of Tsushima", GDC 2021 · `method used`
- Blades on a jittered grid on tiles around the camera, each dropped where the texture has no grass; clumps by a procedural Voronoi (facing, height, color); a cubic Bezier blade shaped by tilt and bend, 15 vertices near and 7 far; past the blades a far texture on the terrain.
- Used: the grass's placement, clumps, blade shape, detail levels and the grass color on the ground (`[S100]`). The slides are mostly images, so numbers not shown there are ours, TUNABLE.
- *Course folder PDF: gdc_2021_procedural_grass_in_got.pdf. Read 2026-11-28*

**Grass in WebGL** · SimonDev, `Quick_Grass` (MIT) · `method used`
- Ghost of Tsushima's method without compute shaders: one shared blade set per 10 m patch drawn as instances, the work in the vertex shader; a coarse set past 15 m, nothing past 100 m; wind as noise scrolling across the field leaning each blade.
- Used: the patch layout, the vertex-shader placement and the wind (`vegetation/grassField.ts`, `shaders/grass/grass.vert.glsl`). Changed: the patch list updates only when the eye moves or turns, not every frame.
- *[github.com/simondevyoutube/Quick_Grass](https://github.com/simondevyoutube/Quick_Grass). Read 2026-11-28*

**Sky brightness follows the sun** · Unreal SkyAtmosphere; three.js `Sky.js` (Preetham) · `method used`
- Sky radiance is proportional to the sun's illuminance (Unreal); Preetham's sky luminance scales with the sun's intensity.
- Used: Light intensity dims the sky, clouds, haze and sky fill, to a starlight floor (`skyBrightness`). Recalled, not re-read; the floor is ours, TUNABLE.

**Grass by slope** · Unreal landscape grass · `method used`
- Landscape grass types are weighted by the layer and slope they grow on, so cover fades with slope instead of a cut.
- Used: grass thins from 35° to 60° (`SLOPE_COS` in `vegetation/grassField.ts`). Recalled, not re-read; the angles are ours, TUNABLE.

**Runtime GPU placement from density maps** · Horizon Zero Dawn, GDC 2017 · `method used`
- All vegetation placed on the GPU at runtime from 2D maps (about 0.25 ms per frame); the same ecotope data drives asset choice, distribution and colorization.
- *[Van Muijden, GPU-Based Procedural Placement in Horizon Zero Dawn](https://www.guerrilla-games.com/read/gpu-based-procedural-placement-in-horizon-zero-dawn). Search summary 2026-11-10*

**Recent ecosystem research, to read** · `to read`
- Synthetic Silviculture (Makowski et al. 2019, from bare ground after an ice age; how trees age, to check the old stage against), Ecoclimates (Pałubicki et al., climate response), Authoring Consistent Landscapes with Flora and Fauna (Ecormier-Nocca et al. 2021, for agents later).
- *[Purdue vegetation page](https://www.cs.purdue.edu/homes/bbenes/vegetation) · [Ecoclimates](https://history.siggraph.org/?p=117929) · [Ecormier-Nocca 2021](https://www.cs.purdue.edu/homes/bbenes/papers/Nocca21ToG.pdf)*

**A production moss shader** · Robert Berg (Neon Giant), Unreal · `method planned`
- Moss blends onto a surface by two masks: a painted amount times a grayscale blend texture, raised to a high power (BlendPower 15) and clamped, so a soft amount becomes crisp edges along the texture's pattern (a height blend); and a top-down mask, the surface's upward component times 3 plus the blend texture, to the power 5. Moss textures map by world position; its look uses Unreal's FuzzyShading (velvet, Fresnel-like: CoreDarkness where the surface faces the camera, EdgeBrightness at grazing angles); its height displaces along the normal.
- Values: BlendPower 15, TopdownMaskMultiplier 3, TopdownMaskPower 5; FuzzyShading CoreDarkness 0.2, Power 3, EdgeBrightness 3. The blend texture is a cellular, bubbly pattern.
- ![](references/moss-berg-blend-graph.png) ![](references/moss-berg-material-function.png)
- *[Moss Shader breakdown, ArtStation](https://pixelgoat.artstation.com/projects/GPGr4) (node graphs MF_moss_01 and env_standard); [Unreal shading functions, FuzzyShading](https://dev.epicgames.com/documentation/unreal-engine/shading-material-functions-in-unreal-engine). Read 2026-11-10; FuzzyShading's exact formula is not published*

**A moss material function, top and edge masks** · Unreal node graph (r/gamedevscreens) · `method planned`
- Top Mask: dot(normal, up) to the power Top Thickness, saturated, times Top Moss Amount; Edge Mask: 1 minus dot(normal, up) to the power Edge Thickness, times Edge Moss Amount; each times its own noise texture and intensity; Final Mask = saturate(top + edge); albedo, normal and roughness each lerp from the surface's to the moss's by the Final Mask, with a moss albedo tint.
- ![](references/moss-material-function-graph.png)
- *Node graph shared by Dana 2026-11-10 (post not readable here). General background: [Vegetation creation techniques for video games, 80.lv](https://80.lv/articles/vegetation-creation-techniques-for-video-games)*

**Layered moss on rock** · CryEngine documentation, Ryse (Crytek) · `method planned`
- The moss is the surface copied in layers pushed outward, sparse layers over denser ones; the layers' border is pushed back into the rock for a fuzzy 3D transition, and extra moss is blended around it. Very expensive in overdraw and triangles, so kept to small areas.
- The planned moss skirt at rock bases (`[S95]`).
- *[CryEngine, How to Create Layered Moss](https://www.cryengine.com/docs/static/engines/cryengine-3/categories/1114113/pages/15749298) · [Ryse Moss Tutorial, Polycount](https://polycount.com/discussion/comment/1986919). Read 2026-11-14*

**Masks with large-scale noise variation** · TerraFormFX, Substance Sampler, Godfall · `method used`
- Terrain and moss masks come from up-facing, occlusion and wetness, with a large-scale turbulence noise blended on top for variation, and a height blend for crisp edges.
- Moss's Breakup (`lifeBreakup`, `[S95]`).
- *[TerraFormFX Advanced Terrain Shader](https://docs.insydium.ltd/terraformfx/advanced-terrain-shader) · [Substance Sampler, Moss](https://helpx.adobe.com/substance-3d-sampler/filters/wear-and-finish/moss.html) · [Godfall environment shaders](https://virtualvagabond.artstation.com/projects/rAvdZe). Read 2026-11-15*

**Moss on rock, in code** · Shane, "Canyon Pass" (Shadertoy, CC BY-NC-SA 3.0) · `method planned` (cushion pattern tried 2026-11-15 as small clumps and dropped: polka dots)
- Rounded cushions from a cellular bump (four overlapping spheres per tile, nearest distance, "comparable to beveled Voronoi"); moss where the bumped surface faces up, `pow(abs(n.y), 4)`, so it sits on cushion tops and flats; applied as a multiplicative tint so the rock shows through; ambient occlusion in crevices and a Fresnel rim for the soft edge. The author calls the moss "quickly improvised": a tested technique, not a standard.
- *Canyon Pass, Shadertoy, Shane. Code shared by Dana 2026-11-10*

**Height blending between terrain layers** · Mishkinis · `method planned`
- Layers blend by their own height maps plus the blend weight, so one layer fills the other's low points with a sharp, detailed transition instead of a linear fade; published shader code.
- *[Advanced Terrain Texture Splatting, gamedev.net](https://ehe.gamedev.net/tutorials/programming/graphics/advanced-terrain-texture-splatting-r3287). Search summary 2026-11-10*

**Color grading: lift, gamma, gain, split toning, saturation** · Unity URP · `method used`
- Unity's grade in its own source: split toning (soft light, in gamma space), then `color × gain + lift`, then `^ gamma`, then saturation around luminance; each tint is prepared by `PrepareLiftGammaGain` (scaled, its brightness removed, the amount added back). Copied exactly into the color grade pass.
- The controls follow the ASC CDL standard, as Unity's docs state; Unreal's Post Process Volume and Godot's Environment adjustments place the grade at scene level too.
- *[Unity Graphics: LutBuilderLdr.shader, Color.hlsl, ColorUtils.cs](https://github.com/Unity-Technologies/Graphics); [Unity Lift Gamma Gain](https://docs.unity3d.com/Packages/com.unity.render-pipelines.universal@14.0/manual/Post-Processing-Lift-Gamma-Gain.html). Read 2026-11-10*

**A post pass with antialiasing kept** · three.js `webgl_multisampled_renderbuffers` · `method used`
- A multisampled half-float target passed to `EffectComposer` keeps edge smoothing after the scene leaves the canvas. A target only gets a 32-bit float depth buffer from a float `DepthTexture` (`WebGLTextures.js`), which reversed depth needs.
- 4 samples dropped frames in walk mode; 2 measured as no grade.
- *[three.js r185 example and source](https://github.com/mrdoob/three.js/tree/r185/examples). Read 2026-11-10*

**Toon shading: base and shade colors by step and feather** · Unity Toon Shader · `method used`
- Shade mask `saturate(1 − (light − (step − feather)) / feather)` on half-Lambert light, times the cast shadow; the final color blends the base (surface times light, not darkened by angle) toward a shade color of its own. Light from the smooth vertex normal by default.
- *[UniversalToonBodyDoubleShadeWithFeather.hlsl](https://github.com/Unity-Technologies/com.unity.toonshader); [Shading Step and Feather](https://docs.unity3d.com/Packages/com.unity.toonshader@0.9/manual/ShadingStepAndFeather.html). Read 2026-11-10*

**Hue-shifted shadows** · painting convention · `method used`
- Shadows shift hue (toward a cool or complementary hue) and lose chroma instead of going toward black; the basis for deriving a shade color from the ground's own color.
- *[Shading with complementary colors](https://flatfigureart.blogspot.com/2007/06/introduction-to-shading-with.html); [Pixnote, shading](https://pixnote.net/en/learn/shading). Read 2026-11-10*
*Methods and implementations the tool actually uses.*

### Noise, used directly in the code

**3D Perlin noise** · Stefan Gustavson, with Ian McEwan of Ashima Arts · `code used` · MIT
- The classic gradient noise implementation, in `shaders/noise.glsl` as `perlinNoise3D`.
- Verified against the canonical source rather than reproduced from memory, which caught a wrong constant in `permute()` that would have been invisible otherwise.
- *[stegu/webgl-noise](https://github.com/stegu/webgl-noise), `src/classicnoise3D.glsl`. Verified 2026-09-14*

**3D Simplex noise** · Stefan Gustavson, with Ian McEwan of Ashima Arts · `code used` · MIT
- In `shaders/noise.glsl` as `simplexNoise3D`, sharing the permutation helper with the Perlin entry above.
- *[stegu/webgl-noise](https://github.com/stegu/webgl-noise), `src/noise3D.glsl`. Verified 2026-09-14*

**Fractal Brownian motion** · `method used`
- The standard octaves, persistence and lacunarity summation, applied over whichever base generator a layer selects.
- *[The Book of Shaders, chapter 13](https://thebookofshaders.com/13/). Verified 2026-09-14*

**Ridged multifractal noise, per-octave folding** · `method used` · MIT (libnoise)
- Genuine ridged-multifractal noise folds each octave individually, weighted by the previous octave's own value as a feedback term, rather than summing fBm first and folding the result once. Implemented as `ridgedFbm3D()` in `shaders/heightmap.frag.glsl`, reusing this project's own `ridge()` and `ridgeAmount` rather than libnoise's separate gain/offset uniforms. See `[B31]` in `ISSUES.md`.
- *[libnoise RidgedMulti module docs](https://libnoise.sourceforge.net/docs/classnoise_1_1module_1_1RidgedMulti.html). Verified 2026-10-14.*

### Terrain queries

**Maximum mipmaps, hierarchical min/max reduction** · Tevs, Ihrke, Seidel · `method used` · I3D 2008
- A hierarchical pyramid built by a min or max reduction at each level (not an averaging mipmap), applied directly to height fields for cheap, exact range queries and ray-stepping. The same lineage as Greene, Kass and Miller's 1993 hierarchical Z-buffer, applied to terrain. Built for the land chunk's elevation-range query (replacing a full-resolution CPU readback on every Resolution-slider change, see `[B32]` in `ISSUES.md`): a sequence of GPU downsample passes reduces to a single texel holding the patch's true min/max, so only that one texel is ever read back, not the full buffer, and the result is exact, not approximated from a coarser bake.
- The literal min/max this returns is exactly what Percent Clip (below) exists to avoid using directly for a color ramp: confirmed as the cause of `[B32]`'s color-banding regression, a single outlier pixel set the ramp's own range, crushing the terrain's real bulk variation into a narrow slice of it. Fixed by the GPU histogram below, which now bins against this technique's own literal range rather than replacing it, this one still answers a different, legitimate question (the literal range) correctly, and the histogram needs exactly that as its own bucketing bounds.
- *Tevs, A., Ihrke, I., Seidel, H.-P. (2008), "Maximum Mipmaps for Fast, Accurate, and Scalable Dynamic Height Field Rendering," I3D 2008. Verified 2026-10-17.*

**GPU histogram, for a percentile-robust range (not raw min/max)** · Unity/Bevy auto-exposure · `method used`
- The same problem this project already solved on the CPU for Percent Clip (`map/elevationRange.ts`: bin the data, walk the cumulative count to a percentile, instead of trusting the literal extremes) has a standard GPU equivalent, used in production for HDR auto-exposure: build a histogram of the frame's own values (luminance, there; elevation, here), then compute the average/range from the bins between a low and high cutoff percentage, discarding the rest, exactly Percent Clip's own definition. Unity's Post-Processing auto-exposure and a documented Bevy compute-shader implementation both build a histogram (64 bins) this way, then filter it by percentile cutoffs before using it.
- WebGL (no compute shaders, this project's whole constraint) builds a histogram by rasterization instead: draw one point per source pixel, compute that pixel's bin index, position the point at that bin's location in a 1D output texture, and let additive blending (`gl.ONE, gl.ONE` blend func) accumulate the count per bin, into a float render target (WebGL has no integer blending/atomics, so counts must be floats). Matches this project's own existing pattern of multi-pass fragment-shader rendering (erosion, the min/max pyramid above) rather than needing a new rendering style.
- Built for `[B32]`: a histogram pass (256 bins, matching `elevationRange.ts`'s own bin count, now exported and shared rather than duplicated) over the same region-bake texture the min/max pyramid already reads, then a tiny readback (256 floats, not the full buffer) to walk the cumulative count to the 1st/99th percentile client-side, the same walk `computeElevationRange()` already does, just fed from a GPU-built histogram instead of a full CPU array. See `map/heightmap.ts`'s `getRegionPercentileRangeAsync()`.
- *[Unity Auto Exposure / Eye Adaptation docs](https://docs.unity3d.com/Packages/com.unity.postprocessing@2.0/manual/Auto-Exposure.html) (percentile histogram filtering, "Filtering" low/high percentages). [Creating a histogram using rasterization?: Khronos community forum](https://community.khronos.org/t/creating-a-histogram-using-rasterization/76746) and [webgl2fundamentals: 16-bit histogram](https://webgl2fundamentals.org/webgl/lessons/webgl-qna-how-can-i-create-a-16bit-historgram-of-16bit-data.html) (point-sprite + additive-blending construction, the WebGL-compatible mechanism). Verified 2026-10-18.*

**Whole-dataset vs. current-view color stretch** · QGIS raster symbology · `method used`
- A real, named choice in GIS tools, not one universal rule: `WholeRaster` (stretch computed once from the entire dataset, stays fixed at every zoom/pan) versus `CurrentCanvas`/`UpdatedCanvas` (stretch recomputed from whatever's currently visible, shifts as you navigate).
  - This project's own color ramp uses the first: a shared elevation range computed once from the whole planet, so the same real elevation reads as the same color everywhere, whether zoomed into the planet or one land-chunk patch of it, matching the project's own earlier decision that the ramp "should encompass all terrain levels that exist in the planet."
  - The chunk's own per-patch range computation (tonight's GPU histogram work included) was a drift from that decision, corrected by reading the planet's already-computed range instead of recomputing one locally.
- *[QgsRasterMinMaxOrigin: QGIS C++ API docs](https://api.qgis.org/api/3.40/classQgsRasterMinMaxWidget.html) (`Limits` enum: `WholeRaster` vs `CurrentCanvas`/`UpdatedCanvas`). Verified 2026-10-18.*

### Rendering

**Multiple views, one shared renderer** · Three.js project · `method used`
- One `WebGLRenderer` draws into one canvas; each view gets its own `setScissor()`/`setViewport()` rectangle per frame, read from a DOM placeholder element's own `getBoundingClientRect()` (converted from the DOM's top-left origin to WebGL's bottom-left one), with the scissor test on so each region clears and draws independently without touching the others. Built as the fix for the planet and land chunk previously being unable to share a GPU texture at all, each owned a separate `WebGLRenderer`/context, and a render target's texture belongs to the context that created it. See `scene/sharedViewportRenderer.ts`, `[S28]` in `SPEC.md`, `[B32]` in `ISSUES.md`.
- *[mrdoob/three.js](https://github.com/mrdoob/three.js), `examples/webgl_multiple_elements.html`. Verified 2026-10-17.*

**A world-space direction, re-expressed in a point's own local frame** · geodesy / tangent-space lighting · `superseded 2026-10-20`
- Geodesy's East-North-Up (ENU) local tangent plane: a direction vector (e.g. a sun vector) at a specific point on a sphere is rotated into that point's own local frame, built from its own local "up" (the surface normal there), not world up. Tangent-space normal mapping does the identical thing for a light vector against a surface's own basis.
- Was used to fix the land chunk's light direction via a new `patchLightDirection()` (`planet/patch.ts`). Reverted the same day: Dana decided the chunk shouldn't be tied to its real position at all ("it's located somewhere in space so it really doesn't matter"), `patchLightDirection()` was removed entirely. See `ISSUES.md` `[B28]` for what replaced it (a chunk-only elevation value, plus Half Lambert below).
- *[Local tangent plane coordinates](https://en.wikipedia.org/wiki/Local_tangent_plane_coordinates) · [ECEF ↔ ENU transforms, ESA Navipedia](https://gssc.esa.int/navipedia/index.php/Transformations_between_ECEF_and_ENU_coordinates) · [Normal mapping](https://en.wikipedia.org/wiki/Normal_mapping). Verified 2026-10-19.*

**Soft shadows from a raymarch, free of extra cost** · Quilez · `method used`
- During a shadow march that already steps toward the light checking for an occluder, track the minimum ratio of how far above/below the ray each sample's height gap is relative to the distance traveled, instead of returning a hard 0/1 the moment one sample occludes. Converts a binary hit into a continuous penumbra, same march, same step count, no new samples.
- Adapted here for a heightfield march (the original is for a signed-distance-field raymarch): the "distance to the nearest surface" term becomes the ray's own height above the sampled terrain at that step, converted to world units via the patch's own `maxHeightWorld`, divided by the real world distance traveled, scaled by a tunable softness constant (`SHADOW_SOFTNESS`, `shaders/terrain.glsl`).
- *[Quilez, "Soft Shadows"](https://iquilezles.org/articles/rmshadows/). Read 2026-10-20.*

**Half Lambert, so a surface's unlit side isn't flat black** · Mitchell / Valve · `method used`
- Remaps the diffuse dot product from its usual -1..1 range to 0..1 (`dot * 0.5 + 0.5`, then squared) instead of clamping anything below 0 straight to black. Valve's own description: keeps an object's rear from looking flat.
- Used for the land chunk's own diffuse term (`shaders/chunk.frag.glsl`): it's a flat patch always facing one fixed direction, so a grazing or unfavorable light angle can leave it looking fully unlit with plain Lambert, this softens that without overriding any of Dana's own lighting controls.
- *[Half Lambert, Valve Developer Community](https://developer.valvesoftware.com/wiki/Half_Lambert) · [Mitchell, "Shading in Valve's Source Engine," SIGGRAPH 2006](https://advances.realtimerendering.com/s2006/Mitchell-ShadingInValvesSourceEngine.pdf). Verified 2026-10-20.*

**Outdoor three-light rig, for colored shadows** · Quilez, three.js · `method used`
- The land's ambient is Quilez's sky fill: one light straight down, `clamp(0.5 + 0.5 * nor.y)`, tinted, so shadows take the sky's color. three.js's hemisphere light (`getHemisphereLightIrradiance`) is the same weighting with a black ground.
- Also from the article, for the coming stages: ambient occlusion only on the fill lights, never the sun; a warm bounce light opposite the sun at about 0.3; colored shadow edges by `pow(shadow, vec3(1.0, 1.2, 1.5))`; a color-rich fog rather than a flat one.
- *[Quilez, outdoor lighting](https://iquilezles.org/articles/outdoorslighting/) (text pasted by Dana; the page would not load for fetching) · three.js `lights_pars_begin.glsl.js`, read in `node_modules`. Read 2026-10-28.*

**Cosine palettes** · Quilez · `considered`, for the palette stage
- `color(t) = a + b · cos(2π(c · t + d))`: `a` and `b` set brightness and contrast, `c` how many times the colors cycle, `d` the phase. A low `b` gives the soft range of Gris and Sable, a wide one No Man's Sky's punch.
- *[Quilez, palettes](https://iquilezles.org/articles/palettes/) (text pasted by Dana). Read 2026-10-28.*

**Far pictures of a plant from several views (impostors)** · Houdini Labs Impostor Texture, Unreal Impostor Baker · `method used`
- A model is rendered from a ring of views into one atlas of color and normal frames, drawn far away instead of the mesh. Houdini's example uses 128 px frames; Unreal's baker fits about 170 px per frame in a 2048 atlas.
- The size of each evolved form's own far pictures (128 px frames).
- *[Houdini, Labs Impostor Texture](https://www.sidefx.com/docs/houdini/nodes/out/labs--impostor_texture.html) · [Unreal, Impostor Baker](https://dev.epicgames.com/documentation/en-us/unreal-engine/impostor-baker-plugin-in-unreal-engine). Searched 2026-12-14*

**Distance fog as the biggest single improvement** · Shedworks, *Sable* · `reference`
- Sable builds on flat shading by adding lighting, fog and lines; distant fog, tuned per biome, "had the biggest impact overall" and frames the day and night cycle.
- *[Game Developer, how Shedworks refined the art of Sable](https://www.gamedeveloper.com/marketing/how-shedworks-refined-the-art-of-sable-in-pursuit-of-readability). Read 2026-10-28.*

### Atmosphere, moons and clouds

**Horizon extinction for sky objects** · three.js, Kasten and Young · `method used`
- three.js's sky shader dims the sun disc by `Fex = exp(-(beta × zenithLength × airmass))`, with Kasten and Young's relative airmass, `1 / (cos z + 0.15 × (93.885 − z°)^−1.253)`: 1 overhead, about 38 at the horizon. Its clouds fade in with `smoothstep(0, …, direction.y)`.
- Used for the moons (`drawMoon`'s loop in `shaders/atmosphere/skyDome.frag.glsl`): cut at the horizon and mixed back toward the sky by the airmass term, so a low moon melts into the horizon color (mixing rather than dimming is our adaptation). See `[S44]`, `[B78]`.
- *three.js `examples/jsm/objects/Sky.js`, read in `node_modules`. Read 2026-10-30.*

**Haze that stops at the real surface** · Lague, iTwin.js · `method used`
- Lague's post-process atmosphere stops each view ray at the nearer of the scene's depth and the ocean sphere: `dstToSurface = min(sceneDepth, dstToOcean)`, `dstThroughAtmosphere = min(chord, dstToSurface − dstToAtmosphere)`. iTwin.js (Bentley Systems' open-source globe viewer) uses the same rule inside each surface's own shader, with a sky-box variant of unlimited depth.
- Used the iTwin.js way, since it needs no depth texture or extra pass: `planetHaze` in `shaders/atmosphere/planetAir.glsl`, called from `planetPatch.frag.glsl` and from the sky-only shell. See `[S46]`, `[B80]`.
- *[Lague, Solar System, `Atmosphere.shader`](https://github.com/SebLague/Solar-System/blob/main/Assets/Scripts/Celestial/Shaders/PostProcessing/Atmosphere.shader) · [iTwin.js, `glsl/Atmosphere.ts`](https://github.com/iTwin/itwinjs-core/blob/master/core/frontend/src/internal/render/webgl/glsl/Atmosphere.ts). Both read 2026-10-31.*

**Planet atmospheres stay spherical** · Hillaire, Unreal, Mobius · `reference`
- Real-time planet skies keep the atmosphere a sphere with the terrain as geometry inside it (Hillaire 2020; Unreal's volumetric clouds, a layer at a set altitude above the planet radius; Outer Wilds' atmosphere). No source was found for air that follows a displaced planet, so `[S49]`'s averaged ground is height fog over a non-flat ground (Quilez), with the averaging inferred.
- *[Hillaire 2020](https://diglib.eg.org/handle/10.1111/cgf14050) · [Unreal, Volumetric Cloud](https://dev.epicgames.com/documentation/unreal-engine/volumetric-cloud-component-properties-in-unreal-engine) · [Mobius, "The Atmosphere Awakens"](https://www.mobiusdigitalgames.com/news/the-atmosphere-awakens). Summaries only, 2026-10-30.*

**Stacked-plane clouds** · Lohmüller (POV-Ray), Pixar · `method used`
- Many transparent layers stacked at even spacing, each higher one more see-through, shifting from the base color to the top color, with a rising coverage threshold so the upper layers show only the denser parts. Few layers show gaps at grazing angles.
- Used with three shells (`CLOUD_SHELLS` in `atmosphere/cloudLayer.ts`), each a full cloud pass. See `[S49]`.
- *[Lohmüller, stacked-plane clouds](https://f-lohmueller.de/pov_tut/backgrnd/p_sky4.htm) and its `Stacked_Planes_Clouds_1.inc`, read 2026-10-31 · [Pixar, planet and clouds](https://graphics.pixar.com/library/PlanetAndClouds/paper.pdf), summary only.*

**Color harmony rules** · color theory · `method used`
- Complementary (180°), split complementary (150°), triadic (120°), analogous (30°) and monochrome hue relations, used for each moon's shadow tone (`HARMONY_RULES` in `atmosphere/moonTexture.ts`). See `[S48]`.
- *[Color scheme, Wikipedia](https://en.wikipedia.org/wiki/Color_scheme). Not re-read this session.*

**Two-handle range slider** · web UI · `method used`
- Two range inputs stacked on one track, with only their handles taking the pointer, so keyboard and focus work as on any slider. Used for `DualHueSlider` (`ui/UIElements.tsx`).
- *A standard technique, built from knowledge; no single page read.*

### Erosion

**Hydraulic erosion, droplet-based** · Sebastian Lague · `considered` · MIT
- The most-copied reference implementation, and the basis of the September decision for Stage 08.
- ⚠️ Now in question: it is a CPU implementation, and research since points to grid-based erosion for a GPU pipeline. See `[S25]` in `SPEC.md`.
- *[SebLague/Hydraulic-Erosion](https://github.com/SebLague/Hydraulic-Erosion)*

**Hydraulic erosion, grid-based** · Mei, Decaudin and Hu · `proposed`
- A shallow-water model whose flow velocity drives erosion, deposition and sediment transport, designed to run entirely on the GPU.
- Proposed for Stage 08 in place of the droplet approach, because droplets need scattered writes that WebGL handles badly.
- *[Interactive Terrain Modeling Using Hydraulic Erosion](https://diglib.eg.org/items/60afda0c-a666-4df8-90dd-9b80afc554c2/full) · [Eulerian erosion writeup](https://sapereaude1490.itch.io/eulerian-erosion)*

**The grid model's pass order, checked against two GPU implementations** · `proposed`
- Per step: add water, update the outflow flux, apply it to get the new water depth, derive the velocity field, erode or deposit against sediment capacity, move sediment along the velocity, evaporate.
- Three state textures: terrain height with water depth and sediment together, the four outflow amounts, and velocity. Constants named sediment capacity, dissolving, deposition and evaporation.
- Checked against two independent implementations rather than taken from the paper's prose, the same way the noise above was verified.
- *[bshishov, Unity compute-shader erosion](https://github.com/bshishov/UnityTerrainErosionGPU) · [Interactive erosion simulator on GPU, with the equations](https://huw-man.github.io/Interactive-Erosion-Simulator-on-GPU/). Verified 2026-10-13*

**Erosion exposed as separately named rates** · Houdini · `naming`
- Water and sediment are separate named parameters rather than one amount slider: Rainfall Coverage, Evaporation Rate, Erosion Rate, Deposition Rate and Removal Rate, alongside Flow Force, Erodability, Bank Angle and Slope Influence. Thermal has Weathering Force, Cut Angle and Repose Angle.
- Each force has a zero that turns that half of the simulation off, so hydraulic and thermal are one node rather than two.
- Where it rains, and how soft the rock is, are mask inputs rather than sliders. That is the shape the engine's location parameter takes, and how a disaster gets confined to one place.
- *[HeightField Erode SOP](https://www.sidefx.com/docs/houdini/nodes/sop/heightfield_erode.html). Read 2026-10-13*

### Planet surface detail

**Chunked level of detail** · Thatcher Ulrich · `method used`
- splitting a surface into patches that each subdivide into four smaller ones as the camera gets closer, drawing only the undivided ones
- the technique the planet's adaptive resolution is built on, including the skirts that hide cracks between patches of different sizes
- *"Rendering massive terrains using chunked level of detail control", SIGGRAPH 2002 course notes. Originally Gamasutra, 2000*

**Cube sphere quadtrees in production engines** · `method used`
- a cube inflated into a sphere, each of its six faces subdividing independently, used instead of a lat/long grid so every patch is a roughly even piece of the surface
- confirms the choice of a cube over the sphere's own grid, which stretches without limit toward the poles
- *[Godot: procedural planet chunked LOD](https://store.godotengine.org/asset/cuberact/procedural-planet-chunked-lod/) · [A software architecture for multiLOD planetary surface meshes](https://libprocter.sourceforge.net/documentation/procter-architecture-2.pdf) · [White, planetary terrain thesis, University of Nevada](https://www.cse.unr.edu/~fredh/papers/thesis/047-white/thesis.pdf)*

**Why lat/long grids fail at the poles** · `background`
- mapping tiles onto a sphere by latitude and longitude stretches them near the equator and crushes them at the poles, where the vertical coordinate runs to infinity
- the evidence for not building the patch system on the existing sphere grid
- *[gamedev.net, mapping tiles onto a sphere](https://gamedev.net/forums/topic/719766-correctly-mapping-web-mercator-map-tiles-onto-a-3d-sphere-in-opengl/5473769/) · [jMonkeyEngine, spherical and planetary terrains](https://hub.jmonkeyengine.org/t/spherical-planetary-terrains/17487)*

**Budgeting how many tiles load per frame** · Unigine · `method used`
- Separate per-frame caps: how many tiles get passed to the virtual texture each frame, and how many actually load (default 4), rather than loading everything that became visible all at once.
- Why the planet felt choppy loading in: `PlanetPatchRenderer.updatePatches` built and baked every newly-visible patch synchronously, a real GPU bake plus a shader compile each. `MAX_NEW_PATCHES_PER_FRAME` caps this the same way, draining a queue a few patches at a time instead.
- *[Unigine, terrain streaming settings](https://developer.unigine.com/en/docs/2.17/editor2/settings/render_settings/landscape/). Read 2026-10-19.*

**Stitching a 2:1 vertex-density LOD boundary with a triangle fan** · de Boer, "geomipmapping" · `method used`
- Where a coarser block's edge meets a finer neighbor's edge at twice the vertex density, the standard fix is a fan of 3 triangles per coarse cell (instead of the usual 2), welding the finer side's one extra in-between point down to the coarser edge, rather than leaving it unrepresented (the T-junction crack).
- The planet's own patches hit exactly this case: a fixed 65 vertices per edge regardless of patch size means a patch bordering a same-face neighbor one level finer has half as many edge points as that boundary actually needs. `planet/planetPatchMesh.ts`'s `buildPatchGeometry` now builds a stitched edge this way when flagged (`planet/planetPatches.ts`'s `computeStitchFlags`), one edge direction at a time. See `ISSUES.md` [B28].
- *de Boer, "Fast Terrain Rendering using Geometrical Mipmapping," flipCode featured articles, October 2000 · [Panda3D, Geometrical MipMapping](https://docs.panda3d.org/1.9/cpp/programming/terrain/geometrical-mipmapping) (confirms the technique and its origin; the original flipCode PDF's current live URL wasn't independently verified this pass). Read 2026-10-20.*

### Height data without a rectangular map

**3D noise instead of a 2D map** · `method used`
- calculating terrain from a point's position in 3D space rather than from a flat map, so there is no edge to hit and therefore no seam or pinch at the poles
- the basis for the 2026-10-13 fix: the planet reads height straight from position instead of out of a baked rectangular map
- *[Fixing Spheres and Planets, gamedev.net](https://gamedev.net/blogs/entry/2269506-fixing-spheres-and-planets) · [Ralith, Planetary terrain](https://ralith.com/blog/planetary-terrain/)*

**Calculating terrain on the GPU in real time** · `method used`
- computing fractal noise in the shader each frame rather than storing a pre-made heightmap, which removes the storage cost and the resolution ceiling that comes with it
- supports evaluating the layer stack in the planet's vertex shader
- *[Real time procedural terrain generation on the GPU, SBGames 2018](https://www.sbgames.org/sbgames2018/files/papers/ComputacaoShort/188242.pdf)*

**Per-patch heightmaps rendered on the GPU** · Outerra · `method used`
- when a patch subdivides, a small floating point texture is rendered for just that patch, with the shader computing height from each pixel's position on the sphere, at a resolution matching how far the patch has subdivided
- the model for giving the land chunk its own heightmap for its own region instead of reading back the global map
- *[Outerra engine progress](https://www.moddb.com/engines/outerra/news/outerra-engine-progress)*

**Terrain detail that matches at every zoom level** · Cesium · `background`
- a noise function returning the same value for the same point in space lets the same hills appear at different levels of detail as the camera moves, which is why a detail view evaluates the function itself rather than enlarging a coarser map
- the reasoning for removing the land chunk's dependence on the 1024x512 global map
- *[Procedural terrain generation with noise functions](https://cesium.com/blog/2017/11/17/procedural-terrain-generation-with-noise-functions)*

**Tiles as the unit of a globe's surface** · Cesium · `method used`
- the whole globe is built from terrain tiles, with a plain sphere treated as a special case of terrain rather than something tiles sit on top of, and each tile's heightmap is a fixed small size (65x65) so detail comes from descending the tree
- the basis for making a patch the single unit of terrain here, with the land chunk being one patch drawn flat rather than its own pipeline
- *[Cesium rendering pipeline](https://community.cesium.com/t/rendering-pipeline-of-cesium/459) · [heightmap-1.0 tile format](https://github.com/CesiumGS/cesium/wiki/heightmap-1.0)*

**Camera speed proportional to height** · Cesium, Camera Tutorial (Sandcastle) · `method used`
- Keyboard moves go `cameraHeight / 100.0` a clock tick, so speed is proportional to height above the ground.
- The rule behind walk speed scaling with eye height; this repo keeps its own walking pace at the default eye and scales from there.
- *[Camera Tutorial.html, CesiumJS 1.110](https://github.com/CesiumGS/cesium/blob/1.110/Apps/Sandcastle/gallery/Camera%20Tutorial.html). Read 2026-11-09 through a fetch agent*

**Tile load order and refinement while loading** · Cesium, `QuadtreePrimitive.js` · `referenced, not yet matched`
- Three load queues rebuilt every frame: high (a tile that blocks refinement), medium (a rendered tile), low (ancestors, culled siblings); drained in that order within 5 ms a frame, at least one tile.
- Traversal is depth-first and near to far (children ordered by the camera's quadrant), so the queue is roughly nearest first.
- A parent stays until all its descendants are ready; if more than `loadingDescendantLimit` (20) are missing and none showed last frame, only the parent loads first, so detail arrives level by level.
- No jump-specific logic. The planned fix for `[B166]` if it returns.
- *[QuadtreePrimitive.js](https://github.com/CesiumGS/cesium/blob/main/packages/engine/Source/Scene/QuadtreePrimitive.js). Read 2026-11-09 through a fetch agent*

**Geometry clipmaps, nested grids around the viewer** · Losasso & Hoppe (SIGGRAPH 2004) · `referenced, not yet matched`
- caches terrain as nested regular grids centered on the viewer, stored as vertex buffers and incrementally refilled as the camera moves, so detail is dense nearby and coarser far away without re-tiling the whole surface each frame
- the established answer for [B28], same family as Cesium's own tiling, worth citing on its own since it's the specific technique real terrain engines use to get LOD without a resolution ceiling from one shared map
- Used (2026-11-26): the height capture's windows wrap around (toroidal addressing), so moving the eye redraws only the strip it uncovers (`voxel/groundCapture.ts`).
- Read 2026-11-09 (section 6.2, the course folder's PDF): each level blends into the next coarser one near its outer boundary, a weight that "ramps up linearly to reach 1 at the outer perimeter" over n/10 grid units, so the boundary is the coarser shape exactly; T-junction cracks left on the boundary are closed with zero-area triangles (the extra points lie on the coarse edge). Planned for the seams in `[B171]`.
- *[hhoppe.com/proj/geomclipmap](https://hhoppe.com/proj/geomclipmap/) · [GPU Gems 2, ch. 2](https://developer.nvidia.com/gpugems/gpugems2/part-i-geometric-complexity/chapter-2-terrain-rendering-using-gpu-based-geometry). Verified 2026-10-14.*

**CDLOD, per-vertex morphing between LOD levels** · Strugar (2009) · `referenced, not yet matched`
- each vertex morphs individually based on its own distance from the camera, so neighboring tiles at different LOD levels never show a visible seam, a quadtree picks which tiles are active
- an alternative/complementary technique to geometry clipmaps for the same [B28] problem, worth knowing both exist rather than just one
- Used (2026-11-27): each quadtree node keeps its lowest and highest height for culling; the CPU's copy of the drawn ground (`GroundMirror`) keeps the same per cell (`[B217]`).
- Read 2026-11-09 (the paper's text): every quadtree node stores the minimum and maximum height of the heightmap area it covers, and its bounding box from those drives both the range test for detail and frustum culling. Taken for the chunk's patch boxes (`[B167]`).
- Read 2026-11-09 (its reference code, `CDLODQuadTree.cpp`, `CDLODTerrain.vsh`): LOD ranges are shares of one view distance, each twice the next (`LODLevelDistanceRatio` 2), blends over the last part of each range (`MorphStartRatio`), and `m_visDistTooSmall` flags a node reaching past its parent's blend start. The paper: edge vertices "must remain exactly the same as the ones on the neighbouring nodes", heights sampled "using a consistent filter"; its "Granularity issues" section warns rough terrain needs different settings.
- *[CDLOD terrain reference implementation](https://github.com/tschie/terrain-cdlod). Verified 2026-10-14.*

**Terrain seams between detail levels: forum threads** · Khronos, Godot, pulsegeek · `background`
- Khronos "Chunked LOD cracks" (2014, read in full): the cause named is changing "the vertices at one side of the border and not on the other"; the fix rule is shared edge vertices. No confirmed solution in the thread.
- Godot "Data Aligned CLOD" (2026, read in full): skirts removed because they disturbed the seams' normals; no rule for gaps given.
- pulsegeek, terrain stitching (2025, read in full): stitch strips that average neighbor heights; vague, no sources cited, its sample builds skirts. Low trust, not used.
- Confirms skirts fail when seen along the surface (walking height). Read for `[B171]`.
- *[Khronos](https://community.khronos.org/t/chunked-lod-cracks/72110) · [Godot](https://forum.godotengine.org/t/data-aligned-clod/140289) · [pulsegeek](https://pulsegeek.com/articles/terrain-stitching-and-chunking-seamless-streaming/). Read 2026-11-09*

**Async GPU→CPU readback via a Pixel Buffer Object** · WebGL2 `PIXEL_PACK_BUFFER` · `referenced, not yet matched`
- a synchronous `readPixels()` stalls the GPU pipeline until it catches up, even for a small read; reading into a PBO and polling a fence instead lets the CPU retrieve the data once it's ready without blocking
- doesn't reduce the bytes moved, but is the real fix for [B32]'s "crashes/freezes" symptom specifically, since the stall, not the byte count, is what a user actually feels at higher resolutions
- *[Khronos WebGL mailing list, PBO async readback discussion](https://www.khronos.org/webgl/public-mailing-list/public_webgl/1712/msg00010.php). Verified 2026-10-14.*

**Finding which tile a point on the planet falls in** · `method used`
- take the direction from the planet's center, find which axis dominates to get the cube face, then divide the other two components by it to get the position on that face, and walk the tree to the depth wanted
- how double-clicking the planet picks the chunk's location. It is the algebraic inverse of the cube-to-sphere projection, so picking and geometry cannot disagree
- *[Unity discussion: planetary terrain tile coordinates](https://discussions.unity.com/t/planetary-terrains-tiles-coordinates/688800)*

**Uneven patch sizes from plain normalization** · ⚠️ `known limitation`
- projecting a cube onto a sphere by normalizing makes patches near a face's center cover more ground than those at its corners, so detail is not perfectly even across a face
- accepted for now; a distortion-correcting projection is the fix if it becomes visible
- *Same Unity discussion as above*

### Timeline and playback

**Tick steps come from a fixed ladder of human units** · d3 · `method`
- The visible range is never divided into equal parts. The step is whichever rung of a prepared ladder puts the tick count closest to the one asked for: 1, 5, 15 and 30 seconds, the same four for minutes, then 1, 3, 6 and 12 hours, 1 and 2 days, 1 week, 1 and 3 months, 1 year.
- The method behind the timeline's unit following its zoom, with the ladder extended upward through decades, centuries, millennia and millions of years.
- *[d3-scale, time scales](https://d3js.org/d3-scale/time). Read 2026-10-13*

**Nice numbers for axis labels** · Heckbert · `background`
- Snapping a step to 1, 2, 5 or 10 times a power of ten, for a ruler whose unit is not a calendar one.
- The canonical answer to choosing readable labels, with Talbot's paper the later optimized version of it.
- *[Nice Numbers for Graph Labels, Graphics Gems](https://github.com/cenfun/nice-ticks) · [Talbot, Lin and Hanrahan, extended Wilkinson](https://www.tableau.com/sites/default/files/2023-01/infovis2010-talbot-tickmarks.pdf). Read 2026-10-13*

**Checkpointing a simulation under a memory ceiling** · Houdini · `method`
- A budget in megabytes, older cached frames dropped once it is exceeded, and an option to spill to disk instead of dropping. Snapshots are periodic, with both a save interval and a limit on how many are kept at once.
- A frame that already exists is loaded rather than recomputed, and only the frames after the last valid checkpoint are re-run. That is what makes scrubbing cheap.
- Each frame on the timeline is colored by what is held: in memory, on disk, or held but out of date because a parameter changed.
- The model for recording and scrubbing an erosion run.
- *[Houdini, caching simulations](https://www.sidefx.com/docs/houdini/dyno/cache.html). Read 2026-10-13*

**Cached frames evicted oldest first, in two tiers** · After Effects · `method`
- Rendered frames sit in memory for instant scrubbing and spill to a disk cache that survives reopening the project. Once the budget fills it is first in, first out.
- Where the rolling window's sizing comes from: a fixed budget with the oldest frames dropped, rather than keeping everything.
- *[How disk cache affects preview playback](https://www.pugetsystems.com/labs/articles/how-disk-cache-impacts-after-effects-preview-playback/) · [the blue and green lines explained](https://screenlight.tv/blog/the-definitive-guide-to-ram-previews-and-disk-caches-in-after-effects-ie-those-blue-and-green-lines). Read 2026-10-13*

**A cache bar drawn along the timeline** · Blender · `UX pattern`
- A faint block for the whole cached extent, with solid blocks over the frames actually held, darker when they came from disk.
- How a timeline shows which frames are recorded, so a gap is visible rather than a surprise.
- *[Blender, cache display](https://docs.blender.org/manual/nl/dev/editors/video_sequencer/sequencer/sidebar/cache.html). Read 2026-10-13*

**One global time, each simulation offset and scaled from it** · Houdini, DOP networks · `method used`
- A simulation's own time is the playbar's time minus its Offset Time, times its Time Scale; between two stored steps the nearest one is shown.
- Used: the World Clock's one year with a start per track (`[S96]`); stored eras are planned on the nearest-step rule.
- *[DOP network](https://www.sidefx.com/docs/houdini/nodes/obj/dopnet.html) · [doptime](https://www.sidefx.com/docs/houdini/expressions/doptime.html). Search summary 2026-11-16*

**Tracks under one playhead** · Unreal Engine, Sequencer · `UX pattern`
- A main sequence holds sub-sequences as sections on tracks, each with its own play rate; a section's length is trimmed by dragging its edge.
- Used: a row per living system, its length dragged at its end (`[S96]`).
- *[Time Warp track](https://dev.epicgames.com/documentation/unreal-engine/time-warp-track-in-unreal-engine). Search summary 2026-11-16*

**The playbar under every view, a simulation's settings on its own node** · Houdini · `UX pattern used`
- The playbar sits at the bottom of the window whatever pane is open; a simulation's settings live on its node, never on the playbar.
- Used: the timeline under every section, minimized by default; it only changes the year, and Evolution stays in Biome as Erosion stays in its own section (`[S96]`).
- Also used: Play waits on a key moment while its evolved forms build, as the playbar waits for each frame to cook when not in real time (`[S104]`).
- *[Playbar](https://www.sidefx.com/docs/houdini/anim/playbar.html) · [Global animation options](https://www.sidefx.com/docs/houdini/ref/windows/global_anim_opts.html) · [DOP network](https://www.sidefx.com/docs/houdini/nodes/obj/dopnet.html). Read 2026-12-10*

**A muted track stays listed, greyed out** · Unreal Engine, Sequencer · `UX pattern used`
- A disabled or muted track keeps its row but is drawn dimmed and does nothing.
- Used: every time-relevant system keeps a track; one whose section is off is dimmed and says how to turn it on (`[S96]`).
- *[Sequencer track list](https://dev.epicgames.com/documentation/unreal-engine/sequencer-track-list-in-unreal-engine) · [forum: mute, solo, disable](https://forums.unrealengine.com/t/mute-solo-disable-sequencer-track/2700879). Read 2026-12-10*

**A compact timeline header** · Blender · `UX pattern`
- The timeline editor collapses to its header: playback controls and the current frame, the tracks hidden.
- Used: the minimized timeline (Play and the year in one thin row).
- *[Blender, Timeline](https://docs.blender.org/manual/en/3.0/editors/timeline.html) · [Animation editors](https://docs.blender.org/manual/en/5.2/animation/animation_editors.html). Read 2026-12-10*

**The player's design kept apart from automatic evolution** · Thrive · `background`
- The player edits a species in an editor; auto-evo mutates the other species between sessions, and the design stays the player's.
- Behind the plan for the Tree view: editing changes the design, every era evolves from it.
- *[Devblog 20, solving evolution](https://revolutionarygamesstudio.com/devblog-20-lets-try-to-solve-evolution/) · [Editor vs. mutation](https://community.revolutionarygamesstudio.com/t/editor-vs-mutation/451). Read 2026-12-10*

**A simulation cached as it plays, its valid range drawn on the timeline** · Blender, simulation zone · `UX pattern`
- Inputs read once at the start, then a fixed step per frame; frames are cached during playback and the valid cache shows as a line on the timeline.
- Used: the render band that fills the track while life regrows (`[S96]`).
- *[Simulation Zone](https://docs.blender.org/manual/en/latest/modeling/geometry_nodes/simulation/simulation_zone.html). Search summary 2026-11-16*

**Erosion as a terrain step, not a timeline** · Gaea, World Machine · `method used`
- Both run erosion as a node or device with a Duration that sets how long it simulates; neither documents a world timeline for it.
- Considered for erosion's own timeline (2026-11-16); replaced 2026-11-17 by Dana's call to put erosion on the World Clock as a track (`[S70]`).
- *[Gaea Erosion](https://docs.quadspinner.com/Reference/Erosion/Erosion.html) · [World Machine Erosion](https://help.world-machine.com/topic/device-erosion/). Search summary 2026-11-16*

**Time zoom slider between two mountain buttons** · After Effects, Timeline panel · `UX pattern`
- Under the timeline, a Zoom Out button (small mountain), a slider, and a Zoom In button (large mountain), beside the navigator above the ruler and scroll-to-zoom.
- Used: both timelines' bottom row (`[S96]`).
- *[Adobe After Effects CS3 user guide](https://www.manualsdir.com/manuals/753848/adobe-after-effects-cs3.html?page=117) · [Noble Desktop](https://blog.nobledesktop.com/learn/after-effects/timeline-basics-in-after-effects). Search summary 2026-11-16*

**Units for durations of geologic time** · GSA · `method used`
- Points in time are ka, Ma and Ga; durations are yr, kyr, Myr and Gyr, a convention many geoscientists keep, though some journals use Ma for both.
- Used: tick labels on both timelines (yr, kyr, Myr).
- *[Christie-Blick, GSA Today 22(2)](https://rock.geosociety.org/gsatoday/archive/22/2/article/i1052-5173-22-2-28.htm). Search summary 2026-11-16*

**Long processes first, finer ones on their result** · world-history simulators · `background`
- Geology's time scales are far longer than a civilization's; simulators run the coarse long processes first and the finer ones after.
- Supports erosion building the terrain before life's clock starts.
- *[runevision](https://blog.runevision.com/2015/08/procedural-world-potentials-simulation.html) · [World History Sim devlog](https://drtardigrade.itch.io/worldhistorysim/devlog/161863/super-regions-and-expanded-simulation-time). Search summary 2026-11-16*

**Seeking plays forward from the nearest keyframe** · `background`
- Video stores a complete frame periodically and only differences in between, so jumping to a point means starting at the previous complete frame and playing forward to it.
- The established name for recording periodically and replaying the few steps between, and the tradeoff that sizes the gap: a longer gap saves memory and costs seek time.
- *[Group of pictures](https://www.forasoft.com/learn/video-encoding/glossary/terms/gop). Read 2026-10-13*

**Undo as a shared history of snapshots** · Redux, Nutrient · `method`
- A history is a list of past states, the present, and a list of future states, and undo moves the present between them. Snapshots work for any change but add up, so they are capped. The alternative, storing each action's inverse, gets hard to write for every control.
- Where the shared snapshot history for undo and redo comes from.
- *[Redux, implementing undo history](https://redux.js.org/usage/implementing-undo-history) · [Approaches to undo and redo](https://www.nutrient.io/blog/approaches-to-undo-and-redo/). Read 2026-10-21*

**Soft shadows on a height field** · Snyder and Nowrouzezahrai · `method`
- Shadows on terrain come from either horizon maps or marching a ray toward the light, with a mip pyramid to cover long distances.
- The basis for the planet's cast shadows, and for the land chunk's existing march.
- *[Fast soft self-shadowing on dynamic height fields, 2008](https://diglib.eg.org/handle/10.2312/CGF.v27i4pp1275-1283). Read 2026-10-21*

**Soft shadows on curved terrain** · arXiv · `method`
- A maximum-mipmap approach for shadows across a curved surface. Only the introduction was read, so details are unconfirmed.
- The accurate alternative to treating each patch as flat.
- *[Optimally fast soft shadows on curved terrain, 2005.06671](https://arxiv.org/pdf/2005.06671). Read 2026-10-21 (intro only)*

**How much relief a planet has, and how tools scale it** · `background`
- Earth's tallest relief is about 0.14% of its radius and Mars's about 0.6%. A Moon figure of about 1.1% came from a forum only, so it is unverified. Generators have no standard ratio, amplitude is a setting. Vertical exaggeration is a separate display multiplier on true elevation.
- Where the realistic Height scale and the Exaggeration idea come from.
- *[Beyond elevation, new metrics for relief, 2208.01600](https://arxiv.org/pdf/2208.01600) · [Comparative analysis of procedural planet generators, 2510.24764](https://arxiv.org/pdf/2510.24764) · [Gaia Sky, procedural planets](https://gaia.ari.uni-heidelberg.de/gaiasky/docs/3.7.1/Procedural-planets.html) · [CesiumJS VerticalExaggeration](https://cesium.com/learn/cesiumjs/ref-doc/VerticalExaggeration.html). Read 2026-10-21*

### Terrain shaping and masks

**Gaea documentation, masks and shaping** · QuadSpinner · `method used`
- a mask is a grayscale map where bright means fully affected, and nearly every node takes an optional mask. Selectors (Slope, Height) have Min, Max and Falloff. Terrace, FractalTerraces and Clamp shape plateaus and strata. Insert drops flat shapes into terrain while preserving its relative heights
- where the layer Mask controls, the Plateau section and the plateau-then-sea idea come from. The docs mark many pages as being updated for 1.3 and give almost no numeric ranges or defaults, so ours are our own. The docs have moved to docs.gaea.app, which was not read. Using Clamp for plateaus becoming continents is our inference
- *[Modify Shapes](https://docs.quadspinner.com/Guide/Using-Gaea/Modify-Shapes.html) · [Draw/Modify](https://docs.quadspinner.com/Learning/Techniques/Draw-Modify.html) · [Combine](https://docs.quadspinner.com/Reference/Adjustments/Combine.html) · [Slope](https://docs.quadspinner.com/Reference/Data/Slope.html) · [Height](https://docs.quadspinner.com/Reference/Data/Height.html) · [Terrace](https://docs.quadspinner.com/Reference/Profile/Terrace.html) · [FractalTerraces](https://docs.quadspinner.com/Reference/Profile/FractalTerraces.html) · [Clamp](https://docs.quadspinner.com/Reference/Adjustments/Clamp.html) · [Curve](https://docs.quadspinner.com/Reference/Adjustments/Curve.html) · [Sea](https://docs.quadspinner.com/Reference/Water/Sea.html) · [Controlling Water](https://docs.quadspinner.com/Learning/Techniques/Control-Water.html) · [Insert](https://docs.quadspinner.com/Reference/Adjustments/Insert.html).
  - Read 2026-10-21*

**Normalizing and layering noise** · various · `method used`
- divide an octave sum by the sum of its amplitudes to keep it in range, though that alone does not shape the distribution. Each octave raises frequency and lowers amplitude. Ridged noise gives pointed summits. The same function must return the same height at any scale, so zooming adds detail without moving the large shape
- where the bounded heights step and detail-by-zoom come from. ⚠️ The continent-as-low-frequency-base idea and normalizing a layer sum have no verified standard source, only common practice
- *[Red Blob Games, terrain from noise](https://redblobgames.com/maps/terrain-from-noise/) · [Blender, Musgrave texture](https://docs.blender.org/manual/es/4.0/modeling/geometry_nodes/texture/musgrave.html) · [Quilez, fbm](https://iquilezles.org/articles/fbm) · [Cesium, procedural terrain with noise functions](https://cesium.com/blog/2017/11/17/procedural-terrain-generation-with-noise-functions) · [Earth's topography spectrum, 2009.04918](https://arxiv.org/pdf/2009.04918). Read 2026-10-21*

### Detail by level and noise ranges

**Band-limited noise and fBm** · Quilez, Cesium, NVIDIA, Outerra, Blender, Gaea · `method used`
- fade each noise octave out as its wavelength nears the sample spacing, so deeper tiles show more octaves while coarse octaves stay identical. Noise must be a pure function of world position, so every tile and depth agrees
- where the octave fade and the wider slider ranges come from. Trust: Quilez's bandlimiting and fbm articles are medium-high (a recognized expert's blog), Cesium's article is medium (company blog), GPU Gems 3 chapter 1 is a primary book chapter. Outerra is low-medium: read only through search summaries, and it is the only source for a patch-local origin against float precision loss
- ⚠️ Not documented: threshold constants for a vertex grid (Quilez's are tuned for pixels), how a fixed 65-sample bake interacts with octave count, and band-limiting Ridged, Terrace or domain warp. The Musgrave book chapters and the CDLOD paper were not read. The Blender noise manual and the Gaea Perlin and Combine pages list no numeric slider ranges, so the new ranges come from shader limits and design judgment
- *[Quilez, bandlimiting](https://iquilezles.org/articles/bandlimiting/) · [Quilez, fbm](https://iquilezles.org/articles/fbm/) · [Cesium, procedural terrain with noise functions](https://cesium.com/blog/2017/11/17/procedural-terrain-generation-with-noise-functions) · [NVIDIA, GPU Gems 3 chapter 1](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-1-generating-complex-procedural-terrains-using-gpu) · [Blender, Noise Texture](https://docs.blender.org/manual/en/4.2/render/shader_nodes/textures/noise.html) · [Gaea, Perlin](https://docs.quadspinner.com/Reference/Primitives/Perlin.html) · [Gaea, Combine](https://docs.quadspinner.com/Reference/Adjustments/Combine.html). Read 2026-10-21*

### Layer masks in editors

**Layer mask conventions** · Adobe, Procreate · `method used`
- Photoshop and Substance Painter attach a mask to a layer, with a thumbnail on the layer's row and finer controls in a properties panel. Procreate allows one mask per layer. A mask on a group reaches every layer inside it
- where the mask icon and popup on the layer row come from. ⚠️ A top-layer mask alone not reaching layers below was inferred from these docs, and Substance and Procreate group-mask behavior was not confirmed
- *[Adobe, fine-tune layer masks](https://helpx.adobe.com/bg/photoshop/how-to/fine-tune-layer-masks.html) · [Procreate, layer masks](https://help.procreate.com/procreate/handbook/layers/layers-mask) · [Adobe Substance 3D Painter, layer stack](https://helpx.adobe.com/substance-painter/using/layer-stack.html). Read 2026-10-21*

### Refining terrain tiles without popping

**Tile refinement and hysteresis** · CS354R, Pulsegeek, Cesium · `method used`
- use two thresholds per detail switch, with merging farther out than splitting, and pick detail by screen error. A tile is drawn only if it passes the error test, otherwise its children are
- where the patch cache plan comes from. ⚠️ Keeping a parent drawn until its children are ready, and evicting least recently used tiles, are common practice but no source confirmed them
- *[CS354R lecture](https://www.cs.utexas.edu/~theshark/courses/cs354r/lectures/cs354r-23.pdf) · [Pulsegeek, terrain stitching and chunking](https://pulsegeek.com/articles/terrain-stitching-and-chunking-seamless-streaming/) · [Cesium3DTileRefine](https://ci-builds.cesium.com/cesium/main/Build/Coverage/Firefox%20145.0%20(Linux%200.0.0)/engine/Source/Scene/Cesium3DTileRefine.js.html). Read 2026-10-21*

### Walking on terrain

**Ground following and travel speed** · ArcGIS Pro, Unity, Cesium · `method used`
- keep a set height above the ground by reading the ground height at your position each frame; speed can be changed with the mouse wheel and shown on screen; ArcGIS's first-person mode has no collision detection. Cesium reads terrain height from the most detailed data available, which can differ slightly from the drawn tiles
- where walk mode's height following, wheel speed and `sampleHeight` come from. ⚠️ No source found for a collider that stops the camera entering terrain in this kind of viewer, or for the default speeds
- *[ArcGIS Pro, first-person navigation](https://pro.arcgis.com/en/pro-app/3.2/help/mapping/navigation/first-person-navigation-mode.htm) · [Unity, Terrain.SampleHeight](https://docs.unity3d.com/cn/2022.1/ScriptReference/Terrain.SampleHeight.html) · [Cesium forum, sampleHeight vs sampleHeightMostDetailed](https://community.cesium.com/t/the-heights-returned-by-scene-sampleheight-and-scene-sampleheightmostdetailed-are-different/44570). Read 2026-10-26*

### Culling displaced meshes

**Bounds for shader-displaced meshes** · three.js forum · `method used`
- three.js culls a mesh by bounds computed from its CPU positions, so a mesh lifted in the vertex shader is skipped when its flat shape leaves the view. The fix is to give the geometry bounds that cover the displaced range (turning culling off also works, at the cost of drawing everything)
- where the chunk patches' `fitBounds` comes from. ⚠️ Forum level, no official three.js statement found
- *[Update geometries' boundingBox taking shader displacement into account](https://discourse.threejs.org/t/update-geometries-boundingbox-taking-shader-displacement-into-account/5729) · [Zooming in camera makes some meshes not visible](https://discourse.threejs.org/t/zooming-in-camera-make-some-meshes-not-visible/3872). Read 2026-10-26*

### Lighting a heightfield across detail levels

**Normals from heightfields** · Khronos forum, gamedev.net, NVIDIA · `method used`
- take a height on each side, difference them, and cross the tangents, with spacing in real ground distance at each detail level. Normals should come from the finest data, and mismatched normals between levels make lighting jump. Toksvig-style widening of highlights handles varied normals cheaply
- where the shared normal function and soft diffuse come from. ⚠️ The sources are forum and docs level, and none was found for per-tile world-scale normals, curvature-based ambient occlusion or hemisphere ambient on terrain
- *[Khronos, surface normals for a height field](https://community.khronos.org/t/surface-normals-for-a-height-field/104854) · [gamedev.net, GPU clipmaps normals](https://gamedev.net/forums/topic/604196-gpu-clipmaps-normal-map-transition/4826703/) · [NVIDIA, mipmapping normal maps](https://developer.download.nvidia.cn/whitepapers/2006/Mipmapping_Normal_Maps.pdf). Read 2026-10-21*

**Noise detail by sample spacing** · Lagae and Drettakis, Quilez, Cesium · `method used`
- weight each octave by a smooth step on its frequency against the Nyquist limit, one over twice the sample spacing, so a deeper patch shows more octaves while the coarse shape stays identical. The paper's Perlin constants, 0.25 and 0.95, were "determined experimentally" for pixel shading, so here they are tunable starting values, not proven for vertex grids
- trust: peer-reviewed paper for the weight, a recognized expert's blog for the idea, and a vendor blog for "the closer the camera, the greater the number of octaves". ⚠️ Not documented: fade constants for a vertex grid, and band-limiting Ridged, Terrace, domain warp or Voronoi (one low-trust forum thread says to fade before the nonlinear step)
- *[Lagae and Drettakis, Filtering Solid Gabor Noise, supplementary](https://graphics.kuleuven.be/publications/LD11FSGN/LD11FSGN_supplementary.pdf) · [Quilez, band limiting](https://iquilezles.org/articles/bandlimiting/) · [Quilez, fBm](https://iquilezles.org/articles/fbm/) · [Cesium, procedural terrain with noise](https://cesium.com/blog/2017/11/17/procedural-terrain-generation-with-noise-functions). Read 2026-10-21*

**Fixed grid per tile** · CDLOD (Strugar) · `method used`
- one fixed-size grid mesh renders every quadtree node, detail changes through tile size, and levels blend over the last 15 to 30 percent of their range. Trust: the author's own paper
- *[CDLOD paper](https://github.com/fstrugar/CDLOD). Read 2026-10-21*

**Float precision at deep zoom** · AGI, Precisions, Precisions · `method used`
- single precision holds about seven decimal digits, so render relative to a local origin, with a high and low split if needed. Trust: authors of Cesium. Outerra's forum reports the same problem (anecdotal, low trust)
- *[AGI, Precisions, Precisions](https://help.agi.com/AGIComponents/html/BlogPrecisionsPrecisions.htm). Read 2026-10-21*

**GPU hash functions** · Jarzynski and Olano, JCGT 2020 · `method used`
- the sin-based hash shows visible banding and repeats. Integer hashes such as pcg3d and xxhash32 are better. Trust: peer-reviewed. ⚠️ No sourced precision limit for the sin hash at large inputs. Built with Hoskins' "hash without sine" (listed in the paper, float-only, safe in GLSL ES 1.00, which has no integers). ⚠️ Its constants were typed from memory because the Shadertoy page returned an error, so they need checking
- *[Hash Functions for GPU Rendering, JCGT](https://www.jcgt.org/published/0009/03/02/paper.pdf). Read 2026-10-21*

**Noise controls across terrain tools** · Unity, World Creator, Gaea, Terragen, Blender, Houdini · `reference`
- the controls each tool exposes: offset, warp scale and octaves, Voronoi jitter and distance function, anisotropic stretch, rotation, output clamp, fractal type, ridged offset and gain. Trust: official docs, except Unreal (a search summary) and World Machine (a third-party guide)
- ⚠️ No tool documents octave defaults, a persistence range, a seed range or high-frequency precision. Terragen's "Smallest scale" is the closest documented match to octave fading
- *[Unity Terrain noise](https://docs.unity3d.com/Manual/terrain-Noise-Ref.html) · [World Creator noises](https://docs.world-creator.com/reference/terrain/noises) · [Gaea Perlin](https://docs.quadspinner.com/Reference/Primitives/Perlin.html) and [Voronoi](https://docs.quadspinner.com/Reference/Primitives/Voronoi.html) · [Terragen Power Fractal v3](https://docs.planetside.co.uk/wiki/Power_Fractal_Shader_v3) · [Blender Noise](https://docs.blender.org/manual/ar/4.4/modeling/geometry_nodes/texture/noise.html) and [Voronoi](https://docs.blender.org/manual/en/4.2/modeling/geometry_nodes/texture/voronoi.html) · [Houdini HeightField Noise](https://www.sidefx.com/docs/houdini/nodes/sop/heightfield_noise.html). Read 2026-10-21*

**Antialiasing noise after nonlinear steps** · Yang and Barnes, Quilez, Cook and DeRose · `method used`
- band-limiting means smoothing with a low-pass filter. Amplitude fade alone is not enough after abs, a terrace or a Voronoi edge, because a crease or a hard edge carries energy at every higher frequency. Fade the octave before the nonlinearity, and soften a step to the filter width. Trust: Yang and Barnes 2017 is peer reviewed and was read in full. Quilez's bandlimiting article is a recognized expert's blog and was read only through search summaries. The Wavelet Noise paper was read as an abstract
- where the second pass on Ridged, Terrace, domain warp and Voronoi comes from. ⚠️ Inferred, not documented: the smoothed abs for ridged noise, the extra fade for warp, the smooth minimum for Voronoi, and fading before the nonlinearity (only an unsourced forum hint). No terrain-specific guide or filtered Voronoi method was found
- *[Yang and Barnes 2017, arXiv 1706.01208](https://arxiv.org/pdf/1706.01208) · [Quilez, bandlimiting](https://iquilezles.org/articles/bandlimiting/) · [Cook and DeRose, Wavelet Noise](https://graphics.pixar.com/library/WaveletNoise). Read 2026-10-21*

### Fractal types for terrain

**Eroded terrain noise** · Clay John, guil · `considered`
- Base fBm returns its slope; an erosion noise of short stripes aligned down the slope (`cos(dot(offset, dir) × 2π)` under a Gaussian) is summed over octaves, each turned by the slopes so far, which branches like drainage. It fades near the waterline, so coasts stay smooth. Would weather any terrain, but needs a new bake step and adapting to the sphere.
- *Clay John, Eroded Terrain Noise, MIT (Shadertoy `MtGcWh`); a fork's Buffer A pasted by Dana, `NfsSz7`; guil's Gavoronoise, CC BY-NC-SA 3.0, `llsGWl`. Read 2026-11-01.*

**Canyons** · Shane, Quilez, Gaea · `considered`
- Shane's Dry Rocky Gorge carves a tube along a path from a plane with a smooth maximum, then adds noise (Shadertoy default CC BY-NC-SA). Quilez's canyon pushes a broad noise through a `smoothstep` for flat floors and steep walls, plus vertically squashed noise for ledges; its license forbids use in any project, so ideas only. Gaea's Canyon node is "a drainage based river canyon", with no method given.
- *Shadertoy `XldGR7`, `MdBGzG`, code pasted by Dana 2026-11-01 · [Gaea docs repository](https://github.com/QuadSpinner/Gaea-Docs). Read 2026-11-01.*

**Stochastic terrain texturing** · Michael Evan Allison · `considered`, for the land shader
- A Unity shader graph picking textures by height and slope, with anti-tiling. Texturing only, no shape.
- *[Procedural Stochastic Terrain Shader](https://github.com/MichaelEGA/Procedural-Stochastic-Terrain-Shader), README read 2026-11-01.*

**Continents and masked ridged mountains** · Sebastian Lague, Procedural Planets · `method used`
- A first plain fBm layer is the continents; a "min value" cuts everything below it flat for the ocean floor. A second layer, a ridged multifractal (`v = (1 − |n|)²`, each octave weighted by the last through a weight multiplier), is masked by the first layer's own height, so mountains rise inland and vanish at sea.
- His saved planet (E07): continents 4 octaves, frequency 1.07, lacunarity 2.2, persistence 0.5; mountains 4 octaves, frequency 1.59, lacunarity 3.3, persistence 0.5, weight 0.78. Used by Terrain Randomize (`LAGUE` in `map/noiseLayers.ts`), with the region mask instead of masking by the first layer, which the engine no longer offers.
- *[Lague, Procedural Planets](https://github.com/SebLague/Procedural-Planets): `ShapeGenerator.cs`, `SimpleNoiseFilter.cs`, `RidgidNoiseFilter.cs`, E07 `Settings/Shape.asset`. Read 2026-10-31.*

**Regions from broad noises** · Minecraft 1.18 · `method used`
- Continentalness (the lowest-frequency noise, ocean to inland), erosion (rugged to flat) and peaks and valleys pass through curves that set height and roughness; landscape types sit on bands of these broad noises and blend because the inputs are smooth.
- Terrain Randomize's region field: mountains on its top share, plateaus on its inverted bottom share, plains between (`randomizeTerrain`).
- *[Minecraft Wiki, World generation](https://minecraft.wiki/w/World_generation), read by a research agent 2026-10-31 · Henrik Kniberg's talk, not seen.*

**Ridges and terraces from noise** · Red Blob Games · `method used`
- Ridged noise `2 × (0.5 − |0.5 − n|)`, redistribution `pow(e, k)`, terraces `round(e × n) / n`, biomes from elevation and moisture.
- The plateaus' Terrace.
- *[Red Blob Games, terrain from noise](https://www.redblobgames.com/maps/terrain-from-noise/), read by a research agent 2026-10-31.*

**Musgrave offset and gain defaults** · Blender · `method used`
- Blender's Musgrave texture defaults offset and gain to 1, offset acting as a "sea level" for hybrid and ridged types; a reference library uses 0.7 and notes the formulas assume an offset near 1.
- The region layers' offset and gain in Terrain Randomize.
- *[Blender API, MusgraveTexture](https://docs.blender.org/api/4.3/bpy.types.MusgraveTexture.html) · [Blender manual, Musgrave](https://docs.blender.org/manual/ja/4.1/render/materials/legacy_textures/types/musgrave.html) · [libcruft fractal](https://git.nerdcruft.net/nerdcruft/libcruft-util/commit/bc1c576297a78e7ff43359ad1579aa0caf2108a1). Summaries, 2026-10-31.*

**Musgrave fractal types** · Blender source, Blender manual, Unity · `method used`
- fBm, multifractal, hybrid multifractal, hetero terrain and ridged multifractal each have a short recurrence in Blender's shader source. Hybrid and hetero scale each octave by the height so far, which gives smooth valleys and rough peaks. Offset and Gain are the shared extra controls
- where the planned fractal type selector comes from. Trust: Blender's open-source GLSL (v3.6.0) is a primary source. The manual quotes are from the 2.80 page. ⚠️ Not documented: formulas for Billow and Strata (Unity gives only one-line descriptions), and Musgrave's own chapter was not readable. Renormalizing the unbounded outputs is our inference
- *[Blender v3.6.0, musgrave shader source](https://raw.githubusercontent.com/blender/blender/v3.6.0/source/blender/gpu/shaders/material/gpu_shader_material_tex_musgrave.glsl) · [Blender manual, Musgrave](https://docs.blender.org/manual/es/2.80/render/shader_nodes/textures/musgrave.html) · [Unity Terrain Tools, noise](https://docs.unity3d.com/Packages/com.unity.terrain-tools@5.2/manual/sculpt-noise.html). Read 2026-10-21*

### Detail by screen-space error

**Screen-space-error LOD** · 3D Tiles specification, Cesium3DTileset and Globe docs · `method used`
- a tile carries a geometric error in meters. At runtime it becomes a screen-space error in pixels, and a tile is refined into its children only when that error passes a maximum. Cesium exposes the maximum as the quality control (default 16 for 3D tiles, 2 for the globe), so a lower value gives more detail. Caches and load budgets are separate settings
- where the Resolution slider as a detail bias comes from (`[S32]`). Trust: official docs, high. ⚠️ The exact formula (error times screen height over distance times twice the tangent of half the field of view) is the widely used form, medium trust, and was not confirmed from an official page. The CDLOD paper could not be read, and Unreal and Unity bias settings were not documented anywhere authoritative
- *[3D Tiles specification](https://github.com/CesiumGS/3d-tiles/tree/main/specification) · [Cesium3DTileset](https://cesium.com/learn/cesiumjs/ref-doc/Cesium3DTileset.html) · [Cesium Globe](https://cesium.com/learn/cesiumjs/ref-doc/Globe.html). Read 2026-10-21*

### Water

**Beer-Lambert light absorption** · ocean rendering survey, underwater optics review · `method used`
- Light fades exponentially with the distance it travels through water, transmittance = e^(−absorption × distance), separately per color channel, which is why deep water turns blue-green.
- The core of `waterColor` (`shaders/water.glsl`). Depth is measured as a share of the deepest water, not in meters, and the colors and clarity are hand-set for alien worlds, not real seawater values.
- *[A Survey of Ocean Simulation and Rendering Techniques, eq. 18](https://arxiv.org/pdf/1109.6494) · [Underwater scenes review](https://arxiv.org/pdf/2505.01869). Read 2026-10-26*

**Shallow and deep color with a Beer's law control, and a power-curve Fresnel** · Godot community water shaders · `method used`
- Real-time water blends a shallow and a deep color by exp(−depth × strength), and makes water more reflective at grazing angles with a power of (1 − view angle).
- The shape of `waterColor` and `waterFresnel`. ⚠️ Community code, medium trust.
- *[Godot water shader](https://godotshaders.com/shader/water-shader/) · [Absorption-based stylized water](https://godotshaders.com/shader/absorption-based-stylized-water/). Read 2026-10-26*

**Water as the volume between the ground's heightfield and the water surface** · Baboud and Décoret, 2006 · `method used`
- Water depth at any point is the water surface minus the ground height below it, read from height data rather than a depth pass.
- Why both views compute depth as sea level minus the baked ground height.
- *[Realistic Water Volumes in Real-Time, Eurographics 2006](https://diglib.eg.org/items/5b40d5b3-ad48-42f4-be55-cdf122c33ae1/full). Read 2026-10-26*

**Scrolling normal maps for water on curved surfaces** · three.js forum · `method used`
- three.js's own `Water` and ocean examples only work on flat planes; for spheres the advice is one or two scrolling normal maps in a custom material.
- The chunk's ripples (`shaders/chunkWater.frag.glsl`), and why the planet uses its own shader instead of three's `Water`. ⚠️ The ripple texture (`waternormals.jpg` from the three.js repo) is assumed to fall under the repo's MIT license.
- *[Ocean water for curved surfaces](https://discourse.threejs.org/t/ocean-water-for-curved-surfaces/42166). Read 2026-10-26*
- The texture is now in `app/public/textures/` (downloaded 2026-10-26).

**Ocean colored by depth from the unclamped terrain height** · Sebastian Lague, Procedural Planets E07 · `method used`
- The ocean is the terrain itself, flattened at sea level and colored by how deep the ground below would be.
- The planet's ocean. ⚠️ Taken from the episode's description only; the video and code were not read.
- *[Sebastian Lague, 2018 videos](https://rosetta.to/u/sebastianlague/2018). Read 2026-10-26*

**Schlick's Fresnel approximation, F0 = 0.02 for water** · `method used`
- Reflectance at a viewing angle is F0 + (1 − F0)(1 − cos θ)⁵. Head-on, water reflects ((1.33 − 1)/(1.33 + 1))² ≈ 0.02 for its refractive index of 1.33.
- `waterFresnel` (`shaders/water.glsl`): the sky color is blended in by this amount, and the rest of the water is scaled by what is left.
- *[UCR, ray tracing transparent surfaces](https://www.cs.ucr.edu/~craigs/courses/2026-summer-cs-130/lectures/raytracing-transparent.pdf) · [Berkeley CS184 discussion 8](https://cs184.eecs.berkeley.edu/su25/assets/discussions/08-sol.pdf). Read 2026-10-26*

**Per-channel absorption tints the seabed** · Godot absorption-based water, underwater optics review · `method used`
- The ground seen through water is multiplied by exp(−absorption × depth) per color channel, so channels the water lacks fade first and even shallow water colors the ground.
- `waterFilter` (`shaders/water.glsl`), with the absorption taken as 1 minus the water ramp's color. The chunk applies it as a multiply pass over the drawn seabed.
- *[Absorption-based stylized water](https://godotshaders.com/shader/absorption-based-stylized-water/) · [Underwater scenes review](https://arxiv.org/pdf/2505.01869). Read 2026-10-26*

**Fine detail kept off the coastline** · World Creator Shore filter, Musgrave hetero terrain · `method used`
- World Creator controls terrain in a band above and below sea level; hetero terrain scales each octave by the height so far, for smooth lowlands.
- No Roughness below sea level, then a linear fade-in over twice its largest swing above it (`heightmap.frag.glsl`), so it never crosses the coastline and the "% land" readout stays exact. A two-sided version that kept seabed detail was tried and dropped (Dana: no rough patches under water) (`[B61]`). The band width is this project's own bound, assuming the noise stays within ±1.
- *[World Creator, Shore filter](https://docs.world-creator.com/reference/terrain/biome/filters/effect/shore). Read 2026-10-26*

**Hold Space and drag to pan** · Figma · `UX pattern used`
- Space plus a drag pans the canvas; the space state is released when the canvas loses focus, the cause of Figma's known "stuck spacebar" bug.
- The land chunk's pan.
- *[How to pan in Figma](https://leyaa.ai/codefly/learn/figma/qna/how-to-pan-in-figma) · [Figma forum, spacebar panning glitch](https://forum.figma.com/report-a-problem-6/spacebar-panning-glitch-in-figma-49752). Read 2026-10-26*

**Hypsometric and bathymetric tints, split at sea level** · cartography · `method used`
- Land and water get separate color ramps: greens through browns to whites above sea level, blues by depth below it.
- With water on, the land ramp starts at the depth light reaches (Clarity), not exactly at sea level, so the seabed seen through the shallows keeps the land's colors (Dana, 2026-10-27); the water ramp colors the water. Established practice, not a formal standard.
- *[Hypsometric tints, Wikipedia](https://en.wikipedia.org/wiki/Hypsometric_tints) · [Esri, hypsometric tinting](https://www.esri.com/arcgis-blog/products/product/imagery/hypsometric-tinting). Read 2026-10-26*

**Ocean light zones** · NOAA · `method used`
- Sunlight reaches the top 200 m, a twilight zone runs to 1,000 m, and below that is dark, so most of the ocean's visible change is near the surface.
- Why the water ramp is spaced by light remaining (1 − e^(−depth ÷ clarity), normalized), not by meters (`waterRampPosition`). The real depths are not used: this planet's exaggerated heights put its seas tens of kilometers deep, so only the principle is taken. Inferred, tunable.
- *[NOAA Ocean Service, how far light travels](https://oceanservice.noaa.gov/facts/light_travel.html) · [NOAA Ocean Explorer](https://oceanexplorer.noaa.gov/facts/light-distributed.html). Read 2026-10-26*

**"Seascape"** · Alexander Alekseev (TDM), 2014 · `code used` · CC BY-NC-SA 3.0
- A Shadertoy ocean: layered "choppy" wave octaves, a normal from their height, and a sea color mixing a base color, a lighter tint on wave tops, the sky by Fresnel and a sun highlight.
- The water in both views (`shaders/oceanWaves.glsl`, credited and licensed in its header): the wave and color functions copied, recolored by the water ramp, with the octave count as Wave detail and a Wave size multiplier. Its own distance smoothing (`dot(dist,dist) * 0.1 / screen width`) is kept as published. Its sky reflection and sun highlight are scaled by the Reflection and Shine settings (Shine defaults to 0.3 of the original glare). Its sine hash is replaced by the repo's sine-free hash, since it banded into stripes at kilometer coordinates (the banding Jarzynski and Olano 2020 report). ⚠️ Non-commercial and ShareAlike: that file must stay under CC BY-NC-SA 3.0, and a commercial use would need the author's permission or a replacement. Copied from Fuchsia's embedded copy (Shadertoy blocked the fetch); indentation was lost in the fetch, the tokens are as published.
- *[Seascape on Shadertoy](https://www.shadertoy.com/view/Ms2SD1) · [Fuchsia's copy](https://fuchsia.googlesource.com/fuchsia/+/038d2b9/src/ui/examples/shadertoy/client/glsl_strings.cc). Read 2026-10-26*

**Ocean lighting from geometry to BRDF** · Bruneton, Neyret & Holzschuch, 2010 · `method used`, approximated
- Waves are handled by size: big ones as geometry, middle ones as normals, and those too small to see as roughness in the lighting, so the ocean reads correctly from any distance. Used in the Proland engine's planet oceans.
- `seaFarFactor` (`shaders/oceanWaves.glsl`): once Seascape's distance-smoothed normal step passes the waves, the normal flattens and the sun highlight widens into a soft glare. ⚠️ A simplified stand-in for the paper's roughness model, not its math.
- *[Paper page](https://evasion.inrialpes.fr/Publications/2010/BNH10) · [course slides](https://cgg.mff.cuni.cz/%7Ejaroslav/teaching/2012-npgr031/prezentace/Realtime%20Realistic%20Ocean%20Lighting.pdf) · [Proland ocean](https://proland.inrialpes.fr/doc/proland-4.0/ocean/html/page-examples.html). Read 2026-10-26*

**Whitecaps from wave deformation, filtered across scales** · Dupuy & Bruneton, SIGGRAPH Asia 2012 · `replaced 2026-10-27` by the Cox and Munk glint and wind-set foam
- Whitecap coverage comes from how much the waves deform, a value that can be averaged with distance, so foam stays correct from centimeters to planet scale.
- `crestFoam` (`shaders/oceanWaves.glsl`): foam where Seascape's waves crest, blended with distance into an averaged, patchy coverage. ⚠️ Crest height stands in for the paper's deformation criterion; thresholds inferred.
- *[Paper](https://liris.cnrs.fr/Documents/Liris-5812.pdf). Read (abstract) 2026-10-26*

**Band-limiting procedural detail** · Inigo Quilez, "Bandlimiting" · `method used`
- Each octave is multiplied by smoothstep(1.0, 0.5, w), where w is the pixel footprint from fwidth() carried down the octaves with the frequency, so detail that oscillates about once per pixel or faster fades out; a domain warp or rotation must be carried into w too.
- `sea_octaves` (`shaders/oceanWaves.glsl`): w grows 3.8 times per octave (Seascape's octave_m doubles the coordinates and its frequency grows 1.9 times), the window is scaled to sea_octave's period of pi, and the loop stops once an octave is gone. Text pasted by Dana (the site blocks automated readers).
- *[iquilezles.org/articles/bandlimiting](https://iquilezles.org/articles/bandlimiting/). Read 2026-10-26*

**Foam by halftoning** · Yingst, Alford & Parberry, UNT LARC-2011-05 · `method used`
- Foam saturation f = (H − H0)/(Hmax − H0) is compared per pixel against a clustered halftone mask (Gaussian-filtered white noise, σ = 24 clumps best); foam shows where f exceeds the mask, faded by clamp(f − m, 0.15, 3.0), so it clumps and pops instead of tiling.
- `crestFoam` and `halftoneMask` (`shaders/oceanWaves.glsl`). ⚠️ Two octaves of smooth noise stand in for their precomputed mask texture. Departs from the paper: the mask moves with the currents and a slow drift, in larger clusters (Dana, 2026-10-27: a still layer looked wrong).
- *[Project page](https://ianparberry.com/research/seafoam/) · [tech report](https://ianparberry.com/techreports/LARC-2011-05.pdf). Read in full 2026-10-26*

**Flow maps with a two-phase blend** · Vlachos, "Water Flow in Portal 2", SIGGRAPH 2010 · `method used`
- A field of directions pushes the water's pattern; it is sampled twice half a cycle apart and blended so the motion loops without a visible reset.
- `sea_height` (`shaders/oceanWaves.glsl`): currents from a procedural noise field instead of a painted map. Strength, scale and rate inferred.
- *[Slides](https://www.advances.realtimerendering.com/s2010/Vlachos-Waterflow(SIGGRAPH%202010%20Advanced%20RealTime%20Rendering%20Course).pdf) · [Grimes, GDC 2011](https://www.hlportal.de/files/GDC2011_BronwenGrimes_NonstandardTextures.pdf). Read (summaries) 2026-10-26*

**Shoreline waves from distance to shore** · Croakwood devlog, GameDev.net ocean log · `superseded 2026-10-27` by the surf waves below
- Waves and foam near the coast are driven by each point's distance to the shoreline, so bands travel toward it and break.
- `shoreWaveFoam` (`shaders/oceanWaves.glsl`): foam bands moving toward the coast. ⚠️ Water depth stands in for distance to shore, which is wrong on steep coasts; a true distance field is the upgrade.
- *[Croakwood devlog #5](https://www.texelraptor.com/blog/croakwood-devlog-5) · [GameDev.net, ocean rendering](https://gamedev.net/blogs/715/entry-2249487-ocean-rendering/page__st__5/). Read (summaries) 2026-10-26*

**three.js `Water`, the ocean example** · three.js · `tried, replaced 2026-10-26`
- A mirror reflection of the scene, animated normal-map waves, a sun glint and wave-distorted reflections, in one tested shader.
- Tried for the chunk the same evening, scaled from meters to kilometers. Dana: it looked much the same, with a sharp line at the shore. Replaced by Seascape.
- *[three.js ocean example](https://threejs.org/examples/#webgl_shaders_ocean)*

**Planar reflection and refraction for flat water** · three.js `Reflector`, `Refractor`, `Water2` · `superseded 2026-10-26`
- A mirrored camera renders the scene into a texture for the reflection, and a camera clipped at the surface renders what lies below for the refraction. Water2 projects both with a texture matrix, offsets the lookups by the ripple normal (factor 0.05) and blends them by Schlick Fresnel.
- The chunk's water (`voxel/chunkWater.ts`): the refraction replaces the old multiply pass as the seabed, and the reflection replaces the flat sky color, with the sky as the fallback where nothing was drawn. Read in the installed three.js 0.185 source.

**Lace foam from Voronoi cell edges** · Planetside forum, Unity, Worley · `method used`, combination inferred
- A Voronoi pattern's edges (second-nearest point minus nearest) make the web of foam, masked to the shore band and moved with the waves.
- `foamBreakup` and `foamCellEdge` (`shaders/water/oceanWaves.glsl`).
- *[Planetside, Voronoi surf](https://planetside.co.uk/forums/index.php?msg=292329) · [Unity, nature shaders](https://unity.com/blog/engine-platform/nature-shaders-with-shader-graph-in-2022-lts). Summaries, 2026-11-01. Worley 1996 from knowledge.*

**Shore foam from a thresholded, scrolling noise** · Roystan, toon water · `method used`
- Foam where a scrolling Perlin noise, distorted by a second noise (0.27), passes a cutoff that drops near the shore (`saturate(depth / foamDistance) × 0.777`), with a narrow `smoothstep` edge; the noise's fine scale breaks the foam into patches.
- `foamBreakup` (`shaders/water/oceanWaves.glsl`); the zone is capped by distance from the shore (`SHORE_FOAM_REACH_METERS`, `[B83]`).
- *[Roystan, Toon Water Shader](https://roystan.net/articles/toon-water.html), read by a page reader 2026-10-31 (some lines cut off).*

**Water opacity by Fresnel** · three.js `Water2` · `method used`
- `mix(refractColor, reflectColor, reflectance)` with Schlick's reflectance at 0.02: what shows through is weighted by 1 − F. Confirms the split in the Schlick entry above.
- Both views' see-through water (`opacity` in `chunkWater.frag.glsl`, the ocean's `transmittance` in `planetPatch.frag.glsl`).
- *three.js `examples/jsm/objects/Water2.js`, read in `node_modules` 2026-10-31.*

**Sun glitter path, near and far** · Cox and Munk, Seascape · `method used`
- Far away, Cox and Munk's slope statistics draw the glitter path as a column; up close, Seascape's highlight with a sun-sharp exponent lets single facets catch the sun (`SEA_SPARKLE_EXPONENT`). Not yet visible to Dana (`[B81]`).

**Shore foam from the depth gap** · Godot community water shaders, Unity forum · `superseded 2026-10-27`
- Game water adds foam where the gap between the water surface and the ground behind it is small, softened with smoothstep and broken up by a scrolling texture.
- The first `waterFoam`: a smooth band that read as a hard line at the waterline. Replaced by Roystan's noise threshold below. ⚠️ Community examples, medium trust.
- *[Godot, water with foam and depth](https://godotshaders.com/shader/water-with-foam-and-depth/). Read 2026-10-26*

**Toon water: depth foam by a rising noise threshold, and distorted noise** · Erik Roystan Ross · `method used` · Unlicense
- Foam where the depth gap is small: `foamDepthDifference01 = saturate(depthDifference / foamDistance)`, `surfaceNoiseCutoff = foamDepthDifference01 * _SurfaceNoiseCutoff` (0.777), then `smoothstep(cutoff - SMOOTHSTEP_AA, cutoff + SMOOTHSTEP_AA, noise)` with `SMOOTHSTEP_AA` 0.01. The noise UVs are pushed by a second texture: `(sample * 2 - 1) * _SurfaceDistortionAmount` (0.27).
- `waterFoam` (`shaders/water.glsl`): the shore foam, solid at the waterline and breaking into patches further out; the cutoff rises past 1 so the foam ends at the zone's edge, and the softness is wider (0.12) for a soft edge. `foamPatchiness`: the same threshold on a slow noise, so crest foam gathers in patches. `seaBend` (`shaders/oceanWaves.glsl`): the distortion step applied to the wave coordinates. Values inferred, tunable.
- *[Roystan, Toon Water Shader](https://roystan.net/articles/toon-water.html) · [code, ToonWater.shader](https://github.com/IronWarrior/ToonWaterShader). Read the shader file in full 2026-10-27*

**Domain warping** · Inigo Quilez · `method used`
- A pattern is evaluated at a distorted position, f(p + h(p)), with the offset h made of noise, which breaks up regular shapes into flowing ones.
- `seaBend` (`shaders/oceanWaves.glsl`): a slow, gentle warp of the wave coordinates so crests curve instead of running in rows, kept small so band-limiting's footprint stays about right (Quilez's bandlimiting note: a warp changes the footprint). ⚠️ The article itself returned 404 to the reader; read through search summaries and The Book of Shaders, chapter 13, only.
- *[Quilez, warp](https://iquilezles.org/articles/warp/) · [The Book of Shaders, ch. 13](https://thebookofshaders.com/13/). Read (summaries) 2026-10-27*

**Fetch limits wave size** · Physical Geology (Earle), Kalff via PSU limnology notes · `method used`
- Waves grow with fetch, how far the wind blows over open water: harbors and lakes stay small, open oceans grow large. Kalff's estimate: max height ≈ 0.332 √(fetch in km) meters.
- `seaFetchScale` (`shaders/oceanWaves.glsl`): wave height grows with the square root of a fetch stand-in. ⚠️ Water depth stands in for fetch, inferred.
- *[Physical Geology, waves](https://geo.libretexts.org/Bookshelves/Geology/Book%253A_Physical_Geology_(Earle)/17%253A_Shorelines/17.1%253A_Waves) · [PSU limnology notes](https://web.pdx.edu/~sytsmam/limno/Limno09.10.Motion.pdf). Read (summaries) 2026-10-27*

**Sun glint shows roughness, slicks and currents from space** · NASA, Oceanography magazine · `replaced 2026-10-27` by the Cox and Munk glint and wind-set foam
- From orbit, waves are seen only through the sun glint: slicks, current boundaries and wind change the surface's roughness, so they show as brighter or darker streaks in the glare.
- `seaRoughness` and `seaFarSpecularPower` (`shaders/oceanWaves.glsl`). Scales inferred.
- *[NASA, Ocean Revealed](https://earthobservatory.nasa.gov/images/81814/ocean-revealed) · [Oceanography, sun glitter from space](https://tos.org/oceanography/article/sun-glitter-photographs-of-georges-bank-and-the-gulf-of-maine-from-the-spac) · [NASA, tsunami waves off Sri Lanka](https://science.nasa.gov/earth/earth-observatory/deep-ocean-tsunami-waves-off-the-sri-lankan-coast-5198/). Read (summaries) 2026-10-27*

**Surf waves from distance to shore, foam born at the crest** · GameDev.net ocean log and ShaderLab · `method used`, approximated
- A surf wave shape is looked up by distance from shore and added to the open-sea waves; foam is masked near the coast and moved by flow.
- `surfWave` (`shaders/oceanWaves.glsl`), replacing the earlier foam-only bands. ⚠️ Developer write-ups, medium trust; depth stands in for distance to shore.
- *[GameDev.net, ocean rendering](https://gamedev.net/blogs/715/entry-2249487-ocean-rendering/page__st__5/) · [GameDev.net, foam with flow mapping](https://gamedev.net/shaderlab/53-foam-with-flow-mapping/). Read (summaries) 2026-10-27*

**Triplanar mapping** · Catlike Coding · `method used`
- Three flat projections of the world position (zy, xz, xy) blended by weights from the normal: `abs(normal) - 0.25` clamped, raised to 2, divided by their sum.
- The planet ocean's waves, roughness and crest foam (`shaders/oceanWaves.glsl`), so the cube's face edges leave no seam. The published offset and exponent are kept.
- *[Catlike Coding, Triplanar Mapping](https://catlikecoding.com/unity/tutorials/advanced-rendering/triplanar-mapping/). Read 2026-10-27*

**Beaufort wind scale** · NOAA National Weather Service · `method used`
- Wind force 0 to 12 with the sea's look: a mirror at 0, crests begin to break and "scattered white horses" at 3, "many" at 5, foam blown in streaks from 7, the sea "white" from 10.
- The Wind setting: whitecaps start at 3 and cover the sea from 10. The page gives no wave heights, so wave size scales relative to force 4. Curves inferred.
- *[NWS Miami, Beaufort scale](https://www.weather.gov/mfl/beaufort). Read 2026-10-27*

**Deep-water dispersion and choppy-wave foam** · Tessendorf, "Simulating Ocean Water" (2004 notes) · `method used`
- Deep water: ω² = g·k (eq. 31), so speed c = √(gλ/2π); the Jacobian of the horizontal displacement, J = Jxx·Jyy − Jxy² (eq. 45), drops below 0 where the surface folds, a signal for foam and breaking.
- `waterVariance` (`shaders/oceanWaves.glsl`): the variance waves' speeds and foam where they pinch; Seascape's clock follows the same relation by wind (`windTimeScale`). Applying eq. 45 to Gerstner sums is inferred.
- *[Tessendorf, course notes 2004](https://jtessen.people.clemson.edu/reports/papers_files/coursenotes2004.pdf). Read 2026-10-27*

**Pierson-Moskowitz wind-wave spectrum** · Stewart, Introduction to Physical Oceanography 16.4 · `method used`
- For a fully developed sea, peak frequency 0.877 g/U19.5 and significant height 0.21 U19.5²/g, with U19.5 ≈ 1.026 U10.
- `peakWavelength`, `significantWaveHeight`, `windLengthScale` (`planet/oceanSpectrum.ts`): Wind sets Seascape's wave length and the variance waves.
- *[Stewart, ocean-wave spectra (LibreTexts, CC BY-NC-SA 4.0)](https://geo.libretexts.org/Bookshelves/Oceanography/Introduction_to_Physical_Oceanography_(Stewart)/16:_Ocean_Waves/16.4:_Ocean-Wave_Spectra). Read 2026-10-27*

**Sea surface slopes by wind** · Cox and Munk 1954, via the Ocean Optics Web Book · `method used`
- Clean surface mean square slope σ² = 0.003 + 5.12·10⁻³ U (U in m/s at 12.5 m); slopes follow a Gaussian distribution.
- `seaGlint` and `seaSlopeVariance`: far away, Seascape's highlight blends into this glint, sharp when calm and wide in wind. The 0.25 brightness scale is inferred.
- *[Ocean Optics Web Book, Cox-Munk slope statistics (CC BY 2.0)](https://oceanopticsbook.info/view/surfaces/cox-munk-sea-surface-slope-statistics). Read 2026-10-27*

**Choosing Gerstner waves** · Finch, GPU Gems 1 ch. 1 · `method used`
- Wavelengths random between half and double a median, amplitude in proportion to length, directions within a constant angle of the wind, steepness Q_i = Q/(w_i A_i N) so crests never loop.
- `buildWaveSet` (`planet/oceanSpectrum.ts`): the large variance waves layered under Seascape. The spread angle (60°) and Q by wind are inferred.
- *[GPU Gems ch. 1](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models). Read (text only, equations are images) 2026-10-27*

**Wave breaking depth** · McCowan 1894, via Bosboom and Stive, Goda 2010 · `method used`
- A wave breaks once the water is shallower than about its height / 0.78, a first estimate that varies with beach slope and wave steepness (Goda).
- `surfZoneShare` (`planet/oceanSpectrum.ts`): the surf shows only where the water is shallower than the wind's wave height / 0.78.
- *[Bosboom and Stive, Coastal Dynamics, wave breaking](https://geo.libretexts.org/Bookshelves/Oceanography/Coastal_Dynamics_(Bosboom_and_Stive)/05%3A_Coastal_hydrodynamics/5.02%3A_Wave_transformation/5.2.5%3A_Wave_breaking) · [Goda 2010](https://www.ancientportsantiques.com/wp-content/uploads/Documents/ENGINEERING/Maritime/BW/WaveBreaking-Goda2010.pdf). Read (summaries) 2026-10-27*

**Foam deposited where waves pinch, faded over time** · Crest Ocean System docs · `considered`
- Foam is deposited where waves are "pinched" and reduced every update by a fade rate, in its own simulation.
- Pinch foam is used; the build-up and fade is deferred (it needs a simulation texture).
- *[Crest, water appearance](https://crest.readthedocs.io/en/stable/user/water-appearance.html). Read 2026-10-27*

**Gerstner waves, in text** · Catlike Coding, "Waves" · `considered`
- The full Gerstner wave function with its tangent and binormal, three summed waves, and example values (steepness 0.5, wavelength 10).
- Verified source for waves if three.js `Water`'s own waves aren't enough.
- *[Catlike Coding, Waves](https://catlikecoding.com/unity/tutorials/flow/waves/). Read 2026-10-26*

**Gerstner waves** · Finch, GPU Gems ch. 1 · `deferred`
- Waves that move the surface in circles, with sharp crests, summed in the vertex shader, plus normals from the same sum.
- ⚠️ Not built: the chapter's equations are images, so they could not be verified from text. Also, the chunk's 18 km sheet can't carry meter-scale vertex waves.
- *[GPU Gems ch. 1](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models)*

### Atmosphere

**Sky dome gradient** · three.js, `webgl_lights_hemisphere` example · `code used` · MIT
- A sphere seen from inside: `mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0))` with `h = normalize(position + offset).y`, offset 33 and exponent 0.6 on a 4000-radius sphere.
- The chunk's sky (`shaders/atmosphere/skyDome.*`), scaled to the camera's far plane, with a sun halo, moon disc, clouds and a horizon glow added (inferred).
- *[three.js example source](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgl_lights_hemisphere.html). Read 2026-10-27*

**Rim glow and shell** · Lee Stemkoski, three.js Shader-Glow demo · `method used`
- `intensity = pow(c - dot(N, V), p)`; presets: halo c 0.6, p 6, back side, additive; shell c 1, p 2, front side.
- The planet's glow (halo) and surface haze (shell) (`atmosphere/planetGlow.ts`, `planetHaze.ts`). Rewritten, not copied: the demo has no license.
- *[Shader-Glow source](https://raw.githubusercontent.com/stemkoski/stemkoski.github.com/master/Three.js/Shader-Glow.html). Read 2026-10-27*

**Three-cell atmospheric circulation** · NOAA JetStream · `method used`
- Easterlies near the equator, westerlies between 35° and 60°, polar easterlies beyond.
- The clouds' wind bands (`bandSpeed` in `clouds.frag.glsl`). Speeds inferred.
- *[NOAA, global atmospheric circulations](https://www.noaa.gov/jetstream/global/global-atmospheric-circulations). Read 2026-10-27*

**Cloud lighting and edge erosion** · Schneider and Vos, "The Real-time Volumetric Cloudscapes of Horizon Zero Dawn", SIGGRAPH 2015 · `method used`
- Beer's law E = e^−d and the powder term E = 1 − e^(−2d), combined, view dependent (slides 61 and 62); detail noise "applied as an erosion from the edge of the base cloud shape", distorted by curl noise.
- The clouds' lighting and Feather (`clouds.frag.glsl`). ⚠️ A small domain warp stands in for curl noise.
- *[Slides](https://www.advances.realtimerendering.com/s2015/The%20Real-time%20Volumetric%20Cloudscapes%20of%20Horizon%20-%20Zero%20Dawn%20-%20ARTR.pdf). Read (pages 33 to 37, 59 to 66) 2026-10-27*

**Where clouds gather** · NASA MODIS (Earth Observatory) · `method used`
- Three cloudy bands: a narrow one at the equator and two wider ones in the mid-latitudes; about 67% cloud cover overall.
- The Distribution sliders' defaults. Band widths inferred.
- *[NASA, Cloudy Earth](https://www.nasa.gov/image-article/cloudy-earth). Read (summary) 2026-10-27*

**Coriolis cloud twist** · F. K. Musgrave, Venus shader, *Texturing & Modeling* (1994), Gritz's RenderMan port · `considered`
- Each point is rotated about the planet's axis by `twist * 2π * (distance from the axis)²` before the fractal noise (twist 0.22, omega 0.65, 8 octaves).
- Proposed as Swirl's replacement; waiting for Dana.
- *[KMVenus.sl](https://people.eecs.berkeley.edu/~jfc/cs184f98/labs/proj2/dq/KMVenus.sl). Read in full 2026-10-27*

**Haze as fog** · three.js `FogExp2` · `method used`
- Fog factor 1 − exp(−(density × distance)²).
- The chunk's haze toward the horizon color, measured from the orbit point. Density per Haze inferred.

**Land share weighted by area** · `method used`
- On a latitude-by-longitude map each row covers cos(latitude) of the sphere's area, so the "% land" readout weights rows by it.
- ⚠️ Standard sphere geometry, no source fetched.

### Close-up terrain, moons and tides

*Collected 2026-10-28 for `[B66]`, the moons and the tides. All from search summaries, not read in full.*

**Upsample a coarser level and add detail** · geometry clipmaps (Losasso and Hoppe 2004), Proland (Bruneton and Neyret 2008) · `method used`
- Each finer terrain level is the coarser one smoothly upsampled, plus added detail.
- The land chunk's own 4096 height map, resampled by every close-up patch, with Roughness on top (`[S43]`).

**Cubic B-spline texture sampling** · Sigg and Hadwiger, GPU Gems 2, ch. 20 · `method used`
- Four weights per axis from a cubic B-spline, smooth everywhere, so a magnified map never shows its grid.
- The chunk patches' read of the height map (`chunkBaseElevation`).

**Keep GPU numbers small around a nearby origin** · gamedev.net and Godot forum planet threads · `background`
- A 32-bit float can't place points on a planet-sized sphere finely; compute offsets on the CPU in 64-bit and send small numbers. Explains `[B66]`.
- *[gamedev.net, imprecision problem on planet](https://gamedev.net/forums/topic/621554-imprecision-problem-on-planet/) · [Godot forum, procedural planets](https://forum.godotengine.org/t/help-with-procedural-planets/139951)*

**Screen blend** · W3C Compositing and Blending Level 1 · `method used`
- `backdrop + source − backdrop × source`: only adds light, so the moons' shadowed side is the sky itself.
- *[W3C Compositing and Blending Level 1](https://www.w3.org/tr/compositing-1/)*

**Split toning** · Lightroom's Split Toning (now Color Grading), Dana's moon photo references · `method used`
- Shadows tinted one color (multiply), highlights another (screen). Each moon's Second color tints its darks, Color its brights.

**A moon's dark-side falloff and roughened terminator** · Godot stylized-sky shaders (`dark_falloff`), sturm_trouper's moon shader · `method used`
- The lit side fades into the shadow over a set falloff, the edge broken up by the surface height. The moons' crescent.
- *[Godot Shaders, stylized sky with procedural sun and moon](https://godotshaders.com/shader/stylized-sky-with-procedural-sun-and-moon/)*

**Tidal pull scales with density times apparent size cubed** · arXiv 1406.0323; Stony Brook tide notes · `method used`
- A moon twice as big in the sky pulls eight times as hard. The chunk's tides follow each moon's size cubed, summed, exaggerated and capped.
- *[arXiv 1406.0323](https://arxiv.org/pdf/1406.0323) · [Stony Brook, sun and moon tides](https://math.stonybrook.edu/~tony/tides/sun-moon.html)*

**Equilibrium tide height** · Menke, Columbia lecture notes; a worked textbook problem · `method used, from search summaries`
- height = 3/2 × (moon mass over planet mass) × (radius over distance) cubed × radius, 0.54 m for Earth. In terms of apparent size, that's size cubed times radius, which supports the rule above and shows height grows linearly with radius.
- *[Menke, lecture 14](https://www.ldeo.columbia.edu/~menke/www_users_menke/SED23/SED23_Lec14.pdf) · [Worked problem](https://www.vaia.com/en-us/textbooks/physics/classical-mechanics-5-edition/chapter-6/problem-17-suppose-that-at-some-time-the-moon-had-been-ocean/)*

**Tides on lakes** · NOAA; Fisheries and Oceans Canada · `used 2026-11-04, from search summaries`
- The Great Lakes' spring tide is under 5 cm (NOAA), with about 3 cm recorded (Canada), masked by wind and pressure. Visible lake "tides" are usually seiches. Lake width over planet radius, applied to a 0.5 m tide, gives about 4 cm for Lake Superior, which fits. That share is inferred, using lake and tide figures from memory.
- *[NOAA](https://oceanservice.noaa.gov/facts/gltides.html) · [Fisheries and Oceans Canada](https://tides.gc.ca/en/about-tides-and-currents)*

**Angle dial** · Photoshop's angle controls · `convention`
- A circle with a line pointing at the angle, plus a number field. The design system's `Dial`.

**Few controls driving many parameters** · US patent 10552730, "Procedural modeling using autoencoder neural networks" · `method used`
- A small set of user controls each drive several procedural parameters together, so the output stays coherent.
- Randomize's hidden drivers (`randomAtmosphere`, `[S45]`). The patent learns the links; ours are hand-written. ⚠️ Summary only.

**So you want to build a generator** · Kate Compton · `framing`
- List the constraints and dealbreakers; make outputs differ in ways people notice, not just in numbers.
- Why each driver is mild by default with at most one extreme (`[S45]`). ⚠️ Read through a summary ([Game Developer](https://gamedeveloper.com/design/practical-procedural-generation-for-everyone-)).

**Pan with a held key** · Figma and Photoshop (Space + drag, the hand tool); Blender on a trackpad (Shift + two-finger scroll) · `convention`
- Holding a key turns a drag into a pan. Space + drag added to both views; Shift + drag is three.js OrbitControls' own default ("left mouse + ctrl/meta/shiftKey", read in its source 2026-10-30).
- ⚠️ The app conventions are recalled, not checked against each app's docs.

### Rivers, lakes and climate

**Sapiens river post (David Frampton)** · `used 2026-11-01`
- the river tree: nodes jittered per cell, grown from the sea, flow summed from the springs. The base of `buildRiverTree`.
- *r/proceduralgeneration*

**Plate-Local River Generation (Davis 2026)** · `used 2026-11-01`
- river segments, blending terrain toward river height by distance, lakes at dead ends. Its blend shaped the first valleys, later replaced by `[S55]`.
- *PDF in the course folder*

**River Networks for Instant Procedural Planets (Derzapf et al. 2011)** · `used 2026-11-01`
- section 3.3: ground and water altitude stored per point, water shown where it stands higher. Also warns grids give parallel rivers.
- *PDF in the course folder*

**Procedural Riverscapes (Peytavie et al. 2019)** · `used 2026-11-01`
- Summary, read 2026-11-03: input terrains at "sampling resolutions (1m - 30m per pixel)" (sec. 1); drainage by Freeman's multiple flow, rivers are cells past "a user-controlled threshold", pits filled first by Priority-Flood (sec. 4); the discrete network becomes a graph "by defining a node at cells with more than one contributor and smoothing the trajectory of the river between nodes with piecewise cubic splines" (sec. 4); flow φ = 0.42 A^0.69 (Dunne 1978).
- depression filling before the drainage calculation, piecewise cubic splines between confluences, meanders only on low slopes.
- 2026-11-02: flow from drainage area, 0.42 A^0.69, and width from the cross-section; the drawing threshold as a user setting; river heights made monotonic downstream.
- Section 4, read 2026-11-03: the whole method is "drainage area ... (using the method of Freeman)", then "the set of cells that have a drainage area greater than a user-controlled threshold", then a node at cells with more than one contributor and splines between. It never says which downstream cell a river follows when multiple flow splits its water; GRASS below answers that. Pits filled first "to prevent disconnected river graphs".
- *PDF in the course folder*

**r.stream.extract (GRASS GIS manual, 8.5)** · `read 2026-11-03`
- Accumulation by multiple flow (FD8, Holmgren 1994); `d8cut`: "minimum amount of overland flow (accumulation) when SFD (D8) will be used instead of MFD". Water spreads on hillslopes and runs in one line in channels.
- "Whenever flow accumulation reaches threshold, a new stream is started and traced downstream to its outlet point", on the D8 direction. Vector points at stream starts, "confluences" and outlets; "Streams will not be routed out of depressions" given as real. Optional Montgomery rule: accumulation times slope^mexp against the threshold (mexp 2 recommended, 0 by default). No smoothing of the lines is mentioned.
- References there: Holmgren 1994 (doi 10.1002/hyp.3360080405), Ehlschlaeger 1989, Montgomery and Foufoula-Georgiou 1993.
- *[Manual](https://grass.osgeo.org/grass-stable/manuals/r.stream.extract.html)*

**Picking an area for a detailed view (World Machine, Gaea, Roblox)** · `2026-11-03, from search summaries, pages not read`
- World Machine: a "render extent" is the area you work in; "New Extent…" adds more, drawn in the layout view, and a "detail extent" at its own resolution gets past the 4096 preview cap. A forum user asks for "'select area' > 'set resolution' > 'build world'".
- Gaea: tiled builds with a "1:1 Tile Preview" to inspect each tile at real resolution. Roblox Studio's Select tool: drag a rectangle in the 3D view, then move and resize it with handles or typed X/Y/Z.
- The common pattern: a visible rectangle on the overview that the user places and sizes, not a fixed grid.
- *[World Machine help](https://help.world-machine.com/?p=411) · [WM forum](https://forum.world-machine.com/t/crop-output-for-quick-preview/3920) · [Gaea resolutions](https://docs.quadspinner.com/Guide/Using-Gaea/Resolutions.html) · [Gaea 1.3](https://blog.quadspinner.com/gaea-1-3-now-available/) · [Roblox terrain editor](https://create.roblox.com/docs/studio/terrain-editor)*

**Smoothing streams traced on a grid (ArcGIS, GRASS manuals)** · `2026-11-03, from search summaries, pages not read`
- the zigzag is named as the grid's own: "the jagged representation ... matching the input raster resolution" (ArcGIS Adjust Stream to Raster, with a Remove Sharp Angles option). ArcGIS Derive Stream as Line simplifies by Douglas-Peucker at sqrt(0.5) × cell size by default; GRASS `r.to.vect` "smoothes the corners" while extracting, so lines are no longer "true" to the raster.
- No source found for doing this on a planet; tolerance below one cell keeps a line in its valley.
- *[Adjust Stream to Raster](https://pro.arcgis.com/en/pro-app/3.6/tool-reference/spatial-analyst/adjust-stream-to-raster.htm) · [Derive Stream as Line](https://gis.maps.uw.edu/federated/help/en/rest/services-reference/enterprise/derive-stream-as-line) · [r.to.vect](https://grass.osgeo.org/grass62/manuals/r.to.vect.html)*

**Priority-Flood (Barnes, Lehman and Mulla 2014)** · `used 2026-11-01, known through Peytavie, not read`
- the pit fill from the coast up, in `waterLevels`.

**Large Scale Terrain Generation from Tectonic Uplift and Fluvial Erosion (Cordonnier et al. 2016)** · `used 2026-11-01`
- Summary, read 2026-11-03: border nodes "at the sea level ... are the outflows" (sec. 4); lakes are drawn "by comparing the pass height with the height of all the points flowing into the bottom of the lake" (6.2); detail at any zoom comes from primitives placed from the coarse eroded map (6.2, after Génevaux); to speed up, "progressively refine the sampling grid" (6.3).
- the stream power equation over a stream graph, `n = 1`, `m = 0.5`, an implicit update from the root up, 100 to 300 steps, slopes capped at 30 degrees, lake overflow.
- 2026-11-02: section 4.1, Poisson points joined by a Delaunay triangulation instead of a regular grid, "because the edges of the graph better represent possible directions for local streams."
- *PDF in the course folder · [record](https://diglib.eg.org/handle/10.1111/cgf12820)*

**A very efficient O(n), implicit and parallel method to solve the stream power equation (Braun and Willett 2013)** · `used 2026-11-01`
- Summary, read 2026-11-03: base level is the part of the domain held at a fixed height (sec. 1); K "depends on lithology and mean precipitation"; local minima are either left as closed (endorheic) basins or drained over their sill, and "sills [are] efficiently eroded away as they receive the discharge" (sec. 6).
- the stack order, the linear solve for `n = 1`, lakes draining over their sill. `erodeTerrain` adapts this to a fixed tree, in one pass (inferred).
- *PDF in the course folder · doi 10.1016/j.geomorph.2012.10.008*
- Also `used 2026-11-08`: its idea of visiting each cell after every cell draining into it, as the order for `accumulateDrainage` (`[B155]`).

**Flow accumulation (O'Callaghan and Mark 1984) with multiple flow (Freeman 1991)** · `used 2026-11-08, from recall of the standard method`
- each cell's drainage is its own area plus the shares its higher neighbours pass down, Freeman's split by slope to a power; computed in one sweep in `accumulateDrainage`, matching the planet's GPU pass exactly (measured: 10 of 2,097,152 cells change by over 1% in 20 further passes).

**The Budyko framework (Greve et al. 2016)** · `used 2026-11-01, from a search summary`
- runoff from the ratio of evaporation demand to rainfall, with Budyko's curve at omega 2.6 in Fu's form. Fu's formula itself was written from memory.
- *[Greve et al. 2016](https://hess.copernicus.org/articles/20/393/2016/)*

**Steady-state closed-lake balance (Bracht-Flyr, Istanbulluoglu and Fritz)** · `used 2026-11-01, from a search summary`
- lake-to-basin area from an aridity index, computed directly. The paper itself was not read.
- *[Record](https://digitalcommons.unl.edu/geosciencefacpub/377)*

**Viscous flow (Jeffreys) and cooling-limited lava (Pinkerton and Wilson 1994)** · `used 2026-11-01, from search summaries`
- speed falls with viscosity, and a flow's length ends where it cools. The idea behind `reachKeepAt`; the amounts are chosen for the look.
- *[Lecture notes](https://www.sfu.ca/earth-sciences/courses/ugrad/webpages/OLD/421/Lect_3_Effusive.pdf)*

**Titan's rivers (Burr et al. 2013, Birch et al. 2023)** · `used 2026-11-01, from search summaries`
- Earth's flow equations hold on Titan; its rivers run wider and gentler for the same flow.
- *[Burr et al.](https://lamb.caltech.edu/documents/19622/Burr_etal_GSAB_Titan.pdf) · [MIT on river flows beyond Earth](https://news.mit.edu/2023/river-flows-beyond-earth-0710)*

**Titan's lakes (lake evaporation and paleoclimate studies)** · `used 2026-11-01, from search summaries`
- evaporation follows vapor pressure, and ethane's is far lower than methane's.
- *[Lake evaporation](https://arxiv.org/pdf/1904.00120) · [Paleoclimate](https://arxiv.org/pdf/1412.7997)*

**Sulfur on Io (McEwen and Soderblom 1983, Wijns, Greeley et al. 1984)** · `used 2026-11-01, from search summaries`
- sulfur's viscosity peaks near 187 C and is low either side, and it can travel far through lava tubes.
- *[USGS record](https://pubs.usgs.gov/publication/70011210) · [UBC thesis](https://circle.ubc.ca/handle/2429/4224)*

**Foam saturation (Parberry 2011) and foam buffers (Crest)** · `used 2026-11-01`
- foam as saturation minus a clumpy mask, faded, times a fine texture. Crest's stored foam that decays is the later step.

**Nick McDonald's hydrology posts** · `considered 2026-11-01`
- real channels by simulation, slow but natural: about 60 s on 256 by 256. Too slow for a planet.

**Hybrid breaching (Lindsay 2016)** · `considered 2026-11-01`
- cut through small pits, fill large ones. Dropped: a filled pit is a local sea, and erosion now removes most basins.
- *[RichDEM docs](https://mirrors.ibiblio.org/pub/mirrors/grass/code_and_data/grass-stable/manuals/addons/r.richdem.breachdepressions.html)*

**Dendry (Gaillard et al. 2019)** · `considered 2026-11-01`
- noise that follows dendritic patterns, a fallback if rivers need detail finer than the map.

**River Networks for Instant Procedural Planets (Derzapf, Ganster, Guthe and Klein 2011)** · `used 2026-11-02`
- Summary, read 2026-11-03: rivers are built on a coarse base mesh and refined as the view needs (adaptive level of detail); "while it may be possible to combine erosion simulation with adaptive level of detail ... users might note changes in the terrain caused by the simulation" (sec. 7).
- the warning that grid flow gives eight directions and parallel rivers; water height per vertex; the bank limits of Table 2 (10 m bank edge, 1 m/km near rivers, 1000 m/km steepest), tried and removed.
- *PDF in the course folder*

**Terrain Generation Using Procedural Models Based on Hydrology (Génevaux et al. 2013)** · `used 2026-11-02`
- the replace operator h = (1 − w) land + w river with w = (1 − d²/r²)²; growth by priority within ζ and Horton-Strahler rules; paths perturbed by type.
- *PDF in the course folder*

**Plate-Local River Generation (Michael K. Davis III, 2026), code** · `used 2026-11-02` · CC BY 4.0
- equation 32's blend and its settings, and `riverFields`' inverse-distance river height near junctions, adapted in `heightmap.frag.glsl`. Credit as the license requires: Michael K. Davis III, *plate-local-river-generation*, CC BY 4.0.
- *[Repository](https://github.com/Davismk3/plate-local-river-generation)*

**Delaunator (Mapbox)** · `used 2026-11-02` · ISC
- the Delaunay triangulation of the river nodes, through a stereographic projection, in `riverGraph.ts`.
- *[Repository](https://github.com/mapbox/delaunator)*

**Priority-Flood + ε (Barnes, Lehman and Mulla 2014)** · `used 2026-11-02, not read`
- every pit filled with a slight slope so water flows on (`FILL_EPSILON`).

**Depression hierarchies (Barnes, Callaghan and Wickert 2020) and Fill-Spill-Merge (same authors 2021)** · `used 2026-11-02, read`
- Part 2, section 3: every dip labeled by a Priority-Flood from the ocean and the pits, the lowest sill kept per pair, sills sorted into a forest of binary trees; the ocean is the below-sea region touching the map's edge, so inland basins stay distinct; dips under 30 cells filtered out (Fig. 9c).
- Part 3, sections 3.2 and 3.3: runoff fills dips, a full dip spills into its neighbor, two full neighbors merge; the lake level from the lowest-first walk and the lake-level equation. The amount of water is the user's, losses included.
- Built in `rivers/depressions.ts` on the branch `water-network-2026-11-02`; its lakes didn't match the shown terrain.
- *[Part 2](https://par.nsf.gov/biblio/10173177-computing-water-flow-through-complex-landscapes-part2-finding-hierarchies-depressions-morphological-segmentations) · [Part 3](https://esurf.copernicus.org/articles/9/105/2021/)*

**Salinity and hydrology of closed lakes (Langbein 1961, USGS Professional Paper 412)** · `used 2026-11-02, from a search summary`
- a closed lake balances its inflow by changing its surface area until evaporation takes all of it. Used as each dip's capacity in Fill-Spill-Merge.
- *[USGS record](https://pubs.usgs.gov/publication/pp412)*

**Fast and Gorgeous Erosion Filter (Rune Skovbo Johansen, 2026)** · `used 2026-11-03, code pasted by Dana` · Mozilla Public License 2.0
- gullies along the slope as a per-point filter, after Clay John's 2018 Shadertoy, in `shaders/heightmap/erosionFilter3d.glsl`. Its input must be a smooth height: on a bumpy one "we get a chaotic mess"; his demo's settings are used unchanged, in his demo's proportions (valley spacing to his hill spacing, relief to his relief).
- Blog post read 2026-11-03: at peaks and valleys "the gradient has no defined direction... which creates chaotic stripe patterns"; the defense is the fade target, "from -1 at valleys to 1 at peaks", which picks the rounding there. "I kind of let it be up to the user to decide what to base the input fade target parameter on"; altitude is his demos' choice, "not robust in the general case"; curvature fails because it is not between -1 and 1. Loops where waves cancel make "spiky protrusions (and holes)", fixed by normalizing only above a threshold. A pretend constant slope replaces the real input slope. Later octaves follow the previous octaves' gullies (the sign of the sine), unfaded.
- *[Post](https://blog.runevision.com/2026/03/fast-and-gorgeous-erosion-filter.html)*
- *[Blog](https://blog.runevision.com/2026/03/) · Shadertoy `wXcfWn`*

**3D-Erosion-Filter-Unity (Estqes, 2026)** · `used 2026-11-03` · Mozilla Public License 2.0
- Rune's filter in 3D for spheres: the Phacelle noise over 3×3×3 cells with stripes across `cross(dir, normal)`, and the slope taken from a smooth base noise's gradient (`GetNoiseGradient`).
- *[Repository](https://github.com/Estqes/3D-Erosion-Filter-Unity)*

**bevy_erosion_filter (korbindeman)** · `used 2026-11-03` · MIT and Mozilla Public License 2.0
- the filter's defaults and ranges (strength 0 to 0.5), `eroded = base + delta` on a smooth base with no lowering, and the scale rule "mountain_width / 5..10".
- README and demo, read 2026-11-03: the filter "adds branched gully detail to any heightfield ... Works as a sub-pixel detail layer on baked terrain or the high-frequency pass of a per-fragment procedural surface"; the demo reads slopes from a smooth 3-octave base and returns `base + filtered.delta`. The change is a layer added on top, never a replacement. Estqes's `ErosionFilter` likewise returns `height + heightDelta` with the change reported on its own.
- *[Repository](https://github.com/korbindeman/bevy_erosion_filter)*

**River meanders (Langbein and Leopold 1966; Leopold and Wolman 1957; Leopold 1994)** · `used 2026-11-02, from search summaries`
- meander wavelength about 11 channel widths (7 to 12 in 1957), used for the winding's wavelength; the sine-generated curve, tried and removed.
- *[USGS PP 422-H](https://pubs.usgs.gov/pp/0422h/report.pdf) · [USGS PP 282-B](https://pubs.usgs.gov/pp/0282b/report.pdf)*

**Hydraulic geometry (Leopold and Maddock 1953, USGS Professional Paper 252)** · `used 2026-11-02, read`
- downstream, width grows as discharge^0.5, depth as discharge^0.4 and velocity as discharge^0.1; at a station 0.26, 0.40 and 0.34 (p. 27, Fig. 19).
- *[USGS record](https://pubs.usgs.gov/publication/pp252)*

**Estuary shape (Nguyen and Savenije 2006)** · `used 2026-11-02, read`
- width B = B0 exp(−x / b) from the mouth (eq. 11); in the Mekong branches b is about 10 to 14 mouth widths (Table 1). How much wider the mouth is depends on the tide.
- *[HESS 10, 743](https://hess.copernicus.org/articles/10/743/2006/)*

**Confluences (Best 1987), channel heads (Montgomery and Dietrich 1988)** · `not read`
- widening at junctions, rivers starting in hollows.

**Pyramidal parametrics (Williams 1983)** · `used 2026-11-02, from summaries`
- mipmapping: detail finer than a sample is averaged into it, not enlarged. Used for river coverage below a texel.
- *[SIGGRAPH record](https://history.siggraph.org/?p=106019)*

**Rosgen stream types (Rosgen 1994)** · `considered 2026-11-02, from secondary summaries`
- slope classes for meandering; tried and removed.

**meanderpy (Sylvester, Durkin and Covault 2019)** · `considered 2026-11-02` · Apache 2.0
- a tested meander migration model (Howard and Knutson 1984).
- *[Repository](https://github.com/zsylvester/meanderpy)*

**SimpleHydrology (weigert, likely Nick McDonald)** · `rejected 2026-11-02`
- meanders from a momentum map; the repository has no license, so its code can't be used.

**How terrain tools place water (World Machine, Gaea, Houdini, Unreal)** · `read 2026-11-02, from their docs`
- World Machine: rivers and lakes from the terrain's form, Create Water fills every depression, Flow Restructure first so the terrain drains. Gaea: Lakes simulate rainfall with the erosion engine, Rivers fit the terrain to its rivers, Sea is its own node. Houdini: erosion leaves water, flow and flow direction layers; evaporation sets lake size. Unreal: a lake is a closed spline with water inside, the landscape edited to meet it.
- In every one, the water comes from the height map that is shown.
- *[Gaea Lakes](https://docs.quadspinner.com/Reference/Water/Lakes.html) · [World Machine build 3025](https://help.world-machine.com/topic/build-3025/) · [Houdini flow fields](https://www.sidefx.com/docs/houdini/heightfields/flowfields.html) · [Unreal WaterBodyType](https://dev.epicgames.com/documentation/en-us/unreal-engine/python-api/class/WaterBodyType)*

**Interactive Terrain Modeling Using Hydraulic Erosion (Šťava et al. 2008)** · `read 2026-11-02`
- the virtual-pipes model with layers; water enters by rain or user-placed sources; free-slip edges by ghost cells, so no water leaves except at sinks; tiles synchronized by copying border cells before each step; water thinner than 0.1 m not drawn.
- *[PDF](https://www.cs.purdue.edu/cgvlab/www/resources/papers/Stava-2008-Interactive_Terrain_Modeling_Using_Hydraulic_Erosion.pdf)*

**Fast Hydraulic and Thermal Erosion on the GPU (Jákó 2011)** · `read 2026-11-02`
- constant rain per cell instead of drops (eq. 1); evaporation d × (1 − Ke·Δt) each step, without which "the scene would fill up with water" (eq. 16).
- *[PDF](https://www.old.cescg.org/CESCG-2011/papers/TUBudapest-Jako-Balazs.pdf)*

**Large-scale Terrain Authoring through Interactive Erosion Simulation (Schott et al. 2023)** · `code read in full 2026-11-03, paper not read` · MIT
- GPU stream power in one pass per iteration (`data/shaders/spe_shader.glsl`): each cell gathers drainage from uphill neighbors split by slope^p_flow (Freeman's form, p_flow 1), erodes by k · area^0.8 · slope^2 toward its steepest receiver plus k_h × the Laplacian, never below that receiver; the map's border is fixed at 0 as the outlet; no pit handling. Defaults k 0.0005, k_h 200, dt 50. Ported in `shaders/erosion/streamPowerPlanet.frag.glsl`, with the ocean as outlet and the hillslope term as a share per pass (his k_h does almost nothing at 18 km cells).
- *[Code](https://github.com/H-Schott/StreamPowerErosion) · [HAL](https://hal.science/hal-04049125v1) · doi 10.1145/3592787*

**Physically-based Analytical Erosion for fast Terrain Generation (Tzathas, Gailleton, Steer and Cordonnier 2024)** · `abstract only`
- analytical solutions of the stream power law, so time is a slider that ages an input terrain; multigrid acceleration; landslides and hillslopes. The paper blocked automated access.
- *[Eurographics](https://diglib.eg.org/handle/10.1111/cgf15033) · [HAL](https://hal.science/hal-04525371)*

**3D Real-Time Hydraulic Erosion Simulation using Multi-Layered Heightmaps (Nilles et al. 2024)** · `from a search summary`
- virtual pipes on multi-layered heightmaps: about 6 ms per step at 2048² on an RTX 3070, about 1.4 ns per cell against our engine's measured 8.3 ns.
- *[Eurographics](https://diglib7.eg.org/handle/10.2312/vmv20241211)*

**Browser erosion demos (tessapower, Terrain Laboratory)** · `looked at 2026-11-02`
- tessapower/hydraulic-erosion: Beyer's droplet erosion and a physics-based variant, TypeScript on the CPU with Three.js, one square grid. No license, ideas only. Terrain Laboratory: uplift and "hydraulic flow" on one grid of 128² to 512², method and source not shown.
- *[tessapower](https://github.com/tessapower/hydraulic-erosion) · [Terrain Laboratory](https://terrainlab.netlify.app/)*

**Water Simulation on WebGL and Three.js (Pereira 2013)** · `read 2026-11-02`
- a flat water plane moved by sine waves in the vertex shader, with a texture; no rivers or erosion. Nothing to adopt; the app's water already goes further.
- *PDF in the course folder · [Record](https://aquila.usm.edu/honors_theses/137/)*

**A System for Analysis and Simulating Hydraulic and Hydrogeological Risks Through WebGIS 3D Digital Platforms (Mazzei and Quaroni 2025)** · `read 2026-11-02` · CC BY
- floods along a mapped river: a runoff map from steepest-descent paths, then the river raised each step by (rain + runoff) × (1 − permeability), its edge spreading only where the water stands above the ground. A sourced method for a flood disaster later.
- *PDF in the course folder · doi 10.3390/ijgi14020073*

**Water Flow in Portal 2 (Vlachos 2010) and Catlike Coding's flow tutorial** · `planned for [B93]`
- flow maps that slide ripples downstream.
- *[Slides](https://www.advances.realtimerendering.com/s2010/Vlachos-Waterflow(SIGGRAPH%202010%20Advanced%20RealTime%20Rendering%20Course).pdf) · [Tutorial](https://catlikecoding.com/unity/tutorials/flow/texture-distortion/)*

### Stylized sky, planet and terrain shaders (candidates)

*Collected 2026-10-27 for the moon, haze, clouds and later terrain shading. Most need stylizing to fit the art direction.*

**Moon with all phases and a roughened shadow** · sturm_trouper, Godot Shaders · `planned` · CC0
- A hemisphere point rebuilt from the disc, `sphere_point = vec3(uv.x + height, uv.y, 1 - sqrt(uv.x² + uv.y²))`, with noise `height` roughening the terminator; terminator `smoothstep(-.05, 0., dot_val)`, disc edge `smoothstep(1., .98, length(uv))`.
- For the grainy moon in the chunk's sky. Dana's favorite of the moons.
- *[Godot Shaders](https://godotshaders.com/shader/moon-shader-2d-all-phases-and-roughened-shadow/). Code read 2026-10-27*

**Day and night sky** · DimensionAlmios, Godot Shaders · `planned` · MIT
- Sky hues from a height blend `pow(y, 1.25)` and a warm tint near the sun `exp(-rs * 2.5)`; two-term halos `exp(-r * 12) * 0.22 + exp(-r * 3.5) * 0.06`.
- For the haze's hues and the moon's halo.
- *[Godot Shaders](https://godotshaders.com/shader/day-and-night-sky-with-sun-moon-stars-and-clouds/). Code read 2026-10-27*

**Simple spatial planet** · segue2ant, Godot Shaders · `planned` · CC0
- Bands from a domain-warped sine and cosine noise (`whorley`), sampled from two opposite projections blended to hide the seam; a Fresnel rim as emission. No palette: the color is the warped vector itself.
- Closest to the references (Dana). For two-toned clouds now, planets in the sky later.
- *[Godot Shaders](https://godotshaders.com/shader/simple-spatial-planet/). Code read 2026-10-27*

**Better fog** · Inigo Quilez · `planned`
- Fog tinted toward the sun, `mix(fogColor, sunColor, pow(max(dot(rd, lig), 0), 8))`; color can also change with altitude; height fog with an analytic integral (after Crytek), `(a/b) * exp(-ro.y*b) * (1 - exp(-t*rd.y*b)) / rd.y`.
- For the chunk's layered, hued haze.
- *iquilezles.org/articles/fog. Text pasted by Dana 2026-10-27 (the page would not load here)*

**Multiresolution ambient occlusion** · Inigo Quilez · `planned`
- Occlusion at three scales (procedural, screen space, a blurred top-down shadow map), multiplied; it darkens only the ambient light, never the sun.
- For terrain shading (Roadmap step 3), to help stylize.
- *iquilezles.org. Text pasted by Dana 2026-10-27*

**Stylized sky with procedural sun and moon** · krzmig, Godot Shaders · `considered` · MIT
- The moon lit by ray-sphere hit and Lambert, `pow(clamp(dot(n, -sun), 0.05, 1.0), 2)`.
- *[Godot Shaders](https://godotshaders.com/shader/stylized-sky-with-procedural-sun-and-moon/). Code read 2026-10-27*

**CGI Moon Kit** · NASA Scientific Visualization Studio · `considered`
- Moon color maps (2k is 447 KB) and height maps; credit NASA SVS, no license stated on the page.
- A possible surface texture for the moon.
- *[NASA SVS 4720](https://svs.gsfc.nasa.gov/4720). Read 2026-10-27*

**Realtime planet shader** · jsulpis · `considered` · GPL-3.0
- Raycast spheres in WebGL with fbm normals and colors and a fake atmosphere from distance functions; procedural and textured planets.
- Reference only: GPL code cannot be copied into this project.
- *[GitHub](https://github.com/jsulpis/realtime-planet-shader), [demo](https://jsulpis.github.io/realtime-planet-shader/procedural). README read 2026-10-27*

**Shadertoy candidates** · `considered`
- Dana's picks, "barely stylized, need a lot of work": [ice](https://www.shadertoy.com/view/XltGRX), [moons in the sky](https://www.shadertoy.com/view/wsjBD3), [lava](https://www.shadertoy.com/view/ldBfDR), [trees, look easy](https://www.shadertoy.com/view/4s33zf), [day and night](https://www.shadertoy.com/view/ltlSWB), [moonlight, no texture](https://www.shadertoy.com/view/4sl3z4).
- ⚠️ Shadertoy refuses automated reads (403); five codes below were pasted by Dana 2026-10-27. All are CC BY-NC-SA (non-commercial, share-alike) or unlicensed, so only their ideas are reused, rewritten, never their code.

**Moonlight** · Reinder Nijhoff, 2013 · `considered` · CC BY-NC-SA 4.0
- A ray-sphere moon lit from a fixed side; the sky tinted toward a moonlight color near the moon, with a broad glow plus a tight one, `pow(moonglow, 21.0)`.

**Over the Moon** · Martijn Steinrucken (BigWings), 2015 · `considered` · CC BY-NC-SA 3.0
- Fully 2D: a crescent from a disc minus an offset disc, `c *= 1 - circ(MOONPOS + .03) * .95`; ten silhouette layers of pines mixed toward the sky gradient by depth, which is the art direction's "depth from haze layers". Pines from three stacked skewed boxes.

**Starry night with moonlit clouds** · `considered` · no license stated
- A moon texture mapped onto a disc facing the camera (two axes built on the plane perpendicular to the moon direction); blue-noise dithering hides banding in the gradients (after demofox, "Ray marching fog with blue noise"); glow `pow(radius / dist, intensity)`. Volumetric clouds, too heavy here.

**Night bridge** · `considered` · no license stated
- A textureless moon surface: layered noise through smoothstep thresholds makes maria-like patches, `moon += .6 * smoothstep(.2, .8, noise(.6 * mp))` and finer layers; clouds brighten near the moon.

**Day and night cycle** · built on StillTravelling's "The sun, the sky and the clouds" · `considered` · no license, mostly uncredited code
- Physical Rayleigh and Mie scattering, an aurora (triangle noise), meteors, layered snow, a rainbow. Not stylized; snow and aurora worth a look at the storms step.

**Procedural skybox** · Eugene Chu (shadowlenz) · `considered`
- A Unity skybox with sun, moon and stars; "free to use, please mention my name".
- *[GitHub](https://github.com/shadowlenz/Procedural.SkyBox). README read 2026-10-27, shader not opened*

**Pixel planets** · Deep-Fold · `considered` · MIT
- Rejected: fully 2D pixel art (Dana checked the itch.io demo). Wanted instead: a project like it closer to the art direction.
- *[GitHub](https://github.com/Deep-Fold/PixelPlanets)*

**Also seen, not useful:** Bryson Taylor's Unity solar system (no shader code, an orbit script only); Stylized SkyShader on Godot Shaders (nothing beyond what exists). A YouTube reference Dana rated good, not watched here: [video](https://www.youtube.com/watch?v=XOssaQAmVN0).

**Interleaved gradient noise** · Jimenez, "Next Generation Post Processing in Call of Duty: Advanced Warfare", SIGGRAPH 2014 · `method used`
- `fract(52.9829189 * fract(dot(pixel, vec2(0.06711056, 0.00583715))))`, a fine per-pixel grain with no texture.
- The chunk haze's grain (`haze.glsl`). Constants checked against Lygia's `interleavedGradientNoise` (rounded there); the talk itself not read.

**Cellular noise (Worley F1)** · The Book of Shaders, chapter 12 · `method used`
- One random point per cell, the distance to the nearest over the 3x3 neighbors.
- The moon's relief (`moonCells` in `skyDome.frag.glsl`). *[thebookofshaders.com/12](https://thebookofshaders.com/12/). Loop read 2026-10-27*

**Fine detail for Voronoi and fractal octaves** · FastNoiseLite (MIT), xarray-spatial, Gaea, Wysilab · `considered` (code changed for `[B66]`, unproven)
- FastNoiseLite advances the seed every octave (`seed++`, read verbatim) and offers an independent per-octave warp (summary only). xarray-spatial blends Worley at 0.1 to 0.3 as micro-texture (read verbatim). Gaea uses Voronoi for structure, cut by warped Perlin; Wysilab attenuates each detail level.
- *[FastNoiseLite](https://github.com/Auburn/FastNoiseLite), [xarray-spatial terrain](https://xarray-spatial.readthedocs.io/en/stable/_modules/xrspatial/terrain.html), [Gaea terrain folding](https://docs.quadspinner.com/Learning/Techniques/Terrain-Folding.html), [Wysilab cellular noise](https://wysilab.com/OnLineDocumentation/Nodes/Nodes_TerrainGeneration_CellularNoise.html)*

**Exponential air density** · O'Neil, *GPU Gems 2* ch. 16 (scale height); the Mie scale height of about 1.2 km common in sky scattering · `method used`
- Air thinning as e^(−height / scale height), summed along the view ray.
- The planet haze (`planetHaze.frag.glsl`) and the chunk haze's height falloff (`HAZE_FALLOFF`). ⚠️ Not re-read today; values recalled and marked tunable.
- The planet's scale height is 0.03 of the radius, about four times Earth's in proportion, chosen by eye so the rim reads soft (`[B74]`, `[S46]`).

**Ray stopped at the scene's depth** · Sebastian Lague, "Coding Adventure: Atmosphere" · `considered`
- The atmosphere ray ends where the depth buffer says the drawn surface is, rather than at an analytic ground sphere.
- Logged for the planet haze over mountains (`[B74]`). ⚠️ Only a summary read so far.

**Camera far plane** · three.js `PerspectiveCamera` (`far`) · `method used`
- Nothing farther than the far plane is drawn, so it must contain everything visible.
- The planet camera's far plane reaches past the glow's sphere, measured from the planet's center (`applyAltitudeRates`, `[B75]`).

### Plants (planned, not built)

**Parametric L-systems** · Prusinkiewicz and Lindenmayer; `nylki/lindenmayer` · `planned`
- Rewriting rules grow a plant step by step, so more steps is a more complex plant. Chapter 4 covers spiral arrangements (cactus spines, rosettes).
- The planned engine for evolving plants, one rule set per planet type. The library is MIT and has a three.js example.
- *[The Algorithmic Beauty of Plants](http://algorithmicbotany.org/papers/abop/abop.pdf) · [Chapter 4](http://algorithmicbotany.org/papers/abop/abop-ch4.pdf) · [nylki/lindenmayer](https://github.com/nylki/lindenmayer). Read by a research agent 2026-10-26*

**Artificial evolution of plant forms** · Karl Sims, SIGGRAPH 1991 · `planned`
- Plants built from about 20 genes, each kept between 0 and 1. A mutation changes a gene with probability 0.2 by up to ±0.4, then clamps it. Section 3.3 gives four ways to mate two parents.
- The planned evolution rule.
- *[Artificial Evolution for Computer Graphics](https://www.karlsims.com/papers/SimsSiggraph91.pdf). Read by a research agent 2026-10-26*

**Space colonization** · Runions et al. 2007; `nicknikolov/space-colonization` · `planned`
- Branches grow toward a cloud of target points; the cloud's shape sets the silhouette (a sphere gives a coral bush, a ring an anemone).
- Planned for coral and anemone forms. The library is MIT and marked unstable.
- *[Runions et al.](http://algorithmicbotany.org/papers/colonization.egwnp2007.large.pdf) · [nicknikolov/space-colonization](https://github.com/nicknikolov/space-colonization). Read by a research agent 2026-10-26*

**Ecological placement rules** · three.js `ForestGenerator` · `planned`
- Trees placed by rejection sampling against an altitude band, a slope limit and a noise mask that opens clearings.
- The planned placement method, each rule as a visible slider. Its material is WebGPU-only, so only the method is reused. Read in the installed three.js 0.185 source.

### Considered, not used

**EZ-Tree** · Dan Greenheck · `considered 2026-10-26`
- MIT three.js tree generator with 15 presets (oak, pine, bushes) and seeded parameters, 10k to 40k triangles a tree.
- Not chosen for now: earth-like trees, heavy, and unconfirmed for alien or coral forms.
- *[ez-tree](https://github.com/dgreenheck/ez-tree) · [CG Channel](https://www.cgchannel.com/2025/04/ez-tree-is-a-lightweight-free-open-source-tree-generator)*

**Poly Haven scanned trees** · `considered 2026-10-26`
- CC0 glTF trees, including desert quiver trees and island trees. Too realistic and heavy for the style.
- *[Poly Haven trees](https://polyhaven.com/models/nature/trees)*

**Storing height as a cubemap** · `considered 2026-10-13`
- six square textures, one per cube face, instead of one rectangle, which removes pole distortion from the stored data itself and uses less memory for the same detail
- not chosen: it would mean rebuilding painting, the 2D canvas, saving and the chunk's height reading. The position based fix solves the same problem for noise without touching any of them
- *[Gaia Sky, cubemaps](https://gaia.ari.uni-heidelberg.de/gaiasky/docs/3.6.0/Cubemaps.html) · [Ellipsoidal cube maps for accurate rendering of planetary-scale terrain data, Eurographics](https://diglib.eg.org/items/96578eb4-03cf-4aba-bb3b-fc1cbe96a626/full)*
