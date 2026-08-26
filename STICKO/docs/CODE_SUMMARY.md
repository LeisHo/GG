# STICKO — Code Summary

Status: see `../README.md` for how to run it and the full feature list; this
file is a quick orientation pointer into `deliverable/index.html`, not a
duplicate.

## File Map
Everything lives in `deliverable/index.html` (single-file architecture, see
`../.claude/CLAUDE.md`). Inside the one `<script>` block, top to bottom:

- **settings** — the object every dev-panel slider writes into; read live
  by the physics/behavior code every tick.
- **world setup** — `engine`, `platformTop`/`platformBottom` (static Matter
  bodies, rebuilt on height/thickness slider change), collision-filter
  category constants.
- **Figure** — the class for one stick figure. Constructor builds the
  6-part Matter body group (torso/head/armL/armR/legL/legR) + 5 joint
  constraints, and gives the torso extra rotational inertia
  (`Body.setInertia`) so limb-swing reaction torque can't spin it easily.
  Key methods:
  - `applyBehavior(dt)` — the per-tick state machine (`walking`, `idle`,
    `fleeing`, `gettingUp`, `falling`, `flying`; there is no separate
    `entering` state — a spawned figure just starts `walking` toward its
    entry target). Starts with a hard per-tick velocity clamp (tighter
    while controlled, looser while airborne) and a drift-recovery check
    that gently repositions a controlled figure that's ended up >160px
    from its platform's expected height, before running any state logic.
  - `applyLimbControl(phase, moving, speedMul)` / `moveTowardLocal(...)` —
    the procedural walk-cycle/idle-sway target offsets and the clamped,
    damped spring force that pulls each limb toward them. This is what's
    disabled while ragdolled. Vertical platform height is **not** held by
    an artificial spring — real Matter.js collision does that; an earlier
    version had a sign-inverted "hold height" force here that actively
    pushed figures through the platform (see PROJECT_PROGRESS.md session 2).
  - `settleAngle(body, angErr, decay, gain, maxAV)` (module-level helper,
    not on Figure) — the shared, clamped angular-velocity corrector used
    for torso-upright and limb-to-torso tracking everywhere. Don't
    reintroduce a raw `Body.setAngularVelocity(body, prev*decay + err*gain)`
    without a clamp — Matter expresses angular velocity per engine step,
    not per second, so an unclamped gain against a large error can spin a
    figure out in a handful of ticks.
  - `sendFalling` / `sendCatapult` / `punch` — the three click-triggered
    physics events; each toggles collision masks (via `departFrom`) and/or
    sets body velocities, nothing else.
  - `checkLanding` — proximity+low-speed landing detection, checked against
    *both* platforms (not just the intended one — a catapult that falls
    short still needs to land back on its origin platform), plus a `lost`
    fallback that snaps the whole figure (all parts together, preserving
    pose) back near the nearer platform if it ends up far past either one.
  - `draw(ctx)` — all rendering; reads body positions/angles only, never
    writes them.
- **spawning** — `spawnFigure()`, called from `stepBehavior()` (see render
  loop below) on the spawn-rate slider's interval, soft-capped at
  `MAX_FIGURES = 40`.
- **click handling** — `figureAt(x,y)` (Matter `Query.point` hit-test over
  every figure's parts), `triggerFlee(clicked)` (reaction/run-distance
  logic), and the canvas `click` listener that dispatches to
  sendFalling/sendCatapult/punch based on the clicked figure's state.
- **slider wiring** — `bindSlider(...)`, one call per dev-panel control.
- **render loop** — `stepBehavior(dt)` (spawn accumulator + every figure's
  `applyBehavior`) runs first using **real elapsed time** (`dtMs/1000`,
  capped at 100ms), then `Engine.update`, then a draw pass. All three run
  inside one `requestAnimationFrame` `tick(now)` loop. Earlier this used a
  Matter `beforeUpdate` event with a hardcoded `dt = 1/60` regardless of
  actual frame rate — under any throttling that assumption silently ran
  the whole simulation in slow motion; don't reintroduce a fixed-dt
  assumption here.

## Architecture
Rendering (`draw`) and physics/behavior (`applyBehavior` and everything it
calls) are kept as separate concerns in the code even though they're one
file, per `../.claude/CLAUDE.md`. `draw` never mutates a body; behavior code
never touches `ctx`.

The core trick the whole toy rests on: every body part always has its
physics joints; a figure is "controlled" (walking/idle) or "ragdoll"
(falling/flying) purely based on whether `applyLimbControl`'s corrective
forces are being applied that tick — there's no separate kinematic mode or
teleportation involved.

## Untouchable Systems
None formally designated — still early, single-developer. That said,
session 2 verified the following the hard way and they shouldn't be
casually reworked without re-testing live: the O(1) `normAngle`, the
`settleAngle` clamp, the removal of the vertical hold-height spring in
favor of real collision, and `checkLanding`'s both-platforms check.

## Gotchas
- **`window.innerWidth`/`innerHeight` can read `0` at initial script
  execution** in some embedding contexts. `resize()` is called through a
  small `initialResize()` retry loop (`requestAnimationFrame` until a
  nonzero size shows up) specifically because of this — don't replace it
  with a bare `resize()` call.
- **Matter.js angular/linear velocity is per engine step, not per second.**
  A raw `Body.setAngularVelocity`/large unclamped force gain that looks
  small on paper can spin or launch a figure out within a handful of ticks
  (measured: 0 → 2.8 rad in 11 ticks before this was fixed). Any new
  control force should go through a damped, clamped helper like
  `settleAngle` or `moveTowardLocal`, not a raw `applyForce`/`setVelocity`
  call with an untested gain.
- Force/impulse magnitudes are now live-verified stable (see
  PROJECT_PROGRESS.md session 2's stress test), but visual smoothness of
  the walk cycle/catapult arc/shadow look was never actually seen in a
  live-composited browser frame this session — worth a real look before
  assuming the *feel* is right, not just the mechanics.
- Changing the stickman-size slider does **not** resize already-spawned
  figures — it only affects ones spawned after the change. Live-rescaling a
  constrained Matter body group is nontrivial (joint anchor points are in
  local coordinates and would all need re-deriving) and was out of scope.
- Collision-filter masks are used to let a figure fall through the platform
  it's currently departing (tracked via `this.departFrom`) — if a figure
  ever gets stuck falling through both platforms, look at
  `setCollidesWithPlatform` / `checkLanding`'s `departFrom` restoration
  logic first.
- If a figure ever seems to "pop" to a new position without an obvious
  cause, that's very likely the 160px drift-recovery safety net in
  `applyBehavior` catching something — see PROJECT_PROGRESS.md session 2's
  note on this being a real but not fully root-caused fix.
