# STARSTEP · Outstanding Priority 5.2 and 5.3 production

**21 December 2026 UTC · Integrated M3 · Qualification paused**

The illustrated kingdom was merged into main at [c27e2f9](https://github.com/henryperkins/starstep/commit/c27e2f9e8c0a801104bf1007b8eb7d1e5bae50fb). Local main and the remote main ref were verified at the same commit. Production continues from this source.

Use the [living production register](Full-course-production.md), the [alignment record](Priority-5-Alignment.md) and the six owning asset records alongside this scope. The [browser checks](Records/74a1c21-f38bd5cb/Browser-checks.json), [source and build inventory](Records/74a1c21-f38bd5cb/Source-tree.json), [editable sources](Records/74a1c21-f38bd5cb/Editable-sources.json) and [alternate approaches](Records/74a1c21-f38bd5cb/Approaches.json) identify the supporting evidence.

## Current state

The 66 original zone recommendations comprise 14 retains, 39 refinements, three replacements and ten creations. All three replacements and ten creations have integrated implementations. Shared work adds 22 families.

| Register | Proposals | Implemented | Retained | Provenance open |
| --- | ---: | ---: | ---: | ---: |
| [Skykeep](Skykeep.md#current-production-register) | 14 | 12 | 2 | 0 |
| [Meadow Rise](Meadow-Rise.md#current-production-register) | 14 | 10 | 4 | 0 |
| [Ring Isles](Ring-Isles.md#current-production-register) | 12 | 9 | 3 | 0 |
| [Ember Stair](Ember-Stair.md#current-production-register) | 13 | 11 | 2 | 0 |
| [Crown of Skykeep](Crown-of-Skykeep.md#current-production-register) | 13 | 10 | 3 | 0 |
| [Shared assets](Shared-assets.md#current-production-register) | 22 | 20 | 1 | 1 |
| **Total** | **88** | **72** | **15** | **1** |

The three supplemental rows A02b, A18b and A20b track ledge contacts, HUD cues and credit illustrations within their existing families. Implementation and retention describe source state. Visual review, physical verification and owner acceptance remain independent.

The merged branch passed lint, typechecking and all 779 game tests. Its comparison archive contains 50 choices and 791 matched pairs across 203 scenes, with 24 playable rehearsal starting points. Each recording retains its source and browser identity. The latest integrated comparison was built at `74a1c21` / `f38bd5cb`. Main includes two subsequent lint-only source corrections. The current merged source requires its own output identity when the next production package is built.

An obsolete action in A08 is resolved in source. Meadow's recessed timber joint already fits both Crown carriages. `undercarriage` calls `joinDeck` in `src/game/art/crown-finish.ts`, the two fitted batches follow their existing supports, and `arcade.test.ts` checks both sets of pegs below the arrow clearance through full travel. M09 and C03 describe this implemented integration. Review peg visibility and both turnarounds during play.

## Recommended order

| Priority | Package | Current finding | Deliverable |
| --- | --- | --- | --- |
| 1 | Accessible presentation | Implemented in [PR #18](https://github.com/henryperkins/starstep/pull/18). Focused enlarged-text checks pass on the integrated built game ([verification record](../verification/m3-enlarged-text.md)) | Real phones, a real controller, Safari and Firefox, and the remaining matrix in later qualification |
| 2 | Pickup and crest flourish | The crest part is merged at `3da4fef`. The effect of a coin taken just before a crest can still linger on the held award frame | Coin effect that finishes during the award, with the remaining pickup evidence |
| 3 | Environmental motion | The shared breeze is merged at `f4666da`. Branch `living-scenery` moves the scenery that still stood still in play and records the sequences | The owner's look on a phone and a PC, above all at the cloud shade on Ring and Crown stone |
| 4 | Restoration and repeatable comparison evidence | Earlier seven-saved frame carried a sixteen-saved label and is excluded. Repeated Crown repaint needs a dedicated check | Correct confirmed-state views and stable repeated treatment changes on a pinned integrated output |
| 5 | Zone finish review | Five distinct zone identities are visible in the current archive | Review each zone's remaining visual questions on its actual routes and refine specific assets where evidence identifies a problem |
| Parallel | Provenance and cost accounting | A22 has recovered editable work but unresolved origin and usage rights. Performance observations are tied to historical outputs | Complete source recovery and record incremental production costs |
| Held | Integrated qualification and decisions | Existing owner-authorized pause | Run the existing evidence matrix when the owner resumes qualification |

## 1. Accessible presentation

**Implemented in PR #18. Physical devices remain for later qualification.** [A18](Shared-assets.md#production-a18), [A18b](Shared-assets.md#production-a18b), [A19](Shared-assets.md#production-a19), [A20](Shared-assets.md#production-a20) and [A20b](Shared-assets.md#production-a20b).

The journal, reward card, prompts, both credits pages, victory and collection now make room for larger text, and the [verification record](../verification/m3-enlarged-text.md) answers the evidence list below. The original findings and requirements follow.

The exploratory text-scale pass completed five of seven cases. At 24 px root text on a 640 × 360 emulated landscape display, the pending-save journal and credits stopped at comparison visibility assertions. Screenshots show clipped journal content and credit actions. A long retry label overflows its box, reward actions may require vertical scrolling, and a portrait journal tab is constrained. Some diagnostics also report intentionally visually hidden screen-reader text. Review those elements separately from real visual clipping.

- Reflow the journal heading, zone tabs, pending-save notice and scroll area so the next objective, remaining crest list and Back action stay reachable. Preserve the five illustrated course landmarks and status words.
- Reflow the reward warning, earned/saved tally, Retry save, Continue exploring and Return to Skykeep. Keep the visual separation of confirmed and pending crests and the active comparison switch.
- Reflow both credits pages and the victory and collection actions around the existing safe-area insets. Maintain keyboard focus, Next, Skip, Finish and the return to Pause or continued play.
- Reuse the existing components and atlas. The affected sources are `campaign-journal.tsx`, `campaign-journal.css`, `production.css`, `game-menu.tsx`, `rewards.tsx`, `victory.tsx` and `victory.css` in `src/components/game`.

**Evidence and completion.** Repeat the two stopped cases first. Run the remaining small-screen and pending-state cases at 16, 20 and 24 px root text using the existing desktop 1280 × 800, portrait 390 × 844, small portrait 360 × 640, landscape 844 × 390 and short landscape 640 × 360 fixtures. Cover fresh progress, a pending crest, a saved crest, the locked Crown, thirteen-crest victory, all sixteen and Pause credits. Check visible labels, reachable scroll regions and actions, horizontal fit, keyboard focus return, the existing touch target sizes and the live Before/After switch. Compare matching save bytes and game poses. Keep the prior failed captures in the record. Physical screen enlargement and real input remain part of later qualification.

## 2. Pickup and crest flourish

**Crest part merged. Coin pickups and further evidence remain.** [A05](Shared-assets.md#production-a05), [A15](Shared-assets.md#production-a15), [A16](Shared-assets.md#production-a16) and the associated [reward presentation](Shared-assets.md#production-a19).

The crest part was merged into main on 22 December 2026 UTC at [3da4fef](https://github.com/henryperkins/starstep/commit/3da4fefcb69c07f6721cf06513fc4b791f0f8da1). The touched crest now flies into Pip's raised paw and stays there until the card closes, and it no longer leaves a sparkle on the held award frame. The change sits under the existing `salute` comparison, and its [verification record](../verification/m3-crest-celebration.md) has the captures and checks. Two limits remain. The card can still cover the crest on landscape views under about 640 px wide or with enlarged text. Pausing with the card open leaves the raised paw empty, which Photo mode shows.

Coins and reds keep their original pickup effect, which is dated against the course presentation clock. `PresentationClock.step` advances that clock during play and title, and the crest award holds it. Consequently the effect of a coin taken just before a crest can still linger during the celebration and finish after Continue. The trail and mark last up to 0.31 s, and the particles shown with pickup glints off last 0.45 s. On the recorded 16-crest route the shortest gap from a coin to a crest is 0.33 s, at Behind the Hedge, so only the particles can linger on that route. The current ribbon and save indicator establish the earned or confirmed state independently.

- Let a coin's effect finish while the award is held, clear of Pip's eyes, cap, landing mark and next foothold. Reuse the current bounded instance mesh and pickup event. Age the optional flourish independently within the presentation layer if needed.
- Preserve the coin and red response, checkpoint signal, impact/recovery marks, celebration streamers and original save events. Respect reduced motion, optional pickup effects off, pending confirmation, pause and course transition. The static count, ribbon and confirmed/pending text carry essential information.
- The primary sources are `src/game/art/glints.ts`, `src/game/presentation.ts`, `src/game/render.ts` and `src/game/art/accents.ts`. Extend the existing `minting` comparison and keep the integrated appearance selectable. Measure any change to instances or draw cost. The merged crest change has no such measurement yet.

**Evidence and completion.** The merged record covers the exact pickup frame, held award and Continue at the Courtyard Trail, and the held award at five more crests, two of them in Meadow Rise. It also covers saved, pending, refused and retried states, reduced motion, and switching the comparison during the award. Still to capture are the approach and re-entry, ordinary gold and red pickup, the final crest, and Performance with optional effects disabled. Use the same play clock, camera, pose and reward state in each pair. Check that repeated presentation renders, switching and course disposal neither duplicate nor resurrect expired effects.

## 3. Environmental motion and atmospheric depth

**Breeze merged. Play-view motion built and recorded on a branch. The owner's look remains.** [A10](Shared-assets.md#production-a10), [A11](Shared-assets.md#production-a11), [A12](Shared-assets.md#production-a12) and [A21](Shared-assets.md#production-a21).

The shared breeze was merged into main on 22 December 2026 UTC at [f4666da](https://github.com/henryperkins/starstep/commit/f4666da). Its [verification record](../verification/m3-environmental-motion.md) covers the foliage, cloth and cloud samples that were pending. A review of 339 play views then found Ring Isles and the Crown almost still. Branch `living-scenery` answers it with eight changes under the "Living scenery" comparison: Ember's fires and smoke, specks in the air, rolling cloud seas, the Crown's pennants, cloud shade on stone, Ring's turning instruments, Skykeep's ivy and village flags, and scenery that carries on behind the ending. Its [verification record](../verification/m3-living-scenery.md) has the measurements and the 24 recorded sequences, which cover every row below in Free and Smart Follow.

The rest of this section is the original scope.

The recorded image tests establish visible motion in isolated regions of the fountain, mill sails, Ring clouds, lava and forge flywheel. The seven recorded regions used a 12-channel-level difference threshold. The selected far Crown cloud region changed by 0–27 pixels per interval and the valley cirrus region by 1–3. Reduced-motion intervals in these regions had zero pixels at that threshold. Small subthreshold differences are possible. These samples describe image changes rather than hardware frame time.

| Area | Complete the motion review |
| --- | --- |
| Skykeep | S07 and S11. Four streams and ripples, grass at the western bend, plant fans and weighted banners. Show the waterline and motion near a real approach, with the dry bypass clear. |
| Meadow Rise | M02, M04–M06, M08 and M14. Grounded trunks, varied crowns, matte fruit, hedge edges, grass contact and the distant mill. Compare still, walking and orbit views at the signed locations. |
| Ring Isles | R07, R11 and R12. Layered wisps and distant instruments over an actual boarding approach, including both ends of the shuttle travel. |
| Ember Stair | E06, E07, E11–E13. Lava currents, embers, furnace smoke and turning machinery alongside the fixed safe tread and kick cues. Preserve High-only optional heat. |
| Crown of Skykeep | C03, C07, C10–C12. Pennant hems, belfry silhouettes, layered sky and Sunwing activation. Isolate cloud movement clear of the traveling carriages. |

Use representative Free and Smart Follow views that bring the feature comfortably inside the frame. Keep the approved camera behavior. Select interior regions that exclude the image border, switch control, player and gameplay-driven platform motion where those would confound an ambient-motion measurement. Use a motion sequence and a separate still/disabled sequence. Inspect the whole moving view for distracting movement, silhouettes and landing contrast as well as the isolated region.

Reuse the existing wind, instanced foliage, sky, water, heat and restoration systems. Source owners include `wind.ts`, `fields.ts`, `fruitwood.ts`, `court-banner.ts`, `spring-fans.ts`, `high-air.ts`, `horizon-batch.ts`, `billows.ts`, `molten-rock.ts` and `crown-mist.ts` in `src/game/art`. Change a treatment where a representative sequence identifies a visual deficiency. Use the remaining cloud and foliage captures to establish what is already satisfied.

## 4. Restoration and repeatable comparison evidence

**Ready for focused software checks.** [S13 and S14](Skykeep.md#production-s13), [C10–C13](Crown-of-Skykeep.md#production-c10), [A17](Shared-assets.md#production-a17) and [A21](Shared-assets.md#production-a21).

The curated archive excludes the earlier `t14853` wall frame because its recorded state contained seven confirmed crests. Capture a correctly identified sixteen-confirmed wall view. Continue using the existing successful arrival, watched/skipped, save-failure and reopening evidence with its original identity.

- Sample the courtyard across 0–16 confirmed crests. Cover the first bed at 1, glow at 2, subsequent beds at 4, 6, 8, 10, 12, 14 and 16, pennants at 6, 11 and 16, confirmed-finale diadem and sky, and the all-sixteen collection frame. Label a seeded fixture separately from a played route.
- Compare minimum victory at 13, an arrival at 16, pending/failed finale at 15 confirmed, optional postgame crests, retry, continue and actual reopening. Compare normal, reduced-motion and skipped victory for the same confirmed IDs. Preserve earned, confirmed and pending distinctions in the HUD, journal, ribbons and world.
- Check repeated Before/After/Before and After/Before/After repaint of the Crown stone, stained glass and compass at identical held frames. The lint-only clarification keeps each canvas at its original width. Confirm predictable images, the prior texture dimensions, draw ranges and gameplay state after repeated switches.
- Build the next production package in the isolated integrated M3 comparison setup and bind the actual output inventory before recording. Update the local playable with the individual treatment and the integrated choice, keeping the earlier 41 studies, seven targeted refinements, 49 new choices and the raw prior recordings available.

Include the actual save fixture or play trace, camera and platform phase at each selected moment. Require the permanent restoration presentation to follow confirmed IDs across the different arrival paths. Where an animation is necessary to establish the change, retain the sequence as well as a representative still.

## 5. Focused zone finish review

The representative After images reviewed for this scope show the carved gates and restored seal wall, planted orchard and fitted terraces, cloudstone observatory shells, furnace-lined basalt, and the Crown's stained glass, compass and Sunwing. Use these current gallery views, the exact approved material reference and the original route/collision requirements as the review baseline. Prioritize Pip and the next safe landing, hazards and interactive surfaces, the intended route, collectibles, landmarks, immediate environmental detail and distant scenery in that order.

The shared character review covers [A01–A04](Shared-assets.md#production-a01), [A02b](Shared-assets.md#production-a02b), [A07](Shared-assets.md#production-a07) and [A13–A16](Shared-assets.md#production-a13). Check the animated invitation from the actual title layout, expression and costume details at chase distance, blink and scarf follow-through, short and long landings, ledge catch/climb/release, wall contacts, clean stomp versus hurt, recovery and celebration. Existing sequences cover many of these moments, including the touch-ledged approach in both emulated orientations. Review contact precision and readable separation at Performance and reduced motion. Compare grass, timber, crate, sand, stone and water contact responses where supported by the route. Retain the signed rig, 18 clips, existing input and movement timing, and the stable landing projection. Correct specific presentation issues identified in play.

| Zone and owning entries | Remaining review and conditional refinement |
| --- | --- |
| [Skykeep S01–S14](Skykeep.md#current-production-register) | Check the courtyard, gate labels and non-color symbols from oblique approaches, the western fountain path, roof and training routes, distant settlement silhouette and the seal wall from actual play distance. Inspect the restored courtyard against the empty one. Retain the signed gate and basin geometry. Refine light, contrast, readable trim or bounded planting when a specific view warrants it. |
| [Meadow Rise M01–M14](Meadow-Rise.md#current-production-register) | Compare grass and terrace treatment at the accepted R2 rest fixture and in live approaches. Verify soil and grass edges, fruit versus collectible red coins, hedge discovery in both directions, Moss warning and recovery, the Timber Trail leap and near-miss, M00 altar and summit. Keep the five supported trunks, M03 pivot, omitted M05 pair and signed deck/top markings. |
| [Ring Isles R01–R12](Ring-Isles.md#current-production-register) | Read pale safe tops, dark sculpted undersides, brass edges, compass and portal symbols, both moving-shuttle approaches and Nimbus from a small view. Review departure, arrival, wait, miss and recovery. The far shuttle end can leave a full-travel portrait frame. Record that sightline for the separate camera decision. Adjust art only where a specific remaining cue needs attention. |
| [Ember Stair E01–E13](Ember-Stair.md#current-production-register) | Review safe ivory treads against glowing lava, kick plates against dark masonry, flue and Twin Chimneys surrounds, the Vault approach and exit, Cinder Alcove and the occupied red sockets. Test the forge identity from gameplay distance, including grayscale and low quality. Keep machinery and fire subordinate to hazards and the next safe contact. |
| [Crown of Skykeep C01–C13](Crown-of-Skykeep.md#current-production-register) | Check the first three steps, both carriage turnarounds and their safe edges, both sides of the stained-glass shaft, belfry contrast, compass engraving, Sunwing silhouette and activation, and the return to the courtyard. Keep the existing moving supports, cyan marks, wing model, summit extents and confirmed-finale gate. Carry the earlier resumed-crossing discrepancy into qualification. |

The exact Meadow R2 file `ART-MR-V01-61adf95-rest-A-r2.png` has SHA-256 `8717400bec81439d276dbbc67c23d234c9fcdea1b8cd7c255c249f357d87432a`. The recovered copy was rechecked during this scope review. It is the 1920 × 1080 grounded rest fixture, without HUD, tick 0, effective 20 December 2026. Establish the material fit against this reference and use matched M3 play for the actual refinements.

All 39 proposed zone refinements, three replacements and ten original artwork items have implementations in the merged source. Further art work is focused on observed problems and meaningful polish in the existing assets. The production scope covers the existing five M3 areas and 16 crests, with the original gameplay, movement, controls, accessibility, progression and save behavior. Preserve Toon A, the approved geometry, prior owner decisions, original Pip design and export, the omitted trees, the standalone window, crenellation, rail, lantern, flower clump and loose rock deferrals, the retired bridge trim and the retired Crown export.

## 6. Provenance and incremental production cost

**Parallel work.** [A22](Shared-assets.md#production-a22) remains the one open provenance family. The original imported favicon and two promotional images retain their initial file identities. The recovered K03 raw basin and the reconstructed Blender 4.5.17 LTS scene match the original raw export exactly. A Blender 5.3.1 export has different ordering, with decoded geometry and paint checked against the runtime asset. The original authored scene and layered promotional sources still need documented recovery and origin/rights verification. Preserve the reconstruction and recorded runtime binding. Any replacement artwork arising from that provenance review can be separately scoped with its own comparisons and source record.

The existing Pip export is 348,208 raw bytes with 27 joints and all 18 animations, under the 350,000-byte ceiling. Retain its silhouette, palette, root and animation contract. Check the raw and transferred costs if presentation work changes its resources.

For each production adjustment measure incremental draw calls, triangles, geometry/texture/instance buffers and transfer when resources change. Reuse existing geometry, atlases, batched materials and settings. Record actual costs at comparable poses and on the pinned output. The standalone HTML file and compressed network transfer are different measurements. Protect startup, course loading and resource disposal. Keep scope-specific smoke checks and asset cost observations separate from the held integrated timing and soak runs.

## 7. Outstanding qualification and owner decisions

**Qualification remains paused by the owner.** Preserve [Performance.md](Performance.md), [Qualification.md](Qualification.md) and [Save-recovery.md](Save-recovery.md) and their historical evidence.

The next authorized qualification should use the actual reviewed integrated build. Three inherited technical investigations have priority.

- **First playable Skykeep.** Earlier shaped launch measurements met the scripted p75 thresholds, while a separate immediate-start phone-proxy diagnostic took 5.525, 6.208 and 5.92 seconds to observed motion. The texture worker and its fallback require independent current-output observations under normal, slow and unavailable worker conditions.
- **Ring timing.** A 219 ms interval appeared in the historical desktop development stability run. Host activity was also observed. Isolate first entry and the affected traversal on the compiled candidate before attributing a cause.
- **Resumed Crown crossing.** An earlier resumed run recorded six health where the comparison expected eight. Reproduce it from the equivalent confirmed save with the real carriage phase, both camera choices, input, approach and recoveries before classifying the cause.

| Budget | Required result on the qualifying output |
| --- | --- |
| Time to title, p75 | ≤3 s |
| Time to playable Skykeep, p75 | ≤5 s |
| Desktop frame time, p95 | ≤20 ms |
| Mobile frame time, p95 | ≤40 ms |
| Sustained mobile | ≥30 FPS |
| Compressed initial transfer | ≤3,000,000 bytes |
| Uncached course transfer | ≤4,000,000 bytes, shared costs tracked separately |
| Stability | ≥30 minutes with memory, thermal and resource-disposal evidence |

Use the existing qualification definitions and representative network conditions, preserving cold/warm startup, first-movement and per-area frame-interval observations as distinct measurements. Repeat all 16 crests in Smart Follow and Free with keyboard, a physical standard controller, iPhone Safari and Android Chrome in both orientations. Include default and lowest graphics quality, system and game reduced motion, grayscale, audio off, simultaneous controls, focus, thumb reach, rotation, recovery and interruption. Cover successful, denied and unconfirmed saves, retries and actual reopening, 13-crest victory, all sixteen and restored postgame.

P02 independent discovery still requires a first impression before coaching and an actual discovery, achievement, return and reload expectation. P03 illustrated play still requires real-input review of the character, course, contact and recovery. P04 technical evidence still requires the actual candidate's measurements. Only the four standalone phone material trials were waived. The earlier O01 material choice and D8 reference are effective.

Collect separate owner decisions for O02 camera, O02 controls, O03 illustrated opening, and the relevant asset, zone and final integrated visual reviews. Record the exact candidate, configuration, reviewer, feedback and scoped verdict. Existing acceptance decisions retain their historical scope.

## Package delivery

Each active production package should leave a coherent playable M3 integrated appearance with the individual Before/After control, matching camera, pose, movement, save state, moving-platform phase, graphics, elapsed presentation time and framing. Exclude irrelevant border and control pixels from visual measurements. Document the actual source and browser output, retained previous evidence, implementation, editable source, provenance, runtime binding, comparison treatment, verification, measured cost, remaining action, dependency, dated history and owner status in the appropriate zone record and Shared-assets.md.

The immediate production sequence is enlarged-text reflow, the remaining coin-pickup work, the owner's look at the living scenery, and corrected restoration/repeated-switch evidence. Follow with the focused zone review and finish any evidenced polish. Continue provenance recovery and incremental cost accounting alongside that work. The existing qualification hold governs when the complete integrated device and owner review resumes.
