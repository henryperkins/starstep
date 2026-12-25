# Stage 7 · Offline asset checks

This directory supports the [M2 asset decisions](../../docs/preproduction/stage7/README.md) and [production import contract, section 5](../../docs/preproduction/STARSTEP-Art-Production-Contract-v0.4.md). Its tools have no application route, do not change the game, and never install a hero. Run from the repository root with Node 22.24 or a compatible release and the normal project dependencies.

## Local checks

```sh
npm run asset:check
node scripts/stage7-assets/inventory.mjs --full
node --test scripts/asset-contract-check.test.mjs "scripts/stage7-assets/*.test.mjs"
npm ci --prefix scripts/stage7-assets --ignore-scripts
node scripts/stage7-assets/suite.mjs --out ../stage7-fixtures
```

`npm test` includes these tests. When a reviewed file has changed, or `src/game/art` holds an unreviewed one, the tests that need a clean inventory are skipped as `art review pending`. `asset:check`, `inventory.mjs --gate` and `verify:m2:candidate` still fail until the art is reviewed and re-pinned, and `verify:m3` rejects the skips. Re-pinning is manual: update `integrated-art.json`, and add any newly pinned file outside `src/game/art` to the lists in `catalog.test.mjs`.

The isolated lockfile supplies the Khronos glTF validator and JPEG decoder. The core PNG checks and ordinary tests work without this install. A measured file reports `standards.status`. If the external validator is unavailable, only a preparation run can continue. JPEG input always needs its decoder. The fixture suite and browser probe require the isolated dependencies. A fixture run writes deterministic diagnostics and `results.json`, refuses to overwrite different evidence and never writes to `public/`.

| Command | Scope |
| --- | --- |
| `npm run asset:check` | Historical agreements and the live inventory when present. A missing contracted file is `not_authored_yet` during preparation. |
| `npm run asset:check -- --glb ../staging/pip.glb` | Inspect an explicit candidate independently. A missing, unreadable or malformed file fails. |
| `npm run asset:check -- --production --manifest qa/pip-import.json` | Require the actual contracted GLB, matching approved author disposition in the live register, verified receipt and Khronos result. A missing file, tagged diagnostic or activated fallback fails. |
| `node scripts/stage7-assets/inventory.mjs --gate` | Require 57 explicit dispositions and five gap decisions. This is independent of the import checks. |

Paths given on the command line are resolved from the working directory. File references inside receipts are repository-relative. The original synchronous `validateAssetContracts` and `inspectGlbContract` APIs run the offline contract checks. The command line uses `validateAssetImport`, which adds the inventory, standards and receipt checks. An exit code of 0 means the requested checks passed. `productionCertified` stays false. A finding can stop dependent checks early. Repair it and run the tool again.

## Reference inputs

The signed game is `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961`. The accepted art and plan are at `91dd8e99ec6832765ca0ca5a8c212f3934c07d7e`. The tools can run on the Stage 6 merge at `c65aa28` or with the later approved art present. `pins.json` identifies the required game and project inputs. The earlier tree reports absent later studies as `reference_only`. The checker compares archive bytes separately from checkout line endings. A changed pin is a source review issue.

The inventory accepts the signed root lockfile and two exact reviewed successors, the [build tools update from PR #3](https://github.com/henryperkins/starstep/pull/3/commits/0bc9b6fd112325cc1be5307dd1cdfdff819e5e4f) and the [semver 6.3.2 update from PR #10](https://github.com/henryperkins/starstep/pull/10/commits/fc4c9c1748d9390120c49d7128eb6a029753bd16). The `--full` report labels the lockfile `signed_game` or `reviewed_successor` and records its checkout hash, expected hash and original signed hash. The Lucide binding also checks the entire `lucide-react` 0.510.0 entry. Review any future lockfile change separately. Keep the historical hashes in `pins.json` intact.

For the complete source audit point `--root` at an **unmodified** reference export of `91dd8e9`. The optional direction index includes the original two checker files, so a patched checkout will differ in that audit. Use the live register from the tools checkout. The ordinary inventory command needs no index.

```sh
node scripts/stage7-assets/inventory.mjs --root ../art-91dd8e9 --review docs/preproduction/stage7/asset-inventory.json --sources ../Assets/reports/reference-index.json --full
```

For the isolated renderer check, use a signed game export and the later art export. The renderer requires the original signed lockfile. Run `npm ci` in the signed game checkout so the bundler can resolve its dependencies. Playwright needs Chromium available. Set `STARSTEP_CHROMIUM` to an installed executable when required.

```sh
node scripts/stage7-assets/engine.mjs --game ../game-61adf95 --art ../art-91dd8e9
node scripts/stage7-assets/sky.mjs --art ../art-91dd8e9
STARSTEP_GAME=../game-61adf95 STARSTEP_ART=../art-91dd8e9 node --test --test-concurrency=1 "scripts/stage7-assets/*.e2e.mjs"
```

In PowerShell, set `$env:STARSTEP_GAME` and `$env:STARSTEP_ART` to the two paths before running the test command. The art checkout supplies the approved Pip and the pinned sky raster. A different browser or system rasterizer can change the digest. Retain the separate result and investigate it before comparing sizes.

## What the validator checks

1. **Structure and budget.** Parse the GLB header, JSON and embedded BIN, views, alignment, accessor extents, finite data and primitive indices. Measure declared and instanced triangles, material slots, atlas dimensions and raw size. The ceilings are 12,000 triangles, three material slots, 1,024 px and 350,000 bytes. The 8,000-triangle and two-material values are targets. The lower triangle guide is optional.
2. **Bind and contact.** Require the 27 named transforms with the contracted parents. Each of the 26 deform targets must have a nonzero weight on at least one referenced vertex. The fixed unweighted root may be an ancestor outside the skin or any palette entry. Verify scene reachability, local and global transforms, the body datum, one coherent skin, model-space targets and inverse binds. Report deviation from the proposed bind targets for review. Check at most four nonzero normalized influences, no root weight, referenced neutral vertices, morph defaults, sole Y = −0.58 and the proposed outer envelope. The 0.32 × 0.58 × 0.32 collider half extents remain unchanged.
3. **Images and materials.** Decode embedded JPEG or non-interlaced 8-bit PNG. Check UV sets, sampler references, dimensions, a base-color atlas on every material, sRGB color and linear data roles, and PNG transfer metadata when present. Color roles describe the loader’s interpretation. Painted color accuracy still needs a visual check.
4. **Clips.** Require exactly the 18 scheduled names with connected samplers, legal output types and lengths, increasing times, positive duration and changing channels affecting the skin. Check STEP, LINEAR and CUBICSPLINE, including tangents, normalized rotation and fixed root and ancestor channels. A list of names cannot satisfy this check.
5. **Raw size attribution.** Count animation and image buffer views once. The remaining raw bytes include geometry, skin, JSON, container and padding. Compare with the 100 / 140 / 85 kB planning lines and 25 kB reserve. A suballocation overage calls for review. Only a separate measurement can fill the network field.

This is a deliberately bounded loader profile. Export a single active, baked, skinned hero with core glTF 2.0 and embedded resources. External URIs, sparse accessors, unqualified extensions, extra codecs, palette PNGs and alternative rig layouts need an explicit loader study before use. Passing Khronos alone cannot establish Pip contract compliance.

## Evidence for a future import

Copy the [empty receipt](../../docs/preproduction/stage7/hero-import.template.json) to a new file. The template intentionally fails. Complete it only for an authorized delivery.

- Keep `hero.pip` shared, required and authored. Set `status` to `authored`. Match `approval.by` and `approval.at` to the exact recorded owner disposition. Set `fallbackActive` to false only after confirming the actual authored load.
- Supply separate model, atlas and animation sources, the contracted `public/assets/hero/pip.glb`, a rights file and a transfer report. Each reference has `path`, lowercase `sha256` and exact raw `bytes`. Use forward slashes inside the repository. For a differently named source, add `for` containing its original contracted source path.
- Document rights with status `cleared`, license, provenance, credit and supporting record. A hash verifies file identity. The responsible reviewer must establish the rights themselves.
- Put the actual positive cold network measurement in `transfer.bytes`. The record file contains JSON with `path`, `sha256` and `network_transfer_bytes` for the exact runtime asset. The record’s own byte count describes that JSON file. Keep actual transfer within 350,000 bytes and retain the browser trace for inspection.

The detached proof uses pinned Three.js, the signed simulation and renderer, two fixed Meadow supports and software WebGL. For each diagnostic mesh the probe plays all 18 clips, interrupts a second playback halfway through each clip, and checks that the soles return to the signed support height. HTTP, digest, decode, clip-set and post-upload contact failures check the procedural fallback against the original pixel hash. For both legal root forms, the probe also cancels a pending import, lets decoding finish and checks that the detached resources are released and the fallback frame still matches.

The accepted Pip study is checked separately as a static reference. The diagnostic geometry and tracks are synthetic. They establish tool behavior only. The future commissioned file still needs its own import, transformed contacts, animation and interruption review, repeated load and disposal, replay equivalence, owner review and physical testing.
