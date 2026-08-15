# WikiGlobe — Active Task Checkpoint

Last updated: 2026-08-15 16:30 EDT · Session: S-e551b7e4

Shared continuity checkpoint. NOT a full handoff — see `Wikiglobe/CHANGELOG.txt` (full history), `Wikiglobe/CODE_SUMMARY.txt` (architecture/limitations), and `Wikiglobe/CLAUDE.md` (project conventions/guardrails) for that.

## 1. What Claude is currently working on
This session (S-e551b7e4): maintaining the project's instruction system in `CLAUDE.md` (root) — most recently the ETA/TODO checkpoint system (Sections 1a/2). No WikiGlobe application code touched by this session.

Separately, a concurrent WikiGlobe implementation thread has been actively modifying app files today (`Project Deliverables/wikiglobe.html`, `events/wikiglobe-events.js`, `terrain/mountains-terrain.js`, `responsive/wikiglobe-responsive.css`) — status below is reconstructed from `CHANGELOG.txt`, not from this session's own work.

## 2. Prompts/tasks in progress
- This session: instruction-file maintenance only (no open implementation task right now).
- Implementation thread: mid-way through a 5-phase autonomous stabilization/refinement work order (Stabilization → Terrain → Filled Regions/Water → Occurrences → Lines/Transportation). Latest logged work (today) is category-specific event markers, not clearly tagged to a numbered phase in the changelog — treat "current phase" as unconfirmed rather than assumed.

## 3. Already completed (per CHANGELOG.txt, most recent first)
- Event markers: 6 categories (Olympics, FIFA World Cup, Music Festival, World Expo, Terrorist Attack, +1) given category-specific 3D visual treatment instead of a generic pin; particle-visibility bug and a lat/lng axis-swap positioning bug both found and fixed.
- Terrain coordinate-convention bug fixed project-wide (X/Z axis swap vs. three-globe's convention) — all 5 mountain ranges now individually clickable with correct names/elevations (previously only Caucasus worked).
- Phase 1 (Stabilization + UX): additive test-harness behavior, category-specific Clear buttons, dead-click fixes, raw-QID display fix, panel resize/drag, analytics panel collapsibility, brightness/rotation tuning — Gate-validated.
- Phase 2 (Terrain refinement): opacity fix, sidebar metadata verification, Gate-validated (clickability issue found here is what the later coordinate fix resolved).

## 4. Still pending
- Filled-region event polygons: explicitly not yet implemented (deferred per spec — see `Wikiglobe/CLAUDE.md`).
- Phase 3 (Filled Regions + Water), Phase 4 (Occurrences), Phase 5 (Lines/Transportation) of the stabilization work order: not confirmed complete.
- Full close-up visual re-verification of 5 of the 6 new event markers (confetti/wheel/explosion) — see Known issues.

## 5. Important decisions made
- Where two conflicting specs arrived (curated category list vs. list-free classifier), both were built as separate modes rather than picking one, per explicit user direction after the conflict was surfaced.
- New event markers reuse the terrain module's established raw-THREE.js-on-`globe.scene()` pattern and a `usesCustomEventMarker` flag extending the existing `usesAreaFill` exclusion convention, rather than introducing a new rendering approach.
- The duplicated (7x) buggy lat/lng→3D coordinate formula was consolidated into one shared helper during the terrain fix, instead of patching each call site.

## 6. Known bugs/issues
- Andes mountain-range card opens on click then closes almost immediately (Caucasus doesn't reproduce it) — traced to an existing, unrelated `globe.onGlobeClick` handler; not root-caused, left open by explicit instruction to stop once the coordinate fix itself was validated.
- 5 of 6 new event markers (all except Olympics) have the shared positioning fix mathematically verified but were not individually re-confirmed visually at close zoom in the final pass — markers may have been out of frame combined with their own particle/animation motion.

## 7. What should happen next
- Confirm/clarify actual phase status of the stabilization work order (3/4/5) before resuming it.
- Re-run close-up visual confirmation for the 5 unconfirmed event marker categories.
- Investigate the Andes click-closes-immediately bug (separate from the coordinate fix) if/when prioritized.

## 8. Browser verification performed?
Yes, for the implementation-thread work described above: direct browser-automation hit-testing (click-to-open-card), exact coordinate-math verification, and a full Phase 1/Phase 2 Gate pass (live pipeline + UI, zero console errors) are documented in `CHANGELOG.txt`. Not performed by this session (S-e551b7e4), which made no app-facing changes.

## 9. Current Claude session status
S-e551b7e4: idle on WikiGlobe app work; actively maintaining root instruction files only. No implementation task currently owned by this session.
