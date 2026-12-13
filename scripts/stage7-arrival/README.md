# Meadow Rise arrival captures

This is an isolated visual study. The tools use the signed game’s World, Sim, HUD, CSS and camera fixture. They mount the accepted Pip model and the Meadow and Moss studies in a temporary browser page. No application entry point, asset directory or frozen value changes.

This earlier comparison uses a painted sky in `rest-A.png`. For the conditional D8 reference use the [R2 capture](../stage7-review/README.md#reproduce-the-reference) with the signed procedural sky and the [owner’s Meadow choices](../../docs/preproduction/stage7/owner-decisions.md#meadow-rise-presentation).

## Verify a delivered run

Node 22.24 or later is sufficient for these offline checks. From the unpacked Arrival folder, run the following commands.

```sh
sha256sum -c SHA256SUMS
node tools/verify.mjs .
node --test tools/checks.test.mjs
```

From the repository, use `node scripts/stage7-arrival/verify.mjs /path/to/Arrival`. Use the tool version supplied with the run. The verifier checks capture source hashes, input and output digests, PNG dimensions, view coverage, camera, terrain, HUD, entry replay, and gate reports. The checksum list also covers the viewer, notes and printed plates.

## Repeat the capture

Keep both input repositories clean. The capture tool uses its own directory for study adapters and resolves game dependencies from the signed checkout. It checks the game and art revisions before creating the output folder.

| Role                              | Repository revision                        |
| --------------------------------- | ------------------------------------------ |
| Tool base                         | `c65aa283998f443937c61a754c0e6b4c2b61e35b` |
| Game and lockfile                 | `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961` |
| Approved inputs and study recipes | `91dd8e99ec6832765ca0ca5a8c212f3934c07d7e` |

The example uses a fresh folder with the supplied tools in `tools/`. For a repository checkout, point `tools` at the absolute path of `scripts/stage7-arrival`. Use the repository URL available to you and a Playwright-compatible Chromium. Use Node 22.24.0 and Chromium 156.0.8078.79 to compare against the recorded run. Fonts are loaded by the browser from the signed root stylesheet. The served CSS and downloaded font bytes are hashed in the manifest.

```sh
tools="$PWD/tools"
repo=https://github.com/henryperkins/starstep.git
git clone --no-checkout "$repo" signed
git -C signed checkout --detach 61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961
git clone --no-checkout "$repo" studies
git -C studies checkout --detach 91dd8e99ec6832765ca0ca5a8c212f3934c07d7e
(cd signed && npm ci && npx playwright install chromium)
node "$tools/capture.mjs" --game signed --art studies --out captures --camera geometry
node "$tools/verify.mjs" captures
```

Use fresh output paths for each attempt. `STARSTEP_CHROMIUM` can point to an installed browser for the art frames. The signed `camera:m2` command uses Playwright’s normal browser resolution, including `PLAYWRIGHT_BROWSERS_PATH`. For the delivered run, both commands resolved to the same Chromium build. Color and canvas results may vary by browser version. The tool rejects any study map that fails to reproduce its archived PNG digest. Every attempted digest is recorded.

For a desktop smoke check, substitute `--quick` for `--camera geometry`. This skips the camera and focused test gates and captures only rest and tick 305. The verifier rejects a quick run as incomplete.

## Evidence boundary

- `capture.mjs` checks sources and dependencies, runs the signed commands and launches a localhost-only fixture. A separate browser context renders the game’s original camera fixture without the art adapter.
- `scene.mjs` records the actual eyes, projection, signed HUD rectangles and light values. It compares the 649 simulation states against an independent replay and measures visibility using projected mesh bounds and rays.
- `look.mjs` switches the presentation in one World. It reuses the native terrain’s position, normal and index buffers. The optional flush-edge view replaces visible platform faces and is excluded from the matched pair.
- `checks.mjs` enforces the recorded view and replay conditions. `checks.test.mjs` exercises rejection paths without loading the app.

The capture command emits the raw PNGs, inputs, logs, summaries and manifest. The review files are separate from that command. The HTML viewer and plates can be opened after extraction with the PNGs beside them. An accepted filename and physical device results are separate decisions.
