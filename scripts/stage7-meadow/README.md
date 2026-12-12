# Meadow Rise route studies

This tooling runs outside the game. It pairs both hedge directions, checks the summit edge, compares the Timber Trail jump and miss, and separates the first post adjustment from the coin paint. The [findings and handoff](../../docs/preproduction/stage7/meadow-routes.md) explain the decisions, measurements and limits. In the extracted archive the same record is at `Findings.md`.

## Verify the delivery

Use Node 22.24 or later from the extracted Meadow directory. The checks run offline with built-in Node modules.

```sh
node tools/stage7-meadow/review/audit.mjs .
node --test tools/stage7-meadow/checks.test.mjs tools/stage7-meadow/review/audit.test.mjs
```

Compare the ZIP’s SHA-256 with the external digest list before extracting. The audit checks the internal checksum file, capture manifest, rule and image checks, prior arrival and reference hashes, underlying motion frames, all 540 film panels, report claims and the original viewer’s PNG registry. Use `node scripts/stage7-meadow/verify.mjs /path/to/Meadow` from the repository for the raw capture checks alone. Both verifiers expect the capture tool bytes supplied with the run.

## Repeat the signed capture

Use clean checkouts with LF endings. Keep the two input repositories and the output directory separate. The catalog validates the exact 539 tracked inputs against the reference revision. The study also checks the signed lockfile versions, terrain buffers, paint hashes, existing arrival records and fonts. No remote fonts are needed during capture.

| Input                      | Revision or location                                                                           |
| -------------------------- | ---------------------------------------------------------------------------------------------- |
| Tool base                  | `c65aa283998f443937c61a754c0e6b4c2b61e35b`                                                     |
| Game and game dependencies | `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961`                                                     |
| Art and approved model     | `91dd8e99ec6832765ca0ca5a8c212f3934c07d7e`                                                     |
| Prior evidence             | Extracted `inputs/` or the original Stage 7 folder containing Arrival, Direction and Materials |

The following example uses Bash and the extracted tools. Start in the extracted Meadow folder. Use a new output directory. For a source checkout, set `tools` to the absolute location of `scripts/stage7-meadow`. The archived run used Node 22.24.0, Playwright 1.64.0 and Chromium 156.0.8078.79. Browser changes may affect canvas, paint or replay hashes. Use the same Playwright Chromium for the camera checks and art captures.

```sh
set -e
tools="$PWD/tools/stage7-meadow"
inputs="$PWD/inputs"
repo=https://github.com/henryperkins/starstep.git
lab="$(mktemp -d)"
cd "$lab"
git clone --no-checkout "$repo" signed
git -C signed -c core.autocrlf=false checkout --detach 61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961
git clone --no-checkout "$repo" studies
git -C studies -c core.autocrlf=false checkout --detach 91dd8e99ec6832765ca0ca5a8c212f3934c07d7e
(cd signed && npm ci && npx playwright install chromium)
node "$tools/gates.mjs" signed gates
node "$tools/capture.mjs" --game signed --art studies --evidence "$inputs" \
  --gates gates --out captures --film motion
node "$tools/verify.mjs" captures
node "$tools/review/data.mjs" captures
```

`gates.mjs` runs the signed freeze, course and asset checks, 29 focused tests and `camera:m2`. The capture reads the GEOM summaries from the gate directory. It writes its own ART images, per-session data, six input files and traces. The full delivery also retains the separate GEOM PNGs. Optional `--route` and `--profile` filters are for diagnosing a subset. Partial captures cannot pass delivery verification.

## Recreate the review

Use the same shell after the full run. ImageMagick 7, FFmpeg with libx264, ffprobe, Python 3.12, fontTools with Brotli, ReportLab and pypdf are needed for these presentation files. The standalone HTML embeds WebP copies and the film. The archive HTML loads the original PNGs and MP4 by relative path.

```sh
mkdir -p captures/fonts captures/inputs/{Arrival,Direction,Materials/Device/assets}
cp "$inputs/Arrival/manifest.json" captures/inputs/Arrival/
cp "$inputs/Direction/Sources.json" captures/inputs/Direction/
cp "$inputs/Materials/Device/assets/"{outfit,baloo2}.{txt,woff2} captures/fonts/
cp captures/fonts/* captures/inputs/Materials/Device/assets/
cp gates/geometry/*.png captures/checks/geometry/
mv motion captures/motion
node "$tools/review/film.mjs" captures captures/motion plates signed
node "$tools/review/encode.mjs" captures webp
node "$tools/review/publish.mjs" captures webp Meadow-Routes.html
python3 "$tools/review/brief.py" captures
node "$tools/review/qa.mjs" captures signed browser-checks Meadow-Routes.html
```

The viewer checks use isolated responses from local bytes. They exercise both editions, keyboard and slider controls, 320–1920 pixel layouts, movie playback and seek, and every raw and HUD image. Use the supplied minimal `inputs` for the copy steps. The full Stage 7 parent folder contains independent evidence packages and should stay outside the repeat capture.

## What the controls protect

- `routes.mjs` records one-based ticks and exact key sequences. Every run starts from an empty save. The adapters use the actual game simulation, HUD, renderer, camera and signed lighting. Study switches are confined to a temporary page.
- `scene.mjs` compares the browser replay to the signed path every tick and restores the graybox between poses. `compare.mjs` treats the extra Node-to-browser comparison separately and limits tolerated rounding to computed patrol coordinates and player yaw.
- `variants.mjs` restores the two optional tree instances at their existing anchors, scales the two decorative post pieces about their base, and switches ordinary gold to the historical coin paint. Red coins and all triggers stay fixed.
- `sightlines.mjs` samples target surfaces and coin silhouettes. The diagnostic render isolates the disc’s contribution and checks that switching it back restores the pixels. `verify.mjs` rejects a new fully hidden tick, missing control, changed support, changed save, mismatched input, changed lighting or altered camera configuration.
- The ten capture dependencies listed in `manifest.json` identify this harness. The supplied source bundle also preserves the review, tests and documentation. Exact counts in the printed brief belong to this recorded run. The publisher rejects report drift so a new observation cannot silently inherit the recorded conclusions.

The study does not certify performance, authorize art changes, close D8 or modify the playable game.
