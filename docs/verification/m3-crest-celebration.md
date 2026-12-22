# M3 · Crest celebration

December 21, 2026 · branch `crest-celebration` from `c27e2f9e8c0a801104bf1007b8eb7d1e5bae50fb`, with the approved design committed as `a70436f`. Updated December 22 with the fixes for [the review of `2051f6c`](#the-review-of-2051f6c), and again with [the check before the merge](#before-the-merge). [Approved design](../superpowers/specs/2026-12-21-crest-celebration-design.md) · [Production note](../zones/Full-course-production.md#current-local-development-checkpoint) · [Browser check record](../zones/Records/74a1c21-f38bd5cb/Browser-checks.json)

The crest Pip touches now flies into Pip's raised left paw in 0.25 s and stays there, with Pip turned to the player, until the crest card closes. Crest pickups no longer add the pickup sparkle that froze above Pip while the card was up and then flew over the play view after Continue. That sparkle is the open finding "The crest pickup flash can remain above Pip on the held award frame" (`Browser-checks.json:976`).

The change belongs to the After path of the integrated entry, under the existing "Crest celebration" comparison switch. `produced()` returns false outside the integrated entry (`src/game/production.ts:172`, `src/game/comparison.ts:5`), so the catch and the hold never run in the ordinary M2 build or the illustrated Ember review. Pip's model file, `public/assets/hero/pip.glb`, is unchanged at 348,208 bytes.

## What changed

| File | Change |
| --- | --- |
| `src/game/art/crest-catch.ts` (new) | On the first frame of crest mode, a copy of the touched crest replaces it at the same spot, sharing its geometry and material. Over 0.25 s the copy eases into Pip's left paw with a 0.35-unit hop at mid-flight, turns to face the camera and shrinks to 0.62 of its world size. The paw grips the lowest ray 0.1 units past the wrist. The copy follows the paw every frame. It is removed as soon as the mode leaves `crest`, the switch is off, the paw is unavailable or the level is disposed. With reduced motion it starts in the paw, and lands there at once if the preference is turned on during the flight. While it exists, it claims the crest's `star` pickup effect. `crestStill()` (line 19) gives a crest held facing the path its lean, from Pip's heading alone. |
| `src/game/art/courier.ts` | With the new `hold` argument, the `celebrate_crest` phase stops at 0.61 (`CREST_HOLD`, line 15), the clip's second lift, about 0.7 s in. The turn to the camera and the follow-through read the same held phase, so Pip stays turned until the card closes. Where Pip faces the path instead, with reduced motion or with "Pip's salute" off, the phase stops at 0.41 (`CREST_STILL`, line 17) and the raised arm swings to the nearer side of the picture where Pip would hide the crest (line 329). The returned function exposes the left paw bone for reading. |
| `src/game/art/pip.ts` | The production courier receives `produced("salute")` as `hold`. `mountPip` exposes `paw` only while the production courier is the visible one (line 157). |
| `src/game/render.ts` | In crest mode with `produced("salute")` on, the renderer creates the catcher and drives it with the salute's own clock, the frame time capped at 0.05 s (lines 1614-1620). The catcher updates before `contacts()` runs in the same frame (line 1756), so it claims the crest's `star` effect on the touch frame and no pickup sparkle is spawned (line 1865). If the crest was earned in Before, its sparkle or particles are already on screen when the catcher takes over, and `contacts()` takes them back (line 1842). Coins keep their sparkle. `disposeLevel()` clears the catcher (line 2308). |
| `src/game/art/glints.ts`, `src/game/art/surface-bursts.ts` | Each pickup trail and particle records whether a crest made it, and `retireCrests()` ends only those. |
| `src/components/game/production.css` | In landscape the crest card stops 18% of the view's height short of the middle of the picture, but this limit never takes it below 14.5rem (line 226). Up to 780 × 500 the receipt and the pending notice use slightly smaller type (line 752). |
| `src/game/production.ts` | The descriptions of the "Pip's salute" and "Crest celebration" switches now describe the held turn and the catch. |

Each switch keeps one meaning. With "Crest celebration" on and "Pip's salute" off (`?p5=salute`), Pip catches the crest and holds it up facing the path. With "Crest celebration" off, crest pickups keep the original sparkle.

## Checks

| Command | Result |
| --- | --- |
| `npm run check:game` | Passed on a clean checkout of `bf89144`. Typecheck, lint with no warnings, and 790 of 790 game tests (779 before this change and 11 new). |
| `npm run test:lib` | Passed. 59 of 59. |
| `npm run test:scripts` | Failed as before this change. 633 of 652 passed. All 19 failing tests also fail on an untouched checkout of `a70436f`, and the inventory drift findings inside them (91 locations) are the same. That checkout also fails one more test and reports one more location, `glb/images/0`. Both appear only in a fresh checkout. The review's fixes changed nothing here: fresh checkouts of `2051f6c` with and without them print the same 20 failures. |
| `npx eslint` on the five evidence scripts | Passed |

The eleven new tests are:

- `src/game/art/courier.test.ts` · "The crest moment holds the second lift, turned to the player, until the card closes". The phase stays at 0.61 at 3 s, the paw's world matrix is identical at 0.75 s and 3 s, and the turn stays at full until play resumes, when it returns to zero. Without `hold`, the turn eases back and the paw moves.
- `src/game/art/crest-catch.test.ts` · five tests. They cover the quarter-second hop to paw size facing the camera with shared geometry and material, following the paw, including while Return waits for confirmation, removal on Continue, Pause, switch-off and a missing paw, reduced motion starting in the paw, and the claim limited to a caught crest's `star` effect.
- Five tests for the review's findings, each seen to fail on `2051f6c` first:
  - `src/game/art/courier.test.ts` · "With reduced motion the held crest is in plain view on every heading, and Pip neither turns nor moves". It poses the production model at 40 headings and draws sight lines from the camera's lowest, resting and highest pitch to 17 points of the crest. More than 60% must be clear of Pip.
  - `src/game/art/crest-catch.test.ts` · "With reduced motion the crest tips outward on the headings that put the paw behind Pip" and "Reduced motion turned on during the flight puts the crest in the paw at once, for good".
  - `src/game/tests/runtime/effects.test.ts` · "a caught crest takes back only its own sparkle, never a coin's" and "a caught crest takes back only its own burst, even after its slots are reused".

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

These captures are from the first round. The review's fixes change nothing at these sizes and headings. The check before the merge changed one of them, the hold without "Pip's salute", which now stops earlier in the salute.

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

## The review of `2051f6c`

The review of PR #15 reproduced four faults. [`review.mjs`](evidence/m3-crest-celebration/review.mjs) reproduces each one and measures it. It ran against two disposable worktrees on the integrated development entry, one of `2051f6c` and one of `bf89144`, which has the fixes. The clock, browser and renderer are those described above, with 50 ms frames standing in for a slow device. The script counts the pixels of the held crest drawn alone, then in its place in the scene, and leaves out those under the card. No run logged a browser console error ([`2051f6c`](evidence/m3-crest-celebration/review-prior.json) · [`bf89144`](evidence/m3-crest-celebration/review-fixed.json)).

### The card covers the crest

With a save pending, the card was wide enough to reach over the raised crest. How far depends on the frame time, because Pip is drawn where the frame ends, up to three ticks past the middle of the view at 20 fps. It also depends on the safe area, which pushes the card inwards on a notched phone. The table gives the share of the crest that `2051f6c` left clear of the card at Last Isle, approached from the left. The 20 fps figure is the worst of three starting distances.

| View | Saved card, 60 fps | Saved card, 20 fps | Pending card, 60 fps | Pending card, 20 fps |
| --- | --- | --- | --- | --- |
| 844 × 390 | 100% | 100% | 77% | 8% |
| 667 × 375 | 77% | 7% | 35% | 1% |
| 640 × 360 | 76% | 8% | 34% | 1% |
| 740 × 360 | 91% | 21% | 64% | 5% |
| 844 × 390, 47 px insets | 99% | 69% | 0% | 0% |
| 852 × 393, 59 px insets | 82% | 11% | 0% | 0% |
| 1024 × 768 | 95% | 35% | 95% | 35% |
| 1280 × 800 | 100% | 100% | 100% | 100% |
| 390 × 844 | 100% | 100% | 100% | 100% |

With the fixes every one of these runs leaves 100% clear. So do Last Isle from the right, Hidden Nimbus from both sides, Timber Trail with its own card, Top of the Rise with its left-hand card, taken in the air from both sides, and the reduced-motion still, 116 runs in all.

| Condition | `2051f6c` | `bf89144` |
| --- | --- | --- |
| Last Isle, 844 × 390, 20 fps, save refused | [Most of the crest is under the card](evidence/m3-crest-celebration/review-prior-last-isle.jpg) | [Clear](evidence/m3-crest-celebration/review-fixed-last-isle.jpg) · [after Retry](evidence/m3-crest-celebration/review-fixed-last-isle-retried.jpg) |
| Hidden Nimbus, the same | [Most of the crest is under the card](evidence/m3-crest-celebration/review-prior-hidden-nimbus.jpg) | [Clear](evidence/m3-crest-celebration/review-fixed-hidden-nimbus.jpg) |
| Last Isle, 852 × 393 with a notch, 60 fps, save refused | [The crest cannot be seen](evidence/m3-crest-celebration/review-prior-notched.jpg) | [Clear](evidence/m3-crest-celebration/review-fixed-notched.jpg) |
| Top of the Rise, 640 × 360, 20 fps, save refused | Not kept | [Clear of the left-hand card](evidence/m3-crest-celebration/review-fixed-left-hand.jpg) |

The narrower card was put through 14 campaign states at 11 landscape sizes from 640 × 360 to 1440 × 900, four of them with a notch. Nothing is cut off or off screen, and every action is at least 44 px. Everything fits without scrolling except the notice that the saved campaign no longer matches the session. It already scrolled at `2051f6c` on every landscape phone, usually with Retry save below the fold, and scrolls up to 20 px further at three of the sizes. Desktop sizes keep the card they had. At 1024 × 768 the card is 346 px wide instead of 394.

The two small-phone rules for the notice were loosened after `bf89144`, to match it anywhere in the card, because the `enlarged-text` branch moves it into a wrapper. All 154 cards measure the same with them. A trial merge of that branch at `d7d0dc2` also keeps the gap at every size, with nothing cut off.

### Reduced motion hides the crest

Pip does not turn under reduced motion, so on some headings the raised paw is behind the hat. The table gives the share of the crest clear of Pip at Lookout Lesson for each heading, `2051f6c` → `bf89144`. Heading 0 runs straight away from the camera and 90 runs to the right.

| Heading | Lowest camera | Resting camera | Highest camera |
| --- | --- | --- | --- |
| 0° | 82% → 100% | 81% → 100% | 92% → 100% |
| 22.5° | 53% → 100% | 59% → 100% | 98% → 100% |
| 45° | 15% → 97% | 32% → 98% | 95% → 99% |
| 67.5° | 0% → 77% | 33% → 87% | 97% → 97% |
| 90° | 15% → 94% | 50% → 99% | 97% → 100% |
| 112.5° | 65% → 98% | 81% → 100% | 89% → 100% |
| 135° | 87% → 100% | 89% → 100% | 91% → 100% |

From 157.5° round to 337.5° the still is unchanged, with 88 to 100% of the crest clear. The reported case, a walk into Lookout Lesson at 45° with the camera at its lowest, went from [17%](evidence/m3-crest-celebration/review-prior-still.jpg) to [97%](evidence/m3-crest-celebration/review-fixed-still.jpg). With motion on it shows 97% in both versions. On every heading Pip still faces the path, and neither the paw nor the crest moves once the pose has settled.

### Switching to After brings the sparkle back

The catch claims only pickup effects that have not been drawn yet. A crest earned in Before already has its sparkle on screen when After takes over, so the sparkle stayed beside the caught crest ([switched](evidence/m3-crest-celebration/review-prior-switched.jpg)) and flew over the play view after Continue ([continued](evidence/m3-crest-celebration/review-prior-continued.jpg)). With "Pickup glints" off, the crest's eight gold particles did the same.

`bf89144` takes back the crest's own effect at the switch ([switched](evidence/m3-crest-celebration/review-fixed-switched.jpg) · [continued](evidence/m3-crest-celebration/review-fixed-continued.jpg)). A coin pickup queued beside the crest keeps its sparkle, or its four particles, in both versions, and plays out after Continue.

### Reduced motion turned on during the flight

The preference was read only when the crest was created. In `2051f6c` a crest five frames into its flight was still on its way eight frames after the preference came on, at 0.64 of its size. In `bf89144` it is in the paw at 0.62 on the next frame and does not move again.

### Production bundles

`bf89144` was also built from a clean checkout, with the scripts described above ([record](evidence/m3-crest-celebration/review-built.json)). The integrated, Ember and ordinary M2 bundles passed the smoke at both sizes with no overflow, browser errors or warnings, and the integrated bundle matched its development baseline. The Ember and M2 bundles then loaded and played with a clean console.

On the served integrated bundle, `review.mjs built` measured the pending card at the 11 landscape sizes. Its width and its gap to the middle of the picture are the same as on the development server at every size. [`capture.mjs`](evidence/m3-crest-celebration/capture.mjs) repeated the desktop run and added three that the first round made only on the development server: portrait with a refused save, Return and Stay, [short landscape with a refused save](evidence/m3-crest-celebration/review-built-landscape.jpg), and reduced motion. No run logged a browser error. The desktop beats match the first round's, except that Pip has run one tick further (0.1 units) on the first frame after Continue.

## Before the merge

The pull request was checked once more at `08b249d` before it was merged. That found one more way for Pip to hide the crest, and one claim about the card that was too broad. The figures come from two sections added to [`review.mjs`](evidence/m3-crest-celebration/review.mjs), `facing` and `narrow`, on the integrated development entry with and without the fix ([`08b249d`](evidence/m3-crest-celebration/merge-prior.json) · [fixed](evidence/m3-crest-celebration/merge-fixed.json)). No run logged a browser console error.

### The hat hides the crest with "Pip's salute" off

With "Crest celebration" on and "Pip's salute" off, Pip faces the path with motion on too. Only the reduced-motion still had the lean, so the hat hid the crest on the same headings as in the still. Both now lean the same way. The lean is fitted to the still's pose, so this mix holds there too, at clip phase 0.41. With the lean at the old phase, 0.61, the worst heading had 59% of the crest in view by the test's sight lines, which ask for more than 60%. With Pip turned, the hold is unchanged. Only the comparison panel offers this mix.

The table gives the share of the crest clear of Pip at Lookout Lesson for each heading, `08b249d` → fixed.

| Heading | Lowest camera | Resting camera | Highest camera |
| --- | --- | --- | --- |
| 0° | 76% → 100% | 77% → 100% | 91% → 100% |
| 22.5° | 43% → 100% | 54% → 100% | 97% → 100% |
| 45° | 15% → 97% | 32% → 98% | 95% → 99% |
| 67.5° | 1% → 77% | 37% → 87% | 96% → 97% |
| 90° | 15% → 94% | 52% → 99% | 95% → 100% |
| 112.5° | 64% → 98% | 79% → 100% | 88% → 100% |
| 135° | 84% → 100% | 87% → 100% | 87% → 100% |

From 157.5° round to 337.5°, 88 to 100% of the crest is clear with the fix. A walk into Lookout Lesson at 45° went from [33%](evidence/m3-crest-celebration/merge-prior-facing.jpg) to [98%](evidence/m3-crest-celebration/merge-fixed-facing.jpg) with the camera at rest, and from 16% to 98% at its lowest.

The reduced-motion sight-line test in `courier.test.ts` now covers this mix as well. That case failed on `08b249d` first, with 53% of the crest in view.

### The limit on the card's width

The limit that keeps the card off the crest never goes below 14.5rem, which is 232 px at the usual text size. Where that is more than the room beside the crest, the card covers part of it. At 533 × 320 the card's normal width is already a little less, 224 or 229 px. That happens on phones under about 640 px wide in landscape and in small, nearly square windows. The smallest landscape size in the [interface plan](../superpowers/plans/2026-12-11-m2-stage6-interface-graybox-plan.md), 640 × 360, stays clear. It also happens with enlarged text, because 14.5rem grows with the text. The table gives the share of the crest clear of the card at Last Isle, approached from the left. The 20 fps figure is the worst of three starting distances.

| View | Saved card, 60 fps | Pending card, 60 fps | Saved card, 20 fps | Pending card, 20 fps |
| --- | --- | --- | --- | --- |
| 568 × 320 | 94% | 94% | 28% | 28% |
| 533 × 320 | 65% | 25% | 5% | 0% |
| 600 × 360 | 100% | 100% | 86% | 86% |
| 600 × 500 | 86% | 86% | 14% | 14% |
| 844 × 390, 24 px root text | 100% | 100% | 100% | 74% |
| 667 × 375, 24 px root text | 77% | 35% | 7% | 1% |
| 640 × 360, 24 px root text | 76% | 34% | 8% | 1% |

The 14.5rem stays. Without it the crest is clear, but more of the 14 campaign states push an action below the fold: 11 instead of 4 at 568 × 320, and 12 instead of 6 at 533 × 320. The comment in `production.css` and the design now state the limit. Enlarged text is still open, below.

### Checks before the merge

| Command | Result |
| --- | --- |
| `npm run check:game` | Passed on a clean checkout of `510a96e`, the fix. Typecheck, lint with no warnings, and 791 of 791 game tests, one of them new. |
| `npm run test:lib` | Passed. 59 of 59. |
| `npm run test:scripts` | Failed as before this change. 632 of 652 passed. The 20 failures are the 19 listed under [Checks](#checks) and the one that appears only in a fresh checkout. The same checkout at `08b249d` fails the same 20 with the same messages. It also failed "M3 waits for the bound music to decode and start, ignoring silent titles and unrelated foley" once, while the browser measurements were running. That file then passed five times out of five on its own. |
| `review.mjs`, the six original sections | The same as the [recorded run](evidence/m3-crest-celebration/review-fixed.json) for how much of the crest shows, and for each card's width and position. The photo, still and switch sections match exactly. Eight of the 154 cards are 14 to 16 px shorter here, seven airborne crests reach up to 0.3 points more or less, and one crest in the air is 0.003 units lower. |

The integrated, Ember and ordinary M2 bundles were built from the same checkout ([record](evidence/m3-crest-celebration/merge-built.json)). All three passed the smoke at both sizes with no overflow, browser errors or warnings, and the integrated bundle matched its development baseline. Each then loaded its title and played for 4 s at both sizes without a browser error. These checks ran on Windows, where `production-smoke.mjs` and `built-play.mjs` do not run as written, so a small driver called `buildStudy()` and `serve()` from `scripts/study-build.mjs` directly.

On the served integrated bundle, the pending card has the recorded width and gap at all 11 landscape sizes. `capture.mjs` ran at desktop size as before, with "Pip's salute" off ([held](evidence/m3-crest-celebration/merge-built-facing.jpg)) and with reduced motion. No run logged a browser error.

## Not covered

- All browser runs used headless Chromium with SwiftShader software rendering. Physical devices, hardware GPUs and frame time were not tested. The 20 fps frames and the notch insets were emulated.
- On the built integrated bundle, "Pip's salute" off is the only switch combination that was captured, and only the card was measured, not how much of the crest shows.
- Six of the 16 crests were observed: Courtyard Trail, Lookout Lesson, Last Isle, Hidden Nimbus, Timber Trail and, in the air, Top of the Rise. Apart from the Courtyard Trail walk of the first round, the diagnostic `pose()` placed Pip near each crest. The finale's card was measured, but its crest was not captured here. The review itself passed an airborne pickup and the finale.
- A dive or a long jump into a crest at 20 fps can draw Pip up to 0.63 units past the middle of the view, by calculation from the speeds. The card could still cover part of the crest then.
- Pausing with the card open removes the crest at once, but Pip stays in the raised pose until Resume. The pause menu covers Pip at 1280 × 800, 390 × 844 and 844 × 390. Photo mode, opened from that menu, shows Pip turned to the player with the raised paw empty. The code behind this is the same in `2051f6c` and was not changed.
- The dated browser check record and row A16 of `docs/zones/Shared-assets.md` were not edited. They describe the recorded comparison output `74a1c21 / f38bd5cb`. The paired World-views captures were not regenerated, because the tooling that produced them is not in the repository. The [production note](../zones/Full-course-production.md#current-local-development-checkpoint) points to this record.
- The far cirrus and foliage motion samples listed with the same finding, and the enlarged-text findings, remain open.
- On the first frame after Continue, every run shows Pip in the `run` pose, and 20 frames later Pip is idle 0.65 units toward −x, at x = −9.61. The cause was not investigated. It occurs in all five prior-version runs as well.
