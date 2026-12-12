# ART-02 · Detached material trial

This directory is a preproduction tool. It mounts the signed Starstep simulation, renderer, replay inputs and HUD in an isolated page. The playable application never imports these modules. The approved static Pip and the same seven archived painted maps appear in both finishes.

## Read the evidence

Start with [the five-page review](../Trial.pdf) for the main tradeoffs and measurements. [The detailed report](../Results.md) links to the raw samples, settings and illustrations.

Extract the complete proof archive. Open `Review.html` locally. The scene title is a view selector. The arrows cycle shots. Use Pair or Wipe, then switch between desktop, portrait and landscape. The range control accepts arrow keys. Collision adds a registered overlay. Pip detail magnifies the same region without moving the camera. Raw image links preserve the native frame. The HUD option is available at arrival, entry in motion, touchdown and slide contact. It is disabled for frames without HUD images.

The standalone `Portable.html` also works by itself. It includes the 12 signed landscape pairs and three landscape study pairs with transparent collision layers. The full review adds the desktop and portrait images, grayscale, HUD, masks, static controls and links to the reports.

For browsers that restrict local HTML files, run `node tools/review/serve.mjs` in the extracted folder and open the printed loopback address. This optional read-only server listens on this computer alone. Press Ctrl+C to stop it. It serves the viewer, the linked review files and the original images. It cannot run the trial or receive results.

From the **extracted proof folder**, the commands below use Node.js and its standard library. Node 22.24.0 was used for the packaged run.

```sh
node tools/verify.mjs
node --test tools/checks.test.mjs
node Device/debrief.mjs timings/desktop-signed.json
```

The first command checks pinned sources, browser evidence, replay statistics and PNG data without contacting the game or GitHub. It compares the regenerated findings with `reports/verification.json`. The optional `--quick` flag checks file digests and dimensions without decoding color pixels. Use `--visual-only` on a copy with no timing folder. Neither shortcut regenerates the complete result. The test suite includes negative cases for drift, masks, typed-array hashes, sample loss, timing tampering, resource leaks and unauthorized server paths.

Use [the device guide](../Device/README.txt) for a real desktop and phone. The prepared host serves an allowlist of runtime assets on loopback by default. Browser data stays local until the operator saves the JSON. Use a fresh origin with no game save. The kit refuses to start over an existing save and removes only its own temporary save. The CLI capture interface is available only on the loopback hostname. Automated captures explicitly select SwiftShader. Use the regular device form on physical hardware.

## Reproduce from source

| Role                                                          | Revision                                   |
| ------------------------------------------------------------- | ------------------------------------------ |
| Simulation, renderer, camera, levels, HUD and dependency lock | `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961` |
| Art sources, Pip acceptance and Stage 7 plan                  | `91dd8e99ec6832765ca0ca5a8c212f3934c07d7e` |
| Tool development base                                         | `c65aa283998f443937c61a754c0e6b4c2b61e35b` |

Use two clean, separate checkouts named `signed` and `studies` at the first two revisions. Keep their full history so the tree comparison can verify the signed game in both. Use the scripts from this directory. The signed checkout needs its locked dependencies and Playwright Chromium. The art checkout supplies read-only data and source recipes. The environment variable `STARSTEP_CHROMIUM` can name a specific browser executable for the material captures. The signed camera command uses the browser from Playwright. Consult `Device/build.json` and `visual/manifest.json` for exact versions and input digests.

The example uses a new scratch directory beside the extracted archive. Point the first variable at the extracted folder. On a source checkout, set `tools` to the absolute path of `scripts/stage7-materials`.

```sh
proof=/absolute/path/to/extracted/proof
tools="$proof/tools"
game="$PWD/signed"
art="$PWD/studies"
out="$PWD/rerun"
mkdir -p "$out/gates/geom"

(
  cd "$game" || exit 1
  npm ci
  npx playwright install chromium
  npm run freeze:graybox > "$out/gates/freeze.log"
  npm run course:check > "$out/gates/course.log"
  npm run asset:check > "$out/gates/asset.log"
  node --experimental-strip-types --import ./scripts/game-test-register.mjs --test \
    src/game/graybox-freeze.test.ts src/game/m2-replay.test.ts > "$out/gates/focused.log"
  STARSTEP_QA_DIR="$out/gates/geom" npm run camera:m2 > "$out/gates/camera.log"
)

node "$tools/prepare.mjs" --game "$game" --art "$art" --out "$out/Device" \
  --maps "$proof/Device/assets" --fonts "$proof/Device/assets"
cp "$tools/debrief.mjs" "$tools/protocol.mjs" "$out/Device/"
cp -R "$tools" "$proof/sources" "$out/"
cp "$tools/device.txt" "$out/Device/README.txt"
cp "$proof/Device/Notices.txt" "$out/Device/"
cp "$tools/decision.md" "$out/Decision.md"
cp "$tools/start.txt" "$out/START-HERE.txt"

for stage in visual network timing
do
  folder="$stage"
  if [ "$stage" = timing ]; then folder=timings; fi
  node "$tools/run.mjs" --game "$game" --site "$out/Device" --stage "$stage" --out "$out/$folder"
done
node "$tools/verify.mjs" --root "$out"
node "$tools/review/report.mjs" "$out"
node "$tools/review/publish.mjs" "$out"
node "$tools/review/sheets.mjs" --game "$game" --root "$out"
python3 "$tools/review/brief.py" "$out"
```

The last step is optional. The PDF builder uses Python 3 with reportlab, fonttools, brotli and pypdf. It embeds the bundled fonts and places the original captures at the same scale and crop for each pair. Its layout and observations refer to this study. Check the prose against any new visual results before distributing another run.

Each output directory for capture must be new. The map option reads the verified PNGs and checks the original hashes. To rerun the painting recipes, omit `--maps` and use the same SwiftShader Chromium as the archived bake. `--paintOnly` ends after painting and hashing. The baker can retry an unstable canvas capture, records its attempts and refuses any output that fails the archived hash. The seven map hashes and the accepted GLB are fixed. Different browsers, platforms or PNG encoders can change the exact control hashes. Preserve and investigate a mismatch before using that run.

The verifier expects the original approved input package and the three previously established graybox controls. It validates asset hashes, renderer settings and complete timing/visual coverage. Timing magnitudes are unique to each run. Build reports only from an intact full run. The single-file kit and proof bundle include local copies of the two font licenses.

For a diagnostic run, `--stage timing --smoke` uses only five frames per window and a single A/B sequence. `--profile desktop`, `--scope signed` and `--cases arrival,wall` narrow individual captures. The full verifier rejects incomplete coverage. To test the viewer or export UI, run the following after measurements have ended. The device UI test exercises a rotation failure and a complete download on an emulated viewport. It is excluded from the recorded trial.

```sh
node "$tools/review/qa.mjs" --game "$game" --root "$out" --stage review --out qa-viewer
node "$tools/review/qa.mjs" --game "$game" --root "$out" --stage device --out qa-device
```

## Design of the comparison

- `protocol.mjs` pins revisions, paint roles, paired invariants, cases, replay windows and statistics. `prepare.mjs` checks clean revisions and builds an in-memory Vite entry against the signed dependencies.
- `scene.mjs` loads the real World, Sim, Input, collision, landing anchor and camera. `surfaces.mjs` binds only the selected faces. The main test shares native positions, indices and normals. It gives the selected faces paint coordinates and groups while keeping all other roles intact. The separate fit test limits archived study forms to M00, M01, M07 and G1.
- `assets.mjs` verifies the eight resources, isolates decode and synchronized upload work, applies the signed gradient or the calibrated matte constants, tests role and tint keys, and disposes owned data. `digest.mjs` provides SHA-256 on both localhost and a phone using plain local HTTP.
- `inspect.mjs` checks the native frame, two material passes, return pass and restored native frame. `readability.mjs` reads the rendered buffer, records grayscale and masked pixel histograms, then projects collision geometry into a separate transparent layer.
- `measure.mjs` times RAF intervals with one simulation step per frame. WebGL GPU queries exclude disjoint or incomplete windows. CPU submission and simulation are reported separately. `debrief.mjs` rechecks downloaded trials and pools both repeats while preserving their individual p95 values.
- `evidence.mjs` reads the approved GLB and original part ranges. It tests transformed vertices against every signed box at each pose. `pixels.mjs` reads browser PNGs without editing them, independently recomputes grayscale and checks for change outside the test roles. `verify.mjs` ties these checks to the source hashes and manifests.
- `review/` contains the interactive viewer, measurement and report builders, CSS crop layouts and browser QA. The figure analysis projects the approved part ranges through the recorded matrices and tests their visible interior pixels. The PNG sheets are for viewing. Measurements use the original, unscaled captures.

## Interpretation

The desktop and touch profiles record correctness on a software rasterizer. Simulated timing, resource counts and the throttled detached page cannot close the physical-device, production-transfer, D8 or owner gates. The study does not edit the approved model, game runtime, motion or saved data. The unrigged figure is retained exactly so its wall and slide contact can be reviewed separately.
