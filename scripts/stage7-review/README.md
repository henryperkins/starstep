# Meadow Rise owner review

[Owner record](../../docs/preproduction/stage7/owner-decisions.md) · [D8 condition](../../docs/preproduction/stage7/meadow-reference.json) · [Earlier route comparisons](../stage7-meadow/README.md)

This is detached preparation tooling. It reads clean signed checkouts and the earlier evidence packages. It does not edit the game. The R2 capture combines the chosen 0.58 post, stamped ordinary gold, omitted M05 trees and retained M03 trunk with the accepted Pip and provisional A. The signed procedural sky, camera, lighting, terrain and simulation stay in place. The earlier panorama is only raster-checked. The prior tools and original captures remain reproducible separately.

## Reproduce the reference

Use [the same two checkouts and Node 22.24 setup](../stage7-meadow/README.md#repeat-the-signed-capture). Supply the Stage 7 evidence directory with `Arrival/manifest.json`, `Meadow/manifest.json`, `Direction/Sources.json` and the two offline fonts in `Materials/Device/assets/`. The footing study also reads the three summit runs from `Meadow/runs/`. Keep the evidence and both output directories outside the checkouts.

```sh
node scripts/stage7-meadow/gates.mjs "$signed" "$lab/gates"
node scripts/stage7-review/reference.mjs --game "$signed" --art "$studies" \
  --evidence "$stage7" --gates "$lab/gates" --out "$lab/Reference"
node scripts/stage7-review/verify.mjs "$lab/Reference" "$stage7"
node scripts/stage7-review/footing.mjs "$stage7"
```

The capture uses the original arrival scene and route switches through a virtual module. The scene runs in an isolated browser with only pinned local inputs. The R2 image is `ART-MR-V01-61adf95-rest-A-r2.png`. The original `rest-A.png` is the old control. The verifier checks the new filename, digest, paired images, HUD, input, camera, lights, save, supports, patrol and disposal against the previous manifest. Browser and rasterizer differences require investigation. Never transfer acceptance to a changed image.

At rest, the actual eye is (0, 2.7930293955, 23.4106418831) with a 5.7-unit distance. Tick 305 is a separate replay view at 5.7049758193. The original signed controls reproduce byte for byte at seven poses and three viewports with and without HUD. Plate zero is posed. All positive ticks follow a legal empty-save entry through Skykeep. Desktop is 1920 × 1080. Phone emulation uses 390 × 844 and 844 × 390, DPR 2 capped at 1.35 for the 3D canvas. The first critter leaves the portrait frame at 370 and fully returns at 547.

## Summit footing

The footing check clips the actual seven-vertex trunk outline against the signed support and against the 1.012× visual cap. All three profiles agree. On M03, 50% of the planar base lies on the signed top and 89.14% is within the painted cap. The west edge overhangs the support by 0.1123 and the cap by 0.0403 units. Both M05 bases miss the shelf entirely. Keep M03 in place for review. The diagnostic does not move or resize any tree or surface.

## Timber Trail touch and device checks

See the [December 12 handoff](../../docs/preproduction/stage7/handoff.md) for decisions, risks and outstanding physical work. Use the same signed and art checkouts as above. The original timing kit, [measurement protocol](../stage7-materials/README.md), earlier route studies and signed runtime remain unchanged.

```sh
node scripts/stage7-review/touch/build.mjs "$signed" "$studies" "$stage7" "$lab/TouchKit"
node scripts/stage7-review/touch/inspect.mjs "$signed" "$stage7" "$lab/TouchKit" "$lab/Touch"
node scripts/stage7-review/kit.mjs "$stage7" "$lab/TouchKit" "$lab/Stage7-Device-Review"
```

Supply the entire original `Materials/Device` folder, `Materials/reports/material-profile.json`, `Meadow/replays/miss.json` and both phone `Meadow/runs/*-miss.json` files in addition to the manifests. Each output directory must be new. The kit packer checks the exact distributed device manifest and touch build. Keep any revision in a new folder and investigate a different bundle hash before distributing it.

The in-memory review advances the signed keyboard replay through tick 577. It feeds forward through the signed touch path from 578 through 585. In a scripted miss it holds forward for one further tick with Jump at 586 and releases at 587. Each of 654 ticks matches the keyboard control after excluding only the device label. A live attempt hands control to the signed HUD at the launch point. It records the actual tap and subsequent inputs separately. The player may land elsewhere. Every attempt starts with a fresh in-memory save and canvas, verifies terrain and camera clearance and disposes resources. No input is written to the playable game.

The inspector uses a software browser and captures the signed touch prompt. It compares 30 consecutive samples from 585 through 614 and the settled view at 629 in portrait and landscape against the archived camera, player, HUD bounds, landing marker and available keyframes. The signed hint changes from Shift and Space to Crouch and Jump. The inspector measures visible marker pixels by rendering with and without the disc and requiring the restored draw to match. It saves both views at 609–614, with the HUD, under `Touch`. Pixel counts and emulated events cannot determine what a human perceived.

### Physical runs

Use [the printed instructions](device.txt) and [session notes](session.md) in the assembled kit. Run `node review.mjs` inside it for loopback or use the computer’s private IPv4 address with `--host` on trusted Wi-Fi. Each study has its own static server. The first serves the unchanged measurement client. The second serves only the untimed touch study. No uploads are accepted.

Save the raw exports in a separate Results folder. From the kit run `node review.mjs check Results --out Review.json`. The same reader works from the checkout.

```sh
node scripts/stage7-review/devices.mjs "$stage7/Materials/Device" "$lab/TouchKit" \
  "$lab/Results" --out "$lab/Review.json"
```

The reader infers the viewport and study from the measurements. Use one timed file per viewport and geometry in each set. The reader rejects duplicate files, mismatched paired profiles, changed replay endpoints or lights and incomplete observations. It recomputes summaries from raw samples and records both repeats, GPU availability, end-of-window resource counts, transfer, decode and upload. It reports partial sets and software exclusions separately. The operator must confirm hardware, physical input, same-device identity and test conditions. Success means the supplied data could be read. It never records acceptance, a material choice or production permission.

## Review packet

The dated packet is separate from the archived proposals. The three-page brief is a snapshot of the decisions. The interactive reader switches between the two presentations, lets the viewer drag a split across matched frames and searches all 62 approved decisions. It reads the original PNGs from disk and records no new decisions.

For the exported packet keep `Reference/`, `Touch/`, `Inputs/` and `Checks/` together. The inputs mirror the paths used above. The root includes the two decision JSON files from this branch, the workbook, CSVs, `Verification.json`, `Footing.json`, `Software-check.json`, the combined device ZIP and checksums. The inspector output is distinct from the runnable touch kit. The supplied instructions identify the archived original reports.

To regenerate the reader and brief use a copy with those two output files absent. The reader checks the capture against the original signed controls and verifies that a second run reproduced all output hashes. The brief uses Python 3 with ReportLab, fontTools with WOFF2 support and pypdf. It validates the decision, network accounting, asset coverage, touch measurements and embedded image digests.

```sh
node scripts/stage7-review/review/publish.mjs "$packet"
python scripts/stage7-review/review/brief.py "$packet" "$packet/Handoff.pdf"
```

The review files describe the December 12 decision state. Rebuild into a new version for a new decision. Keep the original dated packet and test exports intact.
