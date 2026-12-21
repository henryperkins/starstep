# M3 · Crest celebration

December 21, 2026 · branch `crest-celebration` from `c27e2f9e8c0a801104bf1007b8eb7d1e5bae50fb`, with the approved design committed as `a70436f`. [Approved design](../superpowers/specs/2026-12-21-crest-celebration-design.md) · [Production note](../zones/Full-course-production.md#current-local-development-checkpoint) · [Browser check record](../zones/Records/74a1c21-f38bd5cb/Browser-checks.json)

The crest Pip touches now flies into Pip's raised left paw in 0.25 s and stays there, with Pip turned to the player, until the crest card closes. Crest pickups no longer add the pickup sparkle that froze above Pip while the card was up and then flew over the play view after Continue. That sparkle is the open finding "The crest pickup flash can remain above Pip on the held award frame" (`Browser-checks.json:976`).

The change belongs to the After path of the integrated entry, under the existing "Crest celebration" comparison switch. `produced()` returns false outside the integrated entry (`src/game/production.ts:172`, `src/game/comparison.ts:5`), so the catch and the hold never run in the ordinary M2 build or the illustrated Ember review. Pip's model file, `public/assets/hero/pip.glb`, is unchanged at 348,208 bytes.

## What changed

| File | Change |
| --- | --- |
| `src/game/art/crest-catch.ts` (new) | On the first frame of crest mode, a copy of the touched crest replaces it at the same spot, sharing its geometry and material. Over 0.25 s the copy eases into Pip's left paw with a 0.35-unit hop at mid-flight, turns to face the camera and shrinks to 0.62 of its world size. The paw grips the lowest ray 0.1 units past the wrist. The copy follows the paw every frame. It is removed as soon as the mode leaves `crest`, the switch is off, the paw is unavailable or the level is disposed. With reduced motion it starts in the paw. While it exists, it claims the crest's `star` pickup effect. |
| `src/game/art/courier.ts` | With the new `hold` argument, the `celebrate_crest` phase stops at 0.61 (`CREST_HOLD`, line 14), the clip's second lift, about 0.7 s in. The turn to the camera and the follow-through read the same held phase, so Pip stays turned until the card closes. The returned function exposes the left paw bone for reading. |
| `src/game/art/pip.ts` | The production courier receives `produced("salute")` as `hold`. `mountPip` exposes `paw` only while the production courier is the visible one (line 157). |
| `src/game/render.ts` | In crest mode with `produced("salute")` on, the renderer creates the catcher and drives it with the salute's own clock, the frame time capped at 0.05 s (lines 1614-1620). The catcher updates before `contacts()` runs in the same frame (line 1756), so it claims the crest's `star` effect on the touch frame and no pickup sparkle is spawned (line 1859). Coins keep their sparkle. `disposeLevel()` clears the catcher (line 2301). |
| `src/game/production.ts` | The descriptions of the "Pip's salute" and "Crest celebration" switches now describe the held turn and the catch. |

Each switch keeps one meaning. With "Crest celebration" on and "Pip's salute" off (`?p5=salute`), Pip catches the crest and holds it up facing the path. With "Crest celebration" off, crest pickups keep the original sparkle.

## Checks

| Command | Result |
| --- | --- |
| `npm run check:game` | Passed. Typecheck, lint with no warnings, and 785 of 785 game tests (779 before this change and 6 new). |
| `npm run test:lib` | Passed. 59 of 59. |
| `npm run test:scripts` | Failed as before this change. 633 of 652 passed. All 19 failing tests also fail on an untouched checkout of `a70436f`, and the inventory drift findings inside them (91 locations) are the same. That checkout also fails one more test and reports one more location, `glb/images/0`. Both appear only in a fresh checkout. |
| `npx eslint` on the four evidence scripts | Passed |

The six new tests are:

- `src/game/art/courier.test.ts` · "The crest moment holds the second lift, turned to the player, until the card closes". The phase stays at 0.61 at 3 s, the paw's world matrix is identical at 0.75 s and 3 s, and the turn stays at full until play resumes, when it returns to zero. Without `hold`, the turn eases back and the paw moves.
- `src/game/art/crest-catch.test.ts` · five tests. They cover the quarter-second hop to paw size facing the camera with shared geometry and material, following the paw, including while Return waits for confirmation, removal on Continue, Pause, switch-off and a missing paw, reduced motion starting in the paw, and the claim limited to a caught crest's `star` effect.

The 19 scripts-lane failures that predate this change are:

- CLI dry run is read only. An explicit new candidate cannot overwrite existing files
- CLI verifies archives and live inventory with no hero delivery
- December owner decisions keep the approved holds distinct and all five gaps bound
- a diagnostic file can exercise the CLI but cannot become a production hero
- accepts Excel CSV by ID with reordered rows, quoted notes, M3 footer and no automatic disposition
- an explicit individual disposition never certifies production or other proposed deferrals
- browser-smoke file I/O only touches guarded paths
- complete synthetic disposition coverage clears only the owner decision check
- every order has one home and the six sound IDs remain visible
- no historical changes, retains the one supplemental stairs sentence, exact archive and checkout hashes stay distinct
- only measured runtime fields reach the lookup, never source material or rights records
- order crosswalk keeps five approved gap bindings and excludes held and removed rows
- production preflight cannot succeed on missing Pip or with no manifest
- the earlier diagnostic generator blocks production with root as ancestor
- the earlier diagnostic generator blocks production with root as unweighted joint
- the inventory tolerates checkout line endings but rejects unreviewed locks and Lucide drift
- the playable inventory rejects drift in the renderer, menu, runtime modules or artwork
- the previous reviewed lock still verifies, but a partial semver update does not
- the reviewed lock and playable art support the inventory but cannot attest the signed game

The fresh checkout's additional failure is "repository packages agree on 57 M2 + 6 deferred M3 IDs, budgets, rig and clips".

## The crest moment in the browser

Two disposable worktrees of `a70436f` ran the integrated development entry (`vite dev --mode starstep-m3`) on loopback. One was unchanged and served as the prior version. The other had this change's seven files copied in. [`capture.mjs`](evidence/m3-crest-celebration/capture.mjs) drove Playwright 1.64 Chromium with ANGLE SwiftShader. After entering play, it paused the page clock and advanced one 16 ms animation frame per step. Each run held W until z < 14.95 and then A until crest mode, the Courtyard approach of the M2 interface check, which earns `keep-courtyard`.

Captures were taken 0, 7, 16, 47 and 127 frames after the touch (0, 0.112, 0.256, 0.752 and 2.032 s), on the first frame after Continue and 20 frames later. Desktop ran at 1280 × 800, portrait at 390 × 844 and the short landscape at 844 × 390. Both phone sizes used two device pixels per CSS pixel and were saved at CSS size. Thirteen runs recorded 95 beats, and no run logged a browser console error ([runs.json](evidence/m3-crest-celebration/runs.json)). Continue took effect on the next frame in every run.

| Condition | Prior version (`a70436f`) | This change |
| --- | --- | --- |
| Desktop, touch to catch | Not kept | [0 s](evidence/m3-crest-celebration/crest-desktop-touch.jpg): the crest at its world spot · [0.112 s](evidence/m3-crest-celebration/crest-desktop-catch.jpg): passing behind the hat · [0.256 s](evidence/m3-crest-celebration/crest-desktop-caught.jpg): paw size, Pip mid-turn |
| Desktop, 0.752 s | [Both paws up, white sparkle frozen above the hat](evidence/m3-crest-celebration/prior-desktop-hold.jpg) | [Turned to the player, crest raised in the left paw](evidence/m3-crest-celebration/crest-desktop-hold.jpg) |
| Desktop, 2.032 s | [Pip faces the path again, sparkle still frozen above the hat](evidence/m3-crest-celebration/prior-desktop-held.jpg) | [The same pose and crest position as at 0.752 s](evidence/m3-crest-celebration/crest-desktop-held.jpg) |
| Desktop, first frame after Continue | Not kept | [Crest gone, Pip faces the path](evidence/m3-crest-celebration/crest-desktop-continue.jpg) |
| Portrait, 2.032 s | [Sparkle frozen above the hat](evidence/m3-crest-celebration/prior-portrait-held.jpg) | [Crest held, clear of the card](evidence/m3-crest-celebration/crest-portrait-held.jpg) |
| Portrait, 20 frames after Continue | [A trail of sparkles rises over the play view](evidence/m3-crest-celebration/prior-portrait-continued.jpg) | [Clear](evidence/m3-crest-celebration/crest-portrait-continued.jpg) |
| Short landscape, 0.752 s | Not kept | [Crest held, clear of the card](evidence/m3-crest-celebration/crest-landscape-hold.jpg) |
| Reduced motion, desktop, 2.032 s | [Still white sparkle beside Pip](evidence/m3-crest-celebration/prior-reduced-desktop-held.jpg) | [No flight, sparkle or turn. The crest is in the raised paw while Pip faces the direction of travel](evidence/m3-crest-celebration/reduced-desktop-held.jpg) |
| "Crest celebration" without "Pip's salute", desktop, 2.032 s | Not kept | [Seen from behind, crest in the left paw](evidence/m3-crest-celebration/salute-only-desktop-held.jpg) |
| Original view (`view=before`), desktop, 0.752 s | Visually the same as this change | [The original centred card covers Pip](evidence/m3-crest-celebration/original-desktop-hold.jpg) |

In the pending-write runs, an override installed before the page loaded made every save write to local storage throw `QuotaExceededError`. The taller card ("1 earned · 0 saved · 1 pending", "Not saved yet" and Retry save) stays clear of Pip on [desktop](evidence/m3-crest-celebration/pending-desktop-held.jpg). Return opened the "Progress not saved" confirmation, which covers Pip. The game stayed in crest mode with the `celebrate_crest` pose, and after Stay, Pip still held the crest at 2.992 s in [portrait](evidence/m3-crest-celebration/pending-portrait-stayed.jpg). Continue then resumed play on the next frame.

In reduced motion, the crest rises with the paw through the existing 0.095 s pose blend from the run and then stays still. Pip never turns under reduced motion, as before.

### Production builds

[`production-smoke.mjs`](evidence/m3-crest-celebration/production-smoke.mjs) built and served the isolated QA bundles of the changed worktree the way `scripts/m3-browser.mjs` does. It used `studyEnvironment()` and `serve()` from `scripts/study-build.mjs`, and `npm run preview` with the same guarded environment as the build. The revision label in both bundles is `a70436f`, because the change was not committed. `scripts/browser-smoke.mjs` ran first against the development server as the baseline and then against each built bundle. It writes under `/workspace` on Linux, so its screenshots are in `/workspace/screenshots/crest-celebration/`, and the verdicts below keep those paths.

| Bundle | Build | Smoke at 1280 × 800 and 390 × 844 | Verdict |
| --- | --- | --- | --- |
| Integrated, development server | | HTTP 200, canvas and title text, no overflow, no browser errors, empty brand and auth warnings | [JSON](evidence/m3-crest-celebration/integrated-dev.json) |
| Integrated, built (`STARSTEP_QA_BUILD=integrated`) | 21.7 s, 44 files, output digest `f2c80ac5…` | The same, and `divergesFromBaseline: false`. The smoke waited for the production Pip model with the expected digest, illustrated Skykeep and an enabled Start ([title](evidence/m3-crest-celebration/integrated-built-title.jpg)) | [JSON](evidence/m3-crest-celebration/integrated-built.json) |
| Illustrated Ember review, built (`STARSTEP_QA_BUILD=ember`) | 21.3 s, 44 files, output digest `9dc7d2e1…` | The same. The fixed one-second capture shows the title still loading | [JSON](evidence/m3-crest-celebration/ember-built.json) |

Build times, sizes and full digests are in [builds.json](evidence/m3-crest-celebration/builds.json).

The same capture also ran against the built integrated bundle, served the same way ([`built-capture.mjs`](evidence/m3-crest-celebration/built-capture.mjs)). Production builds keep the read-only `snapshot()` probe that the capture reads, and the capture moves Pip with ordinary key presses. At desktop and portrait size, the built bundle recorded the same beats on the same frames, with the same modes and positions as the development runs, and no browser errors ([desktop record](evidence/m3-crest-celebration/built-desktop.json) · [portrait record](evidence/m3-crest-celebration/built-portrait.json)). The [caught crest at 0.256 s](evidence/m3-crest-celebration/built-desktop-caught.jpg), the [held crest at 2.032 s](evidence/m3-crest-celebration/built-desktop-held.jpg) and the [clear portrait view after Continue](evidence/m3-crest-celebration/built-portrait-continued.jpg) match the development frames by eye. The image files are not byte-identical.

The fixed one-second smoke does not show whether a bundle finishes loading, so [`built-play.mjs`](evidence/m3-crest-celebration/built-play.mjs) served the Ember review again and waited for the loaded title. It then pressed Start and let play run for 4 s. The same script built the ordinary M2 bundle with `npm run build` and the guarded local environment from `localEnv()`, ran the standalone smoke on it and repeated the play check. The M2 smoke passed at both sizes with the same criteria and empty warning lists ([JSON](evidence/m3-crest-celebration/m2-built.json)).

| Built bundle | Start enabled after | In play | Browser errors | Record |
| --- | --- | --- | --- | --- |
| Illustrated Ember review | 8.8 s at 1280 × 800, 7.3 s at 390 × 844 | Pip `idle` in the courtyard, 0 of 15 crests ([desktop](evidence/m3-crest-celebration/ember-built-play-desktop.jpg) · [portrait](evidence/m3-crest-celebration/ember-built-play-portrait.jpg)) | None | [JSON](evidence/m3-crest-celebration/ember-built-play.json) |
| Ordinary M2 | 8.6 s at 1280 × 800, 7.1 s at 390 × 844 | Pip `idle` in the courtyard, 0 of 11 crests ([desktop](evidence/m3-crest-celebration/m2-built-play-desktop.jpg) · [portrait](evidence/m3-crest-celebration/m2-built-play-portrait.jpg)) | None | [JSON](evidence/m3-crest-celebration/m2-built-play.json) |

Both bundles mount the craft Pip (`data-pip-model="craft"`), so the changed courier code does not run in them. The renderer's changed lines run every frame with the switch off.

## Not covered

- All browser runs used headless Chromium with SwiftShader software rendering. Physical devices, hardware GPUs and frame time were not tested.
- On the built integrated bundle, only the saved-crest desktop and portrait runs were repeated. The pending write, reduced motion, short landscape and switch combinations were captured on the development server only.
- One crest was observed: `keep-courtyard`, taken on the ground. Crests taken in the air, the finale crest and its card, crests on other courses and crests that turn to face the camera were not captured. The catch starts from the touched crest's world transform, and the unit tests cover a crest placed by the fixture course.
- The dated browser check record and row A16 of `docs/zones/Shared-assets.md` were not edited. They describe the recorded comparison output `74a1c21 / f38bd5cb`. The paired World-views captures were not regenerated, because the tooling that produced them is not in the repository. The [production note](../zones/Full-course-production.md#current-local-development-checkpoint) points to this record.
- The far cirrus and foliage motion samples listed with the same finding, and the enlarged-text findings, remain open.
- On the first frame after Continue, every run shows Pip in the `run` pose, and 20 frames later Pip is idle 0.65 units toward −x, at x = −9.61. The cause was not investigated. It occurs in all five prior-version runs as well.
