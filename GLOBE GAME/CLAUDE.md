# Living Globe — Project Instructions

See `docs/PROJECT_OVERVIEW.md` for the full design spec. This file only holds project-specific conventions that aren't already covered by `../CLAUDE.md` and `../Working_With_Me.md`.

## Scope discipline for this project

This is a for-fun experimental sim — explicitly NOT a data-driven application like WikiGlobe. Do not introduce:
- live external data, APIs, or databases
- a backend server
- WikiGlobe's data-acquisition architecture (HANDOFF/, Datalog/, build/.cache patterns) — those exist for a very different project shape and don't belong here

## File organization exception

`../CLAUDE.md` §11's default project skeleton (`data/raw` + `processed`, `scripts/active` + `archive`) exists to manage acquired/generated data and the one-off scripts that produce it. This project has neither — no acquisition, no data-generating scripts — so those folders are deliberately omitted, not missing. If that ever changes (e.g. a build step starts generating cached assets), add them then, not preemptively. The general principle still applies even without the folders: don't delete an experimental/scratch script once it's done its job — move it aside (e.g. a `scripts/` folder created at that point) rather than removing it.

## Build order

Follow the 9-phase plan in `docs/PROJECT_OVERVIEW.md` §16 in order: Globe → Grid → One organism → Food → Reproduction → Multiple species → Evolution → Environmental interaction → UI polish. Don't jump ahead to later phases before earlier ones are working — the point is to keep the sim interesting before it gets complicated.

## Architecture

Static, client-side only. No build step required unless a concrete need arises (e.g. bundling becomes necessary for module count/size) — start with plain ES modules + a CDN import for Three.js, and only introduce npm/bundler tooling if that stops being sufficient (this is a §0a-style call — flag it before adding tooling, don't add it preemptively).

```
index.html          entry point
src/
  main.js           app bootstrap, render loop
  globe.js          3D globe renderer (Three.js)
  grid.js           spherical grid (cells, neighbors, coordinate mapping)
  simulation/        organisms, food, environment, evolution rules (populated from Phase 3 onward)
docs/
  PROJECT_OVERVIEW.md   full design spec (source of truth for scope/behavior)
```

## Status

Phases 1-7 implemented and browser-verified over a real multi-minute run: interactive globe, geodesic grid (icosphere, 642 cells), trait-based organisms (speed/vision/size/maxEnergy/metabolism/reproductionRate/reproductionThreshold), reproduction with ±7.5% trait mutation and generation tracking, two species (herbivore: seeks food, flees nearby predators; predator: hunts herbivores, doesn't eat plant food), population cap (900) with graceful extinction handling. Balance was tuned once after a first live run collapsed to total extinction in ~92s (predator reproduction economy was too generous); the retuned version showed real oscillating rise/fall over a 3-minute run (herbivores 26→37→6→15, predators 4→5→0, max generation reached 5) with prey visibly recovering after the predators died out — matches the spec's stated predator/prey feedback loop.

Phase 8 (sandbox interaction) plus the speed-control slice of Phase 8/9 are implemented and browser-verified. Speed control: Play/Pause + 1x/5x/25x/100x, implemented as a requestAnimationFrame time accumulator (`main.js`) that batches multiple sim ticks per rendered frame at high speed rather than firing intervals faster — confirmed 100x moves ~120x more ticks in the same wall-clock window than 1x while the page stays responsive (a trivial `evaluate()` still returned in ~50ms). Tool bar: FOOD / SPECIES / MUTATION / REMOVE (new `src/interaction.js`), raycasting against `globeMesh` + `grid.cellAt()`. While a tool is active, `controls.enableRotate` is turned off so a click/drag on the globe is unambiguous — this is a deliberate UX tradeoff (no rotating while a tool is selected) rather than the click-distance/time heuristic, made so FOOD's click-and-drag painting and normal globe rotation can't fight over the same gesture; confirmed live that dragging with no tool selected rotates the globe and touches neither population nor food. FOOD (click or drag-paint, via new `food.js` export `addFoodAt`), SPECIES (click spawns a herbivore or predator via a toggle, using `species.js`'s base traits), and REMOVE (click finds the nearest alive organism within a hop-radius and kills it, same alive=false + scene.remove cleanup path as natural death) all confirmed live via direct state inspection, not just visual inspection. MUTATION creates a temporary marker + burst record; offspring born within 3 hops of it while the burst is active (80 ticks, ~32s real time at 1x — the tool's radius/duration constants live in `organism.js` since that's where `mutateTraits`/`tryReproduce` already are) get a much higher mutation rate (0.35 vs the default 0.075); confirmed the burst always lands on the exact clicked cell, and a live run produced one nearby offspring with visibly more trait deviation than the tightly-clustered non-burst offspring, though the sample was too small (n=1) for a real variance comparison — the mechanism is simple enough to be correct by direct code reading regardless. One real bug found via live testing and fixed: the stats readout only refreshed on a sim tick, so a REMOVE (or SPECIES spawn) didn't visibly update the organism count until the next tick ran — fixed by having `interaction.js` call back into `main.js`'s `updateReadout()` immediately after any tool action, and by splicing a removed organism out of `state.population` right away instead of leaving it flagged dead until the next tick's filter (matching the invariant the rest of the code already relies on: `state.population` only ever holds the current alive set outside of a tick's own internal sweep). A `window.__livingGlobe` debug hook (state/grid/camera/controls) was added for test/automation use, matching the `window.__wg*` convention already established in the Wikiglobe project.

Out of scope for this pass, left for later: environment zone painting (Fertile/Barren/Hot/Cold/etc.) needs a real environment-state system this codebase doesn't have yet. Next step is Phase 9 (inspector panel, visual-mode overlays, population history/timeline).

## Grid density (2026-08-19)

Grid subdivision bumped 3→4 (642→2,562 cells, ~4x — the nearest achievable step; icosphere subdivision only supports discrete ~4x jumps, there's no exact "3x"). Visual markers (organism/food mesh radii) scaled down ~2x to match the finer spacing. Interaction-tool hop-radii (MUTATION_BURST_RADIUS_HOPS, REMOVE_HIT_RADIUS_HOPS in organism.js/interaction.js) were doubled, since those are one-off user-click radii, not continuous AI behavior — safe to scale for "real reach" without touching ecosystem dynamics.

**Organism vision/speed were deliberately left at their original hop-values (herbivore vision 3.5/speed 1, predator vision 4/speed 1.3) — NOT scaled to match the finer grid.** This was the important, non-obvious finding from this pass: scaling vision+speed to preserve each organism's *real* angular reach seemed like the natural choice, but broke the ecosystem in every variant tried (full population collapse within a few hundred ticks, sometimes within 60). Root causes, found via live tick-by-tick tracing rather than guessing:
1. Doubling the *speed* trait pushed predator (1.3→2.6) and herbivore (1→2) across *different* integer rounding boundaries in the hop-count calculation, creating a real +50% predator mobility edge that never existed before (the original 1.3 vs 1.0 both silently rounded to the same 1 hop/tick).
2. Doubling *vision* made each predator's detection cone cover the same real solid angle as before, but with population also scaled ~4x, total predator coverage of the sphere compounds non-linearly (union of N independent cones) — 16 predators at doubled vision jointly covered an estimated ~72% of the globe at any moment (vs. ~27% for the original 4 predators), leaving herbivores almost no safe window to forage.

Leaving vision/speed at their original values turns out to be the *correct* invariant to preserve: each organism's real reach shrinks by the same factor the grid got finer, which exactly cancels out against having proportionally more organisms — the tuned Phase 5-7 dynamics come through intact.

**Population/food scaling was also more conservative than a literal 4x**, again based on what was actually verified stable rather than assumed: seed counts landed at 40 herbivores / 6 predators (up from 26/4, ~1.5x) and food target at 30 (up from 18, ~1.7x) with regen every 2 ticks (was 4). A full 4x population scale (104H/16P/72 food) was tried and tick-traced twice — it reliably collapsed the whole ecosystem within a few hundred ticks even with vision/speed reverted, apparently because early-game food consumption (100+ herbivores hunting near-simultaneously) outpaces what a proportionally-scaled regen rate can recover from before chronic undernourishment sets in. The 40H/6P configuration was live-verified stable over a 789-tick trace: predators naturally went extinct by tick~250 (same qualitative pattern as the original working test), and herbivores settled into a healthy oscillating equilibrium (19-29) for the remainder of the trace. Population cap raised 900→1000 (deliberately not scaled with cell count — cap cost is O(n²) per tick, and a much higher cap was never actually needed by the verified-stable population level).
