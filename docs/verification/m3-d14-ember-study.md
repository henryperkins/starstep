# D14 · Ember Stair illustrated study

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../scripts/README.md) for all development and testing.

December 18, 2026 · Local study based on `fcd8a59`. [D13 grayboxes](m3-d13-grayboxes.md) · [ART-06](../preproduction/STARSTEP-Art-Production-Contract-v0.4.md#7-m3-art-extensions-art-06) · [Kit inventory](../preproduction/m3/asset-inventory.json)

Ember is playable as a separate illustrated review. It includes Skykeep, Meadow Rise, the retained illustrated Ring kit, and Ember Stair, but not Crown. The ordinary entry stays M2/V1. The Ring panel, its server and its built files were not modified. Ember's two treatments have separate build roots and loopback origins; building them also leaves the ordinary Nitro preview index unchanged.

## What is fitted to the course

- Ivory treads cover the exact top faces, including the practice floor, all three lava landings, both Vault lips and the deck. The renderer reads the active level instead of keeping a second set of extents. The practiced opening and Vault opening are both 3.4 units; the Vault rises 6.25 units. Clear spans remain 3.0, 3.3 and 3.5 units. There is no visible overhang over the gaps or kick faces.
- The floor diamond retains its position. Pale chevrons are coplanar paint on the real inner walls. The Vault anvil is stamped into the deck behind the portal, not placed in the landing path. The western branch uses a narrower, darker masonry bond; it gains no reward marker. The red trail, altar, gold dashes, blue stripe, landing disc, checkpoint and portal feedback still come from the existing game.
- The lava uses connected warm seams and continuous dark crust on the existing plane. Its small luminance change does not move the cracks. High can add the existing heat and ember draw; Performance has neither. The course still uses its existing sky, sun, hemisphere fill and fog. The forge loop is the existing procedural sound on the effects bus.

## Local build and simulation

Node 24.15.0 / Windows. Ordinary production build, both Ember production builds, typecheck, scoped lint, illustrated course catalog and asset inventory checks passed. The normal build had no review boot, Ring or Ember client chunk. In Edge it earned Top of the Rise, wrote V1 only, and restored 1 of 11 crests on reload.

The 496 game tests passed. Re-running the D13 measurements retained 19 Ember solids, both checkpoints, all four crest IDs, the portal and the ordered mastery rule (`8a8dab11` geometry, `00c9167e` gameplay content). All four independent Ember inputs passed against the illustrated binding and read back V2. The 13,111-tick section tour retained 15 durable IDs without a Crown or completion award. The M2 freeze still reports **four unchanged courses and 14 legal replays**.

## Local browser evidence

Edge 160.0.4443.21, Windows, ANGLE D3D11 on GTX 1070. The [browser runner](../../scripts/ember-study.mjs) drove the normal title, gate input, actual keyboard bindings and menu actions on a controlled 60 Hz clock. It did not teleport Pip, grant prerequisite crests or replace the HUD. In each built pair the graybox and illustrated inputs and saved gameplay states agree. The right gate was entered with exactly six crests, including Last Isle. Desktop and portrait used the left Vault lip; the Performance landscape run used the right. The primary route played muted with heat and embers off. Both phone layouts used the actual touch HUD with emulated viewports, not a physical touch traversal.

| Shot | Local evidence |
| --- | --- |
| ART/EM-V01 | Matched color and grayscale frames of the court, held takeoffs and approaches to the next treads. The continuous floor supported practice before the same run crossed the lava. Exact edge ray tests found no support art in any gap. |
| ART/EM-V02 | Real alternating wall contacts and crossing frames, not posed screenshots. Pip's projected head/body and boots were clear of sampled HUD bounds, and the near plane missed the 19 solids in the sampled views. The unchanged straight-ahead portrait lens crops the opposite face at the contact instants; see the inter-contact samples as well. This is not a full motion or comfort verdict. |
| ART/EM-V03 | Both lip routes put Pip on the existing deck at support 9. In each route **The Vault** was earned, saved, and the actual portal returned Pip to Skykeep. |
| ART/EM-V04 | A west gallery miss cost two health and placed Pip on support 3 with seven reds. A separate incomplete Chimneys attempt cost two and returned him to support 5; the D13 state probe confirmed the ordered attempt reset. Desktop earned all four Ember crests and reloaded the V2 record. Repeating the qualifying Chimneys input after reload did not show a second award or change the record. |
| ART/EM-V05 | Performance at 844 × 390, DPR 1, retained the continuous hazard and pale next supports without heat, embers or audio. Color and grayscale captures use the same camera and inputs. In High, switching off heat removed one draw and 92 submitted triangles without removing the base surface. |

**Transfer and lifetime.** There were zero Ember-only requests at title or in Skykeep, Meadow or Ring. First entry requested one Ember chunk; the same module was reused on reentry. A delayed response released after returning to Skykeep installed neither a stale Ember scene nor forge sound. Two equivalent High reentries matched at 41 calls, 60,861 triangles, 35 geometries and 15 textures. Blocking the import reported the error, displayed “Illustration unavailable. Playing the graybox.” and still allowed a lava miss and safe recovery. It did not qualify as an illustrated frame.

**Audio.** The active forge loop was observed through the real Web Audio graph. After its existing short fade there were no forge voices on pause or return. Reentry and Resume gave one voice, mute and 0% effects gave none, and the 35% effects setting reached the existing bus. These are local signal-path observations, not a speaker or headphone mix judgment.

The repeated runs and their PNGs are kept under the ignored `artifacts/game-qa` tree:

| Evidence folder | Contents |
| --- | --- |
| `ember-study-built` | Matched desktop (1280 × 800), portrait (390 × 844) and landscape (844 × 390) captures; request logs, transfer sizes, input and gameplay states |
| `ember-study-built-faults` | Delayed and blocked built chunk, V2 route recovery, visible fallback and audio checks |
| `ember-study-local` | Development renderer contact projections, HUD rectangles, near-plane checks and renderer counts |
| `ember-dev-lifecycle` | High heat on/off counts, development faults, return and audio signal-path measurements |

## Reproduce and interpret

Build with `VITE_STARSTEP_REVIEW_STAGE=ember` and `VITE_STARSTEP_REVIEW_ART=illustrated`. For the control, change only the treatment to `graybox`. Each `npm run build` writes under its own `artifacts\game-qa\ember-<treatment>\.output`. For example, on Windows:

```powershell
$env:VITE_STARSTEP_REVIEW_STAGE = 'ember'
$env:VITE_STARSTEP_REVIEW_ART = 'illustrated'
npm run build
.\node_modules\.bin\nitro.cmd preview --dir .\artifacts\game-qa\ember-illustrated --host 127.0.0.1 --port 0
```

Use the assigned origins for the two treatments. The runner uses a new browser context per pair and leaves existing saves alone. Pass `diagnostics` as the optional fourth argument for import and audio faults. A development illustrated URL with `?diag=1` additionally records submitted resources and projections; these probes are not enabled by that query on the built preview. Use a fresh evidence name.

```powershell
$register = ([uri](Join-Path (Get-Location) 'scripts\game-test-register.mjs')).AbsoluteUri
node --experimental-strip-types --import $register .\scripts\ember-study.mjs $illustratedOrigin $grayboxOrigin ember-review-local
npm run course:check -- --review ember --art illustrated
npm run freeze:graybox
```

**Not verified here:** physical keyboard/controller/touch traversal, uncoached player readability, the full motion set and sustained hardware performance. The procedural kit is not an approved production import. All three Ember production orders remain deferred. O08 and production sign-off remain open.
