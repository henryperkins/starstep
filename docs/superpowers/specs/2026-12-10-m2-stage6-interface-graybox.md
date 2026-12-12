# STARSTEP M2 Stage 6: interface and graybox acceptance

**Status: authorized for implementation by the owner on December 11, 2026, following explicit [M1 acceptance](../../verification/m1-device-matrix.md) on candidate `c06ff71`.** Candidate baseline: `397e2d28dd23b2fdb40f33bd332549712b45886a` (Stages 2-5 plus the background-audio follow-up). The unmodified clean-checkout M2 gate passed 10 of 10 on that baseline on December 11, and the evidence lost in the worktree cleanup was restored by a green rerun (`npm run verify:m1`, 08:59–09:04 UTC) before authorization ([readiness record](../../verification/m2-candidate-readiness.md)). The [Stage 1 lock](2026-12-10-m2-stage1-handoff.md) waiver for Stages 2–5 is unaffected. This authorization covers Stage 6 interface and graybox implementation only; preparing this spec and the [Meadow staging frame](../../preproduction/meadow-rise-keyframe.svg) does not authorize integration, a geometry freeze, a merge, or a release. That frame is not D8 approval.

**Art handoff:** [Approved v0.4 direction and production gates](../../preproduction/STARSTEP-Art-Production-Contract-v0.4.md) supersede conflicting art references. Stage 6 acceptance remains gated. The [live shot crosswalk](../../preproduction/README.md#live-shot-id-crosswalk) distinguishes GEOM and ART requirements; neither replaces human/device acceptance. MR-KF01 is staging only, not D8 approval.

## Experience and visual direction

First session: open onto Skykeep, move without reading a manual, learn at a safe obstacle, find the Meadow gate, reach the summit, and see what the earned crest changed back at the keep. A returning player can get back to the hub in one action. Keep the world visible: parchment surfaces for menus, ink for text and focus, restrained bronze for rewards, and teal for navigation and recovery. Reuse the `keep-*` palette and verify contrast on the actual backgrounds; a colored accent is never the only state indicator. Prioritize readable landings and inputs over animation.

| Surface | Layout and primary action |
| --- | --- |
| Title | Lead with STARSTEP, one sentence, and **Start** or **Continue**. Put **Controls** and **Settings** below; keep a clear view of Skykeep. |
| Play | Course/health at upper left, crests and pause at upper right, run counts beside them when relevant. One contextual hint or prompt in a safe lane. Center and landing area are for the world. |
| Pause | **Resume** first; **Course Journal**, **Settings**, **Controls**, **Restart course** and, outside the hub, **Return to Skykeep**. Warnings are actionable, not decorative. |
| Journal and settings | In-place panels with a heading, **Back**, and scrollable content. Phone: a single stack. Larger screens: course summary beside objectives in the journal; one labeled row per setting. |
| Reward and confirmation | Crest name and save state above immediate choices. Confirmation puts **Stay** first and describes the exact consequence before the committing action. |

## 6A - Title, Continue, and loading

- Keep the single game route and canvas. `src/components/game-canvas.tsx`, the existing game bridge, and `src/components/game-overlay.tsx` should project boot/ready/error rather than inventing a second save or session manager. Controls and settings are usable from the title after the relevant data is ready. One Start/Continue request per transition; no duplicate mounts on repeated presses.
- A known, durably loaded crest makes the primary action **Continue**, with the confirmed count. A new save shows **Start**. Both enter at the normal Skykeep spawn and preserve durable crests and preferences; neither resumes a course run, opens a reset flow, nor overwrites a save. A corrupt, future-version, or unavailable save shows its actual warning and **Play this session**, rather than implying new or durably loaded progress.
- Boot and any asynchronous course transition have an indeterminate status (for example, "Opening Meadow Rise") unless real progress is measurable. Stage 6 course transitions are synchronous and do not insert an artificial loading screen. Do not show fake percentages. Block gameplay input while unavailable. Surface the real renderer/load error with an actionable retry; retry reuses the recovery path and never clears storage. Preserve the context-loss recovery behavior.

## 6B - HUD and movement lessons

- Subscribe to the `src/game/store.ts` HUD projection, not the simulation tick. Keep health visible with a numeric accessible reading, show unique session crests out of 11, and label any difference from the durable count **Not saved yet**. Show ordinary coins in the active course and `n/8` while pursuing its red objective, including `0/8` once relevant. Preserve the current `0/1/3` gate thresholds and let the simulation produce the locked/available prompt.
- One small action cue at a time. At arrival teach move and look with the current device. Introduce tap/hold jump at Meadow's first terrace, approach timing at the chain, and recovery at C1/C2. At the optional Skykeep pads/wall pair and Meadow Timber Trail, show the actual device binding before takeoff. Give a brief successful-action cue only from simulation-confirmed feedback; walking around a lesson or reaching MP04 by a different move is not success. Do not make mastery a prerequisite for the summit or change saved progress for tutorials.
- Share the controls reference and prompt labels across keyboard, standard controller, and touch. Source bindings from `src/game/input.ts`; show e.g. `G`, controller north face button, or the touch action label on a ready gate. Priority: blocking save/error state, available interaction or locked requirement, then lesson. A hint never replaces a save warning or covers a required landing.

## 6C - Course Journal

Use `ALL_STARS`/course metadata in `src/game/levels.ts` and a presentation-only category/hint mapping keyed by crest ID. Cover all eleven IDs, without defining a second progression catalog or listing future objectives. The active course opens first; show course availability with its crest requirement when locked. Journal browsing never opens a gate.

| Course | Main route | Exploration | Collection | Movement lesson/mastery |
| --- | --- | --- | --- | --- |
| Skykeep | Over the Gate | The Courtyard Trail | - | Lookout Lesson |
| Meadow Rise | Top of the Rise | Behind the Hedge | Meadow Reds | Timber Trail |
| Ring Isles | Last Isle | - | Isle Reds | - |
| Ember Stair | The Vault | - | Ember Reds | - |

- Status has an icon and text: **Not earned** (not in `found`), **Earned this session - not saved** (`found` only), **Saved** (`durableFound`). **Locked** describes a course separately. Use a nonspecific hint such as "Look beyond the main route" for an undiscovered secret; no map pin or exact location by default.
- Run-only counts and checkpoint rank are not saved objective states. Keep red counts for the current run only, refresh statuses on acquisition/retry/read-back, and confirm that reload preserves saved entries but never claims the pending ones survived. Labels, hint disclosure, and status updates work without color.

## 6D - Settings

Use `requestUpdatePrefs()` and `PrefsRepository` for `starstep-prefs-v1`; do not write `localStorage` from UI components. Retain `starstep-save-v1.muted` compatibility; volume at zero is silent but doesn't toggle or rewrite that flag. Keep a separate actionable preferences warning, not a crest-save warning.

| Control | Behavior |
| --- | --- |
| Volume | Labeled slider, 0-100% (stored `0..1`), current value spoken/readable. Apply at commit (release, keyboard change or controller step), not one write per pointer frame. |
| Camera sensitivity | Labeled slider, 0.4x-2x, 1x default. Apply to existing look settings only, not movement or the chase geometry. |
| Reduced motion | Labeled toggle; suppress UI reward scaling and optional camera shake. Honor `prefers-reduced-motion` for presentation, even on a new profile. Keep the readable static reward and landing indicator. |

On denied/corrupt/future prefs, match the existing session-only application behavior and say the changes are not saved. Do not overwrite protected records. Verify read-back after reload with saves untouched. No remapping, handedness, dead-zone, quality presets, credentials or new storage versions in 6D.

## 6E - Pause, crest, and confirmation

- Panels are overlay state within title or pause, not new simulation modes. One modal owns input at a time. Back restores its opener in the parent panel; closing pause restores the playfield. Keep `Game`/`Sim` authoritative for pause, resume, transitions, rewards and saves.
- Acquisition pauses play. Show the name, count, saved or pending state, and any *new* gate unlock. **Continue exploring** and **Return to Skykeep** are available immediately, including during brief/skippable feedback; no timeout forces movement or return. On a save warning announce it once and keep it visible with retry. Never label a pending facade seal saved.
- Use the existing confirmation token, fresh-input, and retry commands. Return/Restart confirms when discarding unfinished red progress or uncollected Timber Trail qualification; ordinary coins, enemies and checkpoint rank don't trigger it. Save warning return shows **Stay / Retry save / Return with warning**. Failed retry stays; successful retry updates durability and returns to any separate run-loss confirmation without navigating. Returning with warning keeps session IDs and hub retry, but explains that closing or reloading may lose them. Cancellation returns to the invoking state. Repeated confirmation, held input or a simultaneous crest/portal must not cause a second transition.

## 6F - Input, accessibility, and layout

- Extend the existing dialog/menu helper instead of stacking controller pollers. Use real buttons and labeled native controls; consistent visible focus and logical DOM order. Tab/Shift+Tab trap only the active dialog, Enter/Space activate, Escape returns to its parent or cancels. Standard pad: D-pad/stick move focus, south face button activates, east face button goes back, left/right adjust a focused slider. Ignore release/reconnect-held activation until a fresh edge. Never transfer the same input from UI to gameplay on resume.
- At 1280 × 800 and 1280 × 720 the union of persistent, visible HUD/control surfaces must occupy **at most 20%** of CSS viewport area (measure their rendered rectangles, not the full-screen overlay containers). Check relevant long labels and warning states, and review the next landing independently of area.
- At 390 × 844, 844 × 390 and 640 × 360, respect safe insets, keep the left stick and right action cluster within reach, and move short prompts above or between controls as space allows. Every touch target is at least **44 × 44 CSS px**. No horizontal overflow, overlapping targets, or cropped modal actions; use internal scrolling. Test two-finger movement/jump, cancellation, orientation change and focus restoration. Don't reinterpret layout by viewport width alone when a player switches devices.
- Use visible text and shape for checkpoints, locked gates, red coins and save feedback. Announce meaningful changes (crest, checkpoint, locked requirement on interaction, write warning), not frame-level values or rotating hints. Verify 4.5:1 normal text and 3:1 large text, control boundaries and focus indicators against the rendered backgrounds. Muted and reduced-motion runs still convey every required cue.

## 6G - Evidence and acceptance

| Gate | Evidence required on the same candidate |
| --- | --- |
| Automated checks | Clean `npm run verify:m1`, `npm run course:check`, `npm run camera:m2`, and the 11-crest input-only replay with reload. Preserve the 5,460-tick eight-crest replay, its eight acquisition ticks, 13 contact episodes and the WP3 camera invariants. Retain install/test/build logs and recorded results, not just a pass claim. |
| Interface | Dev and built browser runs exercise new/returning/protected saves, start/continue/loading and recovery, all menu destinations, failed/successful prefs and crest retry, Cancel/Stay and fresh confirmation. Capture desktop, portrait, and landscape. Controller and touch automation supplement physical input, not replace it. |
| Rendered camera | Capture and review all 13 locked sightlines at both blueprint sizes. Recheck with the actual HUD and touch controls, stationary and moving. Inspect `GEOM/SK-V01` and `GEOM/SK-V01B` for the west-bypass cue, `GEOM/SK-V05` for KP05 tree clearance, `GEOM/MR-V02` for the landing disc, `GEOM/MR-V05` for the enabled portal and prompt, and `GEOM/MR-V06` for the launch edge, separation, first landing, brake margin, and missed-jump catch. `ART/MR-V06` is the recovery shot, not this mastery crossing. `ART/MR-V08` is the matching production shot. No WP3 near-plane overlap, misleading support silhouette or HUD-hidden mandatory landing. Camera fixtures are not route proof. |
| Human graybox | Fresh disposable save on keyboard/mouse, a physical standard controller, physical iOS Safari touch and physical Android Chrome touch (both orientations). Each modality traverses the seven slice objectives and four inherited objectives with legal inputs; verify gate refusal/admission, red counts, both checkpoints, mastery retry, portal/return, durable restoration and reload. Record SHA, device/browser, viewport, input, save outcome, retries, blockers and captures. No tuning from one outlier or fixture injection. |

Review time to first movement, gate discovery, and first summit without coaching. Record where a player gets stuck and close P0/P1 control, save, camera or traversal defects before freeze. The Stage 8 recruitment target and 24-vs-16 campaign decision are separate; graybox evidence does not replace them.

## 6H - Freeze and Stage 7 handoff

- After the preceding evidence is reviewed, sign off the exact SHA. Record ordered collision bounds and named support/marker anchors, camera settings and known limits, the legal replay IDs, before/after Skykeep seal states, and the [rollback](../../verification/m2-rollback-procedure.md) recovery point. If geometry must change, reopen the affected row with a justified diff and rerun the relevant fixtures and playthroughs; don't edit targets to make a gate pass.
- Stage 7 receives the accepted graybox, exact ordered extents, approved rest-pitch 0.32 Meadow reference (canonical Pip; D8 remains open), v0.4 controlling art contract and v0.3 technical schedules, target budgets, and representative screenshots with and without HUD. Review the paired four-proxy specimen separately from production hero/asset import certification. Concept composition is not permission to move a collider, extend a landing, retune movement or expose an unreleased objective.
