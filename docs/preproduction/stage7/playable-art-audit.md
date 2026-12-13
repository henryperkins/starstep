# Playable art and approved orders

**December 13, 2026 · Proposed traceability only** · [Decision record](owner-decisions.md) · [Order register](asset-inventory.json) · [Verification](../../verification/art-02-reconciliation.md) · [Source paths and hashes](playable-art-files.csv)

The **57 dispositions** are settled. The **50 active orders** comprise 20 author, 16 reuse and 14 procedural. Six are deferred and one removed. Five bindings add no orders. The six separate M3 orders remain deferred. The isolated inventory reports **zero** submitted production receipts, measured production transfers or certified rows. No M2 assignee is recorded. The 24 hub rows have a limited December 13 authoring and integration exception and one build-specific visual verdict. Neither supplies a production receipt.

## Read the table

1. Start at an ID below. The disposition, charge, immediate targets (↳) and ART cases come from the approved register via `node scripts/stage7-assets/inventory.mjs --full`. Add `ART/` to each case. The shots cover the eventual obligation even for a hold or a cross-course dependency. They do not claim captures exist. See the [shot crosswalk](../README.md#live-shot-id-crosswalk).
2. Follow its source group to the [file table](playable-art-files.csv) for actual paths, hash basis, sizes and SHA-256 values. Group membership is many-to-many. Blank means absent in that snapshot. Text uses UTF-8 with CRLF converted to LF. Binary files use original bytes. The installed Lucide license is a dependency reference. The columns marked `playable_hash` distinguish manifest entries from related sources. They cover all 37 at `5b2bf93`, 38 at `8c795d65` and 46 in each of the later working snapshots `dbb6abdc` and `9a2cb1f7`. The intermediate `5783c7a5` column preserves an earlier mismatch. See [identities](../../verification/art-02-reconciliation.md#decision-evidence).
3. Follow the file letters to the [runtime table](#measured-runtime-files) for **one** retained web build of `8c795d65`. A path in that table is no claim about a different build, the standalone HTML's embedded bytes or a future export. A dash means no applicable measured file or count. Runtime-created geometry, textures, poses and audio have source and bundle identities only. Keep generated pixels, network transfer and resident memory separate.
4. The specific check in each row **adds to** the common missing evidence below. No row changes inventory, proves permission or records fulfillment.

### Source and rights evidence

| Group | Trace from source to play | Outstanding evidence |
| --- | --- | --- |
| World, State | [World](../../../src/game/render.ts) consumes levels and simulation state. Catalog, course rules, save and HUD projection determine progress. World is the common renderer for 3D rows. | Record actual support and event, state, play distance, camera and shipped revision. Preserve save and replay behavior. |
| Hero | [Accepted sculpt and sheets](../specimens/pip-craft/README.md) → [loader](../../../src/game/art/pip.ts), [rig](../../../src/game/art/pip-rig.ts) and [poses](../../../src/game/art/pip-motion.ts). | Reference acceptance covers the look. Obtain the authoring, rights and production import records described below. |
| Ground | [Terrain](../../../src/game/art/terrain.ts) and [paint](../../../src/game/art/terrain-paint.ts) batch fixed supports and generate maps. Sources include `meadow-pass/materials.mjs?terrain`, `field-study/paint.mjs` and Moss landscape and atlas. | Pin the recipe and upstream sources. Prove role, tint, scale, support, cache ownership and final profile. A procedural disposition does not automatically cover a new authored painting. |
| Orchard | [Study](../specimens/moss-study/README.md) → `carvings.mjs?terrain` and `atlas.mjs?terrain` → `models(atlas)`, instanced foliage and cloned critters. The game creates these in memory. | Do not count study GLBs as loaded deliveries. Show source ancestry, atlas and variant receipts. Keep the M03 edge review and both M05 exclusions. |
| Court | [Source and export record](../skykeep-opening/README.md), prompts, two original PNGs, texture conversion, Blender script and packer → [opening](../../../src/game/art/skykeep-opening.ts), paving and spring. | Preserve original generation and authoring records, permissions, export tool versions, conversion, file hashes and visible correspondence. Resolve partial installs. |
| Keep | [Hub assembly](../../../src/game/art/skykeep.ts), painted signs and seals, relief, ivy, garden, posts and flags. | Identify owners and parent orders for each detail. Review any work outside a parent disposition separately. Check fallback, cover and distance. |
| Marks | [Collectibles](../../../src/game/art/collectibles.ts) and Meadow paint generate coin faces, crest and checkpoint marks. | Document source license and export or implementation receipt for each approved type. Verify shapes without relying on hue. |
| Menu, Controls | [Touch SVG](../../../src/components/game/touch-icon.tsx), [layout](../../../src/components/game/touch-layer.css), touch layer, overlay, HUD, menus, rewards, input and camera. [Control review](camera-controls-review.md) applies to screen coverage. | Lucide React 0.510.0 has an installed license with ISC and Feather MIT notices. Preserve applicable notices and final glyph list. Prove rights for custom drawings separately. Retain exact Baloo 2 and Outfit binaries, weights and licenses. |
| Sound, Draft | `audio.ts` synthesizes cues on the reviewed build. The later working snapshot also includes authored synthesis code, mixing, loop and sample loaders, two score files and a sound bank. | Record source, rights, allowed uses, audio masters, conversions and in-play proof separately. See [sound snapshot](#sound-snapshot). |

**Every active row** still needs per-delivery provenance and usage rights, credits or recorded rationale, exact approved scope, actual implementation path and hash, export or procedural receipt, validator and lifecycle evidence, charge and measured delivery, applicable captures and owner decision. The hub kit's 24 assignee, license, credit and rights-record fields are empty. For reuse, confirm the named parent, variant and one charge. For author orders, a generated stand-in cannot fulfill the proposed `public/assets/…` delivery on its own. Keep unresolved assignments with the owner.

## Measured runtime files

Local `kit/kit.json` links 23 source records to the build. This audit rehashed the 23 originals and eight emitted files. The retained profile supplies encoded bodies and received bytes. These are historical measurements, including shared bundles. **Do not sum rows of the order table.** Batch geometry overlaps, and multiple IDs share one URL.

| Key | Runtime URL | Raw B | Encoded body B | Received B | SHA-256 of raw file |
| --- | --- | ---: | ---: | ---: | --- |
| B | `/assets/basin-B-Ez_j1N.glb` | 192,528 | 94,619 | 94,837 | `8bf8f57e76641327bc93031c69bb188db9d6864386e290a71be3728a2088e821` |
| L | `/assets/greensward-CG-WrLPJ.webp` | 224,430 | 224,430 | 224,620 | `ab41693fe4367110418cc615b050bdc5388e33c5c480e0af058c3f1cd7aaf2c4` |
| I | `/assets/index-DYmqwfow.js` | 437,803 | 118,271 | 118,488 | `973d15f392021be711f95d3026080cf65eaac03b099dae9a828fb2b69a130beb` |
| P | `/assets/pip-craft-C0Hy1JjG.glb` | 333,756 | 206,063 | 206,282 | `86d08a71090f9425b5207c2b23a6b5cb1c59f65d79d6a19a2d6eccb99888fc81` |
| C | `/assets/routes-D1PMf48q.css` | 2,590 | 761 | 968 | `e52aaeabe01bdc0b126e14b1813d62000bd51c362ada590e9cf190a49c993a97` |
| J | `/assets/routes-DFx87oSf.js` | 933,719 | 216,142 | 216,359 | `bc1d5656371eb6ace864857e226162dda3bd041038810e9f52c0e70eb0c35fe1` |
| S | `/assets/stonework-DB9K3e6S.webp` | 74,116 | 74,116 | 74,305 | `1ac0dfd2a61b103a23a4747a996014f4fa1ff228532c2dd6b5d5b94b989562f1` |
| C | `/assets/styles-DKDSs4wN.css` | 31,211 | 6,534 | 6,742 | `0b30bcf0d0627f39b7e9322014579859e514121e3d659393c2e69192cae48756` |

**J** contains the game, **I** includes the shell and font request, and **C** denotes the route and shared styles. **P**, **B**, **L** and **S** map to the reference Pip, basin, lawn and masonry files in the CSV. The three opening files total **491,074 B raw**. They are a subset of the application. The selected-profile review must measure first requests and reuse again, including any duplication. Final font payloads, current working build URLs and per-order GPU memory remain unverified.

## Order crosswalk

Allocations are decimal kB for the whole group. Initial shell 1,100, hero 350, shared 450, keep 500, UI 180, audio 120, reserve 300. Meadow terrain 700, structures 900, foliage 650, props 350, textures 750, area audio 300, reserve 350. An asterisk means `startup_review`. Establish which bytes arrive at startup before charging a course. `reuse` maps to `shared_binding`. Hold rows receive no charge. The group on the icon row already carries the UI allocation.

Triangles and occupied material slots are **historical batch observations** for the 24 hub IDs. ¹ The hero count is a separate static file measurement. File letters for those hub IDs preserve the kit's associations. An associated finish may be on an adjoining face or shared batch. The actual assignments are described [below](#what-the-candidate-proves).

### Pip, terrain and Skykeep

| ID · dependencies | Disposition · budget | Source groups → files | ART cases | Triangles / slots | Candidate evidence and next check |
| --- | --- | --- | --- | ---: | --- |
| `hero.pip` | author · initial.hero | Hero → J P | PIP-V01, PIP-V02, PIP-V03, PIP-V04, PIP-V05, PIP-V06, PIP-V07 | 10,376 / 1¹ | Reference sculpt rigged in memory. Export and validate complete rig, atlas and clips. |
| `terrain.grass.crown` | procedural · initial.shared | Ground Court → J L S | SK-V01, MR-V01, MR-V02, MR-V08 | 28,324 / 4 | Courtyard lawn on the hub top, Meadow paint elsewhere. Test footprint, seams and contact in both. |
| `terrain.soil.skirt`<br>↳ terrain.grass.crown | procedural · initial.shared | Ground → J | MR-V01, MR-V02, MR-V04, MR-V08 | 12 / 1 | Bank and sod use generated pixels. Show crown joint and side alignment separately. |
| `terrain.stone.cap` | procedural · initial.shared | Ground Court → J S | SK-V02, SK-V03, SK-V07a | 96 / 3 | Limestone top and Lookout paint. Verify the actual cap finish and edge contrast. |
| `terrain.stone.face`<br>↳ terrain.stone.cap | procedural · initial.shared | Ground Court → J S | SK-V03, SK-V07a, PIP-V04 | 96 / 2 | Painted wall side and inward contact faces. Check practice stripes, gray separation and feet. |
| `terrain.wood.deck` | author · initial.shared | Ground → J | SK-V07b, MR-V03, MR-V08 | 30 / 3 | Batched deck, grain, pad and pad ends. Supply module, M07 sliding fit and both pad views. |
| `terrain.wood.support`<br>↳ terrain.wood.deck | reuse · initial.shared | Ground → J | MR-V03, MR-V08, SK-V07b | 18 / 1 | Generated underside. Prove socket and single charge to the authored deck. |
| `prop.keep.wall`<br>↳ terrain.stone.face, terrain.stone.cap | reuse · initial.keep | Ground Keep Court → J S | SK-V01, SK-V03, SK-V04, SK-V05 | 12,242 / 5 | Facade, joint bands and greenery. Verify stone reuse, depth, camera fade and clearance. |
| `prop.keep.arch` | author · initial.keep | Keep State → J | SK-V01, SK-V04, SK-V06 | 21,317 / 5 | Three assembled arches, backing and tablets. Prove authored G1–G3 kit and locked states. |
| `prop.keep.tower`<br>↳ terrain.stone.cap, terrain.stone.face | author · initial.keep | Keep Ground → J S | SK-V01, SK-V03, PIP-V04 | 10,028 / 6 | Tower coping, roof and pennant at K02. Verify crown bounds, silhouette and climb. |
| `prop.keep.roof`<br>↳ terrain.stone.cap | reuse · initial.keep | Ground Keep → J S | SK-V03, PIP-V04 | 94 / 2 | K07 roof paint, separate turret detail. Verify cap reuse and reachable roof edge. |
| `prop.keep.stairs`<br>↳ prop.shared.crate, terrain.stone.cap, terrain.stone.face | reuse · initial.keep | Ground → J S | SK-V02, SK-V03 | 216 / 5 | Lookout risers and crate route. Confirm actual landings against supports. |
| `prop.keep.crenellation` | defer · hold | — | SK-V01, SK-V03 | — | Skyline ornament deferred. Keep the tower view clear. |
| `prop.keep.window` | defer · hold | — | SK-V01, SK-V04 | — | Window deferred. A painted wall adds no window order. |
| `prop.keep.banner`<br>↳ prop.keep.arch, prop.keep.tower | reuse · initial.keep | Keep → J | SK-V01, SK-V04, SK-V06 | 254 / 6 | Tablets and tower pennant. Demonstrate parent reuse, legibility and reduced motion. |
| `prop.keep.fountain`<br>↳ terrain.stone.cap, terrain.stone.face | author · initial.keep | Court Keep → J B | SK-V01, SK-V06 | 6,936 / 5 | K03 basin, painted rim, water and original inlay fallback. Resolve installation failures and validate contact. |
| `prop.keep.beacon` | author · initial.keep | Keep State → J | SK-V05 | 216 / 3 | Beacon core follows durable progress. Check zero, lit and retained light on failed write. |
| `prop.keep.seal.unlit` | author · initial.keep | Keep State → J | SK-V05 | 154 / 2 | Eleven faces and waiting outlines. Prove ID placement and honest pending feedback. |
| `prop.keep.seal.lit`<br>↳ prop.keep.seal.unlit | reuse · initial.keep | Keep State → J | SK-V05 | 132 / 1 | Brass from durable IDs. Prove same tile reuse across reload, mixed state and retry. |
| `prop.shared.crate` | author · initial.shared | Ground → J | SK-V02, SK-V03, PIP-V04 | 48 / 3 | Painted K04–06 faces and tops. Supply common module, bounds and all three approach views. |
| `prop.shared.post` | author · initial.shared | Keep World → J | SK-V03, MR-V03, MR-V05 | 224 / 3 | Roof socket and raised timber. Check Meadow red post separately against the proposed shared model. |
| `prop.shared.rail` | defer · hold | — | SK-V06, MR-V08 | — | Rail deferred. Keep path edge and wall jump legible. |
| `prop.shared.lantern` | defer · hold | — | SK-V04, MR-V05 | — | Lantern deferred. Check gate and summit contrast without it. |
| `prop.shared.stone.trim`<br>↳ terrain.stone.cap, terrain.stone.face | reuse · initial.shared | Keep Ground → J S | SK-V02, SK-V03, SK-V07a | 8,556 / 3 | Inset bands and stone details. Prove reused surface and no new support. |

### Meadow and shared foliage

| ID · dependencies | Disposition · budget | Source groups → files | ART cases | Triangles / slots | Candidate evidence and next check |
| --- | --- | --- | --- | ---: | --- |
| `prop.meadow.tree.01` | author · meadow.foliage * | Orchard → J | SK-V01, SK-V07b, MR-V01, MR-V04, MR-V08 | 3,708 / 1 | Tiered canopy, hub leaf additions. Resolve startup charge, M03 edge and M05 omissions. |
| `prop.meadow.tree.02`<br>↳ prop.meadow.tree.01 | reuse · meadow.foliage | Orchard → J | MR-V01, MR-V04 | 1,316 / 1 | Narrow variation. Demonstrate kit reuse and Meadow support, independent of the hub view. |
| `prop.meadow.tree.03`<br>↳ prop.meadow.tree.01 | reuse · meadow.foliage | Orchard → J | MR-V04, MR-V05 | — | Low canopy generator. Verify supported Meadow instances, scale and sightline. |
| `prop.meadow.hedge` | author · meadow.foliage * | Orchard → J | MR-V04 | — | Hedge selection by Meadow coordinates. Supply hedge master, footing and first-request record. |
| `prop.meadow.shrub`<br>↳ prop.meadow.hedge | reuse · meadow.foliage | Orchard → J | MR-V01, MR-V04 | 1,344 / 1 | Shrub variation in the hub. Prove hedge derivation and check Meadow independently. |
| `prop.meadow.flower.clump` | defer · hold | — | MR-V01, MR-V08 | — | Flower scatter deferred. A painted fleck adds no order. |
| `prop.meadow.rock` | defer · hold | — | MR-V04 | — | Rock scatter deferred. Leave the path unobstructed. |
| `prop.meadow.timber.frame`<br>↳ terrain.wood.support, terrain.wood.deck | reuse · meadow.structures | Ground → J | MR-V03, MR-V08 | — | Timber side and end roles. Prove frame reuse, underside and traversal clearance. |
| `prop.meadow.bridge.trim`<br>↳ terrain.wood.deck | remove · hold | — | MR-V03, MR-V08 | — | Separate trim removed. Retain inset deck paint only. |
| `prop.meadow.orchard.marker`<br>↳ marker.practice | reuse · meadow.structures | World Ground → J | MR-V01, MR-V08 | — | Route markings. Verify reuse of practice stripes and findability in the orchard. |
| `prop.meadow.summit.altar`<br>↳ terrain.stone.cap, prop.shared.post | reuse · meadow.structures | World Ground → J | MR-V05 | — | Summit stone and post. Prove both parent bindings and portal visibility. |

### Collectibles, actors, markers and feedback

| ID · dependencies | Disposition · budget | Source groups → files | ART cases | Triangles / slots | Candidate evidence and next check |
| --- | --- | --- | --- | ---: | --- |
| `pickup.coin` | author · initial.shared | Marks World → J | MR-V01, MR-V03 | — | Instanced gold cylinder with face paint. Certify rim, rotation, readability and collection. |
| `pickup.coin.red`<br>↳ pickup.coin | author · initial.shared | World → J | MR-V03 | — | Red cylinder uses tint. Show a distinct notch or obtain a revised decision. Check without color. |
| `pickup.crest` | author · initial.shared | Marks World State → J | SK-V03, MR-V03, MR-V05, MR-V08, PIP-V05 | — | Compass silhouette. Prove ordinary and red-gated rewards, pickup, journal and restoration. |
| `actor.moss-critter` | author · initial.shared | Orchard World → J | MR-V01, MR-V02, MR-V06, PIP-V05 | — | Carved model cloned for enemies. Verify me1–me4 placement, stomp, hurt and clearance. |
| `marker.checkpoint` | author · initial.shared | Marks State → J | MR-V06, MR-V01 | — | Rank chevrons and lit rings. Certify order, activation and fall recovery. |
| `marker.return` | author · initial.shared | World State → J | MR-V05, SK-V06 | — | Summit ring and beacon depend on the crest. Prove eligibility, return and re-entry. |
| `marker.gate`<br>↳ prop.keep.arch, ui.icons | reuse · initial.shared | Keep Menu State → J | SK-V01, SK-V04, SK-V06 | 75 / 3 | Destination labels, lock and HUD. Prove named glyph and arch reuse at 0/1/3. |
| `marker.practice` | procedural · initial.shared | Keep World → J | SK-V01, SK-V07a, SK-V07b, MR-V08 | 34 / 4 | Practice arrows, stripes and wall cues. Check both pad approaches and Meadow use. |
| `fx.landing` | procedural · initial.shared | World → J | MR-V02, PIP-V03, PIP-V04 | — | Land dust from the particle pool. Verify touchdown, cutoffs and reduced motion. |
| `fx.pickup` | procedural · initial.shared | World → J | MR-V03 | — | Coin particles. Check timing and visibility of adjacent pickups. |
| `fx.crest` | procedural · initial.shared | World State Menu → J C | MR-V05, PIP-V05, SK-V05 | — | Star burst and reward response. Check truthful return feedback against the seal orders. |
| `fx.hurt` | procedural · initial.shared | World Hero → J | PIP-V05, PIP-V07 | — | Invulnerability feedback. Verify readability on the actual rig, motion reduction and recovery. |
| `fx.checkpoint`<br>↳ marker.checkpoint | procedural · initial.shared | Marks State Menu → J C | MR-V06 | — | Rank change and notice. Verify activation once and restored checkpoint state. |

### Interface and audio

| ID · dependencies | Disposition · budget | Source groups → files | ART cases | Triangles / slots | Candidate evidence and next check |
| --- | --- | --- | --- | ---: | --- |
| `ui.wordmark` | author · initial.ui | Menu → J C | SK-V06 | — | Rendered title. Supply scalable master and demonstrate title fit. |
| `ui.icons`<br>↳ library.lucide | reuse · initial.ui | Menu Controls → J C | SK-V04, SK-V06, MR-V07, MR-V05, MR-V06 | — | Lucide plus custom Pip drawings. Resolve the custom glyph disposition before crediting reuse. |
| `ui.font`<br>↳ font.baloo2, font.outfit | reuse · initial.ui | Menu → I J C | SK-V06, MR-V07 | — | CSS requests Baloo 2 and Outfit. Pin actual files, weights, fallback, transfer and license notices. |
| `audio.move` | procedural · initial.audio | Sound → J | PIP-V03, PIP-V07 | — | Movement synthesis. Verify onset, chain stages, landing and interruption. |
| `audio.interact` | procedural · initial.audio | Sound → J | SK-V04, SK-V07a, SK-V07b, MR-V06 | — | UI and ready sounds. Verify locked and open prompts, input parity and mute. |
| `audio.pickup` | procedural · initial.audio | Sound → J | MR-V03, MR-V05, PIP-V05 | — | Coin, ready and star sounds. Check distinct cues against nearby actions and muted equivalents. |
| `audio.recovery` | procedural · initial.audio | Sound → J | PIP-V05, MR-V06, PIP-V07 | — | Hurt and stomp synthesis. Verify recovery, resume and volume control. |
| `audio.keep.ambience` | author · area.audio * | Draft → — | SK-V06, PIP-V07 | — | No accepted loop in the reviewed snapshot. Require authorized master, rights, loop seam and startup charge. |
| `audio.meadow.ambience` | author · area.audio | Draft → — | MR-V01, MR-V07, PIP-V07 | — | Separate draft. Require authorized master, transition, looping and first course transfer. |

### Five bindings outside the order count

| ID · dependencies | Disposition · budget | Source groups → files | ART cases | Triangles / slots | Candidate evidence and next check |
| --- | --- | --- | --- | ---: | --- |
| `M2-G01`<br>↳ terrain.grass.crown, terrain.soil.skirt | bind · initial.shared | Ground → J | MR-V04 | — | M06 sand role. Verify exact shelf, side contrast and reverse approach without new support. |
| `M2-G02`<br>↳ renderer.environment | bind · initial.shell | World → J | SK-V01, MR-V01, PIP-V07 | — | Sky, fog and light. Check horizon, route separation and reduced motion under both finishes. |
| `M2-G03`<br>↳ renderer.contact, fx.landing | bind · initial.shared | World → J | MR-V02, MR-V08, PIP-V04 | — | Support disc follows landingSurface. Check drop, absence over void and independence from dust. |
| `M2-G04`<br>↳ audio.keep.ambience, audio.meadow.ambience | bind · startup_review | Draft → — | SK-V06, MR-V07, PIP-V07 | — | Demonstrate one original motif across both masters, ownership and first charge. |
| `M2-G05`<br>↳ ui.wordmark, ui.icons, ui.font, marker.gate, marker.practice | bind · initial.ui | Menu Controls Keep State → J C | SK-V04, SK-V05, SK-V06, MR-V07 | — | HUD, journal, rewards and contextual controls. Verify state matrix, reach and real-screen coverage. |

## What the candidate proves

### Pip

The accepted December 12 reference covers the revised sculpt and model-derived sheets on pages 1–2 of `Pip.pdf`. Page 3 studies framing. Both revisions import `docs/preproduction/specimens/pip-craft/pip-craft.glb?url` directly. The loader checks 333,756 bytes and verifies SHA-256 when Web Crypto is available. It requires an 896 × 896 atlas and uses a toon material. It keeps a visible fallback during loading, releases registered mesh, material, atlas, bitmap and skeleton resources on disposal or failure and aborts on teardown. Check bad layout, digest, rig failure, late parse and repeated teardown in-browser before certifying this path.

Parsing the reference produced one mesh and one material, 5,649 vertices and 31,128 indices. The primitive has positions, normals and UVs. There are **no exported skins, joint/weight attributes or animations**. `rigPip` depends on this vertex order, creates bones and assigns weights at runtime. `animatePip` selects among 18 procedural pose names. The accepted reference is playable. The [§5 export](../STARSTEP-Art-Production-Contract-v0.4.md) remains outstanding.

- `public/assets/hero/pip.glb` is absent in the checked candidates. Only **16,244 raw bytes** remain under 350,000 before adding exported skin and clips. Compare a retopologized mesh, optimized atlas and compressed animation against the approved appearance. Any change to the contract needs an explicit owner decision. Retain all required tracks.
- Certify the fixed unweighted root plus 26 deform targets, ancestry, inverse binds and at most four normalized influences. Check Y-up, +Z front, soles at −0.58, unchanged collision and yaw correction once. Inspect 18 usable authored clips, root motion exclusion and interruptions at real contacts.
- Measure triangles against 8,000 target / 12,000 ceiling and materials against 2 / 3. Apply the 1,024 px atlas ceiling and 350 kB transfer allocation independently of raw bytes. Retain the import receipt, all seven Pip shots, palette review and explicit acceptance with no settled fallback.

### Surfaces, foliage and restoration

- The lawn and stone originals are each 1,254 × 1,254. Their WebPs are 1,254² and 864² respectively. `finishSurface` replaces **terrain-courtyard** and **terrain-masonry**. Paving samples the wall map. Bank, sod, caps, roof, inward practice faces, tablets and basin stone have separate generated treatments. Do not attribute the lawn painting directly to every soil face or the masonry painting to every cap.
- The Meshopt basin has 6,808 triangles before the spring and associated detail. Three named parts are checked against K03 bounds (−1.7, 0, 8.3) to (1.7, 1, 11.7). The installed batch measurement above includes additional geometry. The loader assumes toon materials. Matte selection requires an identified successor implementation and retest.
- [Installation fault tests](../../verification/art-02-reconciliation.md#installation-faults) reproduced partially replaced surfaces and hidden fallback after specific exceptions. Treat complete restoration and resource ownership as open. A status label alone cannot prove a working fallback.
- `orchardAnchors` filters unsupported placements. Keep the two M05 trees omitted and inspect the [0.112-unit M03 overhang](meadow-routes.md) in play. Retain the 0.58 post at M00, the stamped ordinary coin and unchanged red pickup behavior. No support moves are authorized. The optional horizon study is outside this measured kit.
- Treat the contact disc, landing particles and crest feedback as distinct. The restoration wall and beacon use the approved seal and beacon orders. Check all eleven IDs and the difference between session progress and a durable save. M2-G03 covers the support disc only.

### Interface

The Pip SVG actions appear in the touch layer and control legend. Their existence does not establish Lucide reuse under `ui.icons`. Trace them to M2-G05 for review, identify their author and source, and seek a disposition decision if the artwork falls outside the approved binding. No extra order is proposed here. Screen coverage, press feedback, reach and readability require the [physical checklist](camera-controls-review.md).

### Sound snapshot

Working snapshots `dbb6abdc` and `9a2cb1f7` include `src/game/music/skykeep.mp3` (97,676 B), `meadow.mp3` (88,076 B) and `foley.mp3` (22,124 B). Raw digests and loader paths are in the CSV. These files are absent from the reviewed hub revision. The later loader changed while the three MP3s stayed identical. Skykeep and the bank total 119,800 raw bytes. The draft's 120,000-byte combined check and 100,000-byte per-score checks neither determine actual transfer nor allocate the orders' budgets.

`scripts/audio/score.mjs` synthesizes the two scores. The local `scripts/audio/README.md` in `9a2cb1f7` identifies the shared G–B–A–D motif and the three ElevenLabs takes combined by `scripts/audio/foley.mjs` for water and steps. That source record says commercial rights remain unassessed. Obtain the original receipts, permission and attribution evidence. Resolve the charge and disposition of sampled steps and water before claiming procedural sound or ambience fulfillment. Check loop boundaries, mute, interruption, storage fallback and both area transitions.

Return to the [amendment](../STARSTEP-Art-Production-Amendment-v0.4.1.md) or [ART-02 checklist](art-02-review.md).
