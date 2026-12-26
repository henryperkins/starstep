# D15–D16 · Crown of Skykeep and restoration

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../scripts/README.md) for all development and testing.

Local study on `handoff/m3-ember`, starting at `7130959aff5cce6d3caff2212d0718426533bfb0`.
The [signed M2 comparison](m2-graybox-freeze.md) is `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961`.
The handoff copy of `m2-graybox-freeze.json` has SHA-256
`8d4eda6c2e00e5dd0907a9845128848c59f62979b7829ada5764e0a025da7d19`.
This identifies the comparison input. The owner excluded freeze checks, regression runs,
replays, builds and release work from this session.

## Placement recorded before binding

Proposed level revision `m3-16-proposal-2026-12-16+review-crown`. Only this opt-in
stage gets the east tower entrance. Retain the M2 definitions, their order and the
existing spawn (0, 2.1, 16) facing north. G1–G3 stay in their sockets. Count distinct
known session crests. The finale never counts toward G4. An inherited Ring or Ember
pass cannot unlock G4.

| Door | Center (X, Y, Z) | M2 | Crown review |
| --- | --- | --- | --- |
| G1 Meadow | −8, 1, −9.2 | 0 | 0 |
| G2 Ring | 0, 1, −9.2 | 1 | 3 including Top of the Rise |
| G3 Ember | 8, 1, −9.2 | 3 | 6 including Last Isle |
| G4 Crown | 16.2, 1, −5.4 | absent | 12 including Top of the Rise, Last Isle and The Vault |

| ID or index | Kind and bounds in world units | Support and behavior |
| --- | --- | --- |
| K00 | Lawn X ±24, Y −4…0, Z −19…23 | Support 0, including the open approach along X 16.2 |
| K02 | Tower X 13.6…18.8, Y 0…11, Z −10.6…−5.4 | Existing solid 2, south face points +Z |
| 15 | Catch block, stone X −21.4…−19, Y 0…3.2, Z 18.4…20.8 | December 19 M3 practice, ledge only |
| 16 | Trellis, timber X −22.5…−19.5, Y 0…6.4, Z 2.6…5 | December 19 M3 practice, climb on +Z only |
| `keep-crown-door` | Door at (16.2, 1, −5.4) | Standard horizontal distance <1.85 and body center within 2.2 of Y 1.4. Interact only. |
| `keep-crown-arch` | Closed arch relief at (16.2, 0, −5.4), facing +Z | Fit within K02 width and below Y 3.4. Register opaque frame, `gate-crown` and `gate-backing-crown` for camera cover. No collider. |
| `keep-crown-marker` | Flush crown inlay at (16.2, 0.015, −4.2) | Support 0, no proximity cue or collider |
| `crown-finale` | Skykeep Restored | Crown summit only. Normal return transition to K00. |

For solids, crests, gold, markers, cues, doors and plants, compare M2
`15/3/7/5/3/3/7` with Crown `17/3/7/6/3/4/7`. Preserve all 15 signed solids
in order. The nearby practice walls on the east lawn remain at X 18 and 21.6,
Z −0.5…3.5. Keep the approach, inlay and interaction clear of those walls.

## Art and review scope

ART-06 study using the existing Skykeep stone, timber, beacon, crest and study Pip.
Check the G4 approach and rear orbit with Smart Follow and Free. ART/FN-V01 covers the
jump chain, mover landings, shaft contacts, summit and safe return. Keep the signed
52° lens, 5.7 boom and 0.32 rest pitch. The D16 section covers ART/FN-V02–03,
facade restoration and credits. No new production order, approval or signed geometry change.
O07/O08, human traversal, physical devices and final art review remain open.
Follow the [reopening rule](m2-graybox-freeze.md#reopening-rule) for any proposed
signed change.

## Local review

Use process-scoped `VITE_STARSTEP_REVIEW_STAGE=crown` and
`VITE_STARSTEP_REVIEW_ART=illustrated` with the existing dev entry. Select
`graybox` for the unillustrated treatment. This PowerShell example restores
the previous environment when local play stops.

```powershell
$stage = $env:VITE_STARSTEP_REVIEW_STAGE
$art = $env:VITE_STARSTEP_REVIEW_ART
try {
  $env:VITE_STARSTEP_REVIEW_STAGE = 'crown'
  $env:VITE_STARSTEP_REVIEW_ART = 'illustrated'
  npm.cmd run dev
} finally {
  $env:VITE_STARSTEP_REVIEW_STAGE = $stage
  $env:VITE_STARSTEP_REVIEW_ART = $art
}
```

Use a separate browser profile for the study. It uses the normal Save V2 key.
The regular M2 entry and the illustrated Ember selection in the named M3 commands
stay as they were at the handoff. The heading **Crown of Skykeep** appears
inside the course. The entrance is on the tower to the right of Ember Stair.

| Section | How to play | Recovery |
| --- | --- | --- |
| The Ascent | Run toward the gold dashes. Jump and hold, release, then jump again on each of the first two landings to chain a double and triple jump. | The start terrace catches a retry until the landing on solid 3. |
| The Crossing | Jump toward the first timber deck as it moves toward center. Ride it until the decks line up. Jump across, then jump from the front of the second deck to stone. | Checkpoint 1 on solid 3. The two decks move in opposite phases over 6.4 seconds. |
| The Crown | Stand on the floor diamond, jump left, then press jump again on each contact. Alternate left, right, left. Follow either rim to the high terrace. | Checkpoint 2 on solid 6. Solid 7 catches a missed kick below the walls. |
| Summit | Walk into the crest over the compass. Choose **Return to Skykeep** on the crest card, or continue to the ring under the gem. | Checkpoint 3 on solid 10. Return lands on K00 at X 0, Z 16. |

The level has 11 solids, nine optional gold coins, three ranked safe stops and
one crest. No boss, timer, new movement action or extra hub reward. The summit
requires grounded contact on its own solid and a valid G4 state. The first
finale submission includes all outstanding earned prerequisites. The existing
Save V2 writer derives completion and confirms the result. A confirmed retry
can dismiss the warning without taking the player out of the course.

## D16 restoration and postgame

December 19, 2026, local working tree over `7130959`. The same opt-in
Crown selection now includes the ending. The illustrated study reported
content digest `8e47ca4a` and asset list digest `dad7810f`. The earlier
Sunwing observations below record the D15 asset list.

### Player flow

1. Earn **Crown of Skykeep**. The crest card distinguishes earned progress
   from the saved count. On a failed write, **Retry save** keeps the run.
   **Continue exploring** stays at the summit. A return while the warning is
   active asks for confirmation and retains the pending seal for this session.
2. A confirmed finale restores Skykeep even at 13 of 16. Return by the card or
   the summit ring. On the lawn, the presentation camera pulls back from the
   beacon as two constellations light up. The 2.65-second view offers **Skip**
   immediately. Reduced motion goes directly to the still compass and Sunwing
   emblem with a written result.
3. Choose **Continue exploring** or **Credits**. Either credits page can be
   dismissed. The first page also offers **Skip credits**. Reopen credits from
   Pause after a saved victory. The Course Journal and courtyard hint point to
   any remaining objectives. Ordinary course access and revisits continue.
4. The transition to all 16 saved crests adds a gold frame and a separate
   **Every crest is home** acknowledgement. With the finale last, it follows
   the victory choice or credits. With a later optional crest, it waits until
   the crest card closes and Pip is grounded. Reopening a completed save shows
   **Continue** with the restored count and starts without a ceremony.

### Layout and ownership

The active [Crown facade](../../src/game/content/keep-m3.ts) centers eight
sockets per row at Y 5.0 and 3.9, Z −11.88. Centers run from X −4.025 to
4.025 at 1.15 intervals. Tiles are 0.78 square. The stone surround reaches
X ±4.57 with piers at ±5.40. The beacon stays at (0, 6.3, −11.88). The
illustrated wall moves ivy clear of the relief and places paired pennants
outside the seals. The layout changes no solid, trigger, gate or gameplay
camera. M2 retains its own 6 + 5 projection.

The [simulation](../../src/game/sim.ts) queues presentation only for a new
local save confirmation. The [view director](../../src/game/view-director.ts)
uses a separate lens, stops play during the presentation and releases input
on each transition. The queue lives in memory. Save V2 keeps its existing
record, key and completion rule. Seal projection uses each objective ID.
An unsaved finale can show an outline while the other seals and the beacon
remain lit. Only the confirmed finale gets the crown, sky and credits.

The [Blender recipe](../../scripts/skykeep/restoration.py) reuses Sunwing's
feathers and coronet. Its two header commands recreate the editable scene,
raw model, transparent medal and packed model. The original summit exports
remain separate. The illustrated visit loads the [relief and stars](../../src/game/art/restored-sky.ts)
on demand. A late or failed model has a geometry fallback that also serves
the graybox. The current level owns the meshes and cancels pending work on exit.
The stars add one draw with vertex colors. There are no additional lights.
See the [asset inventory](../preproduction/m3/asset-inventory.json) for hashes.

### D16 observations

Windows, local development entry, Chrome 159 and Three.js 0.187.0. The
browser sessions used disposable saves, muted audio and diagnostic placements
near the summit. The film starts on solid 10. No full ascent or campaign
route was repeated. Local captures are in `screenshots/d16-restoration/`.

| Focus | Observation |
| --- | --- |
| ART/FN-V02 | A denied finale with 15 already saved kept a pending sixteenth seal and showed Retry and the leave warning. Confirmed departure preserved the warning. Retry on the lawn restored the beacon surround and sky. Compare `11-pending-seal.png` with `17-saved-court.png`. A separate denied write at 14 followed by reload kept the original 14, showed no ceremony and made no restored-model request before the crest was earned again. |
| ART/FN-V03 | `Skykeep-restored.mp4` follows the final approach, Continue, the summit ring, a 14-crest win, both credits pages and return to play. The 1440 × 900 High capture showed victory about 2.70 seconds after the ring input was released. Focus returned to the canvas at (0, 0.58, 16) on K00. See `18-skykeep-restored.png`. A separate 13-crest session reopened without forced credits. Skipping credits from Pause returned focus to Credits. |
| Reduced motion | At 390 × 844, touch emulation, DPR 3 and High, see `12-still-win.png`, `13-phone-credits.png` and `16-full.png`. Landscape credits and collection appear in `14-landscape-thanks.png` and `15-landscape-full.png`. The still emblem initially overlapped the bottom seals in short landscape. Moving it beside the actions cleared both rows. See Performance captures `23-landscape-grid.png` (842 × 388), `24-short-grid.png` (569 × 321) and `25-narrow-grid.png` (320 × 569). Escape returned to the field with The Twin Chimneys as the remaining objective. |
| Geometry fallback | A separate in-memory graybox renderer with 13 confirmed crests showed the crown without the painted model. Sampling its own cinematic lens at 0.33, 0.92, 1.60 and 2.25 seconds gave 0, 4, 12 and 16 stars. The gameplay lens showed 16. An initial probe imported a separate camera module and saw the static sky. The samples here use the renderer’s loaded module. |
| Blender assets | The Khronos validator reported zero errors and warnings on the raw and packed GLBs. It skips the compressed payload. Three.js decoded both, with matching mesh names, finite positions, normals and colors. SunwingDiadem has 6,100 triangles and SunwingStars has 952. The packed model is 83,960 bytes. The 1280 × 420 Cycles WebP is 65,146 bytes. |
| [New simulation cases](../../src/game/tests/simulation/victory.test.ts) | Seven isolated D16 cases passed, covering equal-count ID exchanges, the two rows, denial, first-frame skip, interruption, revisit, 13→16 cleanup, finale last and independent camera framing. Independent review found that a settings save could hide Retry and an optional-crest retry could leave the return warning open. Both were corrected. Two additional cases selected by the prefix `D16 retry` passed. |
| Source checks | Project TypeScript diagnostics were limited to the D16 sources. A read-only array mismatch in the postgame helper was corrected. The targeted diagnostics finished without errors. |

The [study credits](../../src/game/content/credits.ts) provisionally attribute
project direction to Henry Perkins based on the signed art direction. The score
titles follow the [audio notes](../../scripts/audio/README.md). Final bylines
and rights, listening review, physical devices, sustained performance, O07/O08
and formal acceptance remain open. Prior suites, replays, builds, deployment
rehearsals and publication were excluded. D17 integration and the default entry
switch are separate work.

## Sunwing Clock

The illustrated Crown review on the local `7130959` worktree now loads
[crown-sunwing.glb](../../src/game/art/assets/crown-sunwing.glb). The Studio
handoff and its concept art guided the silhouette. The [Blender recipe](../../scripts/skykeep/sunwing.py)
reuses the original plinth, wheels and belfry from [crown.py](../../scripts/skykeep/crown.py).
It builds the lapis dial, twelve tapered markers, stepped gold feathers, enamel
insets, two bells, pennants and low coronet into a single `CrownBeacon`.
The four-point collectible remains the only star in the opening.

Run the two commands in the recipe header from the repository root to recreate
`artifacts/game-qa/crown/CrownSunwing.blend`, its raw GLB and the packed asset.
The recipe needs no Studio file. The original `Crown.blend`, raw `Crown.glb` and
packed `crown.glb` retained their pre-integration SHA-256 hashes. The [inventory](../preproduction/m3/asset-inventory.json)
records both versions. The illustrated review reported content digest
`8e47ca4a` and asset list digest `c7adc9fb`. The game still places the clock
behind solid 10 at the existing scale and uses the same twelve tower instances.
No new course solids, lights, textures, controls or camera adjustments.

### Focused Sunwing observations

- Khronos glTF validation reported zero errors and warnings for the raw and
  packed models. The validator skips the Meshopt payload. Three.js 0.187.0
  decoded both with normals, vertex colors and the two expected mesh and
  material names. Decoded belfry geometry, colors, normals, indices and transform
  matched the original. The new beacon costs 8,328 additional triangles and
  the packed file grew from 76,336 to 152,476 bytes.
- The nearest clock vertex is 3.65 world units behind the terrace edge.
  Forty-eight sampled rays cleared the central opening. One initial check
  using an unbounded ray through the lowest point of the bobbing crest
  hit the lower dial. The tip, opaque terrace and dial were 8.31, 10.58 and
  19.19 units from the camera respectively. The tip projects against pavement
  in that pose. The dial stays behind the player and target.
- Chrome on Windows, high quality, disposable profile with 12 prerequisite
  crests. Targeted placements used the existing 52° lens, 5.7 boom and 0.32
  rest pitch. See local captures in `screenshots/d15-sunwing/`. The desktop
  views `desktop-approach.png`, `desktop-summit.png` and `desktop-oblique.png`
  show reduced motion. Both wing tips fit the centered 1280 × 800 desktop
  and 844 × 390 landscape layout (`touch-landscape.png`).
- In the 390 × 844 touch emulation with motion on, the outer feathers crop
  as intended. At center, the coronet starts about 24 CSS pixels below the
  course panel. On either rim the crest moves close to the screen edge.
  See `touch-west.png`, `touch-center.png` and `touch-east.png`. A single
  wall kick from a diagnostic placement shows the reveal in `touch-breakout.png`.
  After crest contact and **Continue exploring**, the return diamond sits in
  the opening in `touch-return.png` and `touch-return-approach.png`.
- The reduced-motion phone view `portrait-reduced.png` shows the crest
  face-on from Z −50.05. At Z −51.4 with motion on, the crest turns
  edge-on and its lower point can approach Pip’s hat.
- Whole-scene snapshots showed 30 draw calls and 72,286 triangles at center,
  and 33 calls and 72,302 triangles on the west rim. These are frame counts
  only. Sustained timing, physical phone readability and a full motion review
  remain open. Previous suites, replays, builds and release checks were excluded.

## D15 evidence · original skyline

The following results predate Sunwing. The Crown simulation's expected
asset path was updated for the new model. These checks were not repeated.

Windows, Node 24.15, Chrome 159.0.8154.112, Three.js 0.187.0. The browser
reported ANGLE D3D11 on a GeForce GTX 1070. The illustrated review used
the craft hero and a disposable browser profile. The source comparison is
against `7130959`. No release candidate was built.

| Focused check | Result and boundary |
| --- | --- |
| [Keep binding](../../src/game/tests/simulation/keep-m3.test.ts) | Passed 3 new cases. Ordered original solids, cues, props, crests and gold matched the comparison object. Counts matched both rows above. The new relief cleared the practice walls. G4 refused 11 with routes and 12 missing each route in turn, including inherited access. |
| [Crown simulation](../../src/game/tests/simulation/crown.test.ts) | Passed 9 new cases in focused groups. Smart Follow from the title used a 12-crest fixture and adaptive movement inputs through all three stages, three alternating kicks, one award, health 8 and return to K00. Free Camera covered early refusal and voluntary return. Other cases isolated stage geometry, misses, catch-floor retry, landing-specific guidance, ineligible and airborne contact, revisit and portal return. |
| Save V2 edge cases in that file | Passed. An 11-crest record plus a pending Vault opened G4. Denied writes preserved the prior record. Retry included the Vault and finale. Uncertain readback kept completion pending until a validated reread. A separate in-dialog retry preserved the warning on denial and dismissed it on confirmation. Reopening returned 13 distinct crests and completion. |
| [Asynchronous art](../../src/game/tests/runtime/crown-art.test.ts) | Passed 2 new cases with controlled load outcomes. Leaving aborts a fetch and disposes a late decode. A rejected decode leaves the fallback and a later visit can install its own art. |
| TypeScript | Project compiler options applied to touched TypeScript and TSX sources. No diagnostics on those files. |
| ART/FN-V01 study | G4 inspected in Smart Follow and Free, including rear orbits. No Crown art or model request observed on the initial title or courtyard visit. The gate entered the illustrated course. Checked the approach and contact views, plus the safe return described below. |

The new Node cases ran in isolation or by new case name. Existing tests,
campaign-wide compatibility checks, signed freeze comparisons, replay checks,
browser smoke suites, production builds and deployment work were excluded.
The new `crownApproach`, `revisitCrown` and `crownReturn` segments in
[`m3-routes.ts`](../../src/game/m3-routes.ts) have not been replayed.
The full-campaign route is still D17 work.

### Visual evidence and limits

The desktop views used 1280 × 800. An 844 × 390 landscape view showed the full
locked prompt naming Top of the Rise, Last Isle and The Vault. The mobile view used Chrome emulation
at 390 × 844 with touch and DPR 3. The mobile session started with 12 saved
crests and a diagnostic placement at G4. It used the touch Enter button,
development key inputs for movement, frame holds to inspect contacts and the
touch return button. It reached the crest with all nine coins and 8 health.
The card showed 13 of 16 saved, the V2 record reported completion and Pip
landed on K00. This is separate from the simulation route from the title.

Local captures are in `screenshots/d15-crown/`. In order, see
`touch-g4.png`, `touch-g4-orbit.png`, `touch-leap.png`, `touch-triple.png`,
`touch-crossing.png`, `touch-shuttle.png`, `touch-shuttle2.png`,
`touch-court.png`, `touch-kick.png`, `touch-rim.png`, `touch-summit.png`,
`touch-crest.png` and `touch-k00.png`. These document the development pass.
The second-deck and rim prompts and the shaft window were refined after
the mobile traversal. Direct camera placements are visual studies only.
The final reduced-motion desktop views are `01-the-ascent.png`,
`02-the-crossing.png`, `03-the-crown.png` and `04-the-summit.png`.
The distant roof seams visible in the initial views cleared after limiting the
models’ vertex paint to its valid color range before lighting.

The [Blender source](../../scripts/skykeep/crown.py) makes an editable
`artifacts/game-qa/crown/Crown.blend` and an uncompressed GLB. The
[compressed model](../../src/game/art/assets/crown.glb) uses Meshopt.
The local Khronos validator reported zero errors and warnings on both.
The validator does not inspect the compressed extension. Three.js decoded
the two vertex-painted meshes and the illustrated course displayed them.
See the [study inventory](../preproduction/m3/asset-inventory.json).

Independent source review identified a stale return warning after an
asynchronous retry. The warning was corrected and the in-dialog case above
covers that path. Formal O07/O08 decisions, human and physical-device play,
sustained performance and signed baseline verification remain open.
The normal crest card and return were the D15 endpoint. See
[D16](#d16-restoration-and-postgame) for the subsequent ending work.
