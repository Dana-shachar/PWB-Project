# 🐛 Issues

`Last updated: 2026-12-01`

*What is broken, what was broken and why, and problems tracked but not scheduled.*

> [!NOTE]
> 🔴 open · 🟡 partial or tabled · ✅ fixed · 📋 tracked, not scheduled
> Severity is a text tag: `blocks work` · `wrong but workable` · `minor`
>
> Bugs only. Architecture and the decisions behind it are in `SPEC.md`. Status by stage is in `ROADMAP.md`.

```
🔴 Open      22
🟡 Partial   26
❓ Decision   2
📋 Tracked    4
✅ Fixed     59
```

<details>
<summary>📋 <b>Format</b></summary>

```markdown
### [id] Short title · `severity`
**🔴 Open** · **Found:** YYYY-MM-DD · **Where:**

**What happens**
-

**Cause**
-
```

IDs are assigned in date order and never reused, so a reference stays valid once an entry moves between sections. Entries are grouped by topic, newest first within each group. When fixed, the status line gains the date and what it was.

</details>

---

## 🪐 Planet mesh

*The sphere itself, its seams, and the poles.*

### [B80] The atmosphere stayed a ball on a jagged planet · `wrong but workable`
**✅ Fixed:** 2026-10-31 · **Found:** 2026-10-30 · **Where:** `atmosphere/airGround.ts`, `shaders/atmosphere/planetAir.glsl`
- Dana: on a spiky planet a wide dark ring sat between the sea's edge and the glow, with clouds floating in it; on a smooth planet the glow hugged the surface. Close up, a hard line ran around the peaks.
- Cause: a structural bug. The haze, glow and clouds were spheres sized to the tallest peak (`[B76]`), and the haze's rays stopped at a sea-level sphere, so peaks in front of it got a full chord of air.
- Fixed: the air stands on an averaged ground and the glow keeps a fixed gap (`[S49]`); each surface pixel hazes only the air in front of it (`[S46]`). Lone peaks still rise past the air, by design (Dana: "good enough").

### [B76] Peaks poked through the atmosphere, and the camera could sink into them · `wrong but workable`
**✅ Fixed:** 2026-10-30 · **Found:** 2026-10-30 · **Where:** `scene/SceneCanvas.tsx`, `atmosphere/planetHaze.ts`
- Dana: on a tall planet the haze, glow and clouds stayed the same size whatever the shape, and the peaks stuck out.
- Cause, measured: an infrastructure bug. The atmosphere and the camera's lowest height used the color ramp's range, which drops the top and bottom 1% on purpose. A log showed a true top of 7.49 against 6.07 used, about 4.3 units of terrain outside the atmosphere at amplitude 3.
- Fixed: the true lowest and highest heights (`terrainBottom`, `terrainTop`) are kept next to the ramp's range; the haze, glow, clouds and the camera's floor use them, and the haze's shell always reaches past the highest peak.
- Later (2026-10-31): the air's shape moved to an averaged ground, so it no longer grows with the tallest peak (`[B80]`).

### [B51] Zooming in doesn't reveal more terrain, unlike the land chunk · `wrong but workable`
**🔴 Open:** 2026-10-26 · **Found:** 2026-10-26 · **Where:** `scene/Gumball.tsx`, `shaders/heightmap.frag.glsl`

**What happened**
- Dana: up close the planet should look more and more like the land chunk, like zooming into Earth. It stays smooth color bands instead.

**Cause**
- The patch probe shows the mesh and texture now keep up (about 1 to 3 px per mesh cell, 1.5 px per texel), so the limit is no longer detail selection.
- At full zoom, a depth-7 patch about 73 km across fills about 120 px, so one pixel is about 600 m. The zoom stops far above the ground, at a scale far larger than the land chunk's.
- Extra octaves by depth only run on layers with the Octaves modifier on. A layer without it, like a lone Voronoi layer, is one frequency and gains nothing up close.

**Fix**
- Proposed, waiting on Dana.

### [B50] Resolution slider barely controls the planet, and detail loads in patches · `wrong but workable`
**🔴 Open:** 2026-10-25 · **Found:** 2026-10-25 · **Where:** `planet/planetPatches.ts`, `planet/patch.ts`

**What happened**
- Dana: the lowest Resolution setting still looks high, the planet loads high detail even from far away, and the detail "loads a bit patchy".

**Cause**
- When the triangle budget has room, which is mostly when zoomed out, an automatic bonus sharpens the threshold by up to six steps, toward 2 px. At the slider's coarsest end (32 px) that still lands near 8 px, the default.
- Few patches in view also bumps each patch's mesh up to 256 cells, and bake texture size targets 2 screen pixels per texel. Neither one follows the slider.
- The bonus steps in one per frame and each patch bakes small first, then upgrades. Both make detail arrive in visible waves.

**Fix**
- First attempt (2026-10-25) removed the bonus and the mesh tiers. Dana's test (2026-10-26): close-ups barely sharpen and stay stair-stepped, and the slider reads backwards. To be reverted, then the close-up measured before any new fix.
- Dana wants the slider shown as before, 128 to 2048 or more, higher is sharper: detail sharpens automatically by zoom, and the slider adds more or less on top.
- Reverted (2026-10-26). The slider shows Resolution 128 to 8192 again, higher is sharper, stored as pixels. A probe showed the close-up patch at depth 0 to 3 of 11 with 7 px mesh cells against a 0.5 px threshold: the triangle budget was blocking splits, because the 256-cell tier makes each patch 16 times as costly. The mesh is now fixed at 64 cells (Cesium's 65-sample tiles), untested.

### [B33] Planet near-froze when changing its Resolution · `wrong but workable`
**✅ Fixed:** 2026-10-18 · **Found:** 2026-10-18 · **Where:** `scene/SceneCanvas.tsx`

**What happened**
- Dragging the planet's own Resolution (mesh segments) control made the whole app go choppy, nearly freezing (Dana: "very choppy performance, nearly freezing"), not just a minor slowdown.

**Cause**
- The `[radius, meshSegments]` effect ran on every single change with no debouncing, rebuilding the planet's entire sphere geometry *and* a full `WireframeGeometry` overlay every time, the second one unconditionally, even when wireframe display mode wasn't active and nothing was showing it. A dragged slider fires many rapid changes, each one triggering this same expensive double rebuild back to back.
- This is the old single-mesh planet path specifically (`USE_PLANET_PATCHES` is currently `false`, the fallback from `[B?]`'s earlier black-planet regression), not the new patch system, which already picks up a radius change lazily, throttled, on its own.

**Fix**
- Debounced (150ms, same `setTimeout`/`clearTimeout` pattern `projectSettings/saveProject.ts` already uses for its own autosave): the geometry rebuild only runs once the value settles, not on every intermediate tick while dragging.
- The wireframe overlay only rebuilds when wireframe mode is actually selected; otherwise it's marked stale (`wireframeStaleRef`) and rebuilt lazily the moment wireframe mode is next chosen, in the existing `[displayMode]` effect, rather than paying that cost on every resolution change regardless of whether it's ever shown.

### [B26] Soft blur and rough ridging at both poles · `minor`
**🟡 Likely resolved by [B28]'s patch rendering, not yet visually confirmed** · **Found:** 2026-10-13 · **Where:** the heightmap's own format

**What happens**
- Improved but not solved. The hairline and the tearing are gone; a soft blur and some rough ridging remain at both poles.

**Cause**
- Every longitude converges to one point at each pole, so data stored in a rectangular map bunches up there. Visible directly in the 2D preview, whose top and bottom edges smear the same way.
- Not fixable while the map is where detail lives. Goes with [B28].
- More precisely: the noise itself is correct at every point, `heightmap.frag.glsl`'s `uvToSpherePosition()` samples the true 3D position, not the distorted flat map. The actual cause is in `fragment.glsl`'s per-pixel bump mapping.
  - The analytic tangent `dPdu` correctly shrinks toward zero at the poles via its `cosLat` factor, but the finite-difference height gradient `dHdu` divides by a fixed UV-space `sampleOffset` (32/1024) with no equivalent tapering. Near a pole, that fixed UV offset spans an almost vanishing physical distance, so the gradient term comes to dominate the tangent exactly where the real tangent collapses toward zero.
  - Blur and ridging are the same ill-conditioned normal basis read two ways, blur where neighboring texels' noise happens to land close, ridging where it diverges, both equally likely since nothing tapers the base noise amplitude near a pole on this path.

### [B24] Terrain tore into streaks at both poles · `blocks work`
**✅ Fixed:** 2026-10-13 · **Found:** 2026-10-13 · **Where:** `planet/mesh.ts`

**What happened**
- Terrain tore into thin stretched streaks at both poles once height was turned up. A separate symptom, a black slit across the surface, appeared at the same time.

**Cause**
- The map wraps at longitude 180°, and that line crosses both pole faces, so triangles sitting on it read from both ends of the map at once and smeared the whole map width across themselves.
- The black slit had a different cause: lighting rebuilt its surface direction from map coordinates, which jump at the wrap line.

**Fix**
- Each pole face is generated as two halves split along that line, so no triangle spans it. The same approach `SphereGeometry` uses at its own seam, which is why the old sphere never showed this.
- Lighting now works from each point's 3D position rather than from map coordinates.

### [B25] ⚠️ A wrong diagnosis, and what it cost · `blocks work`
**✅ Reverted:** 2026-10-13 · **Found:** 2026-10-13 · **Kept deliberately**

**The claim**
- That reading height out of the rectangular map is lossy at the poles. It is the reverse: an equirectangular map over-samples near the poles, so no detail was being lost.

**What was built on it**
- The layer stack was split into a shared module so the planet could evaluate terrain from 3D position. That meant the vertex shader sampling sixteen paint textures, which exhausted the GPU's texture slots, so no height reached the planet and it rendered perfectly smooth. All reverted.

**How it went unnoticed**
- The texture limit was a warning in the dev server log the whole time and was not read.
- "The shader compiled" was treated as proof the approach worked, when the failure was at bind time.
- Several rounds went into reasoning about what should happen rather than looking at the rendered data. What found it was drawing the height value on screen as color.

---

## 🎨 Painting & brush

*Authoring by hand, and what the strokes produce.*

### [B27] Expand shows a black preview · `wrong but workable`
**🔴 Open** · **Found:** 2026-10-13 · **Where:** the noise canvas's Expand view

**What happens**
- Expand renders black instead of the heightmap.

**Cause**
- Not diagnosed. Not established whether it predates the cube-sphere work or arrived with it. The 2D canvas reads the heightmap pipeline rather than the planet mesh, so a connection is not obvious either way.

### [B14] Terrain still jagged, feather still subtle · `minor`
**🟡 Tabled** by Dana until after erosion · **Found:** 2026-09-22

**What happens**
- Painted features displace with jagged edges, and the feather is hard to see.

**Cause**
- Likely the sphere's mesh resolution being too coarse for a narrow painted feature, since displacement only happens at vertices.

### [B13] Stroke drag hardened soft edges · `wrong but workable`
**✅ Fixed:** 2026-09-22, after one wrong fix · **Found:** 2026-09-16

**Cause**
- Compositing each dab over the last saturated a soft edge into a hard one within a single drag.
- A max-accumulation buffer fixed the hardening but left a crease in the falloff wherever two dabs were equidistant, invisible in flat color but visible once it drove displacement.

**Fix**
- Distance is computed to the whole stroke path at once, one smooth shape with no crease, which also removed a separate buffer and pass.

### [B12] Brush strokes cut off at the seam · `wrong but workable`
**✅ Fixed:** 2026-09-22 · **Found:** 2026-09-22

**Cause**
- Falloff used a plain distance in map coordinates, which does not know the left and right edges are the same place.

**Fix**
- Wrapping the horizontal component. Does not retroactively repair strokes painted before the fix.

### [B15] Replayed strokes and undo didn't update until clicked · `wrong but workable`
**✅ Fixed:** 2026-09-22 · **Found:** 2026-09-22 · **Two different causes**

**Cause**
- **On reload:** a real ordering bug. React runs a child's effects before its parent's, so the views read the texture before the parent had replayed into it.
- **On undo:** not ordering but a missing connection. The 2D canvas only watched layers, and undo only changes history, so no ordering fix could help.

**Fix**
- Reload: reordered so replay happens before state is set, and the earlier workaround was deleted rather than left alongside.
- Undo: a small counter threaded down as a prop, the legitimate use of a signal here.
- Worth distinguishing: fix the order when it is an ordering bug, add a signal only when there is genuinely no connection.

### [B07] Painting toward black did nothing · `blocks work`
**✅ Fixed:** 2026-09-16 · **Found:** 2026-09-16

**Cause**
- WebGL clamps shader output before blending, which silently zeroed a negative erase value, and blending into a float target needs an extension that is not reliably supported.

**Fix**
- Ping-pong targets instead of GPU blending, so each stroke computes the complete new frame in the shader.

### [B08] Partial-opacity strokes looked dark · `minor`
**✅ Fixed:** 2026-09-16 · Value and mask were blended at the same rate rather than by Porter-Duff "over".

### [B09] Brush radius used the canvas's display size · `minor`
**✅ Fixed:** 2026-09-16 · Converted against the texture's fixed resolution instead.

---

## 🧱 Layers & noise

*Generating terrain and composing it.*

### [B77] Terrain Randomize made nearly every planet a ball of spikes · `blocks work`
**✅ Fixed:** 2026-10-30 · **Found:** 2026-10-30 · **Where:** `map/noiseLayers.ts`, `map/noiseRanges.ts`
- Dana: every press came out spiky; "this doesn't look like a planet".
- Cause, measured: Randomize rolled every control across the full slider ranges, widened for hand exploration (`[S35]`), and could pick white noise and any blend mode. A simulation of 10,000 rolls put a single layer's steepness at a median 4.3× the default layer, with 1 in 10 about 1,400×.
- Fixed: Randomize builds the stack by role, with its own narrow ranges, Height shrinking as Frequency grows, broad masks, and two drivers (`[S35]`). Simulated before handover: a whole planet now has a median of 1.5× one default layer, 9 in 10 under 5×. Dana: "much better".

### [B18] Ridged noise inflated the whole planet rather than its peaks · `wrong but workable`
**✅ Fixed:** 2026-09-24 · **Found:** 2026-09-24

**Cause**
- `ridge(x) = 1 - abs(x)` peaks where its input is most common, so its output sat near maximum almost everywhere. Every other noise type here is symmetric around zero; Ridged alone carried a strong positive bias.
- Invisible while the old pipeline clamped everything, but once Height applied the raw value as unclamped additive elevation, the bias scaled with it.

**Fix**
- Re-centered `ridge` itself rather than special-casing one noise type downstream.

### [B10] A new layer visually erased painted terrain beneath it · `blocks work`
**✅ Fixed:** 2026-09-22, after 2 wrong attempts · **Found:** 2026-09-22

**Cause**
- An empty layer's flat gray placeholder read as real opaque content at full opacity, replacing everything under it. No data was lost; purely a compositing bug.

**Fix**
- The paint mask is applied exactly once as coverage, with the composite starting at neutral gray rather than black. Starting at black had made painted black indistinguishable from nothing painted.

### [B17] Old saved layers defaulted to hidden · `wrong but workable`
**✅ Fixed:** 2026-09-23 · A missing field read as falsy rather than as visible.

---

## 🧊 Land chunk

*The flattened detail view and its two render styles.*

### [B78] A low moon showed through the sea and never faded at the horizon · `wrong but workable`
**✅ Fixed:** 2026-10-30 · **Found:** 2026-10-30 · **Where:** `shaders/atmosphere/skyDome.frag.glsl`
- Dana: the moon sat in front of the water and didn't disappear into the horizon.
- Cause, measured: nothing hid the moons below the horizon (the clouds had that limit, the moons didn't), and the sea is partly see-through, so a moon drawn below the horizon showed through it. Nothing dimmed a low moon either.
- Fixed: moons are cut at the horizon and fade into the air toward it (`[S44]`).

### [B79] Thin lines crossed the water in walk mode · `minor`
**✅ Fixed:** 2026-10-30 · **Found:** 2026-10-30 · **Where:** `voxel/LandChunkCanvas.tsx`
- Dana: two thin white lines crossed in walk mode.
- Cause: the ground grid's center lines, a flat sheet at height 0, showed through the see-through water.
- Fixed: the grid hides while walking; the Scene setting still applies in the orbit view.

### [B32] Resolution slider goes past what the chunk can actually use · `minor`
**✅ Fixed:** 2026-10-17 · **Found:** 2026-10-14 · **Where:** `scene/sharedViewportRenderer.ts` (new), `scene/SceneCanvas.tsx`, `voxel/LandChunkCanvas.tsx`, `App.tsx`, `planet/patch.ts`, `voxel/landChunk.ts`, `shaders/chunk.vert.glsl`, `shaders/chunk.frag.glsl`, `shaders/terrain.glsl`

**What happened**
- The land chunk's Resolution slider went up to 2048, but values past roughly 513 changed nothing in either render style, capped by `MAX_PATCH_SAMPLES`'s GPU-readback cost guardrail in `planet/patch.ts`.

**First attempt, and the regression it caused**
- The smooth style's heightmap was made to stay entirely GPU-side, baked on the *planet's* own `WebGLRenderer` and handed directly to the land chunk's material. This rendered as a completely flat, black, undisplaced chunk (Dana, 2026-10-17: "the chunk isnt showing the planet"). Root cause: the land chunk rendered through its *own*, separate `WebGLRenderer` on its own canvas, and a `WebGLRenderTarget`'s texture is a GPU resource owned by whichever renderer/context created it, it cannot be bound and sampled directly by a different one.
- Reverted to a CPU readback to stop the regression (now superseded by the fix below), which also meant giving up the higher resolution ceiling the first attempt claimed, since avoiding the readback entirely requires the two renderers to actually be one.

**Real fix: one shared renderer for both panes**
- New `scene/sharedViewportRenderer.ts`: one `THREE.WebGLRenderer` on one shared `<canvas>`, each pane drawn into its own rectangle via `setViewport`/`setScissor` every frame, the documented Three.js technique for multiple simultaneous views (`examples/webgl_multiple_elements.html`). `SceneCanvas.tsx`/`LandChunkCanvas.tsx` no longer create their own canvas, renderer, resize observer, or animation loop, each registers its scene/camera/per-frame callback and renders into its own `.planet-viewport`/`.land-chunk-viewport` div (now also each pane's own element for click-picking and its OrbitControls' DOM target, replacing the canvas both used to be).
- With both panes genuinely on one renderer, the GPU-only hand-off is valid again: `getPatchRegionTexture` (not `getPatchRegionElevation`) bakes a patch's heightmap once and hands the texture straight to the chunk's material, no CPU round trip, `MAX_PATCH_TEXTURE_RESOLUTION`/`clampPatchTextureResolution` (1024, GPU-only) back in `planet/patch.ts`, distinct from `MAX_PATCH_SAMPLES` (513), which still governs whatever *does* get read back (the color ramp's min/max, voxel's own CPU mesh data, untouched by this).
- Smooth mode's texture is the planet's own multi-channel bake format (elevation in green); voxel's is still a plain single-channel CPU texture (red). `chunk.vert.glsl`/`chunk.frag.glsl`/`terrain.glsl`'s `heightmapShadow` all take a `uHeightMapGreenChannel` uniform (set per render style in `App.tsx`) to read the right one, rather than assuming either.
- Dana was explicit voxel mode is allowed to stay restricted regardless: its own mesh is genuinely built from CPU data (`density.ts`'s `buildChunkHeights`), not just shaded by it, a real constraint already tracked as `[B05]`, untouched by any of this.

**The remaining stall: a min/max reduction pyramid, not a bigger readback**
- Dana separately reported the whole app stalling briefly on every Resolution change (2026-10-17: "the whole software seems to get stuck for a bit"), traced to the color ramp's min/max calculation running a full synchronous CPU readback (`getPatchElevationData`) on every change, purely to find two numbers.
- Fixed for smooth/shaded style: a min/max reduction pyramid (Tevs, Ihrke & Seidel 2008, "Maximum Mipmaps," see `REFERENCES.md`) halves the baked patch over and over in `map/heightmap.ts`'s new `getRegionMinMaxAsync()`, each pass keeping the true min/max of every 2x2 block rather than blurring it away, down to one texel holding the patch's exact min/max.
  - Only that one texel is ever read back, via the async PBO+fence method already built (`getRegionElevationDataAsync`, which had no caller until now).
  - Guarded against the request race Dana flagged ("the color needs to be live or it will get stuck"): `landChunk.ts`'s `minMaxRequestIdRef` tags each request, and a slower, older request resolving after a newer one is silently discarded rather than overwriting the ramp.
- When an erosion run already has the elevation data in memory, that's used directly (free, no new readback of any kind), the reduction pyramid only runs for a fresh bake.
- Voxel style is unchanged and still pays the full synchronous readback, its own mesh is genuinely built from that CPU array, not just shaded by it, the same accepted `[B05]` constraint as the display-path fix above.
- **That open question was real: confirmed, then fixed.** The literal min/max above let one outlier pixel (this terrain's own spiky noise reliably produces one) set the ramp's range far wider than the terrain's real bulk variation, squeezing everything else into a narrow slice of it, Dana, 2026-10-18, saw this directly as repeating color bands following the terrain's contours, not a gradient, confirmed not the Terrace modifier.
  - Fixed with a GPU-built histogram (same technique real-time HDR auto-exposure uses so one bright pixel can't blow out a whole frame's exposure, see `REFERENCES.md`, "GPU histogram"): `map/heightmap.ts`'s new `getRegionPercentileRangeAsync()` scatters a fixed 256x256 grid of sample points (`shaders/elevationHistogram.vert.glsl`/`.frag.glsl`) into a 256-bin, 1px-tall target via additive blending, bucketed against the reduction pyramid's own literal extremes, then reads back just those 256 values and walks them to the 1st/99th percentile with the exact same logic `map/elevationRange.ts`'s CPU version already used (`HISTOGRAM_BINS`/`CLIP_PERCENT` now exported from there and shared, not duplicated).
  - Wired into `landChunk.ts`'s smooth-style branch in place of the literal min/max call, same request-id race guard as before. Voxel style is untouched, still correct, still uses the CPU histogram directly.

**The real fix was one level up: a shared range, not a better local one**
- Dana caught the actual inconsistency, 2026-10-18: "the chunk should be a part of the planet... it should use the planet's values."
  - Computing any range fresh per patch, however correctly, means the same real elevation can read as a different color depending on which patch you're looking at, and duplicates work the planet already does.
  - The GIS convention for this (QGIS's `WholeRaster` raster-symbology option, see `REFERENCES.md`, "Whole-dataset vs. current-view color stretch") is a stretch computed once per dataset, applied everywhere, not recomputed per tile, exactly this project's own earlier decision that the ramp "should encompass all terrain levels that exist in the planet," which the chunk's own percent-clip work had drifted away from.
- `SceneCanvas.tsx` gains `getElevationRange()`, returning the planet's own global range, already computed once whenever its heightmap changes and already kept live for every planet patch (`sharedUniformsRef`), nothing new to compute. `landChunk.ts`'s smooth and voxel branches both now read this instead of computing their own, voxel's CPU elevation data stays exactly as needed for its own mesh, only the ramp's range source changed. `minMaxRequestIdRef` and its race-guard, and the `computeElevationRange` import, are now dead and removed, nothing in this file computes a range anymore, it only reads one.
- The GPU histogram pass above is no longer called by the chunk, but stays in the codebase: it's still the right mechanism for a real, separate follow-up (making the planet's own `updateElevationRange()` cheaper, which still does a full CPU readback today), not required for this fix, not yet approved to build.
- Expected, not a bug: a small, flat-looking close-up patch may now show mostly one color if the planet's full range is much wider than what's visible in that one patch, that's the correct behavior for a whole-dataset stretch.

**The wall/cut face: layers, then a flat color by design**
- The chunk's vertical skirt walls showed repeating horizontal "layers" (Dana: "why does the chunk have layers"). Cause: the wall's bottom edge carried a placeholder uv of `(0,0)` while its top edge carried the real terrain uv, interpolated between the two down the wall's height, so the sampled point slid diagonally across the whole heightmap as you went down, reading unrelated elevation values and cycling the ramp into stripes. Fixed in `voxel/smoothMesh.ts`: the bottom edge now carries its own column's real uv too (not the placeholder), locking sampling to one real column the whole way down, no drift.
- Dana then decided the wall shouldn't read the elevation ramp at all: "the color of the cut area should be one color of that height, which is likely the low elevation color." A cut face has no single elevation of its own to color by. Fixed in `shaders/chunk.frag.glsl`: the ramp calculation is now gated to `vDisplace > 0.5` (the real top surface only), walls/the bottom cap keep `surfaceColor`'s own default, `uBaseColor`, untouched by the ramp entirely.
- Dana then reversed that too: "and if the ground is cut in the middle of a mountain?? is it still low elevation colors?" A flat base color for every wall regardless of what it's under was wrong.
  - Fixed, first attempt: the ramp was extended to walls using a new `wallElevationRaw`, recovered from the fragment's own world-space height, picked via `vDisplace > 0.5 ? elevationRaw : wallElevationRaw`. Since `vDisplace` is a per-vertex attribute that interpolates smoothly across a wall fragment, this ternary switched height sources mid-wall, at the exact line where interpolated `vDisplace` crosses 0.5, a hard color seam across every wall (Dana, 2026-10-19, screenshot: "there's a clear color border between the land chunk inside and outside color... a harsh border that shouldn't exist").
  - **Real fix:** `wallElevationRaw` and the ternary were unnecessary, removed entirely. `elevationRaw` (the plain texture sample at `vUv`) already gives each wall fragment its own column's real terrain height, constant down the whole wall, because the uv-placeholder fix two steps above already made a wall's top and bottom vertices share one real uv, exactly the per-column coloring Dana wanted, with no second height source and no seam.
- **Reopened, 2026-10-19:** the "expected, not a bug" line below was Dana's own earlier decision described after the fact, not something she'd signed off on seeing in practice, her retest showed real flattening and she rejected it ("it might be a tradeoff to you, i never agreed to this"). Still open: whether to revert to a per-patch range (the percent-clip histogram work below, already built, currently unused), add a separate local-contrast-stretch display layer on top of the global range (a different, real GIS convention from `WholeRaster`, to be researched before proposing specifics), or something else. Dana's call.

**The wall ramp, take two: top and sides as two separate materials, not one shared value**
- Dana's actual ask, restated in her own words: "cutting a slice of cake, the sides show the inside only, the top is the frosting and it does not bleed into the sides." The top surface keeps the real elevation ramp (`elevationRaw`, full detail, unchanged). The walls/bottom cap get their own plain, direct world-height-to-color mapping, no blending with the top's value at the boundary, no "subtle"/strata treatment, just the same `terrainRampColor` fed a different height source.
- New `isTopSurface` attribute (`voxel/smoothMesh.ts`, threaded through `shaders/chunk.vert.glsl`/`chunk.frag.glsl` as `vIsTopSurface`), 1 for every vertex of a top-surface triangle, 0 for every vertex of a wall/cap triangle, always uniform within one triangle, unlike `displace` (which must stay mixed within a wall quad for vertex positioning).
  - Confirmed against real GLSL documentation first (Khronos forum threads on `flat`/provoking-vertex): a per-triangle-constant attribute shows up with no interpolation artifact, because interpolating a constant returns the same constant, this project's chunk mesh already builds the top surface and the walls as separate, non-shared triangles, so this applies directly.
- `chunk.frag.glsl` now branches the ramp's elevation source on `vIsTopSurface` (not `vDisplace`, which is what caused the earlier mid-wall seam): top surface uses `elevationRaw`; walls/cap use a plain `(vWorldPosition.y / uMaxHeight) - 0.5`. The branch is safe this time because `vIsTopSurface` never takes an intermediate value within a triangle, so every fragment in a given triangle agrees on which side of the branch it's on.
- Voxel mode's own separate mesh (`voxel/meshWorker.ts`) also had to gain this attribute (shared shader), set uniformly to 1 for every face, voxel's own elevation-ramp coloring is already a known, accepted placeholder limitation (its `uv` is always `(0,0)`, unrelated to this fix), so this keeps its current behavior unchanged rather than silently improving or regressing it as a side effect.
- **Same bleed, a different block:** Dana still saw a divide "from certain angles" after the above (2026-10-19). The normal-reconstruction block and the shadow block in `chunk.frag.glsl` were still gated on `vDisplace > 0.5`, not switched over to `vIsTopSurface` with the ramp.
  - Since `vDisplace` still interpolates smoothly across a wall quad (it has to, for vertex positioning), the upper half of every wall was still getting the top surface's heightmap-gradient normal formula wrongly applied to it, switching to the wall's own correct flat normal only below the crossover point, invisible at light angles where the two normals happen to produce similar brightness, a sharp seam at others. Fixed: both blocks now key off `vIsTopSurface` too, same as the ramp.
  - `vDisplace` itself is untouched, still needed for vertex positioning in `chunk.vert.glsl`.

**The slider's own max still didn't match the real ceiling**
- Diagnosed while chasing a separate flattening report: the Resolution slider's max was still 2048, while `MAX_PATCH_TEXTURE_RESOLUTION` (the real GPU-texture ceiling restored above) is 1024, the same honest-UI mismatch this issue originally started as, recurring in the newer cap. Fixed in `ui/Panel.tsx`: max lowered to 1024.

**The last piece: a flash to flat while actually dragging the slider**
- Dana confirmed this wasn't flatness above some resolution, it was a brief flicker to flat on every single tick while dragging, in both render styles, masked above 1024 only because the clamp above meant nothing new was actually triggered up there, not because the flicker stopped happening. Two WebGL extension theories (float-texture linear filtering, rendering to a float target) were checked directly in Dana's own browser console and ruled out with certainty, neither was missing.
- Live instrumentation (temporary `console.log`s, since removed) confirmed the real cycle: a dragged slider fires a full rebake, geometry rebuild, and mesh/material rebuild on every intermediate value, dozens of times a second, exactly the pattern already fixed once tonight for the planet's own resolution control, just never extended to the land chunk's own effect.
- Fixed in `voxel/landChunk.ts`: the same 150ms debounce already used for the planet (`scene/SceneCanvas.tsx`), scoped specifically to `resolution` via a new `debouncedResolution` value, not the whole effect, a new patch, a layer edit, a finished erosion run, or a render-style switch all still run immediately through the effect's other dependencies, only continuous slider-dragging is delayed.
- **Closed:** `voxel/LandChunkCanvas.tsx` was still rebuilding a brand new `ShaderMaterial` on every geometry change instead of reusing one and updating its uniforms, the documented Three.js anti-pattern this same investigation surfaced, on top of (not replaced by) the debounce above. Fixed: the material and mesh are now built once and kept for the component's whole lifetime; a later geometry change only swaps `mesh.geometry`, never rebuilds the material, so no shader recompile happens past the first time.

### [B23] The chunk's surface speckled with flickering dark patches · `wrong but workable`
**✅ Fixed:** 2026-10-13 · **Found:** 2026-10-13 · **Where:** `voxel/smoothMesh.ts`

**Cause**
- Terrain height clamps at zero and the slab's base cap also sat at zero, so every flat-bottomed area put the top surface and the base at identical depth. The GPU cannot order two coincident surfaces.

**Fix**
- The base sits below zero, giving the slab real thickness.

### [B16] Smooth-mesh walls were missing on some sides · `wrong but workable`
**✅ Fixed:** 2026-09-23 · **Found:** 2026-09-23

**Cause**
- Four walls each had their winding derived independently, so there were four chances to get the sign wrong, and a wrong winding makes a face invisible.

**Fix**
- One boundary walk using a single formula, verified once rather than four times.

### [B19] Switching view mode reset the planet's color and camera · `wrong but workable`
**✅ Fixed:** 2026-09-23 · **Found:** 2026-09-23

**Cause**
- The view-mode control conditionally rendered each pane, so leaving a mode destroyed that pane's whole scene, camera and renderer. Returning built a new one, showing the shader's construction-time placeholder color.

**Fix**
- Both panes stay mounted and only their visibility toggles.

### [B20] Chunk sat half-buried under the grid · `minor`
**✅ Fixed:** 2026-09-23 · The mesh centered all three axes including the vertical one.

---

## 💡 Lighting

*How surfaces are shaded.*

### [B75] Close up, the planet's glow was cut out off-center · `wrong but workable`
**✅ Fixed:** 2026-10-30 · **Found:** 2026-10-30 · **Where:** `scene/controls.ts`, `applyAltitudeRates`
- Dana: from a certain zoom, a planet-shaped gap in the glow sat beside the planet; dragging made it worse, and rotating left it in place. Glow changed its size.
- Cause, measured: a structural bug. Close to the surface the camera's far limit shrank to the planet's horizon (40 to 44 units) while the glow's sphere reached 65 to 67, so its far side was cut off. The limit was also measured from the orbit point (32.5 away) instead of the planet's center (34.6), so after a pan the cut sat off-center.
- Fixed: the far limit is measured from the planet's center and always reaches past the glow's sphere. 📚 three.js: nothing beyond a camera's far limit is drawn.
- ⚠️ A farther far limit means slightly coarser depth precision up close; watch for surface flicker.

### [B74] A stripe floated just off the planet's edge · `wrong but workable`
**✅ Fixed:** 2026-10-30 · **Found:** 2026-10-28 · **Where:** `scene/SceneCanvas.tsx`, `atmosphere/planetHaze.ts`
- Dana: a thin peach line ran around the planet with a dark gap between it and the edge; it should read as a soft haze, not a stripe.
- Cause, measured: the haze treated the ground as a sphere at the tallest peak, 0.31 units (1.6% of the radius) above the sea, more than twice the air's own thickness (0.7%). The thickest air sat at that invisible edge, and sight lines just inside it stopped early, leaving the gap. Moving the ground to the sea surface moved the line onto the planet's edge (a test switch, Dana's screenshot).
- Fixed: the haze's ground is the lowest visible surface (the sea, or the deepest ground with water off), and the air is deeper (0.03 of the radius instead of 0.007), so the rim reads as a soft glow. Not realistic on purpose (Dana).
- 💡 Exact alternative, not built: stop each sight line at the real surface through the depth buffer, so mountains get the right haze too (Sebastian Lague's atmosphere; only a summary read so far).

### [B72] The planet flickered while dragging a light slider · `wrong but workable`
**✅ Fixed:** 2026-10-28 · **Found:** 2026-10-28 · **Where:** `scene/SceneCanvas.tsx`
- Dana: the planet view flickered while dragging Ambient light, Wrap, Light elevation or the Shine sliders; the chunk did not.
- Cause, measured: an ordering bug. Each slider rerun set the shared light to its raw direction, and the next frame's haze and clouds read it before it was turned to follow the camera, so for one frame they were lit 0.806 rad (46°) off. An A/B test with the old ambient ruled out the new colored fill.
- Fixed: each frame turns the light first, before anything reads it, and the sliders set only the raw base direction.

### [B06] Terrain bumps didn't show in lighting · `wrong but workable`
**✅ Fixed:** 2026-09-16 · **Found:** 2026-09-16

**Cause**
- A screen-space-derivative normal was tried first and faceted the whole sphere, since derivatives are near-constant per triangle. Dana liked the look enough to keep it as a possible future style option.

**Fix**
- The sphere's tangent basis is computed analytically, so the normal is smooth and independent of mesh resolution.
- Two follow-ups: tangents were unit-sphere-relative while displacement was world-scaled, and `normalMatrix` is auto-set by Three.js but not auto-declared in the fragment stage.

---

## 🌈 Terrain color

*The elevation color ramp, a placeholder for Stage 11's real height+climate+biome shader.*

### [B29] Color contrast still appears too suddenly · `minor`
**✅ No longer reproducing:** 2026-10-19 (Dana: "it doesnt, its fine") · **Found:** 2026-10-13 · **Where:** `shaders/fragment.glsl`, `shaders/chunk.frag.glsl`

**What happened**
- The ramp's Mid/High contrast fades in as Height (%) rises, rather than always filling the full range, but Dana reported it still appeared too sudden even after that fix. Re-checked 2026-10-19 (after the unrelated chunk-color/[B32] work above), no longer seen. Left as-is, not re-diagnosed further, since there's nothing left to chase.

### [B30] Steep terrain went near-black with Cast shadows off · `wrong but workable`
**✅ Fixed:** 2026-10-14 · **Found:** 2026-10-14 · **Where:** `shaders/fragment.glsl`, `shaders/chunk.frag.glsl`, `shaders/terrain.glsl`

**What happens**
- With Color by elevation on, steep slopes read near-black even with Cast shadows off, crushing the ramp's own colors toward black instead of showing them (Dana, 2026-10-14: "the only darkening should be from shadows").

**Cause**
- `slopeAmbientOcclusion` cut the ambient term to as low as 0.4x of normal on any steep face, but only while Color by elevation was on. This terrain is almost entirely steep spike flanks, so ambient collapsed nearly everywhere; combined with faces turned away from the light, brightness bottomed out near black. Not a real shadow, a slope-based approximation standing in for one.

**Fix**
- Removed the slope darkening entirely, from both shaders and its now-unused definition in `terrain.glsl`. Brightness now comes only from the real ambient floor, real diffuse lighting, and actual cast shadows (land chunk only, for now).

### [B31] Terrain reads as unrealistically spiky · `minor`
**✅ Fixed:** 2026-10-14 · **Found:** 2026-10-14 · **Where:** `shaders/heightmap.frag.glsl`

**Cause**
- `ridge()` (`shaders/noise.glsl`) folded the *final*, already-summed fBm value once, rather than folding each octave individually the way real ridged-multifractal noise does (Musgrave's method, see `REFERENCES.md`).
  - Folding a single high-frequency signal turns every zero-crossing into a sharp peak, which read as a few broad ridgelines at low frequency but as a dense field of small, isotropic spikes at high frequency.
  - `randomizeTerrain()` (`map/noiseLayers.ts`) can independently roll `frequency` up to 20 (5x the default of 4), `heightScale` up to 10 (10x the default of 1), and `ridgedEnabled` true, all at the same time, this combination was a likely result of one randomize press, not a rare edge case.

**Fix**
- Added `ridgedFbm3D()`, a real per-octave ridged accumulation: each octave's own sample is folded via `ridge()` before being summed, weighted by the previous octave's own folded magnitude as a feedback term, matching the cited algorithm's structure rather than approximating it. Reuses the existing `ridge()` and `ridgeAmount`, no new uniforms. Only replaces the path when both Octaves and Ridged are enabled together, a single ridged sample with no octaves had nothing per-octave to fix.

### [B34] Harsh, noisy-looking lighting on dense chunk terrain · `minor`
**✅ Fixed:** 2026-10-19 · **Found:** 2026-10-19 · **Where:** `shaders/chunk.frag.glsl`

**Cause**
- The top surface's per-fragment normal is rebuilt from the heightmap's own central-difference gradient (`chunk.frag.glsl`), reading 1 texel to either side. On this terrain's typically high-frequency, high-amplitude noise, a 1-texel step reads the noise's own grain as if it were the real slope, producing a sharp, metallic, "faceted" look under lighting rather than a smooth one.

**Fix**
- Widened the gradient step to 32 texels, matching `fragment.glsl`'s (the planet's) own already-validated `sampleOffset` for the identical problem, same reasoning carried over rather than re-derived.

### [B35] Land chunk shadows look harsh · `minor`
**✅ Fixed:** 2026-10-20 · **Found:** 2026-10-19 · **Where:** `shaders/terrain.glsl` (`heightmapShadow`)

**What happened**
- Dana, pointing back at her earlier screenshots: "the shadows are harsh... in the land chunk."

**Cause**
- `heightmapShadow` was a binary hit-test, a sample point either fully lit or fully shadowed (`return 0.0`/`return 1.0`), with no soft edge/penumbra at all. That's inherent to the simple raking self-shadow march this uses (real, cited technique, see `REFERENCES.md`), not a bug in how it's wired.

**Fix**
- Quilez's raymarched soft-shadow technique (see `REFERENCES.md`): the march now tracks the smallest ratio of (how far the ray sits above the sampled terrain, in world units) to (world distance traveled so far), `SHADOW_SOFTNESS` scaling how quickly a near-miss darkens, instead of returning a hard 0/1 the instant one sample occludes. Same march, same step count, no new samples. Adapted from the original SDF version (distance-to-nearest-surface) to this heightfield march's own ray-height-minus-sampled-height gap.

---

## 🖥️ UI & panels

*The controls and the viewport around them.*

### [B49] Tooltips are hard to read and can run off screen · `minor`
**🟡 Built 2026-10-21, untested** · **Found:** 2026-10-21 · **Where:** `design.css` (`.ui-tooltip`), every control with a tooltip

**What happens**
- Tooltips should be black, wrap their text, and stay on screen. Today they use the panel color and can run past the screen edge (Dana, screenshot).
- It is a design-system change, so it affects every tooltip.
- Built: black through a new design-system token (`--color-tooltip-bg`), text wraps at 240px, and the tooltip uses a fixed position clamped to the window.
- One shared placement function (`placeTooltip` in `ui/UIElements.tsx`) and one delegated listener cover every tooltip.

### [B64] The timeline panel is cut off on the right and can't be closed · `wrong but workable`
**🔴 Open** · **Found:** 2026-10-27 · **Where:** the timeline panel at the bottom (play, erosion, reset; years scale)

**What happens**
- Dana (screenshot, 2026-10-27): the panel runs past the right edge, cutting off the Unit select, the year field's buttons and the end of the scale. There's no X to dismiss it.
- Cause not checked yet. A close button would be a design-system button with every state and its own icon.

### [B63] Walk mode goes underwater and can't move from there · `wrong but workable`
**🟡 Built, partly tested 2026-10-27** · **Where:** `scene/walkMode.ts`, `voxel/chunkGround.ts`, `voxel/LandChunkCanvas.tsx`

**What happens**
- Dana, 2026-10-26: entering the person view over water puts the eye 1.7 m above the seabed, under the water surface, and walking does not work from there.
- 💡 Likely fix, not planned yet: the eye follows the higher of the ground and the water surface (floating at the surface, as games keep a swimmer at the surface). The "can't walk" part is not diagnosed.
- 🧭 Dana, 2026-10-27: no walking on water. Built, not working yet: entering, clicking or walking into water goes to the nearest shore, searched on the coarse height copy.
- 🔴 Retest 2026-10-27 (logs): the shore point read 597 m on the coarse copy (dry, sea 537 m) but 467 m on the drawn ground, so the walker stood 70 m under water and every step was blocked.
- Cause (measured 2026-10-27): the coarse copy was mirrored front to back. Read with z flipped it matched the drawn ground within 0 to 1 m at two spots; every other axis mapping was 26 to 127 m off. Roughness at 0 changed nothing, so the detail octaves were ruled out.
- 🧭 Dana, 2026-10-27: walk mode is never under water. Built: the eye never drops below the sea surface, and if the ground under the walker sinks below sea level (terrain or sea level edited while walking) the walker moves to the nearest shore.
- Fix for the mirror, ✅ tested 2026-10-27 (coarse and drawn now agree within 0 to 2 m): `groundHeightAt` reads rows opposite to z. It is shared infrastructure, so it also corrects camera pivot (`raycastGround`) and camera collision over the chunk.
- 🧭 Dana, 2026-10-27, after a wrong first version (clicks on water were sent to the nearest shore of the clicked spot, which was where she stood): walking is normal walking; water only stops the walker at the shore. ✅ Tested: a click walks to the clicked spot and stops at the waterline; entering over water starts on the nearest shore (`nearestShore`: coarse candidates, each checked against the drawn ground).
- ⚪ Built, not yet tested: the never-under-water rule above (eye clamped to the sea surface; relocation when the ground sinks).
- **Every walk and water log, in order (2026-10-27):**
  1. `[TEMP walk] pointerup / pick / target set` (`scene/walkMode.ts`): each click, whether it counted as a click or a drag, the hit, and the target distance. Found: underwater clicks never hit ground ("pick left the chunk at 9.8 to 10.8 km, null heights 0"); above water a click set targets of 13.6 m and 100 m (capped), so single clicks worked but a short walk read as nothing. Later added `rayPitchDeg` and `hitMetersAway`.
  2. `[TEMP water] enter` and `eye under the sea`: the shore point, the sea level and both height copies there. Found: shore 597 m on the coarse copy but 467 m drawn (sea 537.5 m), so the walker stood under water and every step was blocked (`moved: false`).
  3. `[TEMP water] coarse vs drawn` (a 5×5 grid 100 m apart): run 1 gap 93 to 139 m (coarse higher); with Roughness 0 the gap flipped sign between places (−38 to −115 m, then +9 to +129 m), drifting smoothly. Ruled out the roughness octaves as the cause.
  4. `[TEMP water] mean gap per axis mapping`: the grid compared under 8 mappings. First run showed nothing because the browser ran an older module (hot reload); after a hard reload: `flipZ` 1 m and 0 m at two spots, every other mapping 26 to 127 m. Proved the coarse copy was mirrored front to back. Removed after the fix.
  5. `[TEMP water] start` and `shore try`: each attempt of the shore search. Found: candidates rising level by level; once the attempts ran out and the walker was put back in the water (that fallback now keeps the walker in place).
  6. After the mirror fix: the grid gap is 0 to 2 m everywhere.
- The water seen from walk mode, the straight shoreline and the color line at the shore are their own entries: `[B67]`, `[B68]`, `[B69]`.
- 🧭 Dana, 2026-10-28: click-to-walk is replaced by long-press to walk, so the click pick (log 1's misses) is gone.

### [B62] Every slider lags · `wrong but workable`
**✅ Fixed 2026-10-26, Dana: "good enough"** · **Where:** `scene/SceneCanvas.tsx`, `map/heightmap.ts`, `planet/planetPatchMesh.ts`, `planet/PlanetPatchRenderer.ts`

**What happens**
- Dana, 2026-10-26: performance is bad and every slider lags. Not yet known whether it predates the water work.
- Suspects, unconfirmed: every shown patch re-bakes on each change at Resolution 8192; every frame, every planet patch rebuilds its color ramp arrays (`applySharedUniforms`, now two ramps); the sea level slider used to re-bake everything (removed with option B).
- Measured with `TEMP perf` logs: the whole-globe readback (`getElevationData`, 1024×512, synchronous) took 250 to 265 ms per slider tick, frames froze for 700 to 975 ms, and the per-frame ramp rebuild cost 4 to 8 ms. Orbiting with no slider gave steady 55 ms frames with only about 5 ms of CPU work, so the rest is the GPU (Resolution 8192, unconfirmed).
- The cause repeated a problem already fixed for the chunk in `[B22]`. Fixed the same way: the planet's stats come from the GPU histogram (`getRegionHistogramAsync`, area-weighted for the globe), read asynchronously with a request ID, 150 ms after a slider pauses. Per-frame updates copy only the eye position (`applyFrameUniforms`); ramps are rebuilt once per change (`buildPatchRampArrays`).
- Rule added to `.claude/CLAUDE.md`: reuse this repo's performance fixes before adding per-tick or per-frame work.
- 📌 Not checked: whether the steady 55 ms frames while orbiting go away with Auto detail on. The `TEMP perf` logs are removed.

### [B61] Water too dark, opaque at a slant, and "% land" wrong with Roughness · `wrong but workable`
**🟡 Fixed 2026-10-26, untested** · **Where:** `shaders/water.glsl`, `shaders/planetPatch.frag.glsl`, `shaders/chunkWater.frag.glsl`, `voxel/chunkWater.ts`, `shaders/heightmap.frag.glsl`

**What happened**
- Fresnel raised the water's opacity with nothing to reflect, so slanted water went solid and dark. The deep color times the lighting was near black on the planet.
- The "% land" readout and the slider range come from the whole-globe bake, which has no Roughness. At Roughness 0.37 thousands of bumps poked above the water, and because Roughness fades in with zoom the coastline changed with zoom.

**Fix**
- Schlick Fresnel blends in a sky color (`WATER_SKY_COLOR`, a placeholder until the atmosphere step) and no longer touches opacity. A glossier glint (`WATER_SHININESS`). A depth color ramp with the land's ramp editor. Per-channel absorption tints the seabed; the chunk draws it as a multiply pass then an additive pass.
- Tried and reverted (2026-10-26): Roughness faded to zero at sea level (option B), to keep the coastline fixed at every zoom. It flattened the whole seabed and most land, because on Dana's planet Roughness (0.37 to 0.47) swings about ten times the layers' own relief (about 0.05 raw). Dana: "you shouldnt have touched it".
- Option A (Roughness counted in the readout) was built, then replaced the same evening by a two-sided B (Dana: "b was better"): Roughness fades only near sea level, from both sides, over twice its largest swing, so it never crosses the coastline and the seabed and inland keep full detail. The readout is exact again. Sea level changes re-bake after a 150 ms pause (`shoreSeaLevel` in `planetControls.ts`). Untested.
- 🟡 The water did not match its ramp. The debug view (`planet/waterDebug.ts`, TEMP) showed two causes: the planet's water normal faced a different way from the land's, so the water's own color got almost no light; and the seabed was tinted but never faded by depth, so the land ramp showed through at every depth. Fixed, untested: the water normal is the land's `heightfieldNormal` with no slope, and one shared `waterSurfaceColor` fades the seabed by transmittance while the water's color fades in.
- Dana's retest (2026-10-26): Roughness under water looked wrong ("no rough patches where there's supposed to be water"), the sea level could not reach the top, and the water colors blended poorly. Built, untested: no Roughness under water again (the one-sided fade); the slider goes to the true highest point; the water ramp is spaced by light remaining (Beer-Lambert, NOAA's ocean light zones); with water on, the land ramp starts at sea level (the cartographic hypsometric/bathymetric split).
- Water plan built 2026-10-26, untested: shore foam (both views, Foam slider), real reflection and refraction on the chunk (three.js Reflector and Refractor, two extra half-size renders per frame), ripples on the planet only within about 30 km of the eye. Gerstner waves deferred (`REFERENCES.md`). Water's shape controls now sit under Roughness and every color control under Color (Land and Water parts).
- Dana: the chunk water "looks even worse", the foam line too sharp, no reflection. Replaced (2026-10-26, untested) the hand-built chunk water with three.js's own `Water` (the ocean example), used as-is. On the planet the foam is softer and shows only up close, and the glint has its own strength (`WATER_GLINT_STRENGTH`), since the Scene's Specular at 0 had switched it off. Color's Land and Water parts are plain headers now.
- Dana: three.js `Water` looked the same, a sharp line at the shore, weak ripples, and the Foam slider did nothing on the chunk ("foam is both on shore and on top of waves"). Replaced (2026-10-26, untested) by a port of TDM's Seascape (`shaders/oceanWaves.glsl`), recolored by the water ramp, see-through in the shallows, with shore and crest foam and a Wave detail setting. The planet's white coastline is still unexplained: debug modes 6 (foam) and 7 (glint) were added to identify it.
- Dana: from a distance it looked bad (speckles, a foam "grid"), only fine up close; stripes up close; the planet water too basic. Built (2026-10-26, untested): Seascape's own distance smoothing restored (I had replaced it), Bruneton's far-distance glare approximated, sporadic whitecaps visible from afar, a light haze, a Wave size setting, the sine hash replaced to remove the stripes, and the planet ocean moved onto Seascape at planet scale. The planet's old shore line code is gone, so the white coastline needs a recheck.
- Dana: the planet "too much", big white lumps on the chunk out of sync with wave size, waves idle and predictable, no waves breaking on the shore, planet sliders seem to do nothing. Built (2026-10-26, untested): the separate whitecap pattern removed; foam now comes from the wave crests and averages out with distance (Dupuy & Bruneton 2012), so it follows Wave size and Wave detail on both views; currents via a procedural flow map (Vlachos 2010) and a different drift per wave layer; foam bands breaking toward the shore (depth as distance to shore).
- Dana: crest foam still grid-like, the chunk's fade too strong, and the doubled wave cost. Built (2026-10-26, untested): crest foam by halftoning (Yingst et al. 2011) so it clumps; band-limiting (Quilez) drops octaves smaller than a pixel, and currents move only the two largest octaves; the far smoothing starts later and the haze is weakened to 200 km.
- Dana's review (2026-10-26, 23:00): the planet needs more fading from orbit and its waves look too structured; the chunk is over-structured (evenly spaced foam specks); the default shine is far too strong (it is Seascape's own highlight, not the Scene light, and has no slider); up close too much detail; one texture layer does not move (the halftone foam mask is fixed in place by design).
- ✅ **Closed 2026-10-27, final state.** Seascape stays the base, with layers added on top (a hand-written Gerstner replacement was tried and reverted the same day; Dana: never replace a working system unless asked):
  - Water menu section; Shine and Reflection; foam softer and capped (`FOAM_OPACITY`); the land ramp starts at the depth light reaches (`landRampFloor`).
  - Wind (now in Atmosphere) sets wave length, speed and height (Pierson-Moskowitz, dispersion), whitecaps and storm streaks (Beaufort), and the far glint (Cox and Munk, floor 0.02).
  - Large Gerstner waves add moving light and dark variance and pinch foam (`waterVariance`); stronger noise push (`SEA_WARP`) and tighter bend, counted in the band-limiting.
  - Surf only where waves break (McCowan, `surfZoneShare`), smooth slope from the height texture, faded with distance.
  - Planet: triplanar waves (no cube-face seams), wave work skipped where invisible (17 to 27 fps became 68 to 90), ocean darkens on the night side.
- ⚠️ Known limits: Seascape's pattern stays somewhat regular; the chunk's depth in meters changes with its Size (`[B59]`); foam that builds up and fades over time needs a simulation texture (deferred).

### [B65] Land lit from the wrong side: view-space normals and inward planet normals · `wrong but workable`
**🟡 Fixed 2026-10-27, being tested** · **Where:** `shaders/terrain/terrain.glsl` (`heightfieldNormal`), `planetPatch.frag.glsl`, `chunk.frag.glsl`, `chunk.vert.glsl`, `fragment.glsl`, `scene/sceneControls.ts`

**What happened**
- The clouds' lit side disagreed with the land's, and after a first fix the water brightened while the land darkened under the same light.
- Two causes, both structural: the land's normals were in view space (`normalMatrix`) against a world-space light, so the lit side turned with the camera; and `heightfieldNormal`'s cross product pointed inward on the planet's cube faces, with the light elevation set to −4.3 to compensate.

**Fix**
- Normals in world space (`mat3(modelMatrix)`) on every land shader; `heightfieldNormal` keeps its result on the surface's outer side with GLSL's `faceforward`, for every caller; default light elevation +4.3. The ocean now darkens on its night side like the land.
- New Scene toggle "Light follows camera" (Dana's choice, on by default): the light turns with the camera, as in modeling tools; off gives a fixed sun with a day and night side.

### [B60] Erosion keeps its own sea level, separate from the planet's water · `wrong but workable`
**❓ Open, Dana's call** · **Where:** `erosion/erosionControls.ts` (`seaLevel`), `planet/planetControls.ts` (`water.seaLevel`)

**What happens**
- The Erosion panel has its own Sea level control, added before water existed. Now the planet has one too, so there are two values for the same idea.
- Not changed, since erosion is paused. ❓ Should erosion read the planet's sea level instead?

### [B59] The planet and the chunk convert height to meters differently · `wrong but workable`
**🔴 Open** · **Where:** `ui/Panel.tsx` (`elevationScaleMeters`), `voxel/landChunk.ts` (`maxHeight`)

**What happens**
- The same raw height is a different number of meters in each view: Height % times the radius on the planet, times the chunk's size on the chunk. The color ramp's meters change when the view changes.
- Water avoids it by storing sea level as a raw height, so both views draw the same coastline, and the slider always shows planet meters. The mismatch itself is not fixed.

### [B58] Walk mode (person view) test fixes, and stalling · `wrong but workable`
**🟡 Built 2026-10-26, tested by Dana ("good enough"); 🔴 stalling open** · **Where:** `scene/walkMode.ts`, `voxel/LandChunkCanvas.tsx`, `voxel/ChunkPatchRenderer.ts`, `scene/Gumball.tsx`, `scene/sharedGumball.ts`

**What happened, and the fix**
- The eye was far above the drawn ground (the coarse CPU copy, about 70 m between samples, lacks the close-up detail). Fix: `sampleHeight` reads the height from the deepest shown patch's bake, as Cesium's most-detailed height sampling does. 📚 ArcGIS and Unity also follow the ground by height.
- The setup effect read the shared renderer from a stale closure (always `null`), so the first height read failed. Now read through a ref. The same stale read had hidden the real texture limit in the patch build, which fell back to 2048.
- Pointer lock made the view follow the cursor. Now drag to look, and a click without a drag walks to the clicked spot.
- Click-to-walk hit "0 m away": the ray was tested against the coarse copy, 6.6 m above the new eye. Now it marches against the drawn ground.
- Dragging in the pane ended the walk, because every pane click re-sets the gumball target. Now only a real target change ends it.
- The person button was disabled after a refresh (the planet was the default target); chunk-only view now selects the chunk.
- Entering jumped the camera; now a 1.5 s ease. Default speed raised to 10x (a quick pace), keyboard-only controls added.

**Still open**
- 🔴 Stalling (Dana, 2026-10-26), open. Measured: `walkMode.update` takes 9 to 11 ms a frame, nearly all of it the blocking texture read in `sampleHeight` (patch updates average 0.4 to 1.4 ms, with 11 to 16 ms spikes; worst frame gaps 31 to 52 ms).
- Tried and reverted (2026-10-26): an asynchronous read (`requestHeight`/`latestHeight`, three.js `readRenderTargetPixelsAsync`). The per-frame cost fell to 0.27 ms and the frame rate rose to about 120 fps, but Dana felt no improvement and found it worse, and it broke the click march: three's async read keeps a pixel buffer bound until it finishes, so the click's immediate read failed with `readPixels: PIXEL_PACK buffer should not be bound`. A late reading also makes the eye lag and bob, and an expired one falls back to the coarse copy, about 6.6 m off.
- Next option, not built (needs Dana's go): keep a finer CPU height copy that follows the walker (a window about 600 m wide at about 1 m spacing, refreshed when the walker is 200 m from its center), read by both the eye and the click march with no GPU reads. 📚 Unity reads terrain heights from CPU data (`Terrain.SampleHeight`). Tradeoff: a small hitch at each refresh, and detail finer than about 1 m is missing. Dana was also asked what the stalling looks like (freezes, bobbing, or choppiness) and has not answered.
- 🟡 Click distance (Dana, 2026-10-26): a click walked the whole way, could not be stopped and went too far. Built, untested: a click walks at most 100 m (`CLICK_WALK_MAX_METERS`, inferred), and another click, a drag or a movement key stops it. Speed is unchanged (Dana: speed is fine).
- 🔴 Click-to-walk (Dana, 2026-10-27): a single click does nothing; a double click walks very far. Cause not found; temporary logs added to the click and the ground pick.
- ❓ A speed readout is not built (it would be a new design-system element).
- ⚠️ Walk speed 1.4 m/s (typical pace, blog level source), run 2.7x (from Unity's third-person Starter Assets ratio), field of view range 20 to 150 degrees (Unity's sample slider) are all inferred and tunable.

---

### [B57] Terrace cuts sheer cliffs, and Randomize turns it on at random · `wrong but workable`
**🔴 Open** · **Found:** 2026-10-26 · **Where:** `terrace()` in `shaders/noise.glsl`, `terraceEnabled` in `map/noiseLayers.ts`

**What happened**
- Dana: the jagged straight cliff and the thin dark lines at 0 Roughness (screenshots, 2026-10-26) are most likely Terrace. Dana: Terrace cannot be randomized like that, because it gets in the way of making a terrain, and it needs a more sophisticated use.

**Cause (from the code, not yet confirmed on screen)**
- `terrace()` is `floor(value * steps) / steps`: flat bands with a vertical jump between them. A gentle slope turns into a staircase whose risers are straight contour lines, which would read as the straight cliff (sawtooth at one tooth per texel) and as thin dark lines from afar.
- Randomize sets `terraceEnabled` on half the time.

**Decision needed** ❓ *(Dana's)*
- Stop Randomize from enabling Terrace, soften the steps, or both. 📚 Houdini's Terrace node blends terraces with the original terrain (Fade) and has a Smooth Edges option (sidefx.com/docs/houdini/heightfields/terracing.html); the exact method still needs reading before building.

---

### [B56] The land chunk can't zoom in past 10 km, so its edges always show · `wrong but workable`
**✅ Fixed 2026-10-26** (Dana confirmed) · **Found:** 2026-10-26 · **Where:** `scene/Gumball.tsx`, `scene/controls.ts`, `voxel/LandChunkCanvas.tsx`, `voxel/ChunkPatchRenderer.ts`

**What happened**
- Dana: however far she zooms in, the chunk's edges and walls stay in view (screenshot, zoom slider at its maximum).
- Retest of the second fix (2026-10-26): still there, and zooming past a certain point does nothing (screenshot, slider near its top, front wall in view).

**Cause of the failed retest (from the code, not yet confirmed on screen)**
- The zoom slider (`handleZoomInput`) moves the camera toward the orbit target without moving the target to the ground. Reset puts that target at (0, 0, 0), but the ground there is above 0 (`groundHeightAt` is never below 0), so the target is buried.
- Zooming toward a buried point drives the camera into the terrain, `keepAboveFlatGround` lifts it back out each frame, and it stalls where the line enters the chunk, in front of its wall.
- Confirmed by a console log (2026-10-26): after Reset the pivot sat at 0 with the ground at 0.72. The slider and Reset now move it to the ground (`pivotToGround`), but Dana's retest still stalls with the pivot on the ground, so a second cause remains, under investigation.
- Also seen in the log: a pivot set from an off-center cursor sits on the view line, up to 1.3 units above the ground, not on it.
- Second log (2026-10-26): zoom does keep going (the camera reached 145 m from the pivot, mid-chunk), so the stripes are not the chunk's outer walls. They are inner patch skirts, showing because the patches in front of the camera were not drawn.
- 📚 Cause: three.js culls each mesh by bounds computed from its CPU positions. Chunk patches are built flat and lifted in the shader, so up close the near patches looked off screen and were skipped. A known three.js pitfall (three.js forum, "Update geometries' boundingBox taking shader displacement into account").
- Fix (Dana confirmed): each patch's bounds now cover its real height range, the same box used to choose detail (`fitBounds` in `voxel/ChunkPatchRenderer.ts`, refit when the max height changes). The planet's patches are lifted the same way and may share this; to check after the chunk.

**Cause (from the code)**
- The chunk's zoom uses the plain percent rule (`levelToDistance` without a `surface`): 40 x 100 / 400 = 10 units, 10 km from the center of a 16 km chunk. The planet got a height-above-ground zoom in `[B51]`; the chunk never did. The orbit also always zooms toward the chunk's center.

**Fix**
- First try (measured from a pivot under the terrain, stopping above the highest peak) failed Dana's test: the zoom stopped high and the walls stayed in view.
- 📚 Now Cesium's convention (`minimumPickingTerrainHeight`, `enableCollisionDetection`): a CPU copy of the chunk's heights (`groundHeightAt`, `raycastGround` in `voxel/chunkGround.ts`); before a drag or wheel zoom the pivot moves to the ground under the cursor, and the camera stays `MIN_CAMERA_ALTITUDE` of the chunk's size above the ground under it (`keepAboveFlatGround`).
- Map-style navigation: `zoomToCursor` with `screenSpacePanning = false`, which keeps the orbit target on the ground plane (checked in three.js r185's OrbitControls source; with screen-space panning, zoom-to-cursor pulls the target off the ground). Panning now slides along the ground, as in `MapControls`.

### [B66] A regular stripe, ridge or knit pattern on the ground up close · `wrong but workable`
**✅ Fixed:** 2026-10-28, after three wrong fixes · **Found:** 2026-10-27 · **Where:** the land chunk's bake, `map/heightmap.ts` (`ensureChunkBase`), `shaders/heightmap/heightmap.frag.glsl` (`CHUNK_PATCH_PASS`)

**What happened**
- Dana, 2026-10-27: close to the ground on the land chunk (walk mode, low orbit), the terrain showed a very regular pattern: rows of stripes, square dimples, a fine knit, and later hard parallel ridges with stair-stepped edges.
- It changed look with every noise type and setting but never went away, and it was clearest on flat ground near the water and on snow.

![Before: walk mode on the land chunk, the ground covered in long, evenly spaced parallel stripes.](screenshots/2026-10-27-ground-stripes-before.png)
*Before, 2026-10-27: parallel stripes up close.*

**Cause**
- The chunk computed every height as a point on the whole planet, a sphere of radius 1 scaled to 6000 km. A 32-bit float there only tells points apart about every 0.3 to 0.6 m, so the ground was really computed on a grid of about 0.6 m while being drawn every 12 cm.
- Measured: at 12 cm spacing, 52 of 128 neighboring heights came out exactly identical, which noise can only do when the positions given to it are identical. Any sharp feature then became a staircase of 0.6 m steps, and the lighting turned the steps into stripes.

![Midway: the same kind of ground after the smoothing pass, the ridges still drawn as blurry diagonal staircases.](screenshots/2026-10-28-ground-staircase-ridges.png)
*Midway, 2026-10-28: the lines were gone, but the ridges were still a low-resolution staircase.*

**Fix (Dana's approach)**
- The land chunk gets its own height map: the whole chunk is baked once from the planet's noise, height only, 4096 by 4096 (about 4 m apart on a 16 km chunk, about 64 MB). At that spacing every point is distinct, so nothing rounds. It re-bakes only when the chunk, the layers, paint or the planet settings change.
- Every close-up patch resamples that map with a cubic B-spline instead of recomputing the noise, so ridges stay smooth at any zoom. The lookup is measured from the chunk's center, so it keeps full precision at any depth.
- Detail finer than the map comes from Roughness only, computed in the chunk's own small numbers, with each octave counted once (the share the map already holds is left out).
- 📚 Upsample the coarser level and add detail: geometry clipmaps (Losasso and Hoppe 2004) and Proland (Bruneton and Neyret 2008). B-spline weights: GPU Gems 2, ch. 20 (Sigg and Hadwiger). Keeping GPU numbers small around a nearby origin: the planet-rendering threads on gamedev.net and the Godot forum. All from search summaries, not read in full.
- Tradeoff: the noise layers' own shapes are only as fine as the map; finer texture is Roughness. ⚠️ A layer change re-bakes the whole 4096 map, which may pause for a moment.
- Follow-up (2026-10-28): the pattern still showed under the water, because the water and the shadows read a separate, older 1025 bake. Both now read the chunk's 4096 map (`getChunkBaseTexture`, height in R and G, about 134 MB), so all of the chunk's terrain comes from one smooth source.

![After: walk mode on the same chunk, smooth natural slopes down to the water, no stripes or ridges.](screenshots/2026-10-28-ground-smooth-after.png)
*After, 2026-10-28: smooth slopes, no pattern.*

**What was tried first and did not fix it**
1. Changes to the extra fine octaves (own seeds, a small warp, rotated lattices) and to their fade limits, each on a theory and none measured. Removed.
2. Measuring only the octaves finer than about 180 m from the chunk's center. Kept, the base map's own bake uses it, but the larger octaves still rounded.
3. Smooth Voronoi (Quilez) on those octaves, then a 1 m Gaussian blur over every patch. Both only softened the staircase. Removed.
- Ruled out by test along the way: shadows, Terrace, Jitter alone, patch borders, low-precision storage, the sample grid itself.
- The lesson is now a working rule (`.claude/CLAUDE.md`, "How to fix bugs"): check a proposed mechanism against how established tools work before inventing one, and build only on a measured cause.

### [B70] Atmosphere changes were never autosaved · `wrong but workable`
**✅ Fixed:** 2026-10-28 · **Found:** 2026-10-28 · **Where:** `projectSettings/saveProject.ts`
- Dana: a run of moon changes was lost on reload. The autosave fires 3 s after a change on its trigger list, and the list left out the atmosphere (sky, haze, clouds, wind, moons), Roughness and Auto detail, so they were only written when something else changed.
- Fixed: all three are on the list now.

### [B71] After clicking a setting, walk mode sometimes doesn't respond · `wrong but workable`
**🔴 Open, ⏸️ deferred (Dana, 2026-10-28)** · **Found:** 2026-10-28 · **Where:** `scene/walkMode.ts` (suspected)
- Dana: walking stops answering the keys after clicking a control in the panel. Not measured; the guess is that the clicked control keeps keyboard focus. Next: log where the walking keys land (a temporary log in `handleKeyDown`).

### [B73] Walk mode's eye sank into the ground after a sudden rise · `wrong but workable`
**✅ Fixed:** 2026-10-28 · **Found:** 2026-10-28 · **Where:** `scene/walkMode.ts`
- Dana: at high walk speed, walking uphill clipped into the hill.
- Cause, measured: the eye height eases toward the ground at a fixed rate, so any fast rise left it under the ground. The log showed 19.15 m below after a 20.8 m shore move, catching up over about 12 frames.
- Fixed: the eye never goes below the ground (or the sea) plus 0.5 m; the smoothing still eases it down. Not yet retested by Dana.

### [B84] Clarity recolors the land, not just the water · `wrong but workable`
**✅ Fixed:** 2026-11-01 · **Found:** 2026-11-01 · **Where:** `landRampFloor` in `planet/seaLevel.ts`
- Dana (screenshots at low and high Clarity): the mountains change color, read as a lighting change, while the water itself barely changes.
- Cause: the land color ramp started at the depth light reaches, which Clarity set, so moving Clarity re-stretched the whole land ramp.
- Fixed: the ramp uses a fixed depth share. Clarity became meters, 1 to 200 on a log slider, turned into a share by `clarityDepthShare`, so it means the same in both views.

### [B81] No visible sun glitter path on the chunk water · `minor`
**🔴 Open** · **Found:** 2026-10-31 · **Where:** `seaColor` in `shaders/water/oceanWaves.glsl`
- Dana: wants the sparkling path under the sun seen in photos; after a sun-sharp highlight up close (`SEA_SPARKLE_EXPONENT`) and the Cox and Munk glint far away, she sees no difference. Not measured yet: the Scene light follows the camera by default, so the sun may never sit in front of the view. Deferred to move on.

### [B82] The Cast shadow toggle seems to do nothing · `minor`
**🔴 Open** · **Found:** 2026-10-31 · **Where:** the Scene panel's Shadows controls
- Dana: hasn't seen it change anything. Not checked in the code yet.

### [B83] Shore foam covered wide flat shallows as a solid sheet · `wrong but workable`
**✅ Fixed:** 2026-11-01 · **Found:** 2026-10-31 · **Where:** `foamBreakup`, `chunkWater.frag.glsl`
- Dana (screenshots): first three hard stripes, then wide pale sheets on gentle shores.
- Cause: the foam zone was set by depth, so on a flat beach shallow water spans a wide area and all of it foamed; the breakup noise was wider than a surf band, so each band drew solid.
- Fixed: the foam's reach is measured from the shore (depth over the seabed's slope, capped at 6 m), and its pattern is a soft lace of warped Voronoi cell edges (`foamBreakup`).

### [B85] A duplicate shader constant blanked the planet · `blocks work`
**✅ Fixed:** 2026-11-01 · **Found:** 2026-11-01 · **Where:** `shaders/water/oceanWaves.glsl`, new `app/scripts/checkShaders.mjs`
- Dana: the planet's surface vanished after a foam edit.
- Cause, measured: a new constant reused a name already in the file (`FOAM_PATCH_SCALE`), a compile error in the file both the planet and the water include. The type check can't see inside shader text.
- Fixed at the root: `scripts/checkShaders.mjs` compiles every material with Khronos's glslangValidator, using three.js's own header, and runs after every shader edit.

### [B86] Rivers ignored the terrain's valleys · `wrong but workable`
**✅ Fixed:** 2026-11-01 · **Found:** 2026-11-01 · **Where:** `buildRiverTree`, `RIVER_GROWTH_RANDOMNESS`
- Dana: the river lines don't line up with the land.
- Cause, measured: growth randomness added up along each path, so drawn rivers sat barely lower than a random spot (rank 0.458 against 0.486). Each node's height was also read at its cell's center, not where it was drawn, so about 8% of sea ends landed on land.
- Fixed: randomness cut from 0.02 to 0.001, and heights read at the drawn position. Sea ends on land fell to 0%.

### [B87] Every basin flooded into a lake · `wrong but workable`
**✅ Fixed:** 2026-11-01 · **Found:** 2026-11-01 · **Where:** `balanceLakes`, `rivers/riverClimate.ts`
- Dana: far too many lakes, and too large.
- Cause: noise basins have no outlets, so filling each to its rim drowned them: 527 lakes, the largest about 1.25M km².
- Fixed: a lake settles where evaporation from its surface meets what flows in, and a basin with a small catchment sinks into the ground (`RIVER_MIN_LAKE_CATCHMENT`). See `[S54]`.

### [B88] A climate slider rebuilt the whole river tree · `slows work`
**✅ Fixed:** 2026-11-01 · **Found:** 2026-11-01 · **Where:** `rivers/riverControls.ts`, `applyClimate`
- Dana: a slider must only update the delta.
- Cause: each step regrew the tree (1 to 2.7 s) and the worker ran every queued step in order.
- Fixed: the worker keeps the tree and reruns only the climate's part, in reused arrays, and only the newest value is ever sent. About 120 ms a step before erosion joined it. A full delta, touching only the lakes that changed, isn't built.

### [B89] River valleys read as scratches on noise · `wrong but workable`
**✅ Fixed:** 2026-11-01 · **Found:** 2026-11-01 · **Where:** new `rivers/streamPower.ts`, `rivers/valleyMap.ts`
- Dana: the land doesn't look water eroded; it should resemble fjords, not blobs laid on noise.
- Cause: the noise was final and water came after. Narrow cuts changed only 3 to 13% of the map, and the land around them never drained to the rivers.
- Fixed: the land is now computed from the river tree by the stream power law. See `[S55]`.

### [B90] Roughness broke rivers into dashes · `wrong but workable`
**🟡 Fix built, Dana's check pending** · **Found:** 2026-11-01 · **Where:** `shaders/heightmap/heightmap.frag.glsl`
- Dana: rivers are in pieces.
- Cause, measured: the valley cut averaged 0.004 in height, and Roughness, added afterward, swings up to 0.06, so bumps lifted the bed above the water.
- Fixed: the channel is cut after Roughness. The same round softens banks, tapers tips, and fades inland water's color toward the sea at river mouths.

### [B91] Dark curved lines along ridgelines · `minor`
**🟡 Softened, not solved** · **Found:** 2026-11-01 · **Where:** `erodeTerrain`, `RIDGE_BLUR_PASSES`
- Dana: some areas don't make sense.
- Cause: the river tree stays fixed while the land changes, so neighboring basins can end at different heights along a ridge.
- Softened by a four-pass blur. The real fix is rerunning the tree on the eroded land for two or three passes, as Braun and Willett and Cordonnier do, at a cost of seconds per terrain rebuild.

### [B92] Shore foam still looks worse than it should · `minor`
**⏸️ Parked** · **Found:** 2026-11-01 · **Where:** `foamMask`, `shaders/water/chunkWater.frag.glsl`
- Dana: not perfect, moving on. Foam that trails receding waves needs a stored buffer that decays (Crest, War Thunder).

### [B93] River water looks like raised silver bands up close · `wrong but workable`
**🔴 Open, next up** · **Found:** 2026-11-01 · **Where:** the water branch of `shaders/terrain/planetPatch.frag.glsl`
- Dana: the river water shader needs adjusting. Up close at a low angle, rivers are pale, shiny and wave-covered, and seem to stand above the land.
- Not measured yet. Rivers share the ocean's waves, reflection and colors, which are scaled for a sea.
- Needed: river water that accounts for flow direction, so its surface moves downstream.

### [B94] Rivers drawn onto a terrain they didn't shape · `wrong but workable`
**🟡 Terrain fixed, rivers open (B109)** · **Found:** 2026-11-02 · **Where:** the river carve in `shaders/heightmap/heightmap.frag.glsl`, `rivers/`
- Dana: every round looked worse; floods, dry trenches, tubes, vanishing water, straight lines and ragged edges kept returning.
- Cause, measured: a debug view of shown ground minus river level put tributaries far below the ground and main rivers far above it. The noise was never shaped by water, and the rivers were a decal cut into it.
- Fix so far (2026-11-03): the land and lakes now come from the erosion (stream power, the erosion filter, lakes on the eroded ground), and the old network was removed. Rivers are redone separately (B109).

### [B95] Rivers ran along the grid's rows · `wrong but workable`
**✅ Fixed:** 2026-11-02 · **Found:** 2026-11-02 · **Where:** new `rivers/riverGraph.ts`
- Dana: rivers completely straight, side by side.
- Cause: each node's neighbors came from a row pattern with eight directions (Derzapf: "parallel rivers would emerge").
- Fixed: neighbors from a Delaunay triangulation of the nodes (Cordonnier et al. 2016, 4.1), built once when the worker starts. Measured: 23.6% of river steps on the old eight directions, against 22% for even spread.

### [B96] River levels were invented, not taken from the terrain · `wrong but workable`
**✅ Fixed:** 2026-11-02 · **Found:** 2026-11-02 · **Where:** `levelsFromTerrain` in `rivers/valleyMap.ts`
- Cause, measured: `erodeTerrain`'s stream power profile replaced the levels, stretched to the noise's tallest point, so tributaries sat above the ground and main rivers below it.
- Fixed: each level is the shown coarse height, noise mixed with eroded land by Erosion, lowered wherever it would climb (Peytavie 5.1; Plate-Local). Main rivers matched the ground in the debug view.

### [B97] Tiny islands inside river channels · `wrong but workable`
**🔴 Open** · **Found:** 2026-11-02 · **Where:** `riverEdgeDistance` in `shaders/heightmap/heightmap.frag.glsl`
- Cause, read in the code: a smooth minimum between consecutive pieces of one river pushes the distance below the channel at every node, so the cross-section rises back up there.
- Fix: remove that smoothing; widen junctions with a pool at each confluence instead.

### [B98] Rivers stop short of the shown coast · `wrong but workable`
**🔴 Open** · **Found:** 2026-11-02 · **Where:** mouths in `rivers/riverGrid.ts`, the carve in `heightmap.frag.glsl`
- Dana: land is left around a river near the ocean, as if the land goes around it.
- Cause: the network sees the coast at 9 km, and the shown coast comes from finer noise. Mouths now run 3 node spacings out and rivers only cut, which helped but didn't close every gap.
- Fix: carve each river through to where the shown ocean begins, measured in the shader.

### [B99] River mouths hooked sideways · `minor`
**🟡 Fix built, Dana's check pending** · **Found:** 2026-11-02 · **Where:** `curvePoint` in `rivers/riverGrid.ts`
- Cause: a mouth's last stretch headed to the deepest sea node beside it.
- Fixed: the last stretch heads straight out along the river, and widens as an estuary (Savenije's shape; its length and size are not yet sourced).

### [B100] Odd lakes: blobs, lakes at river mouths, most lakes closed · `wrong but workable`
**🟡 Lakes removed for now, Dana wants some back** · **Found:** 2026-11-02 · **Where:** `buildRiverTree` in `rivers/riverTree.ts`
- Measured: 178 of 260 lakes never spilled. Lakes at mouths came from small below-sea dips raised to sea level (`OCEAN_MIN_NODES`), which became flat pits.
- Now: every pit is filled with a slight slope (Priority-Flood + ε, Barnes et al. 2014, as Peytavie does), so there are 0 lakes.
- Next: Fill-Spill-Merge (Barnes, Callaghan and Wickert 2020) decides which dips hold water. Not read yet.

### [B101] Tributaries widened into wedges where they joined · `minor`
**🟡 Fix built, Dana's check pending** · **Found:** 2026-11-02 · **Where:** `buildRiverGrid` in `rivers/riverGrid.ts`
- Cause: each stretch ended at the width of the river or lake it flowed into.
- Fixed: a stretch ends at its own width and starts at the width of the stretch above it.

### [B102] Blunt river heads, and the taper rule · `minor`
**🔴 Open** · **Found:** 2026-11-02 · **Where:** `SOURCE_HEAD_SHARE` in `rivers/riverGrid.ts`
- Dana: a river tapers at its source and widens at its mouth, or widens at both ends when it joins two large bodies of water.
- Now: sources start at 60% of their width, so heads are blunt.

### [B103] Jagged, stair-stepped water edges · `minor`
**🟡 Fix built, Dana's check pending** · **Found:** 2026-11-02 · **Where:** the end of `heightmap.frag.glsl`
- Cause: off the water the bake stored −1000, so shores snapped to whole texels.
- Fixed: off the water, B is the ground just under itself, so shores fall between texels.

### [B104] Too many rivers, side by side · `minor`
**🟡 Partly fixed** · **Found:** 2026-11-02 · **Where:** `RIVER_MIN_AREA` in `rivers/riverGrid.ts`, growth in `buildRiverTree`
- Now: rivers drawn from 256 nodes of drainage area, and basins grown by Génevaux's priority rule (5). Measured: 146 drawn systems reach the sea, the largest basin 9,768 nodes.
- Next: the threshold, ζ and the branching odds become sliders, since the papers make them user settings.

### [B105] The type check checked nothing · `slows work`
**✅ Fixed:** 2026-11-02 · **Found:** 2026-11-02 · **Where:** the check command
- Cause: the root `tsconfig.json` only points to other configs, so `npx tsc --noEmit -p .` had no files.
- Fixed: check with `npx tsc --noEmit -p tsconfig.app.json`. It found three real errors from that day's wiring.

### [B106] The water map was applied upside down · `breaks things`
**✅ Fixed:** 2026-11-03 · **Found:** 2026-11-03 · **Where:** `rivers/drainage.worker.ts`, `setPlanetWaterMap` in `map/heightmap.ts`
- Dana: with erosion on, the land shifted from where it should be; lakes sat where there were no basins.
- Cause, measured (99% of land pulled to sea level, land being 10.5% of the planet): the readback's rows run north first, the bake's uv south first, so every point read its mirror's water.
- Fixed: the worker writes the map's rows south first.

### [B107] The erosion filter wiped out or crumpled the land · `breaks things`
**✅ Fixed:** 2026-11-03 · **Found:** 2026-11-03 · **Where:** `erodedSurface` in `shaders/heightmap/heightmap.frag.glsl`
- Dana: "insane, not like erosion"; later the land disappeared.
- Cause: the filter was fed the bumpy detailed terrain (Rune: "a chaotic mess"), with his lowering offset, and later with gully depths tied to a 109 km scale far deeper than the relief.
- Fixed: the filter reads the smooth coarse eroded ground (as Estqes and Bevy feed it a smooth base), with no lowering, in his demo's proportions; its Shape sliders keep to Bevy's ranges.

### [B108] Lakes in every dip, even with erosion off · `wrong but workable`
**✅ Fixed:** 2026-11-03 · **Found:** 2026-11-03 · **Where:** `rivers/drainage.worker.ts`
- Dana: too many lakes, with jagged edges, and water on load with erosion off.
- Cause: the pit fill filled every basin to its brim whatever the climate, and the lake mask was cut at 0.5 on 18 km cells.
- Fixed: Fill-Spill-Merge with the climate's budget on the eroded ground (lakes drain as erosion carves their rims), water drawn per point where the lake level stands above the ground, lakes and rivers following the Climate's liquid rather than Ocean. Measured: lakes fell from 21,416 to 5,845 cells at 450 mm of rain.

### [B109] Rivers zigzag, run straight and break apart · `wrong but workable`
**🔴 Open, drawing off** · **Found:** 2026-11-03 · **Where:** `extractRiverNodes` in `rivers/drainage.worker.ts`, `DRAW_RIVERS` in `heightmap.frag.glsl`
- Dana: rivers look very bad up close and from afar, and don't branch.
- Cause, from the code and the sources: a node at every 18 km cell on eight directions (B95's straight rivers again), where Peytavie's method is for 1 to 30 m cells and puts nodes only at confluences; drainage split many ways (Schott) but the network follows one steepest neighbor, so rivers stop; every channel at least a bake texel wide, with a level from the coarse ground.
- Next: research how to draw rivers that look good from afar, combining the earlier river system with the erosion (ROADMAP handover).

### [B113] Drawn squares left old patches on screen · `breaks things`
**✅ Fixed 2026-11-04** · **Where:** `planet/planetPatches.ts`, `voxel/chunkPatches.ts`, `voxel/ChunkPatchRenderer.ts`
- Dana: smooth sheets and rough ground cutting through each other, erosion missing on parts of the chunk.
- Cause, measured: the patch lookup assumed the cube face's fixed grid, and a drawn square doesn't sit on it. After a zoom, 130 patches were drawn for 22 needed, 114 of them leftovers the lookup couldn't find, covering 27.5% of the chunk twice. Leftovers also never re-baked.
- Fix: patches are looked up in their own square's frame (`LeafFrame`). Result: 0 leftovers, 0% overlap, on 507 km and 2,740 km squares.

### [B114] An unused chunk erosion run blocked the page · `breaks things`
**✅ Fixed 2026-11-04** · **Where:** `erosion/erosionControls.ts`
- Cause, measured: the run repeated after every change and blocked the page for 0.1 s at 100,000 years and 0.8 to 1.8 s at 500,000 to 1,000,000, though only the voxel style draws it.
- Fix: it runs only in voxel style. Result: no stalls on the same test.

### [B115] A slider change drew the chunk twice · `wrong but workable`
**✅ Fixed 2026-11-04** · **Where:** `map/heightmap.ts`, `voxel/ChunkPatchRenderer.ts`, `voxel/LandChunkCanvas.tsx`
- Cause, measured: patches baked on the preview map, then again on the full map, and water and shadows could read the full map while its bands were still baking.
- Fix: a changed patch keeps its old image until the full map is ready, and water and shadows read only the finished map. Result: 52 bakes instead of 104; the mixed look went from about 840 ms to 160 ms. Selection speed didn't change (about 720 ms).

### [B116] Water flickered into blocks when zooming or panning · `breaks things`
**✅ Fixed 2026-11-04** · **Where:** `scene/controls.ts` (`keepAboveFlatGround`)
- Cause, confirmed by test: the near plane stayed at 0.1, leaving depth precision of 3 to 11 km at normal views, too coarse to separate shallow water from the ground. At one camera, raising only the near plane turned a jagged shore clean.
- Fix: the near plane follows the distance to the chunk's bounds and a share of the height above ground (`NEAR_SHARE_OF_ALTITUDE`, tunable). Precision is under 1 m at the tested distances. Very low views over water aren't checked.

### [B117] Distant patches were over-split · `wrong but workable`
**✅ Fixed 2026-11-04** · **Where:** `voxel/chunkPatches.ts`
- Cause, measured: distance was measured to the chunk's whole height range, overstating patch size by a median of 14 times up close.
- Fix: distance to each patch's own ground range. Result on a repeated zoom: 46 patches instead of 67, 92 bakes instead of 120, 40 MB instead of 51, same coarsest mesh cell.

### [B118] Selection mode problems · `wrong but workable`
**✅ Fixed 2026-11-04** · **Where:** `voxel/areaSelect.ts`, `scene/areaOutline.ts`, `planet/patch.ts`
- Selection stayed on after a drag; no way to cancel; a new square could open with the camera inside it; the outline showed on load; squares near a face edge jumped away from the cursor; on very small squares 216 of 2,200 patch edges had wrong stitch flags, because the neighbor probe was larger than the patch.
- Fixed in turn. Esc during an active drag is unverified by test.

### [B119] Saves lost the erosion settings · `breaks things`
**✅ Fixed 2026-11-04** · **Where:** `projectSettings/saveProject.ts`, `erosion/erosionControls.ts`
- Duration, Strength and the chosen square were stored only with a run's result, so autosave erased them while Erosion was off. The four gully sliders were never saved.
- Fix: saved from the panel's settings, with the gully sliders and Size (km) restored on load.

### [B120] Erosion appeared in two steps, and lakes showed with it off · `wrong but workable`
**✅ Fixed 2026-11-04** · **Where:** `rivers/drainageControls.ts`
- The gully filter landed on uncarved land, then the carved map replaced it about a second later. Lakes were calculated and drawn with Erosion off.
- Fix: the filter is held and applied with the carved map, one change at about 1.6 s. Lake levels are cleared while there is no carving.

### [B121] Steep walls and folds from the erosion filter · `wrong but workable`
**🔴 Open** · **Found:** 2026-11-04 · **Where:** `erodedSurface` in `heightmap.frag.glsl`
- Measured: slopes settle as detail rises, so these are walls, not breaks: 85 degrees at Gully Size 1, 88 at 2.15, in direct proportion. Gully Depth 0 removes them (about 50 degrees); noise alone reaches 75. Gully Size is capped at 1.5 for now.
- Dana: a fold that should be a ridge sinks instead. Tested 2026-11-04: with the fade target forced to neutral, a gash changed shape but the main fold didn't, so the fade target doesn't explain it. Cause unknown, and the fold tested may not be the one she meant; ask for a screenshot of her spot. Deferred by Dana.

### [B122] A visible line where fine grain starts · `wrong but workable`
**🔴 Open** · **Found:** 2026-11-04 · **Where:** `planetDetail`, `heightfieldNormal` in `chunk.frag.glsl`
- Dana: a line where granular texture begins, and Roughness seems slow to load.
- Measured: tinting patches by meters per sample shows the grain stops exactly on a patch edge where that spacing doubles. Texture size alone doesn't show it, since same-size patches at different depths have different spacing. Ruled out: `erosionMix`, one value across the planet. The slow loading fits grain arriving as patches re-bake; not timed.
- Agreed fix: draw the grain per pixel in `chunk.frag.glsl`, faded by its size on screen (Quilez's band-limiting), so no bake boundary can show. Measure the frame cost first.

### [B123] Hairlines between land and water walls · `minor`
**✅ Fixed 2026-11-04** · **Found:** 2026-11-04 · **Where:** `voxel/chunkWater.ts`
- Dana: white dashed lines on the chunk's side. Cause, measured: the water wall stood slightly outside the land wall, so from an angle their cut-off points missed each other on one side of a water column. With the offset removed, the lines went, from the view tested.
- The fix: the water wall is in the land wall's plane. The stripes where the edge's ground is under the sea are true to the data, and Dana chose to leave them.

### [B125] A drawn square didn't land under the cursor · `wrong but workable`
**✅ Fixed 2026-11-04** · **Where:** `pickPointAt` in `scene/SceneCanvas.tsx`
- Dana: the square doesn't show where the mouse presses. The press picked on the bare sphere while the outline is drawn on a higher one, the radius plus the highest terrain, so they separated away from straight below the camera. From the code; the earlier gap numbers were invalid.
- The fix: the press picks on the outline's own sphere. Dana's check: "its fine i think".

### [B126] Walk mode went under lakes · `wrong but workable`
**✅ Fixed 2026-11-04** · **Where:** `scene/walkMode.ts`, `voxel/LandChunkCanvas.tsx`
- Dana: walk mode took her underwater again. The water guard knew only the sea's height, never the lake under the walker.
- The fix: the guard asks for the water height at each point, the sea or a lake. Measured: dropped on a lake, the walker moved 78 units to the shore; walking at a lake for 5 s, 0 of 100 frames were on water.

### [B127] The chunk missed the planet's large lakes · `wrong but workable`
**✅ Fixed 2026-11-04** · **Where:** `floodPlanetLakes` in `rivers/chunkLakes.worker.ts`
- Dana: lakes on the planet were missing from the chunk. Measured: a lake covering 79% of the square drew on 1.8%. Its rim lies outside the square, so the chunk's own solve, with the cut sides as drains, emptied it.
- The fix: the planet's lakes flood over the chunk's own ground at their level, and the chunk's small dips are added. The same square now shows lake on 79%.

### [B128] No haze at walking height · `wrong but workable`
**✅ Fixed 2026-11-04** · **Where:** `applyHaze` in `shaders/atmosphere/haze.glsl`
- Dana: barely any haze, none at the horizon even at full strength. From the code: the haze thinned over a fixed 1.2 units, and the ground sits hundreds of units up, so at a measured eye height of 299 it was multiplied by about e^-249.
- The fix: heights from the sea's height, thinning over a share of the terrain's height. Seen in walk mode; not measured.

### [B129] Stripes and getting stuck in walk mode · `wrong but workable`
**✅ Fixed 2026-11-04** · **Where:** `update` in `scene/walkMode.ts`
- Dana: stripes and feeling stuck in the ground when walking fast over bumps with click-and-hold. Measured from her own walk: the eye's height smoothing lagged uphill and sank to its 0.5 m floor, which only checked the point under the eye, so the ground just ahead stood up to 0.65 m above the eye and the camera sat inside the slope.
- Ruled out first: holes between patches (coverage 100% every frame), coarse temporary bakes, keyboard tilting.
- The fix: the eye rises with the ground at once and eases only going down, standing above the highest ground within 1 m (`GROUND_PROBE_METERS`). Measured: 1.85 to 3.9 m above the ground, 0 frames inside a slope.

### [B130] Water hid the sky when dragging the chunk view down · `wrong but workable`
**✅ Fixed 2026-11-04** · **Where:** `waterHeightAt` and `keepAboveFlatGround` in `voxel/LandChunkCanvas.tsx`
- Dana: dragging down made a light blue slab take out the sky. Measured: the orbit camera sat 16 units under a lake's surface; hiding the water sheet brought the sky back. The orbit view kept the camera above the ground only.
- The fix: the orbit camera stays above the ground or the water there, whichever is higher. Measured: placed under the lake, it was pushed to just above it.

### [B131] Land wall broke off at the shore · `wrong but workable`
**✅ Fixed 2026-11-04** · **Where:** `chunk.frag.glsl`, `chunkWaterWall.frag.glsl`, `voxel/chunkWater.ts`
- Dana: a mismatch in the land wall's shape at the shore. A whole column was drawn as water from the base up wherever the edge lay under water, so the land wall stopped dead at the shoreline instead of continuing as the seabed.
- The fix: the true cross-section (`[S77]`). The land wall always runs from the base to the ground; water fills only from the ground to its surface, drawn just behind the land wall where they overlap.

### [B132] Planet lakes spread over the sea floor · `wrong but workable`
**✅ Fixed 2026-11-04** · **Where:** `floodPlanetLakes` in `rivers/chunkLakes.worker.ts`
- From the code: the fill spread a lake to any lower neighbor, and nothing stopped it at the sea. The fix: the sea stops it, as it stops the chunk's own lakes. Measured after: 0 lake cells over the sea floor. The "13%" quoted before the fix was measured against the sea including the tide, so it isn't valid evidence.

### [B133] Side walls and top disagree on where the coast meets the edge · `minor`
**✅ Fixed 2026-11-05** · **Where:** the walls against the drawn land
- The base map and the drawn land agree within 0.03 units on all four sides (measured), so the two-maps theory was wrong. The mismatch came from the coarse patches near the edge and from planet lakes standing without a rim (`[B134]`, `[B142]`).

### [B134] Water walls rise too high · `wrong but workable`
**✅ Fixed 2026-11-05** · **Where:** `floodPlanetLakes` and `spillHeights` in `rivers/chunkLakes.worker.ts`, the water shaders
- A planet lake's level was flooded over the chunk's finer ground with no rim check, so it stood as a cliff of water beside lower ground: 480 edges, 45 m tall, on one square. Each cell's water is now capped at its spill height (Priority-Flood from the sea, Barnes et al. 2014): 0 cliffs.
- Also: lakes no longer take the tide (`LAKE_TIDE_BOOST` 0, it moved a big lake 30 m); the sea shows only where its spill height lets it reach.

### [B135] Walk mode ran at 40 fps · `wrong but workable`
**✅ Fixed 2026-11-04** · **Where:** `sampleHeight` in `voxel/ChunkPatchRenderer.ts`
- Five synchronous GPU reads a frame for the eye's height cost 21.7 of 24.6 ms. Each patch's heights are now copied back once without stalling and read on the CPU: 16.7 ms, 0 stalls.

### [B136] Black hexagon in walk mode's sky · `wrong but workable`
**✅ Fixed 2026-11-04** · **Where:** `shaders/atmosphere/skyDome.vert.glsl`
- The dome at 90% of the far plane, with walk mode's tiny near plane, rounded past the far plane and lost whole facets. The sky is drawn at the far plane (`xyww`, LearnOpenGL "Cubemaps"): 95 of 95 black frames to 0.

### [B137] Cut walls streaked through far hills · `wrong but workable`
**✅ Fixed 2026-11-04** · **Where:** `chunk.frag.glsl`
- From inside the chunk a cut side's wall stands behind the ground and z-fought through it at distance. Walls now draw only when the camera is outside their side: 153 marked pixels to the 21 of the surface's own grain.

### [B138] Walking under a lake's edge · `wrong but workable`
**✅ Fixed 2026-11-04** · **Where:** `drawnLevelAt` in `voxel/chunkLakes.ts`
- The water sheet reaches a cell past each lake; walk mode read only the cell under the eye, so 43 cells drew water it didn't know about, up to 127 m deep. It now reads the sheet's own reach: 0 cells.

### [B139] The chunk's coarse ground copy was kilometers off · `blocks work`
**✅ Fixed 2026-11-05** · **Where:** `ChunkLakes.ground`, `currentGround` in `voxel/LandChunkCanvas.tsx`
- The 257-sample grid differed from the drawn ground by 7.75 km typically, up to 61 km, so patch detail near the walker stayed coarse (4 km pieces), the orbit camera sank into hills and map jumps landed in lakes. Detail selection, the cameras, picking and the shore search now use the preview map (64 m typical). The grid still sets the height scale.

### [B140] The orbit camera sliced the chunk open beside its edge · `wrong but workable`
**✅ Fixed 2026-11-05** · **Where:** `keepAboveFlatGround` in `scene/controls.ts`
- Outside the square the height above ground counted from zero, so the near plane reached 5.5 km with the edge 4.6 km away. Beside the chunk only its bounds now set the near plane.

### [B141] Map jumps put the eye inside new ground · `wrong but workable`
**✅ Fixed 2026-11-05** · **Where:** `settleEye`, `teleport` and `placeEye` in `scene/walkMode.ts`
- The eye was set before the frame's patches swapped in, so a finer patch could leave it 80 m inside. It is placed again after the swap, eases both ways with a 0.5 m floor, and a jump glides there (the fly-in's ease, arcing as Cesium's flyTo does). 0 frames below ground in 6 jumps.

### [B142] Cracks between patches of different detail · `wrong but workable`
**✅ Fixed 2026-11-05** · **Where:** the chunk pass in `heightmap.frag.glsl`, `chunk.vert.glsl`, `morphRange` in `voxel/chunkPatches.ts`
- Neighbors one level apart computed different heights at the same spot (up to 3.5 m), because each faded detail by its own sample count; skirts showed through as stripes. Detail now fades by mesh spacing, and each patch blends into its coarser level over the last 30% of its range (geometry clipmaps' transition regions, timed as CDLOD's morph). Seam gap: 0.01 m at most.

### [B143] The crack fix flattened the eroded land · `wrong but workable`
**✅ Fixed 2026-11-05** · **Where:** `planetDetail` in `heightmap.frag.glsl`
- With detail fading by mesh spacing, patches coarser than the base map gave octaves a negative weight and subtracted the base map's own shape (up to 1.6 km). Weights no longer go below zero.
- ⚠️ Detail finer than one mesh cell is gone, so close ground is coarser than before. Restoring it for shading per patch showed borders between patches (reverted); per-pixel band-limited grain (Quilez) is the planned way.

### [B144] 74 km jumps at fixed points while walking · `minor`
**🔴 Open** · **Found:** 2026-11-05
- Two of thousands of probe readings jumped by up to 74 km in one test; a 300-frame rerun showed none. Not reproduced, cause unknown.

### [B124] The page freezes and ignores a hard refresh · `blocks work`
**🟡 Tabled 2026-11-04** · **Found:** 2026-11-03
- Reported at least three times, not reproduced. Dana hasn't seen it since today's fixes and tabled it. The diagnostic trail was removed; it's in git history if needed.

### [B110] The chunk's water has very sharp corners · `wrong but workable`
**🟡 Built, not confirmed** · **Found:** 2026-11-03 · **Where:** the chunk's water (`voxel/chunkWater.ts`, `shaders/water/chunkWater.frag.glsl`), not yet measured
- Dana: on the chunk the water shows straight light bands meeting at sharp corners, and a hard, straight edge where it meets the land.
- The surf now reads the seabed with central differences instead of a one-sided slope (2026-11-04). The cause is inferred and the result is unconfirmed by eye.

### [B111] The chunk looks flat and low resolution · `wrong but workable`
**✅ Fixed 2026-11-03** · **Found:** 2026-11-03 · **Where:** the chunk's height, not yet measured
- Dana: the chunk is very low res and much flatter than before the erosion round; smooth blobs, little detail.
- Fixed by actual heights with a proportion cap and a selectable real-size area (`[S72]`).

### [B112] The erosion's gullies pinch into stars at points · `wrong but workable`
**🔴 Open, cause not found** · **Found:** 2026-11-03 · **Where:** `erodedSurface` in `heightmap.frag.glsl`, the carving from `rivers/planetDrainage.ts`
- Dana: gullies converge into star points, at peaks and in dips, at every Gully Size (smaller at 0.25).
- Measured: with Gully Depth 0 a faint star stays in the carved ground; with Strength 0 there is none; with gullies on it turns sharp. So the carving makes it and the filter sharpens it.
- Ruled out, by measurement: the filter's slope scaling (median 0.47 in Rune's units, his range); the pit fill's flats (carving 20 times shallower inside filled dips); the grid's 8 directions (24% of carving on them against 22% even).
- Tried and reverted: a fade target from local relief (a ring of 8 points), no visible change, since most level points are saddles; the filter's slope from the ground before carving, the big stars went but Dana found the result worse.

### [B67] From walk mode the water is barely visible · `minor`
**🟡 Explained, not fixed** · **Found:** 2026-10-27 · **Where:** `shaders/water/chunkWater.frag.glsl`
- Dana: standing on the shore, the water reads as muddy ground. It is there, but its opacity depends on depth only, so the shallows are nearly see-through, and at eye height everything is seen at a grazing angle where real water reflects more (Fresnel). Fix not planned.

### [B68] The shoreline is far too straight up close · `wrong but workable`
**🔴 Open** · **Found:** 2026-10-27 · **Where:** `shoreFade` in `shaders/heightmap/heightmap.frag.glsl`
- Cause from the code: Roughness fades to nothing near sea level (so the coastline never moves, a 2026-10 decision), leaving a smooth slope that meets the water in a near-straight line. Fix not chosen; needs a sourced method for coastline detail that doesn't make new islands or ponds.

### [B69] A hard color line where the land meets the water · `wrong but workable`
**✅ Fixed** · **Found:** 2026-10-27 · **Where:** `landRampFloor` in `planet/seaLevel.ts`
- Dana (screenshot): the land's color ramp stopped at the waterline, so the shore showed a sharp color edge.
- Fixed by the land ramp floor, which starts the ramp at the depth light reaches, so land colors continue through the shallows. Checked in the code 2026-10-31; Dana saw no line in testing.

### [B55] Lighting seams and a straight cliff on the land chunk · `wrong but workable`
**🔴 Open, cliff seen again 2026-10-27** · **Opened:** 2026-10-26 · **Found:** 2026-10-26 · **Where:** `shaders/chunk.frag.glsl`, `voxel/ChunkPatchRenderer.ts`

**What happened**
- Dana: after the chunk moved onto patches (`[B53]`), straight lighting lines show where patches meet; the surface itself lines up (screenshot, 2026-10-26).
- Retest (2026-10-26): a thin, dark, dead-straight line still shows up close, under some noise settings only (screenshot: Voronoi, Manhattan distance, Jitter 0.12, Frequency 1.30). Dana: too precise to be the noise. Not yet known whether it is a lighting seam or a height step between patches.

**Cause (from the code)**
- Each patch computes its slope from its own texture only, so at an edge the slope reads one-sided, and neighbors measure it over different distances.
- The planet's patches use the same slope code, so they likely share this.
- Retest cause, first guess (2026-10-26, WRONG): the remaining seams were height steps from each bake fading octaves by its own sample spacing. The depth-based fade built for it did not help and was removed.
- Evidence (2026-10-26): with each patch tinted its own color, the jagged wall runs straight across a patch boundary and is not on any boundary (screenshot). So it is in the height data, not the patches. It is a long, straight, diagonal cliff with a sawtooth top (one tooth per texel). Seen only under some noise settings (Voronoi, Manhattan, Jitter 0.12). Dana (2026-10-26, later): the wall disappears when Layer 277 is hidden and looks fine on a new planet, so she treats it as that layer's settings, not a code bug (the cliff part is closed; the patch-edge lighting seams above still wait on a test). The cause is not yet found: `voronoiNoise3D`'s nearest-point distance is continuous, so a cliff has to come from another step (a layer's transform, fractal type or mask, or modifiers).

- The regular stripe and dimple pattern on the ground (2026-10-27) is its own entry, `[B66]`.
- 💡 Hypothesis (2026-10-27), to check after the `[B63]` fix: camera collision read the mirrored coarse copy, so close to the ground the camera could sink inside a real hill and show its inside face as a wall.
- 🔴 Reopened 2026-10-27 (Dana, screenshot): close to the ground on the chunk, a tall vertical wall still cuts across the terrain, its face streaked in vertical stripes (the texture stretched down a near-vertical drop). So the cliff part is not closed by hiding one layer. Cause still unknown; next step is data, not a guess: tint the bake by layer or log the height on both sides of the wall to find which step makes the jump.

**Fix**
- 📚 Known fix: bake each tile with a border of extra texels so edge slopes read real neighbor ground (Unity's terrain normals, see `REFERENCES.md` once added).
- Built for the chunk and the planet: every patch bakes 4 texels past each edge (`PATCH_BORDER_TEXELS`), the shaders read the inner area (which also fixes a half-texel offset), and the slope is the central difference of adjacent texels at each patch's own spacing (`texelStepUv`). An unsourced screen-pixel step was tried first and removed (no source found). The planet's lighting gets sharper, since its old step was 2% of the radius; Dana: lighting is not an issue.

### [B54] The smooth land chunk never shows an erosion run · `wrong but workable`
**🔴 Open:** 2026-10-26 · **Found:** 2026-10-26 · **Where:** `voxel/landChunk.ts`

**What happened**
- Found while reading the code for `[B53]`: the smooth branch of `useLandChunk` ignores `erodedElevation`, so only the voxel style shows a run. True before the patch change too.

**Fix**
- Not planned yet. An erosion run lives on one fixed grid, so the patches need a way to show it. Next after `[B55]`.
- Seen again by Dana, 2026-10-27 ("erosion not working for the chunk"): this bug, not a new break.

### [B53] The land chunk stays faceted when zoomed in, whatever the Resolution · `wrong but workable`
**🔴 Open:** 2026-10-26 · **Found:** 2026-10-26 · **Where:** `voxel/landChunk.ts`

**What happened**
- Dana: the chunk reacts to Resolution, but up close it is still not sharp. Large flat triangles show on the slopes (screenshot, 16 km chunk at Resolution 1496).

**Cause (from the code)**
- The smooth chunk's mesh is capped at 128 vertices across (`SMOOTH_MESH_VERTEX_CEILING`), whatever the Resolution. Heights move the mesh only at its vertices, so a 16 km chunk can't show a shape smaller than about 125 m. A higher Resolution only sharpens the color and lighting texture.
- The texture's cap (`MAX_PATCH_TEXTURE_RESOLUTION`) is 2048, the same as the slider's maximum, so the slider is honest.
- The chunk is one fixed mesh with no detail by zoom, unlike the planet.

**Fix**
- 🟡 Built 2026-10-26, untested: the chunk splits into patches by screen-space error, like the planet (`voxel/ChunkPatchRenderer.ts`). Lighting seams at patch edges remain, see `[B55]`.

### [B52] Changing a layer's mask changes nothing on screen · `wrong but workable`
**🟡 Fixed 2026-10-26, untested** · **Found:** 2026-10-26 · **Where:** `map/heightmap.ts`, `shaders/heightmap.frag.glsl`

**What happened**
- Dana: adjusting Layer 01's mask (Voronoi pattern, Coverage, Softness, Invert) doesn't change the planet (screenshot).

**Cause**
- Not confirmed yet. One real mismatch found: the shader always draws a Voronoi mask at Jitter 1, but the pass that measures the mask for Coverage uses a default layer, whose Jitter is now 0.7. So Coverage is measured on a different pattern than the one drawn. That skews Coverage, but probably doesn't explain no change at all.
- Dana's check (2026-10-26): hiding Layer 01 also changes nothing, so the layer itself has no visible effect, not just its mask. Fine detail at 0 removes the speckle but not this.
- Confirmed: after Dana randomized Layer 01, the layer visibly changes the planet. Its old settings had almost no effect, so its mask had nothing to show. Not a code bug. Dana confirmed the mask controls work on a layer that has an effect.
- Fixed: the Coverage measurement's probe layer now uses Jitter 1 and Euclidean distance, the settings the shader draws masks with (`maskSortedValues`).

### [B48] Mask controls: wrong layer, empty source list, and a duplicate section · `wrong but workable`
**🟡 Redesign built 2026-10-21, untested** · **Found:** 2026-10-21 · **Where:** `ui/MaskControls.tsx`, `ui/NoisePanel.tsx`, `map/heightmap.ts`

**What happens**
- The mask layer references got mixed up: a row's popup edits the clicked layer, while the Mask section edits the selected layer, so the two can show different layers.
- The mask source dropdown showed only None, even with other layers present (Dana, screenshot).
- Dana doubts the Mask section in the noise menu is needed, since masks are per layer.
- Causes: the popup and the section edit different layers, and the source guard lists only layers with a noise type, so the dropdown can hold only None.
- 🧭 **Redesign approved by Dana and built 2026-10-21, untested:** the mask has its own pattern (noise type, seed, frequency), plus Coverage, Softness, Invert and Shuffle, with no layer picker. The noise-menu Mask section is gone, since the row icon covers it. A multi-layer selection edits all selected layers with the same values, and old masks migrate. That removes the empty dropdown, the mixed-up layer and the source guard. See `[S31]`.
- Coverage is measured as a percentile of the pattern on a 64 by 64 grid per cube face, cached by pattern. A migrated mask takes its old source's type, seed and frequency but not its modifiers, so the look can shift.
- ⚠️ The mask pattern has no octave fade, so a high mask frequency may shimmer at a distance. The shader, the popup and multi-layer editing have never run on screen.
- A Warning message style (a design-system token from the warning status color) is needed only if a warning message is ever shown.
- Supersedes `[B41]`'s open part.

### [B47] Changing Resolution rebuilds the whole planet from scratch · `wrong but workable`
**🟡 Built 2026-10-21, untested** · **Found:** 2026-10-21 · **Where:** `planet/PlanetPatchRenderer.ts`, `planet/patchLifecycle.ts`

**What happens**
- The Resolution change path flushed every patch, so the whole planet rebuilt (Dana: "not efficient"). Detail should be added only where needed. Extends `[B44]`.

**Built, untested**
- Detail now follows screen-space error (`[S32]`), so the slider is a detail bias. Raising it only adds patches where pixels need them, and none are disposed. A radius change still flushes everything.
- Harness numbers (Node, mock baker): bias 1 to 2 gave 72 to 236 patches with 164 new bakes, 0 existing patches disposed and no holes. Going back to 1 baked nothing.
- Earlier today: a grid-size change rebuilds meshes only, with no re-bake, and drawn patches go first.
- Verified in a Node harness with a mock baker: refining 256 to 1024 gave no holes, no overlaps and kept 66 of 66 patches, coarsening back baked nothing, and a grid-only slider step baked nothing.
- ⚠️ Risks: neighbors at different grids can crack briefly mid-change, and neighbors at different depths now differ by the finest octave at shared edges. Skirts are the only cover for both, and neither has been seen on screen. At Resolution 2048 the memory is bounded only by the triangle budget.

### [B46] Noise Frequency cap of 20 limits zoom detail · `wrong but workable`
**🟡 Built 2026-10-21, untested** · **Found:** 2026-10-21 · **Where:** `ui/NoisePanel.tsx`, `map/noiseLayers.ts`, `map/noiseRanges.ts`, `shaders/`

**What happens**
- A layer's Frequency stopped at 20, which capped how fine the terrain could get when zoomed in. Dana asked to raise it, or to make detail depend on the patch.

**Built, untested**
- Ranges widened in one shared table (`[S35]`): Frequency 0.1 to 500 on a log scale, Octaves up to 12, and the rest. Randomize reads the table.
- Dana confirmed 2026-10-21 that the browser console shows no errors, so the shaders compile.
- The noise engine (`[S36]`): octaves fade by sample spacing, so deeper patches show finer detail without the large shape moving. Hoskins' float-only hash replaces the sin-based one. New controls: Offset, Stretch, Voronoi Jitter and Distance, warp scale and octaves, ridged Offset and Gain.
- ⚠️ Risks: a layer using all 12 octaves costs up to 50% more per sample, and warp octaves up to 8 are costly. The Hoskins constants are unverified, and the fade constants are tunable guesses. Frequency 500 can shimmer until the fade reaches Ridged, Terrace, warp and Voronoi.

**Voronoi Jitter: works, no bug**
- Dana confirmed that Jitter 0 changes the cells. At 0, each cell's seed point sits at the center of its cell, so the cells form an even, regular grid. As Jitter rises, the points scatter.
- Between 0.5 and 1.0 the change is subtle, because points stay inside their own cells and the default is already the maximum. ✅ Default lowered to 0.7 (2026-10-25), so the slider has room both ways.

**Next**
- **Built, untested (2026-10-21):** a Fractal type selector inside the Octaves modifier (fBm, Multifractal, Hybrid, Hetero terrain, Ridged multifractal, with their own Offset and Gain, from Blender v3.6.0's shader; renormalizing the unbounded output is inferred and tunable), and octaves by depth (a patch's octave series continues past the layer's setting, up to 24, as far as its spacing can resolve; off for the noise canvas and warp).
- ⚠️ The per-frame build budget does not count octaves, so close-up bakes may hitch. Precision holds to depth 10 at 257 samples by calculation only.
- **Still to build:** the second pass fades Ridged, Terrace, domain warp and Voronoi. Dana approved it with only a tiny, grid-spacing softening.

### [B45] Resolution seems fake past about 1024 · `wrong but workable`
**🟡 Built 2026-10-21, untested** · **Found:** 2026-10-21 · **Where:** the planet's patch bake and detail limits

**What happens**
- Past about 1024 nothing gets sharper, even when zooming in. Terrain at 1056 shows stair steps (Dana, screenshot). Changing mask Softness seems to bring some details back.

**Cause**
- Likely cause: the noise has nothing finer to show past its frequency and octave caps, so extra samples only trace the same shape.
- Earlier research covered patch selection, stitching and refinement, but not how procedural noise gains detail per level. The sourced answer is built under `[B46]` and `[S36]`.
- A second likely cause was found while building: the seed shifted the noise coordinates by up to about 60,000, which left a resolution coarser than a deep patch's spacing. That may be part of the stair-stepping. The seed is now a whole-cell shift.

**Built, untested**
- Every patch bake passes its own sample spacing, so the octave fade takes effect, and the noise now has finer octaves to show (up to 12).
- The close-up blockiness was texel density: a close patch kept 65 samples over a large screen area. Bake size now follows the patch's on-screen width (`TARGET_BAKE_TEXEL_PIXELS` 4, 129 or 257 samples), within the texel budget. These values are tunable guesses.
- **Filtering ruled out:** the patch bake targets already request `LinearFilter` with `FloatType`, Three.js requests `OES_texture_float_linear`, and Dana's browser reports the extension available. Filtering is not the cause of the stair steps.
- ⚠️ Risks: the cost of a 12-octave bake per patch is unmeasured, and seam content can still differ between depths.
- **Dana, 2026-10-21 16:17, after testing the screen-size pipeline:** detail sharpens as she zooms and the planet no longer rebuilds from scratch, but it is "not enough". The more she zooms, the more resolution each patch can have, since only a few patches are loaded.
- **Built, untested, as the answer:** the Resolution slider is now the maximum screen error in pixels (lower is sharper, reversed log track, default 8 px; saves migrate to `detailVersion` 4). Close-up patches bake up to 1025 samples (built small first, upgraded one per frame) within a shared texel budget (`PATCH_BAKE_TEXEL_BUDGET` 8M), mesh grids scale 64, 128 or 256 cells when few patches are visible, and the depth cap is 11, limited by float precision (going deeper needs per-tile local origins). All values are tunable guesses.

### [B44] The planet discards and rebuilds patches on every view change · `wrong but workable`
**🟡 Fix built 2026-10-21, untested** · **Found:** 2026-10-21 · **Where:** `planet/PlanetPatchRenderer.ts`, `planet/planetPatches.ts`, `planet/patchLifecycle.ts`

**What happens**
- Rotating or moving the camera makes the planet visibly rebuild, with a distinct look (Dana). It is not intended. Detail should be added only where needed, not erased and rebuilt.

**Cause**
- A structural bug: a patch's lifetime is tied to whether it is visible, not whether it is needed. Hidden patches are disposed at once, and re-baked, with a shader compile, when they return.
- A replaced parent is deleted in the same pass that its children are only queued, so holes show until they build.
- Splitting has one distance threshold with no hysteresis, so a camera near the boundary flips patches back and forth. The triangle budget can also flip the whole layout.

**Fix, built and untested**
- Changing Resolution used to rebuild the whole planet. That is now built separately, see `[B47]`.
- 🧭 A new `PatchLifecycle` (`planet/patchLifecycle.ts`) tracks each patch as active, retiring or cached. A patch that leaves view is hidden and kept, evicted least recently used first against `PATCH_CACHE_MAX_VERTICES` (2.5 million). A bake version evicts stale hidden patches, so none returns with old terrain.
- A replaced patch stays drawn (retiring) until all its replacements are built, then they swap in together. Merging works the same way.
- Merging back uses `MERGE_DISTANCE_FACTOR` (2.6), farther than the split factor (2.2). Budget pressure changes by at most one step per update (`selectPatchesIncremental`). Hidden patches are not raycast. A radius or grid change flushes everything.
- Verified by simulation: no holes in 1,067 frames, and a camera hovering at a boundary changed 8 patches instead of 198.
- ⚠️ Risks: neighbors can differ by up to 3 depth levels while patches retire (269 of 141,326 pairs, skirts should hide it, unseen). The cache holds about 125 MB, so at Resolution 2048 rotating still rebuilds. Hysteresis does not cover the over-budget distance lowering.

### [B43] Harsh lighting on the planet's patches and the land chunk · `wrong but workable`
**🟡 Fix built 2026-10-21, untested** · **Found:** 2026-10-21 · **Where:** the shared lighting model (`shaders/planetPatch.frag.glsl`, `shaders/chunk.frag.glsl`, `shaders/terrain.glsl`)

**What happens**
- Lighting and shadows look harsh on both the planet and the land chunk. It is a recurring issue (see `[B34]` and `[B35]`).

**Cause**
- The planet's bump slope read the wrong data channel: `.r` (the 2D shape composite) instead of `.g` (the real elevation). The slope step also depended on patch size, and the bump strength was capped below the drawn height. The planet and chunk each carried their own copy of the lighting math, and the two differed.
- 🧭 **Built:** one shared `heightfieldNormal()` and `softDiffuse()` in `shaders/terrain.glsl`, used by both views, with a new Wrap slider in the Scene panel. Light elevation stays separate between the planet and the chunk, because a shared elevation once put the chunk in the dark (Dana). Untested on screen.
- 📚 Established practice: slope needs real ground distance at each detail level, and normals should come from the finest data. Sources in `REFERENCES.md`, some forum-level.

### [B42] Undo does not restore a deleted ramp color · `wrong but workable`
**📋 Tracked, not scheduled earlier** · **Found:** 2026-10-21 · **Where:** `map/2Dbrush.ts`, `ui/panels/ColorRampEditor.tsx`

**What happens**
- Cmd+Z after deleting a ramp color does nothing (Dana, twice).

**Cause**
- Known. Undo only covers paint strokes today. The shared undo history (`[S30]`) is the last step of the build order, so this is fixed there.

### [B41] Layer Mask controls are not wired · `wrong but workable`
**🟡 Superseded 2026-10-21 by the mask redesign in [B48], built, untested** · **Found:** 2026-10-21 · **Where:** `ui/NoisePanel.tsx`, `ui/MaskControls.tsx`, `map/heightmap.ts`

**What happens**
- Coverage shows 0 where the default is 50, and changing Coverage, Softness or Invert changes neither the planet nor the noise canvas (Dana, screenshot).

**Cause**
- The wiring itself is intact. The likely cause is a paint-only mask source (a layer with noise type none), which has no pattern to measure, so the mask hides the layer at any Coverage under 100. A missing guard: the control accepts a source that cannot produce a pattern.
- The source guard that was built for this was removed with the redesign, since a mask no longer points at another layer. Its defaults still cannot produce a Coverage of 0. Not confirmed on screen.

### [B40] Ramp colors: base color overpowers the others, top white barely shows · `wrong but workable`
**🟡 Fix built 2026-10-21, awaiting Dana's test** · **Found:** 2026-10-21 · **Where:** `planet/colorRamp.ts`, `ui/panels/ColorRampEditor.tsx`, the ramp shaders

**What happens**
- The first color dominates the planet without reason, and the top white stop only slightly lightens the highest terrain (Dana, screenshot). It started after the base color became an ordinary ramp stop.

**Cause**
- A structural leftover. All three surface shaders blended the ramp toward the base color by a Height-based amount, from when base was the ramp's first stop. Below 10% Height the base color dominated.
- **Fixed:** the blend is removed in the three surface shaders, and the ramp still blends smoothly between stops. The base color is only used when Color by elevation is off. Untested on screen.

### [B39] Tiny dark seams on the planet's surface · `minor`
**🟡 Stale-stitching fix built 2026-10-21. Dana reports the seams look solved, final confirmation pending** · **Found:** 2026-10-21 · **Where:** `planet/PlanetPatchRenderer.ts`

**What happens**
- Small black slivers show between spikes on the planet (Dana, screenshot 2026-10-21). They disappear when the planet is rotated away and back, so they depend on the view, not the terrain.

**Cause**
- Diagnosed from the code, not yet confirmed on screen. Likely stale stitching: a patch that stays selected keeps the edge it was built with, so when a neighbor's detail level changes as the camera moves, its edge no longer matches, and only the thin skirt covers the gap. Skirts are known to fail at grazing angles, which fits slivers that vanish when the planet rotates.
- Second candidate: the cross-face gap from `[B28]`. Cross-face balancing is now built too.
- Dana wants proper infrastructure fixes, not quick patches: the fix is to rebuild a patch whenever its stitching changes, not to widen the skirt.
- **Built, untested:** a kept patch now rebuilds its geometry (geometry only, no re-bake) when its neighbors' detail changes. Cross-face balancing is built as well, checked by an automated watertight topology test across 32 camera and resolution cases, and awaits Dana's on-screen test.

### [B38] Planet Resolution can't be raised without zooming in · `wrong but workable`
**🟡 Built 2026-10-21, untested** · **Found:** 2026-10-21 · **Where:** `ui/Panel.tsx`, `planet/PlanetPatchRenderer.ts`, `planet/patch.ts`

**What happens**
- Dana: the planet's Resolution slider has to be able to add detail on its own, without zooming the camera in. Today it only changes each visible patch's own grid (capped at 128), while how many patches are visible, and how deep they subdivide, is decided by camera distance (see `[B28]`). So the slider tops out quickly and the globe only gets finer when the camera moves closer.

**Requirement**
- Dana, 2026-10-21: Resolution must be uniform across all visible parts of the planet.
- 🧭 First confirmed 2026-10-21 as one uniform minimum detail level, then replaced the same day by Dana's clearer model: detail sharpens automatically as she zooms in, and the slider pushes it further by hand. See `[S32]`. Everything still needs a cap and a budget so performance holds and the app does not crash.
- A budget on total visible triangles replaces the per-patch cap. See `[S32]`.
- Cross-face balancing is built as part of finishing the system, not conditional on the slivers.

**Cause**
- Planet detail is two things: subdivision depth, chosen by camera distance, and each patch's grid, chosen by the slider. Only the second is user-controlled.

**Superseded 2026-10-21 (`[S32]`)**
- The uniform minimum floor was built, then replaced: it forced up to 384 patches at startup and stopped zoom from sharpening. Dana's model is the right one: detail sharpens automatically with zoom, and the slider pushes further.
- Now built, untested: detail follows screen-space error (`planet/planetPatches.ts`: `screenSpaceError()`, `BASE_SSE_PIXELS` 8, `MERGE_SSE_RATIO` 0.85). Budget pressure raises the pixel threshold 1.25x per step, and `MAX_PATCH_DEPTH` is 10. The geometric error is the patch width over its 64 mesh cells.
- The Resolution slider is a detail bias (log, 0.25x to 8x, default 1x). `meshSegments` became `detailBias` (`detailVersion` 3), and old saves migrate once.
- Harness numbers: startup 72 patches in 22 frames (was up to 384). Zoomed out, 6 patches at bias 1 and 2, and 24 at bias 4. Closest zoom: 294 patches and about 92 MB of bakes. Zooming in, depth rose from 0 to 9 with no holes or overlaps.
- ⚠️ The threshold, the bake size rule, the depth cap and the step are tunable guesses.

### [B37] Color ramp rows don't use the base color's template · `wrong but workable`
**🟡 Rebuilt 2026-10-21, awaiting Dana's test** · **Found:** 2026-10-21 · **Where:** `ui/panels/ColorRampEditor.tsx`, `design.css`

**What happens**
- Dana asked for every ramp color to share the base color control's template. The rows got their own invented style instead: a smaller rounded swatch, 400-weight text where the design system's labels are 300, and a selection outline the base control never had.

**Cause**
- Built as a new list component rather than on `ColorPicker`'s own row, swatch and label styles.

### [B36] Base color row invisible in the ramp's color list · `wrong but workable`
**🟡 Superseded 2026-10-21, awaiting Dana's test:** base is no longer a special row, every ramp color is an equal stop (see `ROADMAP.md` 07.4) · **Found:** 2026-10-21 · **Where:** `ui/panels/ColorRampEditor.tsx`

**What happens**
- The list shows every stop except base. Its space is still there, as an empty gap above the first row.

**Cause**
- One value meaning two things. `null` means both "no stop is fading out on delete" and "this row is base", so base always matches the fade-out state and stays fully transparent. First blamed on a stale browser tab, which was wrong.

### [B22] Panel width changed with content · `wrong but workable`
**✅ Fixed:** 2026-09-30 · **Found:** 2026-09-30

**Cause**
- Panels auto-sized to whatever was visible, so they resized whenever an accordion opened or a tab switched. A hardcoded width was rejected in turn.

**Fix**
- A drag handle, so width changes only on an explicit drag.
- Follow-up: at narrower widths, slider and select rows overflowed rather than shrinking, because browsers give those inputs an intrinsic minimum that `flex: 1` alone cannot override.

### [B21] Expand covered the whole window · `wrong but workable`
**✅ Fixed:** 2026-09-24 · It overlaid both panels instead of replacing the viewport's content.

### [B03] Gumball drew on top of the right panel · `minor`
**✅ Fixed:** 2026-09-14 · Positioned against the window rather than the viewport.

### [B02] Gumball axis drags did nothing · `wrong but workable`
**✅ Fixed:** 2026-09-09 · Two `pointer-events` gaps.

### [B01] Grid duplicated on resolution change · `minor`
**✅ Fixed:** 2026-09-09 · A StrictMode-related leak.

---

## 🏞️ Chunk rivers

*The land chunk's rivers (2026-11-06 to 11-07). The plan that replaces the failed attempts is `RIVER-PLAN.md`. Each entry keeps what was tried and what it measured, so nothing is retried.*

### [B145] Rivers look stamped in: no valleys under them · `blocks work`
**🔴 Open** · **Found:** 2026-11-07 · **Where:** the chunk's ground (`map/heightmap.ts`), `riverCarve` in `shaders/water/riverNetwork.glsl`

**What happens**
- Dana: the riverbed looks forcefully carved, not created by erosion; dark one-sided walls along the rivers.

**Cause**
- Measured: the chunk's land is the planet's shape (erosion on about 18 km cells) plus fine noise, so at 172 m it has no valleys. The ground 0.2 to 0.5 km beside a river sits 11 to 21 m *below* the river: rivers run along hillsides, and the trench cut into a slope leaves one high wall.
- The root cause is the build order: terrain finished first, rivers added after at a scale it never had.

**Tried, did not work**
- Stream power on the chunk (Schott et al. 2023, the planet's shader on a square grid, edges as outlets), no uplift: lowered every river 1.5 to 8 km and flattened the relief instead of cutting valleys; 24,000 to 140,000 pits without hillslope smoothing. Drainage takes about 1,400 passes to settle, 3.3 ms each.
- The same with Schott's uplift (his source: per-cell factor 0.4 to 10 from a map, times 0.03; k 0.0005, k_h 200, dt 50), the factor from the chunk's own ground: the ground moved 2.8 to 7.5 km on average, 1,700 to 2,400 pits, river cells fell from 6,829 to 3 to 57. Ruled out.
- A channel stamped from the river's level with Rosgen's flood-prone bank blend: produced the notches in `[B146]`.

**Fix (planned)**
- Rivers first, valleys built around them (Génevaux et al. 2013): `RIVER-PLAN.md`, stages 1 to 6.

### [B146] Notches and slashes along the river banks · `wrong but workable`
**🔴 Open** · **Found:** 2026-11-07 · **Where:** `riverAt` and `riverCarve` in `shaders/water/riverNetwork.glsl`

**What happens**
- Dana: dark and light slashes across the banks, the channel edge toothed.

**Cause**
- Measured: at bank points 1.5 and 2.5 half widths out, the carve's level jumps 15 to 29 m (6 and 13 times per 192 samples). A brute-force search over every river piece gives exactly the same jumps, so the lookup is not at fault.
- At almost every jump the nearest point flips between pieces of the same river 4 to 6 cells apart (about 20 to 29 m apart in level): the course zigzags every few 172 m cells while the banks reach about 16 cells out.

**Tried, did not work**
- A Gaussian smoothing of the course over the river's width: reverted before testing, since it treats the symptom (Dana, 2026-11-07).

**Fix (planned)**
- Courses as real splines whose bends are wider than the valley (`RIVER-PLAN.md` stage 3), with the valley replacing the bank blend (stage 5).

### [B147] Rivers drawn as stepped flat slabs · `blocks work`
**✅ Fixed 2026-11-07** · **Where:** new `voxel/riverMesh.ts`, `shaders/water/riverRibbon.vert.glsl`, `chunkWater.vert.glsl`
- Cause: rivers were drawn on the lakes' water sheet, points 344 m apart, each lifted to the highest river level near it. On rivers dropping about 26 m per 172 m cell, its flat triangles stood at different heights.
- Tried before, did not work: lifting the sheet to the nearest river level, then to the highest of 9 neighbors (measured −7.5 to +3.7 m off the river).
- Fixed: rivers have their own mesh along their course, the way Unreal builds river water bodies; the sheet carries lakes and the sea only.

### [B148] River mouths stood above lakes and the sea as square slabs · `wrong but workable`
**✅ Fixed 2026-11-07** · **Where:** `buildRivers` in `rivers/chunkRivers.ts`, `chunkLakes.worker.ts`, `riverPiece` in `riverNetwork.glsl`
- Cause: a river's level ended at its last cell's ground height, and its last piece ran half a cell into the water at that same level.
- Fixed: the receiving lake's or sea's surface is the fixed downstream end of the level filter, and the last piece ends at that level (base level). 29 mouths measured.

### [B149] Rivers stop short of the lakes they flow into · `wrong but workable`
**🟡 Partial** · **Found:** 2026-11-07 · **Where:** `buildRivers` in `rivers/chunkRivers.ts`
- Cause found, measured: a river that ran into a small lake on its way never started again below it. The trace skipped lake cells, and multiple flow spread the lake's outflow below Start size.
- Fixed: a lake carrying a river's flow continues it from its pour point. Measured afterward: 29 of 29 river ends reach water, 0 end on dry land.
- Dana still sees a river stopping before a lake. Not found yet; possibly a drawing gap (`[B151]`) rather than the course.

### [B150] Blocks of water beside rivers, and the sea cut short of river mouths · `wrong but workable`
**✅ Fixed 2026-11-07** · **Where:** `chunkWater.frag.glsl`
- Cause: every pixel of a sheet triangle touching a lifted river point used the sheet's interpolated height as its surface, a plane sloping to the chunk's floor; ground below it showed blue in 344 m blocks.
- Fixed: the sheet's height is a surface only on a lake, then rivers moved to their own mesh (`[B147]`).

### [B151] Gaps and creases in the river water · `wrong but workable`
**🔴 Open** · **Found:** 2026-11-07 · **Where:** `voxel/riverMesh.ts`, the `RIVER_RIBBON` part of `chunkWater.frag.glsl`
- Seen in Dana's and my screenshots: short stretches with no water, thin lines and folds inside wide bends, straight-cut edges near lakes. Not measured yet.
- ⚠️ Two unverified edits are in the code (2026-11-07) and must be measured or reverted: the river mesh writes depth with a strict test (meant to stop double-drawn overlaps), and it steps aside only where a lake actually draws (meant to stop straight edges along the 172 m lake grid).

### [B152] Changing sea level shows a dark speckle over part of the chunk · `wrong but workable`
**🔴 Open** · **Found:** 2026-11-07 · **Where:** not measured
- Dana's screenshot: after a sea level change, a dark mottled pattern covers part of the chunk.
- Not reproduced yet. Possibly from the 2026-11-07 water changes (`[B150]`, `[B151]`); unproven.

### [B153] Rivers drop about 15%, too steep to meander · `wrong but workable`
**❓ Decision** · **Found:** 2026-11-07 · **Where:** the chunk's drawn height
- Measured: the median river drops 26 m per 172 m cell. The chunk draws much taller than the planet, so its slopes are steep everywhere (median ground slope 16%).
- By Peytavie et al. 2019 and Rosgen 1994, rivers this steep run straight in V valleys. Calm, snaking rivers need the chunk drawn less tall. Dana's to decide (`RIVER-PLAN.md`, open decision).

### [B154] River round of 2026-11-07, paused: what was built and measured · `blocks work`
**🔴 Open** · **Found:** 2026-11-07 · **Where:** branch `rivers-fork` (the whole river system, kept as it stood)

**What was built (all on `rivers-fork`, none on `main`)**
- Stage 1 of `RIVER-PLAN.md`: the solver reads its own 1024 map baked without the planet's fine detail (`withoutDetail` in `RegionParams`, `getChunkSolverMap` in `map/heightmap.ts`). Measured: about 6 times smoother at the cell scale (mean local roughness 1.8e-5 against 1.09e-4), shape kept (largest difference 0.032 raw units).
- A bank level for the carve (`markBankLevels` in `rivers/chunkRivers.ts`, `riverCellLevel` and `bankLevel` in `shaders/water/riverNetwork.glsl`): an inverse-distance blend of nearby river levels, after Plate-Local River Generation's `riverFields`. A close view showed the bank notches of `[B146]` gone.

**What was measured (corrects the plan's premise)**
- Ground above the river at 172 m, 344 m, 688 m, 1.4 km and 2.7 km: median 11, 20, 46, 108 and 256 m. Only 19, 16, 13, 13 and 11% of banks sit below the river. The coarse ground already slopes up on both sides of almost every river, so the plan's "11 to 21 m below" describes a minority of one-sided banks, not the typical case.
- Still true: the channel is never part of the terrain's own shape, so it reads as stamped.

**Tried, did not work**
- Removing the `min` in `riverCarve` so low banks are raised as well as cut (the replace operator's two-way blend): the banks became flat pale shelves stepping down the slope, with stepped edges. Reverted on the fork.

**Not measured**
- The rivers look paler and thinner after the bank blend; unproven whether the blend or the climate re-solving after load causes it (the solver ran twice, 9,442 then 4,335 river cells).

**Why paused**
- Dana, 2026-11-07: reverted to the last commit before rivers (`c39f118`) after the result looked worse and erosion loaded very slowly. The fork keeps every river change as it stood.

### [B155] Erosion took long to load · `wrong but workable`
**✅ Fixed 2026-11-08** · **Found:** 2026-11-07 · **Where:** `rivers/planetDrainage.ts`, `rivers/drainage.worker.ts`

- Dana: erosion took forever to load.
- Measured on `main` (no river code): from the terrain being ready, the pit fill took 0.35 s, the GPU stage 3.5 to 4.1 s, lakes and rivers 0.75 s, the chunk's full map 0.67 s. The GPU stage ran 350 drainage passes plus the erosion passes (632 at that Duration), 4 a frame.
- Cause: the drainage passes move water one cell per pass, so they never settled: at pass 340, 8,640 of 2,097,152 cells still changed by over 1% per 20 passes. Fewer passes would leave it less settled; more passes per frame adds no speed, since 4 passes already fill a frame.
- Fix: the settled drainage is computed once in the worker (`accumulateDrainage`): flow accumulation (O'Callaghan and Mark 1984) with the pass's own multiple-flow split (Freeman 1991), each cell after all cells draining into it (Braun and Willett 2013's linear-time order). The seed starts from it and the 350 passes are gone.
- Measured after: 10 cells change by over 1% in 20 drainage passes (exactly settled), the worker takes 0.23 s more, the GPU stage 2.3 s, terrain ready to done 3.7 s instead of 4.7 to 5.3 s. The erosion passes still grow with Duration by design.
- Side effect, measured and kept (Dana, 2026-11-08): erosion now starts with the rivers carrying their full water, so they cut harder from the first pass. On New Planet's chunk one lake of 221,249 cells lost its rim and drained (lake cells 235,927 before, 40,770 after, same rainfall); restoring the old start brought it back exactly. The old lake came from the unsettled warm-up. Less Duration keeps more rims; Rainfall only fills the basins that remain.

---

## 💧 Water, walk mode and look (2026-11-08 round)

*Bugs found and fixed while preparing the vertical slice, with their measurements. All uncommitted on `main` until the next commit.*

### [B156] Regular washboard ridges on bumpy ground · `wrong but workable`
**⏸️ Pending, not seen after `[B171]`'s fix (Dana, 2026-11-09); reopen if it returns** · **Found:** 2026-11-08 · **Where:** the ground's shape, likely a noise layer setting
- Dana: evenly spaced ridges across slopes up close and in walk mode (her screenshots of 2026-11-08, 21:31). She thinks it's a noise setting.
- Measured: not `[B66]`'s precision: 0 identical neighbouring heights at depth 11 on a 4,000 km chunk. Not the color: the ground shader colors by height and slope only.
- Leads to test: the Voronoi layer (Jitter 0 is a perfectly regular grid; try 1), the erosion filter's gullies (Erosion off), each noise layer hidden in turn.

### [B157] In walk mode distant ground flickers · `blocks work`
**✅ Fixed 2026-11-09 by `[B171]`'s reversed depth, Dana confirmed** · **Found:** 2026-11-08 · **Where:** in walk mode on the land chunk
- Dana: shading in the distance flickers while panning, and the walk felt jumpy.
- Measured 2026-11-09 for `[B171]`: depth precision is real at walk mode's near plane (skirts showed through ground at 40 to 70 km). The reversed depth buffer built for it should also stop far flicker; check while panning.
- ❌ Tried and removed 2026-11-09: a logarithmic depth buffer, built on a calculated depth-precision theory that was never measured. It made walking much slower: 150 ms of GPU time a frame with it, 65 ms without, on the same view, twice. Writing depth from the shader turns off the GPU's early depth test, so ground hidden behind hills is shaded too.
- The water band Dana saw was the tide (`[B164]`), not depth.
- Leads, unmeasured: the walk map's redraw (`[B168]`); far shading noise. Next: record frames while panning, with and without a depth change in memory, before any fix.

### [B164] A flat tan plane fills the lower view near water in walk mode · `blocks work`
**⏸️ Pending, not seen after `[B171]`'s fix (Dana, 2026-11-09); reopen if it returns. Her planned fix stands if it does** · **Found:** 2026-11-08 · **Where:** the tide in `voxel/chunkWater.ts` (`applyTide`) and walk mode's floor in `scene/walkMode.ts` (`floorAt`)
- Cause: the tide moves the whole sea sheet, on Dana 01 between about 186 and 239 world units (over 50 km). At high tide the sea stands above the land the walker is on, and walk mode lifts the eye above the water, so the water's surface fills the view edge-on.
- Fix (Dana, 2026-11-09): a safe zone, the walk stops at the highest tide line instead of the current waterline; and a Tide slider to tone it down.

### [B158] Water floated past lake rims and showed sawtooth shores · `wrong but workable`
**✅ Fixed 2026-11-08** · **Where:** `voxel/chunkWater.ts`, `chunkWater.vert.glsl`, `chunk.vert.glsl`
- Measured: the 512 water sheet lifted each vertex to the highest lake level two lake cells around (90 vertices up to 351 m above ground); 7% of lake rims on the drawn ground sat below the water (solved on a coarser map).
- Fix: the sheet matches the 1,024 lake map with one-cell reach (0 floating vertices modeled on the real data; 120 fps orbit, 93 fps walk); the ground beside a lake is lifted half a meter above it (`lakeRim`, Unreal's lake bodies shape their shores).

### [B159] Columns of water and filmy lakes below sea level · `wrong but workable`
**✅ Fixed 2026-11-08** · **Where:** `chunkWater.frag.glsl`, `WaterSettings`
- Columns: with the sea above most of a chunk's ground but unable to reach it, 87,097 of 93,664 lake cells sat 2.4 to 6.9 km below sea level and the sheet's dry vertices stood at sea level, drawing walls up to it. Gone with the sheet change above.
- Filmy: lakes colored by depth as a share of the sea's 360 km range (median 0.0035) drew as clear shallows. Lakes now have their own look in Water > Lakes (clarity, foam, waves, ripples) and their own ramp in Water > Color, colored by real depth through absorption (Unreal and Unity water bodies).

### [B160] Sea level reshaped the land · `wrong but workable`
**✅ Fixed 2026-11-08** · **Where:** `heightmap.frag.glsl`, `erosion/erosionControls.ts`
- Measured two causes: fine detail faded toward the live sea level, and erosion used the live sea as its base level (the land rose 0.379 to 0.412 raw over a sweep). Detail no longer depends on the sea; erosion keeps its own saved base level. Measured after: identical land from the minimum to 80% of the maximum.
- The transient speckle (`[B152]`) came from the chunk recomputing on every sea change, which no longer happens.

### [B161] Still water, foam veil, no shore foam, Shine and Wave detail doing nothing · `wrong but workable`
**✅ Fixed 2026-11-08** · **Where:** `chunkWater.frag.glsl`, `oceanWaves.glsl`
- Measured: at chunk scale Seascape's waves are smaller than a pixel (Wave detail changed pixels by about 1 of 765); the far foam average lay over the whole sea and lakes as a still veil (about 45); the shore foam's mask averaged to 0.5 and cut the band to 0.
- Fix: the visible waves are panning ripple layers (Roystan's toon water, Unreal's panning normals) driven by Wave size, Wave detail, Ripple speed and Ripple strength, for the sea and the lakes; the far foam veil removed; the shore foam filtered as coverage once its mask is smaller than a pixel (up to 0.3 at the shore). Shine still shows only toward the sun, by design.

### [B162] Cmd+Z didn't undo settings · `wrong but workable`
**✅ Fixed 2026-11-08** · **Where:** new `projectSettings/settingsHistory.ts`
- Undo only covered paint strokes. One timeline now covers layers, planet settings, erosion and strokes; a drag is one step; loading a planet starts a fresh history. Tested: Haze and a noise Frequency, undo and redo.

### [B163] Slope rock flecked every bump and smeared into stripes · `wrong but workable`
**🟡 Built 2026-11-08, Dana to confirm** · **Where:** `chunk.frag.glsl`
- Measured: the dark blotches and smears vanished with the rock off. Rock now reads the landform's slope from the chunk's whole map (8 texels, `ROCK_SLOPE_STEP_UV`, tunable), not the per-pixel normal.

### [B165] Walking after a jump puts the eye inside the ground · `blocks work`
**⏸️ Worked around 2026-11-09, real fix pending** · **Where:** `voxel/ChunkPatchRenderer.ts` (`sampleHeight`)
- Measured again 2026-11-09 at Dana's stripes spot (wide vertical stripes up close, gone at a higher eye, walking felt like crawling): within 300 m of the eye the drawn ground stood 6.2 m below to 6.9 m above walk mode's height read (exact at mesh corners), and the eye sat about 0.1 m below the drawn ground (calculated, not rendered).
- Workaround (Dana): the starting eye height is 8 m instead of 1.7 m (`EYE_HEIGHT_METERS`); the slider still goes down to 1.7 m. Walk speed scales from it.
- 💡 Real fix if needed: read the height the way the mesh draws it (mesh-corner samples, same triangle split). Search for the known method first; the attempt below failed for unrecorded reasons.
- Measured: in 25 of 119 frames after quick map jumps, ground covered the eye (a render looking straight up from the eye). The drawn triangles stood 24.0 m above the eye (rebuilt from the bake, 23.7 m measured) while walk mode's height read put the ground 2.1 m below it.
- Cause: the mesh puts a vertex on every other bake texel, but walk mode read every texel, so on a coarse patch the two surfaces differ by tens of meters.
- ❌ Tried 2026-11-09 and reverted: reading the drawn triangle under the walker. Built together with `[B167]`'s fix and never checked in the browser; Dana still ended up under the ground and saw more flicker, so both were reverted.

### [B166] Coarse ground under the walker for 1.5 s after a jump · `wrong but workable`
**⏸️ Pending: Dana saw jumps fine after `[B171]`'s fix (2026-11-09); reopen if it returns** · **Where:** `voxel/ChunkPatchRenderer.ts` (`build`, `swap`)
- Measured: after a jump the walker landed at 3.2 s and stood on a level-4 patch (about 250 km, a sample every 4 km) until 4.7 s, when 358 patches showed at once.
- Cause: patches bake in selection order at 4 a frame, not nearest first, and an old patch leaves only once all its replacements are built (about 100 under the walker after a jump).
- Not measured: whether the patch under the walker waits on its own ~100 replacements or on most of the 358 (358 at 4 a frame is about 1.5 s, the whole wait). Measure that first; it picks the fix.
- 💡 Fix if it returns, from Cesium's terrain loader (see `REFERENCES.md`): bake nearest first; if one old patch waits on more than 20 missing replacements, build the next level first so detail arrives level by level.

### [B167] The ground under the walker stayed coarse even when loaded · `blocks work`
**🟡 Built 2026-11-09, Dana to test** · **Where:** `voxel/chunkPatches.ts` (`chunkPatchBox`)
- Measured: the patch under the walker was level 9 at the minimum bake (244 m a sample) while patches 12 km away were finer. The view test said it was out of view: its box spanned 0 to 330, but the ground there is drawn at 342.6, since the slab lift (`heightBase`, 0.51) raises it up to 470.
- ❌ Tried 2026-11-09 and reverted: boxes from each patch's own ground. The patch underfoot went to level 11 (31 m a sample), but shipped with `[B165]`'s change, Dana saw more shader flicker and was still under the ground.
- Rebuilt alone 2026-11-09, tested in memory then on the real code at the brown spot: level 8 (488 m a sample) to 10 or 11 (61 or 31 m), 0 frames with ground over the eye while walking, no added flicker (sharp pixel change on a 0.05° turn 0% off, 0.03% then 0% on), GPU time unchanged (23 ms). The box is CDLOD's per-node min and max height (Strugar 2009). ⚠️ The range comes from the preview ground map, so fine Roughness can stand slightly above it.
- Left: nothing in the data is finer than about 30 m, so close ground still reads flat from 2 m; that is the close-up limit (`[B122]`), not this bug.

### [B168] The walk map's redraw stalled walk mode every 2 s · `wrong but workable`
**🟡 Partly fixed 2026-11-15** · **Where:** the walk map in `voxel/LandChunkCanvas.tsx` (`createChunkMap`, `WALK_MAP_MIN_GAP_MS`, `walkMapKey`), `shownVersion` in `voxel/ChunkPatchRenderer.ts`
- Measured 2026-11-09: a second render of 296 ms GPU time about every 2 s while walking, felt as a jump. Returned 2026-11-15 (Dana: laggy), measured with a frame timer in the render loop: worst frame 70 to 95 ms every 2 s; with the redraw switched off, 15 to 17 ms. The chunk's own per-frame work was about 2 ms, the steady frame about 13 ms (about 75 fps).
- Fixed: the map redraws only when its content changes (any setting change, or the shown ground changing), at most every 0.5 s, as three.js renders on demand. Standing in walk mode, worst frame 16 to 19 ms after.
- Still open: turning fast gave a 93 ms frame (the chunk's work spiked to 47 ms): new patches, new rocks, and a map redraw on each patch change. Dana still feels a little lag.
- Measured 2026-11-16, each part timed in the render loop: turning (4 s) and running (6 s) by keys gave no frame over 30 ms; patches 1.3 ms, rocks 0.3 ms, no map redraw. Facing water, 6 frames of 304 took 33 to 47 ms with 3 ms of CPU work, so the graphics card is the slow part there. The 93 ms frame did not return. ⏸️ Tabled by Dana until she asks.

### [B169] Ground flickered while panning in walk mode · `blocks work`
**🟡 Built 2026-11-09, Dana confirmed in memory** · **Where:** `voxel/chunkPatches.ts` (`shouldSplit`), `voxel/ChunkPatchRenderer.ts` (`wantedSamples`)
- Measured: during a 3 s pan on the spot, 50 of 298 frames swapped patches (157 added, 133 removed): detail depended on whether a patch was on screen, so turning rebuilt patches at new levels and their shading jumped. Not the rock, haze, shine or texture sampling (each switched off, flicker unchanged).
- Fix: detail by distance only, as in CDLOD (Strugar 2009: the view decides what is drawn, not how detailed). Measured after, on the real code: 1 swap frame in 243, GPU 9.9 ms with 289 patches. Dana saw the flicker gone with the in-memory version.

### [B170] Dark dashes on rocky slopes · `wrong but workable`
**⏸️ Pending, not seen after `[B171]`'s fix (Dana, 2026-11-09); reopen if it returns** · **Where:** the slope rock in `chunk.frag.glsl` (`landSurfaceColor`, `rockNormal`)
- Measured on Dana's view: the dark dots, dashes and lines on rocky slopes vanish with the rock off. Not the texture's filtering (linear) or the lake rim (inactive there). Separate from the drips (`[B171]`): with the rock off the drips stay.

### [B171] Vertical "drips" on hillsides at walking height · `blocks work`
**✅ Fixed 2026-11-09, Dana confirmed** · **Where:** `scene/renderer.ts` (reversed depth), `shaders/terrain/chunk.vert.glsl` and `voxel/ChunkPatchRenderer.ts` (patch seams)
- What they were: skirts, the strips hanging from each patch edge, showing through the ground at 40 to 70 km in walk mode. The depth buffer could not tell a skirt from the ground in front of it: with walk mode's 0.4 m near plane, its steps are hundreds of meters deep that far out.
- Measured at one view: 1,660 skirt pixels beyond 5 km with the 0.4 m near plane, 12 at 2 m, 0 at 5 m; most hung from edges between same-size patches, which have no gap. Fix: a reversed depth buffer (three.js `reversedDepthBuffer`, `EXT_clip_control`), which keeps far precision with no per-pixel cost. After: 0 skirt pixels, 24 ms a frame (about 41 fps).
- Also fixed, measured as a real but smaller cause: gaps where a coarse patch meets a finer one (median 4 m, up to 1.66 km far away). The coarse side left the shared line: its extra stitch points read detail from its own bake, and it blended toward its own coarser level. Now its stitch points lie on the line between their neighbors and its blend fades to 0 toward a finer neighbor (Losasso and Hoppe 2004, 6.2; Strugar 2009). The fine side already matched.
- Reversed depth needed three follow-ups: the sky dome writes depth 0 under it (`skyDome.vert.glsl`), the histogram pass uses an orthographic camera (`heightmap.ts`), and the walk map clears its image first (`chunkMap.ts`), since the shared renderer does not clear by itself.
- The full investigation and sources: `SKIRTS-BUG.md`.

---

### [B172] Vertical stripes on the chunk's side wall up close · `wrong but workable`
**🔴 Open** · **Found:** 2026-11-10 · **Where:** the chunk's cut side walls, not yet measured
- Panning close to the chunk's edge shows vertical light stripes running down the side wall under the ground. Seen by Dana with the new toon shading and color grade on; not yet checked whether either causes it.

### [B173] Radial streaks and flat triangles at maximum orbit zoom · `wrong but workable`
**🔴 Open, not reproduced** · **Found:** 2026-11-10 · **Where:** chunk view, orbit at maximum zoom
- Dana saw streaks converging on one point and large flat triangles. In Claude's tab at maximum zoom the camera stayed 2.2 km above the ground (near plane 111 m), so the cause is unmeasured.

### [B174] Ambient light did nothing on the chunk with Shading on · `wrong but workable`
**✅ Fixed 2026-11-10** · **Where:** the toon block in `chunk.frag.glsl`
- The toon lit side and shade left out the ambient fill. Both now take it, and the lit side keeps half its angle lighting so ground detail reads.

### [B175] A reload dropped template mode and edits went to another project · `blocks work`
**✅ Fixed 2026-11-10** · **Where:** the load effect in `projectSettings/saveProject.ts`
- A reload opened the most recent project, so edits meant for Flora went to Dana 01. The app now reopens the last open project or template (`[S86]`).

### [B176] A tear across the chunk after Terrain off and on · `wrong but workable`
**🔴 Open, not reproduced** · **Found:** 2026-11-11 · **Where:** the chunk's ground, close up
- A dark band crossed ridges and a lake after a Terrain switch version that hid every layer (since reverted). Dana reads it as a patch mismatch; Claude's other theory is a river channel carved on the flat ground. Hiding one layer and showing it again did not reproduce it. Check with the Patches debug view (`[S90]`): a band along a color border is a patch mismatch.

### [B177] Terrain off leaves the chunk a sheet with no slab · `wrong but workable`
**🔴 Open** · **Found:** 2026-11-11 · **Where:** `voxel/landChunk.ts` (`heightBase`), the chunk shaders' `uHeightBase`
- The slab's thickness is stored in height units and multiplied by the height scale, so a height of 0 makes it 0. The fix is to keep the thickness independent of the scale (about 10 files). Hiding the layers instead kept the slab but caused `[B176]`, so it was reverted.

### [B178] Life regrowth took 10.6 s · `wrong but workable`
**🟡 Improved 2026-11-11** · **Where:** era read-backs in `biome/lifeGrid.ts`
- Measured: 10.5 of 10.6 s waited on 79 GPU read-backs (about 133 ms each); the 400 steps took 0.06 s. Reading algae and moss in one wait brought it to 6.2 s. Checking the read every 4 ms instead of every frame gained nothing and was removed. The rest goes with evolution on the GPU (deferred).

### [B179] Algae grew far from any lake · `wrong but workable`
**✅ Fixed 2026-11-11** · **Where:** `shaders/biome/lifeShore.frag.glsl`, `lifeStep.frag.glsl`, `lifeLayers.glsl`
- Algae's wetness came from height above water only, so flat ground just above a lake's level counted as shore kilometers away. It now also needs distance to water within Shore reach, from a jump-flooding distance map (Rong and Tan 2006).

### [B180] Evolution colors jumped all at once · `wrong but workable`
**✅ Fixed 2026-11-11** · **Where:** `newEra` in `biome/lifeGrid.ts`, `lifeStep.frag.glsl`
- A new mutant inherited the replaced variant's whole cover, so its color appeared everywhere at once. The replaced cover is now cleared and the mutant grows in.

### [B181] Evolution sliders flickered after release · `wrong but workable`
**✅ Fixed 2026-11-11** · **Where:** `biome/lifeGrid.ts`, `voxel/LandChunkCanvas.tsx`
- Every regrowth was drawn as it ran, with colors swinging at each era. Runs now work in hidden targets and swap in when done, and Variation recolors without a regrowth. Continuing from the current grid instead was tried and reverted: the drift added up with every slider move.

### [B182] Lighting reset on every load and was missing from undo · `wrong but workable`
**✅ Fixed 2026-11-11** · **Where:** `scene/sceneControls.ts`, `planet/planetControls.ts`
- Scene lighting lived outside the planet's settings. It is now saved and undone with them (`[S88]`).

## 🪨 Props and the drawn ground (2026-11-11 round)

*Rocks on the chunk and what they stand on.*

### [B183] Rock faces speckled per pixel · `wrong but workable`
**✅ Fixed 2026-11-11** · **Where:** `shaders/props/rock.vert.glsl`, `rock.frag.glsl`
- Flat faces took their direction from the change in world position between pixels; at thousands of km from the origin, float precision rounded those tiny differences away. Measured: texture off, still speckled; eye-relative positions (three.js's flat shading uses the view position), clean.

### [B184] The walk eye sank into the ground at low eye height · `blocks work`
**✅ Fixed 2026-11-11** · **Where:** `sampleGround` in `voxel/ChunkPatchRenderer.ts`
- The eye's ground height was read from the patch's height texture (129 samples a side), but the ground is drawn as a 64-cell mesh, so between grid points the drawn triangles stood up to 6.7 m higher; at 2 m the eye was 1.46 m inside the terrain, showing a grey wall with stripes. Heights now come from the drawn triangle itself, by the shader's formula (`[S92]`).

### [B185] Rocks floated above the ground · `wrong but workable`
**✅ Fixed 2026-11-11** · **Where:** `placeRock`, `buildShapes` in `props/rockScatter.ts`, `rock.vert.glsl`
- The sink assumed every shape's bottom sat half its height below its center, true only for cube-like ones, and the shape noise lifted the flat base's corners. Rocks now sink from each shape's real bottom, and the base is kept out of the noise.

### [B186] Rock shadows: a dark rim, too light on dark ground, long streaks, swinging on pan · `wrong but workable`
**✅ Fixed 2026-11-11** · **Where:** `shaders/props/rockShadows.glsl`, `updateSunShadow` in `voxel/LandChunkCanvas.tsx`
- The shadow both darkened the lit color and blended toward the shade, so edges went darker than either; replacing the color with the shade made shadows lighter on dark ground; grazing sun stretched them across slopes. A shadow now multiplies the color already there, by how much the ground faces the sun, fading at the shadow box's edge (`[S93]`).
- Swinging on pan was Light follows camera turning the sun with the view; it needs to be off with shadows. A fake blob shadow tried first never worked and was removed.

### [B187] The ground shader would not compile with shadows · `blocks work`
**✅ Fixed 2026-11-11** · **Where:** `shaders/atmosphere/haze.glsl`
- Our haze grain's `interleavedGradientNoise` had the same name as a function in three.js's shadow code. Renamed `hazeGrainNoise`. The shader checker now resolves three's `#include` pieces, so it catches this.

### [B188] Walk mode stuttered as rock patches loaded · `wrong but workable`
**✅ Fixed 2026-11-11** · **Where:** `update` in `props/rockScatter.ts`, `updateSunShadow`
- Measured: 49 patch generations at about 7 ms each bunched into single frames, and the shadow map redrew every frame. Generation now stops at 4 ms a frame, and the shadow map redraws only when the sun, its box or the set of drawn rocks changes.

### [B189] Rock scattering still doesn't read right · `wrong but workable`
**🔴 Open** · **Where:** `shaders/props/rockDensity.frag.glsl`, `generate` in `props/rockScatter.ts`
- Dana, 2026-11-11: the scatter pattern needs more work; details to be given. Fields, cliff reach, clusters and height thinning are in place (`[S91]`).

### [B190] Walking fast uphill, the view cut into the slope · `blocks work`
**✅ Fixed 2026-11-11** · **Where:** `floorAt`, `placeEye` in `scene/walkMode.ts`
- Measured: fast uphill, the eased eye fell to its 0.5 m minimum, and in 27 of 117 frames the ground within the camera's near distance rose above it (stripes). The eye now has a collision sphere covering the near plane (camera collision, as Unreal's spring arm), so a rising slope holds the view out of it; eye height still counts from the ground underfoot. After: 0 of 117 on a 38° slope.

### [B191] Rock shadows still flicker a little on pan · `minor`
**🔴 Open** · **Where:** `fill` in `props/rockScatter.ts`, `updateSunShadow` in `voxel/LandChunkCanvas.tsx`
- Better after the fixed sun and on-demand redraw (`[B186]`, `[B188]`). Likely left: rocks exist only for patches in view, so turning adds and drops casters. Planned real fix: casters chosen by the shadow box, not the view; edge filtering over one shadow pixel for the jagged edge. Not measured yet.

### [B192] Opening the chunk showed flat land under a tall water lid · `wrong but workable`
**✅ Fixed 2026-11-15** · **Where:** `ChunkPatchRenderer` (`build`, `groundReady`) in `voxel/ChunkPatchRenderer.ts`, the water's visibility in `voxel/LandChunkCanvas.tsx`
- Dana: after a reload, switching to Chunk view showed for a moment a part that stretched past the view. The same family as `[B164]` (water drawn over land that isn't there yet).
- Measured (frame log and canvas recording): ground patches showed 0.1 s after the click, baked before the chunk's finished height map, so they were flat; the water and its walls (twice the terrain's height) turned on at 0.33 s, once a separate whole-chunk map existed; the real ground came at 1.08 s. The rocks' start-up stretched the gap from about 0.2 s to 0.3 s.
- Cause: the ground and the water waited on different signals, and a new patch, unlike a re-bake, didn't wait for the finished map.
- Fixed by load order, as terrain engines draw a tile only once its data is in (Cesium, CDLOD): a new patch waits for the finished map, and the water and the chunk's base wait for `groundReady`. The chunk now appears complete after about 1.1 s of sky.

### [B193] Rock shadows were blurry and stair-stepped · `wrong but workable`
**🟡 Partly fixed 2026-11-15** · **Where:** `updateSunShadow` in `voxel/LandChunkCanvas.tsx`, `rockShadowAmount` in `shaders/props/rockShadows.glsl`
- Read from the code: one shadow texel covered about 0.7 m (a 3 km box at 4096 texels), and the edge fades over the toon feather on purpose.
- Fixed: while walking the box is 200 m around the eye, about 5 cm per texel, so outlines follow the rocks. Still to do: a hard edge over about one pixel instead of the feather.
- Shadows with no caster on screen were Light follows camera on (`[B186]`): the sun sat behind the eye, so rocks behind cast forward. With it off, a high sun can leave the view nearly shadowless when facing it; the sun angle is chosen per shot.

### [B194] The bottom dock ran 32 px past the window · `minor`
**✅ Fixed 2026-11-16** · **Where:** `.app-timeline-dock` in `design.css`
- Its width was the window plus its padding, so the right end of the Unit menu and the year field were cut off, in erosion's timeline too.
- Fixed: the padding counts inside the width (`box-sizing: border-box`).

### [B195] The World Clock's playhead couldn't be dragged from where it opens · `wrong but workable`
**✅ Fixed 2026-11-16** · **Where:** `WorldClockDock` and `TrackBar` in `clock/`, `design.css`
- Dana: the playhead wouldn't move. Measured: it opens at the end of the Biome bar, on the bar's length grip, and let clicks through, so a press grabbed the grip.
- Fixed: the playhead's line and knob take the press and sit above the grip, as editors let the playhead be grabbed over a clip's edge.

### [B196] Tree trunks rendered black and drooping leaves curled up · `minor`
**✅ Fixed 2026-11-17** · **Where:** `shaders/trees/tree.frag.glsl`, `trees/leafParts.ts`
- The trunk has no per-leaf brightness attribute, which the shader read as 0. Fixed: only leaves use it.
- In a leaf's own frame +z points down once EZ-Tree tilts it, and drooping parts bent toward −z. Fixed, and Droop now sets the direction on purpose (−1 up, 1 down).

### [B197] Leaf parts join their branches badly · `wrong but workable`
**✅ Fixed 2026-11-17** · **Where:** `buildLeafPart`, `jointed` in `trees/leafParts.ts`; `radiusAt`, `generateLeaves` in `trees/alienTree.ts`
- Dana: the joints look bad, worst with mixed parts (Antler, Cup, Spikes). Every part started at its own full width with an open end, while EZ-Tree's twigs taper almost to nothing, so a thick open rim sat on a hairline twig.
- Fixed: each leaf spot records the branch radius where it sits, interpolated between EZ-Tree's sections as EZ-Tree starts a child branch; every tube part starts at that radius, widens over its first 15% (`JOINT_STRETCH`, tunable), and its base is capped. No sink needed: EZ-Tree's leaf origin already lies on the branch's center line.

### [B198] Pads floated beside the tree and stood upright · `wrong but workable`
**✅ Fixed 2026-11-17** · **Where:** the pad in `buildLeafPart`, `disc` in `trees/leafParts.ts`
- Dana: on an umbrella tree, a pad floated unconnected, and after Vary pads stood vertical. The disc was joined to its thin stalk by its rim and faced sideways in the leaf's frame.
- Fixed, after `nms-umbrella-disc-trees`: the stalk leaves the branch, turns up, and flares into the center of a disc that faces world up, its rim drooping.

### [B199] A failed save showed nothing · `wrong but workable`
**✅ Fixed 2026-11-17** · **Where:** `useSaveStatus` in `projectSettings/saveStatus.ts`, `ui/Toast.tsx`
- Dana couldn't tell whether a template had saved: no save reported its result, and an error only reached the console.
- Fixed: Save, Save Template and a new template show a toast; autosave stays quiet unless it fails; a "Last saved" line sits under the Save button.

### [B200] Leaf parts narrow to a pencil point on hairline twigs · `minor`
**✅ Fixed 2026-11-17** · **Where:** `jointed` in `trees/leafParts.ts`
- Seen after a Vary that rolled very thin twigs: a part's base followed the branch radius down to almost nothing (`[B197]`'s fix). Fixed: the base never narrows below 40% of the part's own width (`MIN_BASE_SHARE`).

### [B201] Droop bends upright leaves sideways, not toward the ground · `wrong but workable`
**✅ Fixed 2026-11-17** · **Where:** `gravityCurve` in `trees/leafParts.ts`
- Dana: fronds standing up didn't droop; droop bent toward the leaf frame's +z, not world down.
- Fixed as EZ-Tree bends a branch under its force: each step turns the part toward world down by an equal angle, up to 110° at Droop 1 (`MAX_DROOP_DEGREES`). Fronds, blades and fans; pads use the same curve pulled up.

### [B204] Pads stacked into a column on Crown trees · `wrong but workable`
**✅ Fixed 2026-11-17** · **Where:** the pad in `buildLeafPart`, `trees/leafParts.ts`
- Dana: pads on a crown looked like a lamp. Every stalk rose along its branch, which on a crown is the trunk tip, so all discs stacked on one axis, under wide funnels.
- Fixed after `nms-umbrella-disc-trees`: each stalk reaches out along its leaf's direction and arches up at a random length, ending in a small collar; discs are shallow bowls.

### [B205] A hard color line where leaf parts meet their branch · `minor`
**✅ Fixed 2026-11-17** · **Where:** `shaders/trees/tree.frag.glsl`
- Leaf parts took the canopy's colors from their base, the branch the trunk's gradient. Fixed: a part's first 15% blends from the trunk gradient at its height to the leaf color (`JOINT_BLEND`).

### [B206] The Tree view's pause button ignored real clicks · `wrong but workable`
**✅ Fixed 2026-11-17** · **Where:** `TreeViewCanvas` in `trees/TreeViewCanvas.tsx`
- OrbitControls captures the pointer on the viewport's pointerdown, so the release never reached the button; React's stop runs after the viewport's own listener. Fixed: a native pointerdown listener on the button stops the press first. A script click had hidden it in testing.

### [B207] Shrubs sank into the ground · `wrong but workable`
**✅ Fixed 2026-11-17** · **Where:** `calculateTrellisForce`, `generateBranch` and `generate` in `trees/alienTree.ts`
- Dana: some shrubs disappeared under the surface. Measured: every shrub reached 2 to 4 units below the ground, every tree stayed at 0. Shrub limbs start at the ground, and a downward Bend, a wide angle or Gnarl takes them under; EZ-Tree has no ground.
- Fixed: a limb heading into the ground turns level one section ahead and climbs until it rests on top; a limb starting at the ground pointing down starts level. The thinnest twigs turn faster than that can catch, so any point still under is lifted onto the ground. All shrubs measured at 0 after.

### [B208] Limb length and Height seemed to zoom the Tree view · `minor`
**✅ Fixed 2026-11-17** · **Where:** the ring layout in `trees/TreeViewCanvas.tsx`
- The camera stayed put, but every gene edit re-spaced the ring by the widest plant, so all plants slid in or out. Fixed: the ring is laid out only when the shown set changes, as the framing already was.

### [B209] Shrubs counted as seedlings for Glow and Fireflies · `wrong but workable`
**✅ Fixed 2026-11-17** · **Where:** `growth` in `trees/treeGenes.ts`
- Growth came from trunk height, and a shrub's trunk is a stub, so every shrub had a fifth of its fireflies and glow. Fixed: a shrub grows by its limb length, full at 6 (`SHRUB_FULL_GROWN`).

### [B210] Picking a shrub lost the picked tree · `minor`
**✅ Fixed 2026-11-17** · **Where:** `SpeciesSection` in `ui/panels/BiomePanel.tsx`, `migrateBiome` in `biome/plantTypes.ts`
- Trees and Shrubs shared one selected species, so a click in one list reset the other to its first. Fixed: each list keeps its own (`selectedSpecies`, `selectedShrub`).

### [B202] Thick upward limbs stick out of the tree · `not a bug`
**✅ Closed 2026-11-18** · **Where:** the limb sliders in `ui/panels/BiomePanel.tsx`
- Thick, steep limbs come from the Limb sliders as set; Dana, 2026-11-18: not a bug.

### [B203] Every tree color slider rebuilds the whole tree · `wrong but workable`
**✅ Fixed 2026-11-18** · **Where:** the keys in `trees/TreeViewCanvas.tsx`, `updateTreeLook` and `rebuildFireflies` in `trees/treeLook.ts`
- The rebuild key was all the genes, so every hue regenerated the tree instead of updating uniforms, against the performance rules.
- Fixed: three keys. Shape genes rebuild the tree (5 to 7 ms each, measured); Fireflies rebuild only the lights; hues, Color range, Glow, land color and shade only update uniforms. Logged in the Tree view: hue and Color range drags never rebuilt, and the colors changed on screen.

### [B211] The chunk view lags when dragging to pan · `wrong but workable`
**🔴 Open** · **Where:** not yet measured
- Dana, 2026-11-18: panning the chunk by drag feels slow and laggy.
- ⏸️ Deferred by Dana until after tree placement. First step then: time the frames during a pan (where the milliseconds go) before proposing a fix.

### [B212] No trees anywhere in an area the density map shows green · `blocks work`
**🟡 Not seen since 2026-11-26, cause never found** · **Where:** `generate` and `place` in `vegetation/treeScatter.ts`
- 2026-11-26: forests fill on the Main chunk (20,192 plants placed around the walker). If it returns, start from the log below.
- Dana, 2026-11-18: walked a long way on the Main chunk without one tree. Plant density view: green (trees can grow); its readout: 0 placed of 20,000, 237 tiles in reach, all empty, 0 skipped as steep or under water, 448 cells skipped as cold, dry or dark near the eye.
- So placement never reached `place()` in any tile, though the density map (same viability rule) says trees grow. Not diagnosed. Suspects: the expected count per cell (`crownRadius`, `cellArea`, the finished-species list since species build one individual per frame).
- Next: one log of vigor and expected count for the tile under the eye, then fix.
- Also seen earlier: trees placed only in a band at a patch edge (fixed by tree tiles), and an unproven cap case (20,000 reached by tiles behind the walker; the readout now shows "Tiles skipped by the cap").
- ![](screenshots/2026-11-18-no-trees-plants-readout.png) ![](screenshots/2026-11-18-no-trees-density-green.png)

### [B213] Walk mode laggy, worst in forests · `wrong but workable`
**✅ Fixed 2026-11-27** · **Where:** `voxel/groundCapture.ts`, `voxel/chunkMap.ts`, `scene/walkMode.ts`
- Cause (measured): copies from the graphics card back to the CPU. In Chrome each one waits for all queued GPU work, even after its fence signals: 1 s of a 7.7 s recording. Patch heights were copied for plants, rocks and the camera, the walk map copied its 256 KB image every few seconds, and the walk-mode fly-in redrew the height windows every frame.
- Fixed: plants and rocks read the drawn ground's height on the GPU (`[B217]` covers the CPU's own copy); the walk map draws straight from its render target; during the fly-in the capture centers on the landing spot, so it draws once (near window redraws 89 to 1, camera copies 57 to 4). Settled: 0 copies.
- The frame rate itself is `[B219]`.
- Dana, 2026-11-18: the sky animation (wind, clouds) looks laggy. Readout at that spot: 0 trees drawn, tree update 0.23 ms, frame 29.4 ms. Before trees loaded the same view ran 13.4 ms.
- Next: Debug view → Timing at that spot (switches each part off in turn: ground, water, sky, rocks, trees, shadows, color grade) to find the part.
- ![](screenshots/2026-11-18-no-trees-plants-readout.png)

### [B214] Gray band and striping in walk mode · `wrong but workable`
**🔴 Open** · **Where:** `nearestShore` in `scene/walkMode.ts`, the loading order
- 2026-11-26, measured once: the walk-mode start landed on a lake's surface, 1.4 km above its floor; the gray band was the water seen edge-on at eye level. The landing spot is chosen dry by the coarse map on purpose (an earlier fix), and the coarse map misses this lake.
- Dana, 2026-12-01: the striping shows whenever she lands with the walk map, and asked to stop landing on water. Measured in the test tab: not water (the walker 8 m above the drawn ground, water 29 km below); the band was patches still loading and cleared. TEMP `[landing]` log (water and ground 3 s after each landing) waits on her landings.
- Seen 2026-11-18 several times: a flat gray band across the view in walk mode, and vertical stripes on slopes, while ground patches load. Same family as the loading order (`[B192]`).
- Next: the `[ground]` console log (patches shown, wanted, heights, waiting) while it happens.
- ![](screenshots/2026-11-18-walk-striping-floating-rocks.png)

### [B215] Land plants under water, tide too strong · `wrong but workable`
**🔴 Open** · **Where:** `place` in `vegetation/treeScatter.ts`, `atmosphere/tides.ts`
- Dana, 2026-11-18: plants appear under water; no land plant should grow where water reaches, high tide and lakes included. Placement now skips only ground under the sea's base level.
- Agreed fix not built: skip ground below the sea at its highest tide and below a lake's level there; halve the tide strength (Dana: "it's causing issues").

### [B216] Floating rocks, not reproduced · `minor`
**✅ Fixed 2026-11-26** · **Where:** `shaders/props/rock.vert.glsl`
- Rocks now sit on the drawn ground in their shader, leaning with its slope, wherever the height capture reaches; placement only chooses where.
- Dana, 2026-11-18: rocks floating in the sky after the real-size change. Measured at five spots: 0 of about 18,000 rocks above the drawn ground, but that check uses the same lookup that placed them. Suspect: rocks placed while a patch was still loading.
- ![](screenshots/2026-11-18-walk-striping-floating-rocks.png)

### [B217] Trees vanished as the walker came near · `blocks work`
**✅ Fixed 2026-11-27** · **Where:** `GroundMirror` in `voxel/groundCapture.ts`, `recheck` in `vegetation/treeScatter.ts`, `fill` in `props/rockScatter.ts`
- Cause (measured): the CPU chose each plant's detail level from its height on the coarse map, which sat 0.11 to 1.5 km off the drawn ground (median 140 m). Near plants seemed far above the eye and got no level: 0 of 1,544 within 150 m drawn.
- Fixed: the capture's windows are shrunk on the GPU to cells of lowest and highest drawn height (8 m near, 78 m far) and only changed cells are copied back. Plants, rocks, the walk camera past its block and the orbit floor and picking read it. After: 1,916 of 1,916 drawn within 150 m.

### [B218] Plants' wind motion choppy, in visible steps · `wrong but workable`
**✅ Fixed 2026-11-27** · **Where:** `shaders/trees/tree.vert.glsl`, `vegetation/impostor.ts`, `shaders/props/rock.vert.glsl`
- Cause (measured on the GPU): positions were built in world space, hundreds of km from the origin, where 32-bit floats step 3 to 6 cm. The sway was rounded to those steps: at 844 km a vertex held still on 95% of frames, then jumped up to 3 px.
- Fixed: drawn relative to the camera (Unreal's translated world space, Cesium's relative to eye). After: it moves on 97% of frames in sub-pixel steps, as near the origin.

### [B219] Frames uneven in walk mode: the ground's pixel shading took most of the GPU · `wrong but workable`
**🟡 Mostly fixed 2026-11-28** · **Where:** `shaders/terrain/chunk.frag.glsl`, `voxel/ChunkPatchRenderer.ts`
- Dana, 2026-11-28: better but "not entirely" fixed; set aside for now. What's left: the far ground's tiny triangles (below) and her dense-spot test.
- Cause (measured with Debug view → Timing's per-part GPU sweep): the ground's pixel shader, 30 to 55 ms of GPU per frame, against 7 ms with the same geometry and a one-color shader. No single feature dominated; the cost was the whole shader at every pixel. Not the cause: overlapping patches (a depth pre-pass changed nothing), plants (about 3 ms). Tiny far triangles: 18% (far cells doubled, 55.5 to 45.7 ms), still open.
- Fixed: each patch's ground color is baked once into a texture and the drawn ground reads it (`[S99]`). Walk mode measured 12.8 to 15 ms of GPU per frame, 103 to 117 fps.

### [B220] The far height window's refresh copies 4 MB back each time · `wrong but workable`
**🟡 Built 2026-12-01, not yet tested by Dana** · **Where:** `GroundMirror.flush`, `GroundCapture.update` in `voxel/groundCapture.ts`, `scene/gpuRead.ts`
- The far window is redrawn whole each 100 m the eye moves (up and down too), and the mirror then copies the whole window: 12 in 3 s while the camera dropped, 1,006 ms blocked.
- Built: the 100 m refresh redraws without a copy back; strips gained by walking are gathered and copied at most every 1.5 s (`MIRROR_MIN_GAP_MS`); a new or changed ground still copies at once.
- Each copy stalled for two reasons: three.js's `readRenderTargetPixelsAsync` asks `getParameter` whether float pixels are readable, a synchronous round trip to Chrome's GPU process (78 to 82 ms); now `readTargetAsync` skips it. The final `getBufferSubData` still waits behind the GPU's queue (46 to 78 ms), since any call that needs an answer from Chrome's GPU process waits for its queued work (`getError` alone took 75 to 94 ms). Limiting frames in flight with a fence failed: Chrome reports fences late, and frames dropped to about 4 a second.
- Dana's profile, 2026-12-01: `getBufferSubData` still the largest item, 1.57 s of 25 s; landing with the map forces an immediate copy.
- Built 2026-12-01: ordinary copies now wait until the GPU has finished the frame before reading (a fence, polled without blocking); urgent copies still read at once. The real fix is no read-backs while walking, researched first.

### [B221] Leaf flutter near the camera measured from the coarse height · `minor`
**🔴 Open** · **Where:** the `near` factor in `shaders/trees/tree.vert.glsl`
- The flutter fades with distance from the vertex before the plant is set on the drawn ground, so close plants flutter or not depending on the coarse map's error there.

### [B222] Plant pictures don't sway · `minor`
**🔴 Open** · **Where:** `vegetation/impostor.ts`
- About 93% of plants on screen are pictures (16,324 of 17,586 in a forest), and they have no wind, so the forest past the nearest plants stands still and a plant stops when it turns into a picture.

### [B223] Plants switch to their finer detail too close, visibly · `wrong but workable`
**🔴 Open** · **Where:** `LODS` and `recheck` in `vegetation/treeScatter.ts`, `shaders/trees/lodFade.glsl`
- Dana, 2026-11-27: walking up to plants, they turn into the more complex geometry only when already close, and the switch is distracting. Not yet measured (the pixel thresholds per level and the fade band).

### [B224] Baked ground: moss missing, blurred, then shifting when turning · `wrong but workable`
**✅ Fixed 2026-11-28** · **Where:** `voxel/ChunkPatchRenderer.ts`, `biome/lifeGrid.ts`, `shaders/terrain/chunk.frag.glsl`
- Every patch first took the first patch's colors: three.js keeps the uniforms object a material compiled with, and the bake replaced it. Filled in place.
- No moss and straight patch edges: the life grid rewrites its textures in place, so the bake never saw it grow. It now counts its changes (`contentVersion`) and the ground re-bakes on each.
- Moss blurred up close: a bake texel is about 15 m and the moss pattern about 2 m. Only the moss's slow inputs bake now; the moss is drawn live (textures far, detail near).
- Moss shifting when turning: patches coming into view re-baked at a sharper size. The bakes now have their own fixed size and re-bake only when their ground changes (measured: 0 re-bakes while turning).

### [B225] Moss jitters while panning · `minor`
**🟡 Fix built, not tested by Dana** · **Where:** `lifeBreakup` in `shaders/biome/lifeLayers.glsl`
- Likely aliasing (unmeasured): the moss pattern's sharp 2 m spots are finer than a pixel further away. Built: its octaves fade by size on screen (`nyquistFade`, the terrain's band-limit, now shared in `noise.glsl`).

### [B226] Grass vanished while the light changed · `blocks work`
**✅ Fixed 2026-11-29** · **Where:** `updateLife` in `voxel/LandChunkCanvas.tsx`
- The life grid took its sunlight from the scene's light, so every light slider regrew life, re-baked the ground and redrew the height capture, and grass hid its blades while their ground redrew. Life now takes the sun from straight above: light is look-only. Logged and confirmed by Dana.

### [B227] Grass ended in a hard line along slopes · `wrong but workable`
**✅ Fixed 2026-11-29** · **Where:** `shaders/grass/grass.vert.glsl`, the grass block in `shaders/terrain/chunk.frag.glsl`
- A hard 50° slope cut (measured: switching it off filled the slope). Now grass thins from 35° to 60° (Unreal's slope-weighted landscape grass), its edge wanders with noise, and an Edge fade slider widens it.

### [B228] Draw distance re-placed every tree on each slider tick · `wrong but workable`
**🟡 Partly fixed** · **Where:** `TreeScatter.update` in `vegetation/treeScatter.ts`, `GroundCapture.update`
- The draw distance was in the trees' placement key, and the far height window redrew on every change. Now trees in reach are only added or dropped, and the far window redraws only at doublings. Dana, 2026-11-29: still not fixed; not yet measured what remains.

### [B229] Distance fade shrinks far objects instead of fading them · `wrong but workable`
**🟡 Fix built, not tested by Dana** · **Where:** the draw-distance fade in `rock.vert.glsl`, `tree.vert.glsl`, `vegetation/impostor.ts`
- Far rocks and plants shrank about their base over the fade band. They now dissolve with the detail levels' dither (`vDistanceFade`, `lodNoise`); small rocks still shrink over their size band.

### [B230] Fireflies floated above their trees and jittered · `wrong but workable`
**✅ Fixed 2026-11-30** · **Where:** `placeFireflies` in `vegetation/treeScatter.ts`, `trees/treeLights.ts`
- They used the coarse ground height while trees are lifted onto the drawn ground in their shader; now set on the drawn height. Their drift was rounded far from the origin; now drawn camera-relative, as the trees (`[B218]`).

### [B231] The Vegetation subsection was built without approval, off the design system · `minor`
**✅ Fixed 2026-11-29** · **Where:** `ui/Panel.tsx`, `ui/panels/BiomePanel.tsx`
- Tree line and Shore gap moved into the Biome section, each layer's controls into its own right-panel section (Trees, Shrubs, Grass), switches in their headers.

### [B232] Grass stays bright at night · `wrong but workable`
**🔴 Open** · **Where:** `shaders/grass/grass.frag.glsl`
- At Light intensity 0 the blade tips still read light against the dark ground (Dana, 2026-11-30). Not a glow; cause not measured yet (a suspect: the toon shade's lift, which doesn't scale with the light).

### [B233] Glow halo on the chunk is too faint · `minor`
**✅ Fixed 2026-11-30** · **Where:** `TreeBloom.setStrength` in `trees/treeBloom.ts`, `postRender` in `voxel/LandChunkCanvas.tsx`
- Measured: the halo ran at about 0.07. The chunk's halo is now 5 times the Tree view's, at a fixed strength so each plant's own Glow sets its halo, and dims to 20% by day (`CHUNK_BLOOM_SCALE`, `DAY_GLOW`).

### [B234] Shrubs glowed far more than trees at the same Glow · `wrong but workable`
**✅ Fixed 2026-11-30** · **Where:** `growth` and `ageGenes` in `trees/treeGenes.ts`
- Measured: growth was absolute size (trees against 20 m, shrubs against 6 m limbs), so 8 to 15 m adult trees glowed at about half their Glow while shrubs reached full. Growth is now the plant's own age; adults glow at their Glow in both views. Fireflies' counts use it too.

### [B235] Fireflies: slider did nothing, then none placed, then everywhere and too fast · `wrong but workable`
**✅ Fixed 2026-11-30** · **Where:** `placeFireflies` in `vegetation/treeScatter.ts`, `trees/treeLights.ts`
- None placed: the 40 m reach was measured in 3D from each plant's stored center, whose height is the coarse map's, up to 244 m off the drawn ground. Now measured flat along the ground.
- Everywhere and too fast: drift was a share of leaf size, which on chunk trees came to 7.6 to 7.9 m at about 5 m/s. On the chunk it's now capped at 1 m and a quarter of the speed (`FIREFLY_DRIFT_METERS`, `FIREFLY_DRIFT_SPEED`).
- Each firefly now flares, fades, stays dark and returns at another of its 4 spots on the canopy, worked out on the GPU from the clock (stateless particles).
- Still open: barely visible, `[B241]`.

### [B236] The species' Spread slider does nothing · `wrong but workable`
**✅ Fixed 2026-11-30** · **Where:** `generate`, `clusterIntensity` in `vegetation/treeScatter.ts`
- Spread now sets how tight each species' clusters are (a Thomas cluster process drawn by thinning). Cluster spacing comes from each species' own density: with a fixed 40 m spacing each cluster held under one plant and nothing clustered (Clark-Evans ratio 0.97 to 1.2); now 0.86 to 1.0 at Spread 0.3. Spread 0 and 1 not yet tested.

### [B237] Far grass picture: on bare ground and jittering · `wrong but workable`
**🟡 Fix built, not tested by Dana** · **Where:** the grass block in `shaders/terrain/chunk.frag.glsl`, `vegetation/grassField.ts`
- The ground's cover followed a looser rule than the blades; now the blades' own count times height. The picture was placed by world position, which rounds to about 12 cm far from the origin; now camera-relative (`vFromEye`, `uGrassCardOrigin`). Far tufts and patches (1.5 m, 6 m) added so a far meadow keeps a visible grain.
- 2026-11-30, the sharp line where blades thin out: it was the switch from every second blade to every eighth at one patch edge (16 times fewer), and the eighth blades sat on a near-regular grid that read as rows of dots. Now four levels (every 1, 2, 4, 8 blades; at most 4 times fewer per step), each kept blade spread across its whole block, and a wider blend between levels (`LOD_BLEND` 0.6). Dana: looks better. Still open: the far ground between blades reads pale, not grass.

### [B238] Glow slider re-placed the whole forest · `wrong but workable`
**🟡 Fix built, not tested** · **Where:** `syncSpecies`, `mapVersion` in `vegetation/treeScatter.ts`
- A look change bumped the species version, which tree placement watches, so every Glow or hue change re-placed all trees (Dana: "it adds trees in the distance"). Now a separate `lookVersion` that only the maps follow. Cause confirmed in code, not on screen.

### [B239] Everything lags in walk mode: the ground again · `blocks work`
**🟡 Partly fixed 2026-12-01** · **Where:** the drawn ground, `voxel/ChunkPatchRenderer.ts` (same family as `[B219]`)
- Not the grass: hiding all grass (blades and its ground color) left the frame at 21.1 ms both ways, and the blades past 120 m cost about 1 ms. Not the animation clock: wind, plants and clouds advance in real time.
- Measured by hiding one part at a time (mean frame time, three rounds): the ground takes the frame from 23.2 ms to 8.3 ms; water 1.4 ms, sky 0.5, trees, shrubs and grass about 0. Switching off the ground's shadows, biome color, moss and grass color changed nothing, and half resolution saved only 5 ms, so it is the ground's geometry (331 pieces, about 509k triangles), likely `[B219]`'s open far triangles.
- The glow halo adds about 5 ms (a second scene draw and 15 blur passes).
- The Debug view's Timing read 37 to 50 ms for the same still view and about twice the real frame time on this Mac, so it can't settle parts of a few ms.
- Dana, 2026-11-30, after the forest round: animation still looks stuck, uneven frames. Measured standing still: 21 to 23 ms average with frames up to 40 ms.
- Made worse by the forest round (`[S102]`), Dana's readout at 20:11: frame 57.6 ms (17 fps), 800 plants at middle detail and 2.93 million triangles (135 and 509k before), sun shadows 23.7 ms (every drawn plant also draws into the shadow map). Fix this first.
- 2026-12-01, at a forest spot: GPU-bound (our code 2 to 9 ms of a 26 ms frame). The ground's pixel shader held about 9.7 ms; its vertices are nearly free, and the triangle budget barely changes the count (CDLOD keeps about 21 patches per ring). Inside it the grass picture's tiling read the texture 9 times per pixel and cost about 3.7 ms even where its block was switched off by a uniform (register pressure: a large shader slows every pixel). Now Quilez's technique 3, two reads.
- Shadows while walking were redrawn every frame (the box followed the eye, and any plant's detail switch counted): now baked until the eye walks 30 m or plants are placed near it (`WALK_SHADOW_REBAKE_KM`, `shadowArea`); 4 redraws in 4 s of walking, was 133.
- Measured after: standing 26 to 20 ms a frame (frames over 40 ms 21 of 114 to 2 of 148), walking 30 to 18 ms (27 of 134 to 3 of 222). Dana: still uneven at times. What's left: the height copies (`[B220]`), then the ground shader's unused features compiled out per patch (shader variants, as engines' keywords and permutations).
- 2026-12-01, a forest slope on the Main chunk, 44 ms a frame, measured by hiding or flattening one part at a time: the ground's pixel shader about 21 ms (a one-color shader took the frame to 23 ms), its triangles about 9 ms (hidden: 14 ms), grass and trees about 1 ms each, the TEMP logs nothing (4 in 10 s). Drawn at pixel ratio 2 (6 million pixels, 2x MSAA): 1.5 took it to 33 ms. Standing still nothing grows (geometries, textures, objects flat).
- Ground cells follow the 8 px rule (2 to 16 px, none under 2, so no quad overdraw); levels 8 to 10 (24 cm to 6 cm cells, under grass) hold 1.23 of 3.16 million triangles, a secondary cost. The main cause is the pixel shader's cost per pixel.
- Built 2026-12-01: empty plant meshes are hidden (1,410 of them, about 10 ms), and the grass and moss shading is baked once per ground patch instead of every pixel, every frame, with moss skipped under grass over 90%. Forest spot: 36.4 to about 30 ms a frame, slowest 5% of frames 56.7 to about 40 ms. Next: a pixel ratio cap at 1.5x (measured 43 to 33 ms, needs `[B249]`), then unused shader features compiled out per patch.

### [B240] Parts of a near tree flicker · `wrong but workable`
**🔴 Open, unmeasured** · **Where:** suspects `lodFade.glsl` (two detail levels drawn together during their dissolve), overlapping leaf parts fighting for depth, or the new distance-fade dither
- Dana, 2026-11-30: a close tree's leaves and limbs flicker in patches. ![](screenshots/2026-11-30-tree-flicker.png)

### [B241] Fireflies barely visible · `wrong but workable`
**🟡 Fix built 2026-12-01, not seen at night** · **Where:** `trees/treeLights.ts`, `FIREFLY_SIZE` and `FIREFLY_BRIGHTNESS` in `vegetation/treeScatter.ts`
- Dana, 2026-11-30, after the fixes in `[B235]`: she barely sees them. In code: the chunk drew them at half the Tree view's size and half its brightness even at night, and each life began fading right after its flare.
- Built: brightness 1 (the Tree view's at night), size 0.75, each life held at full for half its lit time (`HOLD_SHARE`).

### [B242] A 72 ms frame when placement swaps in · `minor`
**🔴 Open** · **Where:** the swap in `TreeScatter.update`, `vegetation/treeScatter.ts`
- Measured once during a full rerun; placement work itself stays under 7.3 ms a frame, so the hitch is elsewhere (the swap's instance writes, the map rebuild, or garbage collection).

### [B243] Stands and clearings are the same on every planet · `minor`
**🔴 Open** · **Where:** `standNoise` in `vegetation/treeScatter.ts`
- The stand field's seed is a constant; it should come from the planet's seed.

### [B244] Glow sliders don't work at night · `wrong but workable`
**🔴 Open, not reproduced** · **Where:** `uGlow`, `uGlowScale` in `shaders/trees/tree.frag.glsl`, `postRender` in `voxel/LandChunkCanvas.tsx`
- Dana, 2026-11-30, at night. By day, typing Glow 1 for a species changed its 18 drawn leaf parts at once and full glow shows clearly up close; her case (night, dragging the slider) is still to rerun.

### [B245] Colors lose saturation at night · `wrong but workable`
**🟡 Fix built 2026-12-01, not seen by Dana** · **Where:** `keepNightChroma` in `shaders/terrain/terrain.glsl`, used by the ground, tree, grass and rock shaders
- Dana, 2026-12-01: at Light intensity 0 the colors look less saturated. In code: at night every surface became the dimmed, sky-tinted fill plus a fixed shade color.
- Built: as the light falls, the lit color is pulled toward the surface's own color at the same brightness (`NIGHT_KEEP_CHROMA` 0.7, inferred).

### [B246] Plant animation looks very slow · `wrong but workable`
**🟡 Partly fixed 2026-12-01** · **Where:** the sway in `shaders/trees/tree.vert.glsl`, frame rate (`[B239]`)
- The clock runs at real speed. The leaf sway ran at half Crysis's speed and big leaves at a third of that again (7 s swings on chunk trees): now `DETAIL_TIME` 1.0, `SLOWEST_PERIOD` 0.6.
- Dana, after: still slow. Her logs show long runs of frames over 100 ms (up to 416 ms) on her machine, 3 to 5 times slower than the test tab for the same scene: the frame rate, not the sway.

### [B247] Black frames while panning · `blocks work`
**✅ Fixed 2026-12-01** · **Where:** `readTargetAsync` in `scene/gpuRead.ts`
- The new read-back bound framebuffers raw; three.js's state cache skips a bind it thinks is done, so later draws went into the wrong target. Proven: the restored framebuffer differed from the bound one on 66 of 66 copies. Now bound through `renderer.state.bindFramebuffer`.

### [B248] Walking speed swings between very fast and very slow · `wrong but workable`
**🟡 Partly fixed 2026-12-01** · **Where:** `handleWheel` in `scene/walkMode.ts`; the 0.1 s step cap in `update`
- Every wheel event multiplied travel speed by 1.25 whatever its size, between 1 and 2000; a trackpad sends dozens per gesture (measured: 30 small events took it from 2000 to 2.5). Scrolling no longer changes it; the Speed slider and [ ] keys do.
- Still: a frame over 100 ms caps that frame's step, so walking slows when the frame rate drops (`[B239]`).

### [B249] Hiding the side panels costs about 9 ms a frame · `minor`
**🔴 Open** · **Where:** `setPanelsHidden` in `scene/Gumball.tsx`
- The view covers 1.78 times the pixels (21.9 to 31.2 ms). A pixel cap (dynamic resolution) fixed the time (22.8 ms) but the color grade kept its old size and drew a quarter-cut image; removed. To redo: set the grade composer's pixel ratio with the renderer's, then test full screen before the demo on a large screen.

### [B250] From afar, the forest doesn't follow the World Clock's year · `wrong but workable`
**🔴 Open** · **Where:** `densityMap` and `canopyMap` in `vegetation/treeScatter.ts`
- Past the draw distance the ground's forest color, and the grass thinning in the trees' shade, come from the density map, which knows nothing of the year. At year 0 the chunk still shows a full forest's color from afar. Fix: scale the map by how many plants stand there at the year, without re-placing.

### [B251] Evolution stalls a year jump for about a minute · `blocks work`
**✅ Fixed:** 2026-12-14 · **Found:** 2026-12-01 · **Where:** `buildNext`, `syncEras`, `reportEraBuild` in `vegetation/treeScatter.ts`, the wait in `clock/WorldClockDock.tsx`
- Each new era built 8 plants per species one a frame, so evolution was switched off.
- Fixed: evolved forms are built only at 5 key moments across the Trees bar, identical moments share one build, and builds are kept (`[S104]`). Play waits at a key moment behind a progress bar while its forms build, 30 ms of each frame, as Houdini's playbar waits for a cook. Measured: a second Play ran at 33 fps with no frame over 100 ms.

### [B252] Far trees flickered between two forms · `wrong but workable`
**✅ Fixed:** 2026-12-14 · **Found:** 2026-12-14 · **Where:** `eraEntry`, `syncEras` in `vegetation/treeScatter.ts`, `captureImpostor` in `vegetation/impostor.ts`
- Dana saw far trees flicker and some plants doubled. Measured: only near plants took their evolved form while far pictures stayed the design's, so plants crossing the line swapped back and forth, about 7,800 switches a second over 190 plants, and 620 crossfades mixed two different forms.
- Fixed: every plant takes its key moment's form near and far, and each evolved form has its own far pictures. Measured after: 0 switches standing still, 0 mixed crossfades.

### [B253] Full-size far pictures for each evolved form cost about 45 MB · `wrong but workable`
**✅ Fixed:** 2026-12-14 · **Found:** 2026-12-14 · **Where:** `EVOLVED_CELL_PIXELS` in `vegetation/impostor.ts`, `MAX_ERA_BUILDS` in `vegetation/treeScatter.ts`
- Full-size pictures per evolved form took about 45 MB each.
- Fixed: evolved forms' pictures use 128 px frames (Houdini's impostor example size), about 13 MB a form, at most 30 kept, least recently used dropped first.

### [B254] Two different trunks fade at one spot · `minor`
**🔴 Open, unmeasured** · **Where:** suspects a detail-level change (`LOD_CROSS_FADE`) or a generation turnover (`ageTo`) in `vegetation/treeScatter.ts`
- Dana, 2026-12-14: a dotted fade between two different trunks standing at one spot.

### [B255] Play slowed at each key moment, to 5 frames a second · `blocks work`
**✅ Fixed:** 2026-12-14 · **Found:** 2026-12-14 · **Where:** `shown`, `variantAt` in `vegetation/treeEvolutionRunner.ts`
- Measured: each year step took about 7 ms before the first key moment and 110 to 180 ms after it, with 20,500 plants. Each plant re-added its species' cover over all 1,024 cells to pick its form, every step.
- Fixed: each species' shown forms per key moment are worked out once when a run finishes (`shownCache`). Not remeasured.

### [B256] The 30-form cap doesn't limit memory · `wrong but workable`
**🔴 Open** · **Where:** `syncEras`, `MAX_ERA_BUILDS` in `vegetation/treeScatter.ts`
- Measured: 45 forms kept at one moment and memory from 290 MB to about 1 GB; the cap only drops forms no plant wants now. Planned fix: keep only the current key moment's forms and the previous moment's stand-ins, the cap removed.

### [B257] Dark stripes across trees and ground in walk mode · `wrong but workable`
**🔴 Open, unmeasured** · **Where:** suspects the sun shadow (acne or the baked area's edge) or a stale bake holding pre-evolution forms
- Dana, 2026-12-14: thin dark bands at one height cutting through trunks, leaves and grass.

### [B258] The timeline can't be dragged to millions of years · `wrong but workable`
**🔴 Open** · **Where:** `clock/WorldClockDock.tsx`
- The view zooms out only to the longest track, so a bar's end can be dragged a few thousand years at most; a long end can only be typed in Ends at year. Planned: the view zooms out while a bar's end is dragged past the edge.

## 🏗️ Architecture

*Structural problems, and limits tracked but not scheduled.*

### [B11] App.tsx became a five-feature monolith · `wrong but workable`
**✅ Fixed:** 2026-09-22 · **Found:** 2026-09-22

**Cause**
- Lighting, planet appearance, layers, painting and persistence had all accumulated as loose state directly in `App.tsx`, each wired in as it was built.

**Fix**
- One hook per feature, with `App.tsx` reduced to composition only.
- The standing rule came out of this: give a feature its own hook the moment it adds state, rather than accumulating and splitting later. Caught by Dana rather than done proactively.

### [B28] The planet's own detail was capped by the map
**🟡 Implemented, not yet visually verified** · **Raised:** 2026-10-13 · **Built:** 2026-10-17 · **Where:** `planet/PlanetPatchRenderer.ts`, `planet/planetPatches.ts`, `planet/planetPatchMesh.ts`, `shaders/planetPatch.frag.glsl`, `map/heightmap.ts`, `scene/SceneCanvas.tsx`

**What happened**
- The planet displaced from one 1024x512 map, so zooming into it revealed nothing past what that held. [B26] was the same cause.
- The land chunk didn't have this problem, since it read its own patch. The planet now gets the same treatment.

**Fix**
- The planet renders as patches that subdivide by camera distance (CDLOD-style, see `REFERENCES.md`), walking `patch.ts`'s existing quadtree, each patch baking and sampling its own small heightmap via `heightmapPipeline.bakeRegionToTarget()` (a new method, since the existing `renderRegion`/`renderDisplayRegion` each only ever hold one texture at a time, and the planet now needs many simultaneously).
- **Seam handling**: a restricted quadtree, no two same-face neighboring patches differ by more than one depth level, plus a physical skirt around every patch's edge to visually cover whatever gap a one-level difference (or an un-balanced cross-face boundary) still leaves. Full CDLOD vertex-morphing across every neighbor combination was the more complete alternative; this is the simpler, well-known mitigation, chosen given the scope of a single pass.
- **Cross-face seam balancing is now built** (2026-10-21), checked by an automated watertight topology test, and awaits Dana's on-screen test. It was a known gap before this.
- **Known gap**: Wireframe display mode isn't reimplemented for patches this pass, selecting it falls back to the old single-mesh planet (kept fully intact behind `USE_PLANET_PATCHES` in `SceneCanvas.tsx`, a real fallback, not scaffolding).
- A side effect worth knowing: the old pole/seam-unwrapping complexity in `planet/mesh.ts` (`SEAM_FACE`, `facePatches`, equirect UV unwrapping) existed specifically because of the lat/long tangent basis the single shared map needed. A patch's own cube-face-local tangent basis has no pole singularity and no wrap line at all, so this likely also resolves [B26], not just [B28], though that needs Dana's own visual confirmation, not asserted here.
- **Regression, 2026-10-18:** turning this on made the planet render almost entirely black with the whole app feeling frozen/unresponsive. Root cause not confirmed, strongest lead (noted in-code, `SceneCanvas.tsx`) is the per-frame patch reselect/rebake in `PlanetPatchRenderer.updatePatches`. `USE_PLANET_PATCHES` was set back to `false` as a working fallback (the old single-mesh path stays fully built either way, just hidden) rather than shipped broken. Still open: diagnose this for real, fix it, flip the flag back to `true`. This is what actually governs the planet's resolution ceiling, the 256 limit Dana's been seeing belongs to the old fallback mesh (`meshSegments`), not to this system.
- **Re-tested, 2026-10-19:** a diagnostic fork ruled out three real candidates for the blackness/freeze by checking actual Three.js source (scissor/viewport bleed, float-texture mipmap filtering, an LOD explosion at the default camera distance), and found one small, genuine, unrelated bug (`planetPatch.frag.glsl`'s bump gradient sampled `.r` instead of `.g`, the project's own elevation-channel convention, cosmetic only, not yet fixed). `USE_PLANET_PATCHES` was then actually flipped to `true` to get real output: the near-black/frozen regression did **not** reproduce.
  - What Dana saw instead: the Scene panel's stored default lighting values read as near-black on this terrain (not a patches-specific bug), and visible dark seams between patches, not aligning, "the main issue." The original 2026-10-18 report was most likely this same bad-default-lighting reading as "black," compounded by the choppy-load issue below reading as "frozen," not a deeper rendering bug, though this isn't asserted with certainty, only consistent with everything observed since.
- **Fixed, 2026-10-19: the chunk and planet didn't actually agree on lighting:** Dana: "the chunk looks dark, why don't they match, the chunk should be located where the planet is." Real cause: the land chunk always renders its patch flat with world +Y as "up," but the patch itself can be anywhere on the real sphere, with its own real outward direction.
  - The chunk fed the raw shared light vector straight in regardless, correct only by coincidence for a patch directly under the light. Confirmed by Dana's own empirical detail: the mismatch showed up "mostly" in light elevation, exactly the component measured against local up, so the most sensitive to this.
  - Fixed with `planet/patch.ts`'s new `patchLightDirection()`, the same East-North-Up-style reframing geodesy uses to re-express a direction at a point on a sphere (see `REFERENCES.md`): rotates the shared light vector by whatever rotation takes the patch's real surface direction to `(0,1,0)`. `LandChunkCanvas.tsx` now takes `patch` as a prop and uses this instead of the raw vector; `App.tsx` passes it through.
- **Reverted, 2026-10-20:** the rotation above made the chunk go dark whenever its current patch happened to face away from the light, real and physically consistent, but not what Dana wants: "it's located somewhere in space so it really doesn't matter... the chunk should always have light on it, but i should be able to tweak the lighting settings." The chunk is an inspection view, not a simulation of that exact spot's day/night side. `patchLightDirection()` removed entirely (now unused), `LandChunkCanvas.tsx` back to the raw shared vector, its own `patch` prop and `App.tsx`'s pass-through removed along with it.
- **Found the same turn, the actual remaining cause of chunk darkness:** independent of the above, the Scene panel's own default `lightDirY` was `-1` (light from *below* horizontal). The chunk's top surface always faces exactly `+Y`, so a negative `lightDirY` gives it zero real diffuse light, ambient only, dark by construction, regardless of rotation or direction logic. The planet never showed this, a sphere always has some surface facing any given direction. Fixed in `scene/sceneControls.ts`: `lightDirY` flipped from `-1` to `1`, sign only, same grazing character intended for the 2026-10-19 default otherwise.
- **Still dark after that, 2026-10-20: the real structural fix.** The sign flip wasn't enough: a grazing elevation (small vertical component relative to the horizontal ones) is reasonable *on the planet*, where a sphere always has some point facing closer to the light, but the chunk's fixed flat `+Y` can never get that, any sufficiently grazing shared elevation dims it, sign aside. Dana: "they can share all light settings, beside the elevation."
  - Fixed by actually splitting that one value: `scene/sceneControls.ts` gained `chunkLightDirZ`/`setChunkLightDirZ`, independent of the planet's own `lightDirZ`, defaulted to `0.7` (Dana's own found-by-testing value). `App.tsx` feeds the chunk this instead of the shared value; the Scene panel's "Light elevation" slider rebinds between the two by `activeViewContext`, the same established pattern already used for Radius/Size and Resolution.
  - Every other light setting (ambient, intensity, X/Y position, specular, shininess) stays genuinely shared, only elevation doesn't.
- **Also added, same turn, Half Lambert for the chunk's own diffuse term** (`shaders/chunk.frag.glsl`, Mitchell, "Shading in Valve's Source Engine," SIGGRAPH 2006, see `REFERENCES.md`): softens the falloff instead of hard-clamping to 0 at a 90° angle, so the chunk doesn't go fully flat/unlit on its "back" side the way plain Lambert can. Complements the elevation split above rather than replacing it, a safety margin for whatever elevation gets picked, not the fix for the structural problem itself.
- **Default specular lowered, 2026-10-20** (Dana: "too harsh"): `scene/sceneControls.ts`'s `specularStrength` default, `0.3` → `0`. Shared by both views, still a live, adjustable slider either way.
- **Changed, 2026-10-19:** the Scene panel's stored default lighting values (`scene/sceneControls.ts`) were visibly too dark against real terrain. Updated after the fix above landed, so judged against a chunk that actually agrees with the planet: `ambientLight` 0.12→0.26, `lightDirX` 1→1.6, `lightDirY` 1→-1, `lightDirZ` 1→-4.3.
- **Fixed, 2026-10-19: choppy loading:** `PlanetPatchRenderer.updatePatches` built and baked every newly-visible patch synchronously (a real GPU bake plus a `ShaderMaterial` compile each), so a burst of patches becoming visible at once (first load, especially) was a real spike in one frame. Fixed with a pending-build queue (`pendingBuilds`) drained at most `MAX_NEW_PATCHES_PER_FRAME` (4) patches per call, regardless of the camera-movement reselect throttle, so a burst spreads across several frames instead. Matches Unigine's own terrain-streaming docs, which cap tiles loaded per frame the same way (see `REFERENCES.md`).
- **The patch seams**, "the main issue" per Dana: dark gaps between patches, appearing mid-face (not at an actual cube-face boundary), so distinct from the already-known, already-logged cross-face seam gap below. A fork traced this to two separate, real, confirmed causes, not one:
  - **Fixed, 2026-10-19: a half-texel edge misalignment.** Each patch bakes its own heightmap independently, and a GPU samples a texture at each texel's own center, not its edge, so a patch's edge texel actually held the height for a point slightly inside the patch, not the true boundary.
    - Two neighbors each inset in opposite directions around what's meant to be one shared line, so even matching-resolution neighbors could disagree slightly right at the seam.
    - Fixed the standard way GeoTIFF/DEM tiling handles this exact "pixel is area vs. pixel is point" mismatch (see `REFERENCES.md`): `shaders/heightmap.frag.glsl` now remaps its region-bake `vUv` to land exactly on the true boundary at the first/last texel, via a new `uRegionSamples` uniform (the bake target's own resolution, set in `map/heightmap.ts`'s `bakeRegionInto()`).
  - **In progress, the bigger one, different vertex counts across an LOD boundary.** Every patch always uses a fixed 65 vertices per edge regardless of its own physical size, so where one patch is subdivided one level further than its neighbor, the neighbor's single edge spans the same physical distance the two finer patches cover with twice as many points. Every other one of those extra points exists on the finer side with its own real height and simply isn't represented on the coarser side at all, a classic T-junction crack, and neither side's skirt (which only extends its own existing edge points straight down) bridges it.
    - The established fix (de Boer's geomipmapping, see `REFERENCES.md`) is a triangle fan stitching the extra points down to the coarser edge. Broken into testable stages, built one at a time so Dana can confirm each before the next builds on it:
    - **Stage 1, landed 2026-10-20:** `planet/planetPatches.ts` gained `computeStitchFlags()` (new `EdgeStitchFlags` type), flagging, per patch, which of its four edges border two same-face neighbors one level finer. `planet/planetPatchMesh.ts`'s `buildPatchGeometry` gained a `stitchFlags` parameter, but only actually stitched the **top** edge that stage, on purpose, as the smallest first testable piece.
    - **Stages 2+3, landed 2026-10-20/21:** generalized to all four edges, plus the corner case (a patch with two adjacent edges both needing stitching at once), which de Boer's own technique doesn't cover on its own (it bridges one edge's 2:1 density change, not two meeting at a point).
      - `buildPatchGeometry` rebuilt around a corner-aware architecture: the four corners are now single shared vertices (not owned by either adjacent edge), each edge is its own strip between its two corners (plain or doubled density per its own flag), the interior stays a plain fixed grid one ring smaller than the full patch, and each corner's own small unit cell is triangulated as a fan from the corner vertex across however many points its two adjacent edges actually have there (4, 5, or 6, depending on 0/1/2 of them being doubled), reasoned through directly via worked examples for each case, then confirmed with an automated topology check (every edge in the combined surface+skirt mesh shared by exactly 2 triangles, except real free boundaries), run across 11 representative stitch-flag combinations including every pair of adjacent edges and all four at once: identical result in every case, 0 new topological defects relative to the unstitched baseline.
    - **Resolved, 2026-10-21:** a kept patch now rebuilds its geometry when a neighbor's depth changes (`[B39]`). Built, awaiting Dana's on-screen test.
- **Fixed, 2026-10-20: the planet's own Resolution slider silently stopped doing anything.** `meshSegments` only ever controlled the old single whole-globe mesh, which patches now hide in every display mode except Wireframe (patches don't have their own wireframe overlay yet, a known, separate gap, see `ROADMAP.md`). Dana: "the res slider isnt doing anything." Fixed in `ui/Panel.tsx`: the slider now disables itself for the planet outside Wireframe mode, with a description explaining why, instead of silently doing nothing.

### [B05] 📋 GPU compute for voxel meshing
**📋 Tracked, not scheduled** · **Raised:** 2026-09-23

- CPU meshing has a real ceiling: worst-case triangle counts at very high resolution risk crashing the tab from raw buffer size.
- Not adopted because Three.js cannot run both renderers at once, so it would mean migrating the entire app and porting every hand-written shader to a different shading language.

### [B04] 📋 Wireframe overlay doesn't track displacement
**📋 Tracked, not scheduled** · **Raised:** 2026-09-14

- The overlay is built once from undisplaced geometry, so it never follows the real terrain. Barely visible until terrain had real height; obvious now.
- Fix is to give it its own shader sampling the same heightmap.

### [B00] 📋 Design-system tokenization
**📋 Tracked, not urgent** · **Raised:** 2026-09-09

- Colors, lighting, camera distance and similar are scattered inline with no central place to adjust them. Each is flagged `TODO(DS)` until they move into CSS custom properties and a scene-config file.
