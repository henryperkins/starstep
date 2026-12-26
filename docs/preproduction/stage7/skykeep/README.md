# Skykeep seal study and M2 art evidence

> **Scope of this record.** Preserve the original art decisions, source names and review history. All game commands and previous campaign targets below are historical. Use the [current integrated workflow](../../../../scripts/README.md) for new work.

12 December 2026 · Stage 7 preparation · M2-07 · ART/SK-V05

[Review the eight-page study](Skykeep.pdf) · [Browse the 22 groups](art-evidence.md) · [Filter the 23 cases](art-evidence.csv) · [Trace individual asset IDs](asset-links.csv)

The [arrival and gate study](arrival.md) follows the west fountain bypass, compares keyboard and touch replays, and reverses the order of the saved and denied crests.

**Follow-up.** The [portrait HUD and brass review](followup/README.md) ([PDF](followup/Return.pdf)) revisits the overlaps below. The proposed layout clears the wall at six portrait sizes and preserves the existing controls. The new insert improves grayscale separation at all three rendering sizes. The owner waived the human review gate for these two proposals on December 12, 2026. Physical checks were not performed.

**The saved crest survives a failed second save.** The upper row retains Courtyard’s solid insert. Lookout gets pending corners, the beacon stays lit and the journal distinguishes the two. After reloading and choosing Continue, only Courtyard remains. The signed portrait HUD obscures part of the wall. The follow-up tests an alternative layout.

![Four views of the Skykeep wall and proposed seal finishes](Skykeep.png)

## What the player sees

The [art contract](../../STARSTEP-Art-Production-Contract-v0.4.md) uses the eleven crest IDs in manifest order. Courtyard and Lookout occupy the second and third positions in the upper row. The other nine seals stay inactive. Each case ends at the same grounded Skykeep spawn.

| File key | Input ticks | Earned / saved | Courtyard | Lookout | Beacon | Return HUD |
| --- | ---: | ---: | --- | --- | --- | --- |
| `empty` | 26 | 0 / 0 | Stone | Stone | Dark | No warning |
| `pending` | 174 | 1 / 0 | Pending | Stone | Pending | Not saved yet, Retry save |
| `saved` | 173 | 1 / 1 | Saved | Stone | Lit | No warning |
| `denied` | 473 | 2 / 1 | Saved | Pending | Lit | Not saved yet, Retry save |
| `reload` | UI only | 1 / 1 | Saved | Stone | Lit | No warning |

The first failed write isolates a pending beacon. The second failure tests an additional crest with an earlier durable save. Meadow stays available at zero. The second gate becomes available on the first **earned** crest, including pending progress. Ember stays locked in these examples. The three-crest gate transition belongs to ART/SK-V04.

**Proposed finish.** Keep the same recessed compass on each stone. Use four open gold corners until the save succeeds. Only a durable crest gets a filled brass star. The beacon uses an open or filled star in a dark socket at the existing anchor. This study keeps the signed light sources and toon ramp and uses the [accepted static Pip reference](../../specimens/pip-craft/README.md). The geometry, camera, HUD, collision and save implementation in the game are unchanged.

## Visibility at the return point

| Profile at DPR 1 | Antialiasing / shadow size | Upper seal width | Covered centers with no warning | With warning |
| --- | --- | ---: | ---: | ---: |
| Desktop 1920 × 1080 | On / 2048 | 27.9 px | 0 | 0 |
| Portrait 390 × 844 | Off / 1024 | 21.8 px | 1 | 6 |
| Landscape 844 × 390 | Off / 1024 | 10.1 px | 0 | 0 |

The location panel covers `keep-roof` in portrait. Both unsaved states add a warning over the five lower centers. The two changing seals and the beacon remain clear. All three of their projected points matched the live HUD camera within 0.1 px. These are center tests against panel rectangles. They cannot establish whole-tile visibility, recognition in motion or readability with fingers on screen.

### How much of the seal changes in grayscale?

The [pixel comparison](gray-comparison.json) covers the Courtyard seal in the world captures. Each number counts pixels whose grayscale value changed by at least 64 on a scale from 0 to 255. The sample includes pixel centers within 0.66 projected tile widths of the seal center along both axes. Measurements use the unscaled grayscale PNGs. The cutoff describes a large value change. Smaller differences can still be visible.

| View | Sample | Stone to pending, signed / inlay | Pending to saved, signed / inlay |
| --- | ---: | ---: | ---: |
| Desktop | 37 × 37 | 0 / 161 | 795 / 331 |
| Portrait | 29 × 29 | 1 / 107 | 527 / 190 |
| Landscape | 13 × 13 | 0 / 20 | 110 / 26 |

The corner treatment increases the area of strong change while a crest is pending. Less of the tile changes strongly when the save succeeds. Keep the split corners for the next comparison and test a lighter center on the saved insert. The counts alone cannot tell us whether a player recognizes the transition.

**Next review.** Reserve space for the upper-left seal and both rows in portrait while keeping the warning persistent and Retry save reachable. Compare the signed layout with a detached layout trial. Check the thin pending corners on a landscape phone and repeat on physical iOS Safari, Android Chrome and desktop with blocked storage. Review both orientations with real touch controls and the native journal. Keep the signed baseline until the owner accepts a change.

## How the evidence was collected

- The signed runtime is `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961`. The reference and harness were prepared against `91dd8e9`. The [capture manifest](capture-manifest.json) records input hashes, renderer, reference hash, exact view and projection matrices, ticks, save events, surface bounds and file hashes. The [verification record](verification.json) lists measured overlaps and separate camera hashes.
- **World pass.** The signed camera fixture ran keyboard routes from `m2Courtyard` and `m2Lookout`. The test rejected selected storage writes with `QuotaExceededError`. Each replay ended in play, grounded at (0, 0.58, 16). Each matched projection uses the replay’s earned and durable sets, settled landing scale, time zero, yaw 0, pitch 0.32 rad, actual distance 5.7 and 52° vertical field of view. The recorded signed and inlay views are fixed projections of these outcomes.
- **Comparison.** The harness checked every seal against `projectRestoreSeals`, the face material, pending outline, beacon, gates and journal. Within each treatment, zero pixels changed outside the expected seal and beacon windows relative to the empty frame. Removing the detached study reproduced the signed PNG in all 12 pairs. There is no art-on movement or production import claim.
- **UI pass.** A separate signed game session used the existing diagnostic controls to position Pip at the pickups. The game handled collection, menus and storage. The first retry while blocked kept the warning open. After returning with the warning, allowing storage and choosing Retry save committed Courtyard. Lookout failed both writes. Reload and Continue recovered the original save. All 11 rows were checked in each of 15 journal visits. This shortcut tests the interface separately from route traversal.
- **Scope.** Chromium 156.0.8078.79, Three.js r187, SwiftShader and emulated touch. The [original multi-pose record](../../../verification/m2-graybox-freeze.md) remains historical context. Its human waivers stand. This study leaves D8, ART-02, owner acceptance of production evidence, the full integration replay and production authorization open.

## Evidence map

The [machine-readable map](art-evidence.json) joins the contract and camera aliases to the original craft proposals. Its 146 links cover all 57 M2 IDs. The [case table](art-evidence.csv) and [asset table](asset-links.csv) preserve the original questions and proposed paths. The [December 12 owner record](../owner-decisions.md#asset-scope) resolved the seven proposed holds as six deferrals and one removal. Use the [decision handoff](../handoff.md) for current status.

- Seven Skykeep groups yield eight cases. ART/SK-V07a tests the wall lane and ART/SK-V07b tests the practice jump. Their camera references are GEOM/SK-V04 and GEOM/SK-V05 respectively.
- Eight Meadow Rise groups include Timber Trail at ART/MR-V08, associated with GEOM/MR-V06. The separately reported signed Meadow pair requires its own original files and manifest.
- Seven Pip groups include the approved character reference and open production work. The map’s five inventory questions are historical. The owner approved [all five bindings](../README.md#five-approved-bindings-outside-the-57). M2-G04 still needs listening and playback checks.
- The signed geometry run reproduced 13 sightlines at two sizes with zero violations, plus 52 still or moving HUD frames and 12 landing checks. GEOM/SK-V06 is a written restoration follow-up. It has no original image. The new ART/SK-V05 files are under `ART/`.

## Read the package

`Skykeep.html` works offline. Select the viewport, state and view. Cards show enlarged wall details. The selected frame can be downloaded in color. The failed retry appears for pending and denied states. The reload views appear under Save denied. Use the map search for an asset ID or shot. Repository links require network access.

The evidence ZIP contains the following original material.

- `ART/{desktop,portrait,landscape}/ART-SK-V05-{empty,pending,saved,denied}-{signed,study}.png` plus matching `-gray.png` files. There are 48 world frames, 42 separate UI captures and three source textures. UI suffixes include `hud`, `journal`, `crest` and `warning`. Reload has HUD and journal views only.
- `ART/manifest.json` and the three profile observation files describe this run. `GEOM/` holds the original camera filenames, `summary.json` and `m2-camera-hud.json`.
- `docs/preproduction/stage7/skykeep/` and `scripts/stage7-skykeep/` preserve this review and its source. Run `sha256sum -c SHA256SUMS` from the unpacked root to verify the package.

## Reproduce

Use Node 22 with `npm ci` in the study checkout. Set `STARSTEP_CHROMIUM` if Chromium is installed elsewhere. The capture guard requires a separate clean checkout of the signed SHA. Use a new output directory each time. Keep screenshots outside the repository.

```bash
tools=scripts/stage7-skykeep
run=$(mktemp -d /workspace/screenshots/skykeep.XXXXXX)
export STARSTEP_GAME=$(mktemp -d /workspace/scratch/signed.XXXXXX)
git clone --local --no-hardlinks --no-checkout . "$STARSTEP_GAME"
git -C "$STARSTEP_GAME" checkout --detach 61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961
(cd "$STARSTEP_GAME" && npm ci --ignore-scripts && npm run freeze:graybox)
node --test "$tools/skykeep.test.mjs"
node "$tools/capture.mjs" "$run/ART"
```

For the independent geometry captures, start the signed development server and point the camera script at it. The working directory of the study commands stays at the repository root.

```bash
export STARSTEP_ORIGIN=http://127.0.0.1:5237
(
  cd "$STARSTEP_GAME" || exit 1
  export VITE_AUTH_ENABLED=false VITE_GROK_EXTENSIONS=0 DATABASE_URL=''
  exec node scripts/with-app-env.mjs node node_modules/vite/bin/vite.js dev --host 127.0.0.1 --port 5237 --strictPort
) >"$run/vite.log" 2>&1 &
server=$!
until curl --fail --silent "$STARSTEP_ORIGIN" >/dev/null; do
  kill -0 "$server" || exit 1
  sleep 1
done
node "$tools/geometry.mjs" "$run/GEOM"
kill -TERM "$server"
node "$tools/verify.mjs" "$run/ART" "$run/GEOM" "$run/verification.json"
node "$tools/review.mjs" "$run/ART" "$run/GEOM" "$run/review" "$run/layout"
```

Run `node scripts/stage7-skykeep/map.mjs` after editing the plan or changing the proposed assignments. The tests check that all four generated map files agree with the inputs. Review the measured overlap and ledger before replacing any recorded evidence. Browser, font and timing differences may change fresh screenshots.
