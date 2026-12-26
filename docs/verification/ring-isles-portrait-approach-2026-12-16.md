# Ring Isles on the portrait approach

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../scripts/README.md) for all development and testing.

16 December 2026 · Local experiment against `818a15d210df061628972b24aa0c5ea58cad14a0`

**Keep the current camera as the default.** The ordinary approach loses Ring Isles just as the route hint expires. The wider view keeps the destination and lock or check mark in sight, but Pip shrinks substantially. Test this tradeoff uncoached before considering adoption. Retain the revised limestone, provisional toon A and Balanced. Matte B stays a material reference.

Open `Review.html` in the extracted local packet. It starts at tick 3100. Play runs both sides in one video. The view selector enlarges either side. The two playable titles are `Baseline.html` and `Side-room.html`. The games preserve the shell's font and branding links. The comparison data and video are local. The package and its ZIP are under `artifacts/game-qa/m2/ring-818a15d/`, outside Git.

## What the player encounters

At 390 × 844, DPR 1, the four-crest run stays west of the central bay while moving north. The camera yaw stays at zero. At tick 3100 Pip is about 3.27 units left of the gate and only 1.61 units south of it. The face has moved past the right edge. The late right turn brings it back just before interaction. The zero-crest run follows the same path.

| Observation | Default | Wider view |
| --- | --- | --- |
| Full horizontal tablet in the 2950–3143 window | Through 2961 | All 194 ticks |
| Fully outside the viewport | 3061–3133 inclusive, 73 ticks or 1.217 s | None |
| Longest interval with zero measured tablet pixels outside HUD | 3059–3133, 75 ticks or 1.250 s | None |
| Name and state regions fully present | 2950–2971 | 2950–3143 |
| First fully present sample to prompt | 190 ticks or 3.167 s | 190 ticks or 3.167 s |
| Uninterrupted lead through prompt | 0 ticks | 190 ticks or 3.167 s |
| Projected tablet width in view when the prompt appears | 28.91% | 100% |
| Visible tablet pixels outside the HUD at 3100 | 0 | 15,777 |
| Projected 1.16-unit body height at 3100 | 159.8 px | 77.2 px |

The hint “Take the middle gate to Ring Isles.” was last present at 3052 in the four-crest run. At 3140 both runs first set proximity and display the destination. Four crests yield “Enter Ring Isles” with “Opens at 1 crest”. Zero yields “Need 1 crest” with “Ring Isles”. Interaction at 3144 enters `clouds` or announces “Ring Isles needs 1 crest” and stays in `keep`. Both versions agree. The prompt supplies identity and state once close. It cannot explain the preceding gap.

The 73 and 75 tick observations count different things. At 3059 the projected polygon contains eight pixel centers with no measured contribution. At 3060 a subpixel sliver contains none. At 3061 the entire projected width is gone. The first positive contribution returns at 3134. These are fresh full-HUD measurements of the revised build. The independent review of both limestone revisions remains separate.

In the paired footage I can read the name and identify the mark at 3100 in the wider view. At 3140 I can see why the default relies on its prompt. Only the start of the name is in frame. The smaller Pip and landing disc in the wider view make close movement harder to inspect. A separate live keyboard walk at x ≈ −3.81 and z ≈ −6.83 still cropped the tablet on the right. At x ≈ −2.43 along that same line it fit. See `verification/interactive/`. These observations apply to these runs. A first clear sample is a window boundary, not a measured time of recognition.

## Controls and route checks

| Paired case | Result |
| --- | --- |
| Saved early turn, available and locked | The name and state fit from the first sample at 2880 through 3072. The prompt starts at 3068, giving at least 188 ticks (3.13 s) of lead. Pip overlaps the cost area at the prompt. The recordings finish at 3073 without an interaction. Both projections agree. |
| Landscape 844 × 390 and desktop 1280 × 800, both states | No missing tablet frames. Same projection, prompt at 3140 and outcome at 3144. Same resolved input as portrait. |
| Free and reduced motion | Both use Free and retain the 73-tick crop. No projection change. Reduced motion uses saved preferences with the Free input stream. |
| Meadow Rise and Ember Stair | Identical projections. Meadow first appears after the initial 37 ticks and prompts at 255, with entry at 259. Ember starts outside for 36 ticks, prompts at 4524 and allows or denies entry at 4528. Its full name and mark do not stay clear through the prompt. |
| Manual look | Q then E starting at 3021, followed by release and recenter. Manual hold runs through 3097. Yaw follows the same inputs. The wider projection eases out by 3054. Looking away can still remove the sign. |
| Jump and reversal | Airborne 3021–3043. Both land on support 0 at 3044 and walk forward again. Position, support, view and shake agree. |
| Turn west instead | Leave the shared path after 3120. Both show Meadow Rise at 3154 and enter Meadow at 3171. The widening lingers briefly as Pip moves west. The pixel trace continues to track Ring Isles. |

The full set contains 16 pairs, 2,800 sampled ticks per variant and 1,400 paired video frames. The comparisons check input hashes, state digests, course, positions, velocity, support, proximity, interaction, announcements, HUD strings and rectangles, yaw, pitch, eye, look and view matrices. No new total tablet disappearance was measured. Sampled Pip body points and landing centers remained onscreen outside the HUD. No near-plane intersection was observed. These point checks do not establish every silhouette pixel. The standard campaign suite also checks actual silhouettes at its own sample points.

## Experiment and scope

The [camera review](../preproduction/stage7/camera-controls-review.md) permits local experiments. The new projection is installed only in the disposable diagnostic World and the explicit portable build. The production entry has no import or setting for it. Rebuilding without the flag reproduced the baseline HTML byte for byte.

After the existing chase solution, a smoothly weighted off-axis view expands toward the courtyard center in narrow Smart Follow views. It depends on aspect, facing, ground and position relative to the middle bay. It does not select an objective. It holds during a normal jump and eases back during a manual look or retreat. A near-plane intersection cancels the expansion. The camera eye, look target, movement basis, steering, geometry, lighting, gate art, HUD, interaction thresholds, saves and input mapping remain under the existing game code. No marker, asset, runtime dependency, replay definition, acceptance record or signed pin changed.

Changed review files under `scripts/skykeep/` are `portable.mjs`, `play.mjs`, `ring-framing.mjs`, `ring-trace.mjs`, `ring-meter.mjs`, `ring-check.mjs` and `ring-campaign.mjs`. This note is the only other intended repository change. Two unrelated local edits in the M2/M3 plan and ESLint configuration were excluded. The local comparison ended before Git publication. Publishing these review tools leaves the default camera unchanged. No deployment or GitHub Actions run was part of the comparison.

## How to interpret the data

Each run uses a new browser context, the mounted illustrated renderer, craft Pip, the live React HUD and a disposable simulation. The QA harness holds the real-time loop, applies resolved input at 60 Hz, syncs the World on the relevant continuous hub leg, and steps through the actual interaction. It uses no pose writes for the approach. The review helper's initial held pose only acquires the mounted World. The field of view on screen comes from the rendered projection matrix. At the course change the trace records the destination and ends without projecting the previous gate. Clips sample every second hub tick at 30 fps, so an odd-tick cue can first appear on the next video frame. Use the JSON for exact timing. No wall-clock performance inference applies.

The ordinary run uses `cameraCampaign("smart")`. The zero-crest run starts fresh with the exact hub suffix from 2753, retaining campaign tick labels. The archived ordinary clips match through all 3,151 available and 392 locked events. Each new ordinary capture includes the original next interaction input. Both earlier-turn event lists match their archived files in full. Manual look, jump and westward detours are separate keyboard trials branching from an unchanged prefix. The frozen campaign stays intact.

The meter projects real tablet vertices and paint regions from the 512 × 640 map. It measures viewport width separately from contributing pixels. Within the projected polygon it compares the normal image with a diagnostic dark draw at the same depth, restores the material and draws the normal frame for capture. It subtracts visible HUD bounding rectangles conservatively. A fully clear region must fit and contribute at every sampled pixel center after HUD exclusion. The measure includes painted background. It cannot establish legibility, comprehension or accessibility. Small raster differences can occur under identical projections. The earlier-turn cost region differed by two pixels in an initial pair. No exact-image assertion was relaxed.

An initial reversal comparison failed exact eye equality for 17 landing frames despite identical replay state. The first X shake offsets matched consecutive samples 19 and 18 (zero based) of the stock stream. Live initialization can consume different numbers of samples before the held run. The final harness restarts the existing `0x5348414b` stream before each run. All pairs were recaptured. The same reversal input and exact eye assertion then passed.

## Build and evidence identities

Windows desktop, Node 22.24.0, npm 11.13.0, Three 0.187.0, Vite 8.4.2, Playwright 1.64.0, Chromium 156.0.8078.4, NVIDIA GTX 1070 via ANGLE D3D11. The camera suite also ran its standard software path. Windows WebKit was a separate portable smoke test. The tested production shell came from an isolated local checkout. The two portable executables and diagnostic runs have their own identities.

| Item | SHA-256 |
| --- | --- |
| Revised `skykeep.ts`, LF | `341a9de9e1dd8374a182d023c114c04ce5909208fabc2e25e9279aeb321c5371` |
| Served 82-file playable manifest | `8d663c2ac723c1a550d0122f75d8a294dd7bc3cec068dba9ae406aabda2e99c9` |
| Production output record | `fecc9672a1074a20943df47503b60cbef5f892908fe9c6ec8d218bcc8cdd0c18` |
| Baseline HTML, 2,839,370 B | `366fe1c2ac5f99911b5b01cce3271dac76d86646029373a3619265977a6d9285` |
| Opt-in HTML, 2,841,179 B (+1,809 B) | `6c737407fe8472e7c4771453f6230a2f52db794bf41d0f409397b9c26ad3d23d` |
| Projection module | `d02216237ea5cffd6bb66ddb39b9d7ae56c8a012357104c91af99dd403ddb149` |
| Ordinary available recording | `8b1206c16c2809d0ab07de30e0010ab69a80716bdb84f585f236e23db4ce98c0` |
| Ordinary locked recording | `95007d9eedb5d778968938b29f7906145bbc93953154540a8edbf9709dbcd0d7` |

The packet's `identity.json` records the Git tree, source hashes, environment, all input and media digests, and comparisons with the untouched archives. `pairs/summary.json` gives windows and control results. `pairs/<case>/{baseline,option}.json` contain per-tick measurements. `verification/replays.json` lists every checked file. The raw WebM captures stay in the local evidence folder. The ZIP contains the paired MP4s. Its `SHA256SUMS` covers the packaged files.

## Verification and reproduction

The camera suite used a separate QA server on port 8440. Use an isolated copy of the reference plus the seven review scripts. The local QA environment used `STARSTEP_QA_ORIGIN=http://127.0.0.1:8439`, `STARSTEP_QA_GPU=1`, `STARSTEP_HERO_PROFILE=m2-study`, the reference SHA for `STARSTEP_QA_SHA` and `VITE_STARSTEP_REVISION`, and the Playwright FFmpeg executable for `FFMPEG`. Auth was off. Grok extensions were on for the production shell and off for diagnostic development. Use an empty output directory. The arguments below denote the new run folder and the packet's archived controls.

```text
npm ci --no-fund --no-audit --prefer-offline
npm run build
npm run dev -- --host 127.0.0.1 --port 8439 --strictPort
node scripts/skykeep/portable.mjs
node scripts/skykeep/portable.mjs --ring-framing
node scripts/skykeep/play.mjs
node scripts/skykeep/play.mjs --ring-framing
node scripts/skykeep/play.mjs --webkit --ring-framing
node scripts/skykeep/ring-trace.mjs <pairs> <controls> portrait portrait-locked early meadow ember ember-locked
node scripts/skykeep/ring-trace.mjs <pairs> <controls> landscape landscape-locked desktop desktop-locked
node scripts/skykeep/ring-trace.mjs <pairs> <controls> west reverse manual free reduced early-locked
node scripts/skykeep/ring-check.mjs <pairs>
node scripts/skykeep/ring-campaign.mjs <option-camera>
node scripts/skykeep/review.mjs --case gates
node scripts/skykeep/trace.mjs
npm run replay:check -- <actual-recording.json>
```

- Build passed with the existing large-chunk warning. No database URL was supplied and migrations skipped. Development and built desktop/mobile smoke checks passed with no console or page errors. Built preview used `npm run preview -- --host 127.0.0.1 --port 8081 --strictPort`. The Windows smoke adapter sets the screenshot root, resolves branding in the checkout and waits for illustrated Pip and fonts. The built run used the development JSON as baseline.
- `npm run typecheck`, scoped `node_modules/.bin/eslint.cmd` on the seven listed scripts, `npm run course:check`, `npm run asset:check` and `npm run freeze:graybox` passed. The freeze retained four courses and 14 legal replays. `npm test` passed 590 script, 59 library and 337 game tests, 986 total. This is a fresh ordinary-environment run. The previous inherited-environment extension failures and unrelated repository lint finding remain historical. Repository-wide lint was not rerun.
- `npm run camera:m2` in a separate checkout passed 26 cases, 13 sightlines, 64 real-HUD captures and four campaigns. The option separately passed the same four-campaign Smart Follow and Free checks with 23,564 playing frames and 11 crests per campaign. The 26-case and 64-capture counts apply to the standard suite.
- Gate review passed 18 color/grayscale pairs per layout across three layouts, including 100 / 110 / 110 / 111 and opaque backings. K01 remains sealed. Six stock illustrated, graybox and forced-fallback route traces matched, including the 6,508-tick campaign. Both portable Chromium builds and opt-in Windows WebKit passed gate, return, reload, jump and rotation checks.
- All 22 saved paths passed individual replay checks, covering 16 paired inputs, four reference files and two camera-suite recordings. Some inputs are identical across layouts. These are simulation checks. Decoding checked all 48 streams and the time and dimensions of all 1,400 paired frames. The viewer loaded all 16 clips. The local comparison uses a single horizontally joined MP4 per case, encoded with FFmpeg and no audio.

## Remaining decisions

Show neither the paired footage nor the earlier turn before the first uncoached phone pass. Record destination choice, state identification, missed turns and corrections on iPhone Safari and Android Chrome in both orientations. Compare Pip size, the landing disc and motion comfort after the first pass. No physical phone, thermal or controller results are claimed here.

Keep P01/O01 and ART-02A open for the same-phone signed and fitted exports in both orientations, profile reconciliation and owner selection. P02/O02 still needs physical camera and controls evidence. ART-02B and O03 still need compatibility, accepted controls, physical play and a distinct owner verdict. D8 remains conditional on the exact R2 reference. General production and release remain open.
