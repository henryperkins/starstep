# Offline asset checks

Run from the repository root using the [locked tools](../README.md). These checks exercise the current integrated renderer and its imports. They never install an actor or modify approved artwork.

## Local checks

`npm ci --prefix scripts/stage7-assets --ignore-scripts` installs the isolated Khronos validator and JPEG decoder. Use Playwright Chromium for the renderer.

| Command | Scope |
| --- | --- |
| `npm run test:assets` | Synthetic contract failures and renderer ownership on the live integrated renderer |
| `npm run asset:check` | Technical validation of runtime files, provenance, rights, Pip, current model bindings and Khronos checks |
| `node scripts/asset-contract-check.mjs --glb ../staging/pip.glb` | Inspect a proposed import separately from production approval |

## Explicit release or review only

| Command | Scope |
| --- | --- |
| `npm run release:art` | Production inventory, author disposition, reviewed Pip receipt, transfer, rights and GLB checks |
| `node scripts/stage7-assets/inventory.mjs --full` | Review the current and historical inputs |
| `node scripts/stage7-assets/inventory.mjs --gate` | Check the explicit artwork dispositions and gaps |
| `node scripts/stage7-assets/runtime.mjs --release` | Inspect the reviewed crosswalk for a proposed production manifest |

[Historical source pins](pins.json) and the [reviewed implementation inventory](integrated-art.json) preserve the existing decisions. The [reader](art-sources.mjs) translates archival CSV and JSON names where they enter the active inventory. They describe artwork provenance only. A missing, modified or unreviewed input remains a finding until reviewed. A valid file, successful pose test or fixture cannot grant production approval. Keep the receipt and the original reference hashes intact.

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

The isolated browser proof uses the integrated renderer and production Pip. It checks both Meadow supports, plays the 18 clips, interrupts playback, exercises invalid and cancelled loads and checks resource release and restored pixels. Synthetic geometry and tracks establish validator behavior. The current asset still needs matched gameplay, rights, transfer, hardware and owner review.
