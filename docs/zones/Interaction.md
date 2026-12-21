# STARSTEP · Controls and accessibility checks

[Zone index](README.md) · [How to play](README.md#play) · [Evidence guide](README.md#evidence)

[Skykeep](Skykeep.md) · [Meadow Rise](Meadow-Rise.md) · [Ring Isles](Ring-Isles.md) · [Ember Stair](Ember-Stair.md) · [Crown of Skykeep](Crown-of-Skykeep.md)

[Alignment report](Priority-5-Alignment.md) · [Play and compare M3](README.md#play) · [Before and After](Illustrated-comparisons.md) · [Seven changes](Refinements.md) · [Earlier matched views](Comparisons.md) · [41 earlier art comparisons](Switches.md) · [Shared assets](Shared-assets.md) · [Qualification](Qualification.md)

**21 December 2026 · Integrated M3 · `9d41e95`.** The startup worker is part of the source. The isolated build produced 70 files. The 59 focused tests, type check and changed-file lint passed. Startup timing, hardware qualification and acceptance remain open. [Build record](Records/9d41e95-cc9a37cf/Integration.json) · [Opening textures](Shared-assets.md#opening-worker).

**Illustrated comparisons · 084ea9b · 20 December 2026 Chicago · 21 December UTC**

**Implemented.** [Run first](Illustrated-comparisons.md#thumb) now sits above a simulated thumb on Dive. The moving press arc is outside the button face. Hold and slide retain solid and dashed outlines. [Identical impact redraws](Illustrated-comparisons.md#impact) and [the shuttle approach](Illustrated-comparisons.md#approach) have focused evidence. The older measurements inside the button below apply only to the earlier build. Physical reach and cue recognition remain open.

### Earlier production record · dd75404

Integrated M3 · `dd75404e6adb2398380b380a6ca2991f466ea6bb` · output `d5d4474fa3970593c69db1fb26ca33a92da397ece1642f429d6543aa3212c162`. All cases below ran in controlled Chrome sessions with separate test profiles. These supplement the [32 paired campaign runs](Qualification.md). They do not establish physical usability, independent player feedback or owner acceptance.

[Gesture feedback](#gestures) · [Rotation](#rotation) · [Preferences](#motion) · [HUD and fallback](#hud) · [Grayscale](#color) · [Journal and retry](Save-recovery.md#same-pose)

<a name="gestures"></a>
## Action feedback and thumb coverage

**Technically verified · integrated M3 After.** These exercises used simulated touch in Chrome. A tap from rest left Pip idle and placed “Run first” inside the Dive button. The press registered by the first sampled animation callback. Holding the button drew a rim. Sliding to Jump produced a backflip at rest and a long jump while running. Cancel returned the input to idle. The recorded Jump height is the world Y coordinate after six controlled steps. The last action column gives the running Dive state. The rim column measures the width of the outer circle, including the 4 px solid line.

| Camera and initial layout | Dive button | Rim width | Hold Y | Tap Y | Action | Screens |
| --- | --- | --- | --- | --- | --- | --- |
| [Smart Follow · portrait](Evidence/runs.md#r-3b5d3144d8615a) | 67.1 × 67.1 | 83.0781px | 1.382 | 0.8755 | dive | [Tap](Evidence/captures.md#r-e2f8f3b59462a7) · [Held](Evidence/captures.md#r-b52155e1cc7967) · [Covered](Evidence/captures.md#r-19c74e4de98762) · [Slide](Evidence/captures.md#r-f4bb8ee1c99997) · [Jump](Evidence/captures.md#r-3e9542216222ed) · [Long jump](Evidence/captures.md#r-8d074915ba4d88) · [Moving](Evidence/captures.md#r-bd79bbd8355796) |
| [Free · landscape](Evidence/runs.md#r-811dcaf6d78546) | 67.1 × 67.1 | 83.0781px | 1.382 | 0.8755 | dive | [Tap](Evidence/captures.md#r-8657d8dd0a9af1) · [Held](Evidence/captures.md#r-59da36531e1612) · [Covered](Evidence/captures.md#r-e545f638a1fd59) · [Slide](Evidence/captures.md#r-c9fcd7ab5cddd8) · [Jump](Evidence/captures.md#r-b93626f039f71d) · [Long jump](Evidence/captures.md#r-37d9e8ee3a3cb5) · [Moving](Evidence/captures.md#r-d7f2a9769c5ea5) |

**Visually reviewed · both sizes.** “Run first” replaced the icon inside Dive. A solid outer ring remained visible around the artificial 64 CSS pixel thumb covering Dive. After sliding to Jump, the outer rim became dashed around the covered Jump control and the Dive button still showed the crouch. A thumb could hide the center message. Check reach, glare, timing, visibility and latency with real hands on both devices. [`ui.controls`](Shared-assets.md#asset-ui-controls) · [Measurements](Records/dd75404-d5d4474f/Gestures.json)

<a name="rotation"></a>
## Rotation, simultaneous inputs and recentering

Moving forward while looking right and jumping kept the direction of travel within the recorded drift below. Double-tapping recentered the view. Cancel stopped movement. Turning the display while contacts were down left the player idle after settling. A subsequent canceled drag also returned to idle. Angles are in degrees and refer to these actions only.

| Camera and initial layout | View turn | Travel drift | After reset | Views |
| --- | --- | --- | --- | --- |
| [Smart Follow · portrait](Evidence/runs.md#r-63064afd9b76b3) | 28.1 | 0 | 0.65 | [Three contacts](Evidence/captures.md#r-4f573a118494d4) · [Canceled](Evidence/captures.md#r-c572e54cbc3708) · [Turn](Evidence/captures.md#r-971d8c4cc3105f) · [Rotated](Evidence/captures.md#r-9cad031f366f69) · [Back](Evidence/captures.md#r-84777c58de425f) |
| [Free · landscape](Evidence/runs.md#r-df4be2d4146b55) | 32.43 | 0 | 0.02 | [Three contacts](Evidence/captures.md#r-29881053dff6e8) · [Canceled](Evidence/captures.md#r-343ba4ed249063) · [Turn](Evidence/captures.md#r-7e8dd8c40316e7) · [Rotated](Evidence/captures.md#r-599cea137767a1) · [Back](Evidence/captures.md#r-2651b7cb469655) |

Each row records the four center-hit controls in CSS pixels. Insets are simulated top, right, bottom and left padding. At start, after rotation and on return, each target fit its usable rectangle, its center received input, and the document had no horizontal overflow. These checks do not bound the entire HUD or cover all devices.

| Camera | Position | Display | Insets | Move | Pause | Dive | Jump |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Smart Follow | start | 390 × 844 | 47 / 0 / 34 / 0 | 159.9 × 159.9 | 44 × 44 | 67.1 × 67.1 | 84.2 × 84.2 |
| Smart Follow | rotated | 844 × 390 | 0 / 47 / 20 / 47 | 159.9 × 159.9 | 44 × 44 | 67.1 × 67.1 | 84.2 × 84.2 |
| Free | start | 844 × 390 | 0 / 47 / 20 / 47 | 159.9 × 159.9 | 44 × 44 | 67.1 × 67.1 | 84.2 × 84.2 |
| Free | rotated | 390 × 844 | 47 / 0 / 34 / 0 | 159.9 × 159.9 | 44 × 44 | 67.1 × 67.1 | 84.2 × 84.2 |

<a name="motion"></a>
## Motion, keyboard focus and interruption

The game and system motion preferences each disabled Smart Follow and selected Free. Clearing both restored the selected camera. Changing the system preference alone preserved the save string. In-game motion and mute were saved. Camera choice was absent from the saved settings. Tab cycled through every visible comparison menu action. Escape restored focus to the parent. Interrupting play paused it and resuming returned focus to the canvas.

| Camera and layout | Preference samples | Menu actions | Smallest side in CSS px | Views |
| --- | --- | --- | --- | --- |
| [Smart Follow · portrait](Evidence/runs.md#r-8a2fbf9eb9ea26) | 12 | 48 | 48 | [System](Evidence/captures.md#r-1e3101feacb23f) · [Both](Evidence/captures.md#r-8b297244d49651) · [Game](Evidence/captures.md#r-c6ff7e9f103819) · [Neither](Evidence/captures.md#r-0f3bedd673f243) · [Resumed](Evidence/captures.md#r-5e38fc7493f724) |
| [Free · landscape](Evidence/runs.md#r-ac68833d9fe6cd) | 12 | 48 | 48 | [System](Evidence/captures.md#r-26d28ae88f5ddc) · [Both](Evidence/captures.md#r-a15c92e4676e2b) · [Game](Evidence/captures.md#r-3be4dbd88a9005) · [Neither](Evidence/captures.md#r-25d73e3af33f49) · [Resumed](Evidence/captures.md#r-054cf5c7134632) |

A DOM focus trace cannot establish screen reader announcements, switch access or a physical controller’s behavior. Include these in the separate input review. See [journal navigation](Save-recovery.md#same-pose) for the scroll-before-focus behavior on shorter screens.

<a name="hud"></a>
## HUD dimensions and replacement artwork

The [historical M3 measurement](Evidence/sources.md#r-622aa3c654eeb3) found up to 0.203125 CSS px difference in 27 of 37 portrait Smart Follow views, plus two affected overlays. Its identity starts with `56ecb10`. The repeat compares 37 positions in each mode on the current M3 output. The earlier difference did not recur in these samples. This finding is limited to the tested layouts and fonts.

The baseline has the full illustrated treatment. Geometry only uses M3’s built-in inspection option while retaining production Pip. The third route supplies invalid basin data and blocks three course art modules to exercise their substitutes. Both controls are distinct from the playable Priority 5 Before and After switch. Meadow has no separate blocked module. None of these runs use M2.

| Camera and layout | Compared with | State | Lens and view | HUD | Controls | Font stamps | Max CSS px | Different shapes | Notices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Smart Follow · portrait | Geometry only | 37 | 37 | 37 | 37 | 37 | 0 | 0 | 0 |
| Smart Follow · portrait | Refused assets | 37 | 37 | 31 | 37 | 31 | 0 | 6 | 6 |
| Free · landscape | Geometry only | 37 | 37 | 37 | 37 | 37 | 0 | 0 | 0 |
| Free · landscape | Refused assets | 37 | 37 | 31 | 37 | 31 | 0 | 6 | 6 |

The first five measurements count exact matches out of 37. State includes the saved string, simulation state, viewport and elapsed game time. The lens and view are the last recorded matrices. HUD counts labeled rectangles. Controls include visible action and menu buttons. Font stamps include displayed text. The maximum measures numeric rectangle differences for equal table sizes. Different shapes are reported separately. Fallback notices can add text and alter layout.

| Camera | Runs | Controlled errors | Geometry comparison differences |
| --- | --- | --- | --- |
| Smart Follow | [illustrated](Evidence/runs.md#r-7aee0c2590a8f4) · [graybox](Evidence/runs.md#r-eaf16e843dbba3) · [forced](Evidence/runs.md#r-32b2a71460a811) | [Faults](Evidence/sources.md#r-1a7467820b0c2e) | None |
| Free | [illustrated](Evidence/runs.md#r-2728fa849ed95b) · [graybox](Evidence/runs.md#r-1b8002ce095639) · [forced](Evidence/runs.md#r-3526a39589e502) | [Faults](Evidence/sources.md#r-907edc10df75bf) | None |

| Camera | Fallback samples by zone key | Warning shown | HUD differences without a warning |
| --- | --- | --- | --- |
| Smart Follow | keep × 8, clouds × 8, ember × 5, crown × 2 | `scene-1637`, `scene-2094`, `scene-2116`, `scene-2117`, `scene-9570`, `scene-13760` | None |
| Free | keep × 8, clouds × 8, ember × 5, crown × 2 | `scene-1637`, `scene-2094`, `scene-2116`, `scene-2117`, `scene-9570`, `scene-13760` | None |

The basin and the three course loads were interrupted deliberately. A substitute can remain active after a warning has cleared. The extra notice has its own rectangle. The 37 samples exclude the extra camera observation labeled last, which has no matching screen record. The portal and final payload are tested separately.

All six checks used scripted keyboard input on simulated phone layouts, covered all 16 crests and reopened their saved profiles. [Per-position details](Records/dd75404-d5d4474f/Hud.json).

| Camera | Position | Area | Matched route samples |
| --- | --- | --- | --- |
| Smart Follow | scene-25 | keep | [Production](Evidence/captures.md#r-1da7db0a242d73) · [Geometry only](Evidence/captures.md#r-b23ff48bbfff10) · [Refused assets](Evidence/captures.md#r-c3d0c0f2fb8c7c) |
| Smart Follow | scene-131 | keep | [Production](Evidence/captures.md#r-e05ec6daa1661a) · [Geometry only](Evidence/captures.md#r-bfde8eeb86c8c6) · [Refused assets](Evidence/captures.md#r-b90322850ee014) |
| Smart Follow | scene-290 | keep | [Production](Evidence/captures.md#r-dc0cbfdaeaceb8) · [Geometry only](Evidence/captures.md#r-bfc605dc85f71b) · [Refused assets](Evidence/captures.md#r-8a1c53c2a7f527) |
| Smart Follow | scene-461 | meadow | [Production](Evidence/captures.md#r-735bf481a2af62) · [Geometry only](Evidence/captures.md#r-b6edc9be07a946) · [Refused assets](Evidence/captures.md#r-9b404fe71886a2) |
| Smart Follow | scene-2094 | clouds | [Production](Evidence/captures.md#r-b71242df4f7c2d) · [Geometry only](Evidence/captures.md#r-1cefac551de91f) · [Refused assets](Evidence/captures.md#r-f6d9b90167afaf) |
| Smart Follow | scene-2116 | clouds | [Production](Evidence/captures.md#r-d97435b59564fd) · [Geometry only](Evidence/captures.md#r-54af5feb046617) · [Refused assets](Evidence/captures.md#r-ab65b8672f3a36) |
| Smart Follow | scene-7248 | meadow | [Production](Evidence/captures.md#r-2d8dbc02a7be1f) · [Geometry only](Evidence/captures.md#r-272cbf297ecd26) · [Refused assets](Evidence/captures.md#r-e856e40ec8d3a5) |
| Smart Follow | scene-7261 | meadow | [Production](Evidence/captures.md#r-6ad7b18e6ba355) · [Geometry only](Evidence/captures.md#r-4abedfd8456e3b) · [Refused assets](Evidence/captures.md#r-43716b94043528) |
| Smart Follow | scene-9570 | ember | [Production](Evidence/captures.md#r-0beebe9a8f1c0c) · [Geometry only](Evidence/captures.md#r-58b839535d49bc) · [Refused assets](Evidence/captures.md#r-2927f2ad28e349) |
| Smart Follow | scene-13760 | crown | [Production](Evidence/captures.md#r-141e0f2af46911) · [Geometry only](Evidence/captures.md#r-279c0471f33a21) · [Refused assets](Evidence/captures.md#r-e6debebe79414a) |
| Free | scene-25 | keep | [Production](Evidence/captures.md#r-b0ccf092747290) · [Geometry only](Evidence/captures.md#r-223371abf66f02) · [Refused assets](Evidence/captures.md#r-09270efd36106d) |
| Free | scene-131 | keep | [Production](Evidence/captures.md#r-3abb36c27ee8ba) · [Geometry only](Evidence/captures.md#r-8b7eaaf1b8f236) · [Refused assets](Evidence/captures.md#r-35e2578ad7fef5) |
| Free | scene-290 | keep | [Production](Evidence/captures.md#r-83019142b6a49b) · [Geometry only](Evidence/captures.md#r-a0a3aeb7e70ca4) · [Refused assets](Evidence/captures.md#r-0c9d4291fdd524) |
| Free | scene-461 | meadow | [Production](Evidence/captures.md#r-1f0c616b2506d4) · [Geometry only](Evidence/captures.md#r-7800ea9aaedae2) · [Refused assets](Evidence/captures.md#r-2bbbe41155edd1) |
| Free | scene-2094 | clouds | [Production](Evidence/captures.md#r-7412e4260f4202) · [Geometry only](Evidence/captures.md#r-0e8416416838f3) · [Refused assets](Evidence/captures.md#r-ef9c2f3d918236) |
| Free | scene-2116 | clouds | [Production](Evidence/captures.md#r-317492cac9ef9f) · [Geometry only](Evidence/captures.md#r-fd1c2e95d34697) · [Refused assets](Evidence/captures.md#r-ba5215b1949d46) |
| Free | scene-7248 | meadow | [Production](Evidence/captures.md#r-6820fbb591bac5) · [Geometry only](Evidence/captures.md#r-f90276d47fde0d) · [Refused assets](Evidence/captures.md#r-64344ddb42d486) |
| Free | scene-7261 | meadow | [Production](Evidence/captures.md#r-0544ecf6d62e48) · [Geometry only](Evidence/captures.md#r-50493828f008e8) · [Refused assets](Evidence/captures.md#r-1ac0f7f71a0da8) |
| Free | scene-9570 | ember | [Production](Evidence/captures.md#r-3c096af2ad1b57) · [Geometry only](Evidence/captures.md#r-88b58f31386bf1) · [Refused assets](Evidence/captures.md#r-ef9f0dffecc89b) |
| Free | scene-13760 | crown | [Production](Evidence/captures.md#r-7e13e6bb15974f) · [Geometry only](Evidence/captures.md#r-408d5991cbda26) · [Refused assets](Evidence/captures.md#r-8cf2246f632a2e) |

<a name="color"></a>
## Color, grayscale and motion settings

**Technically verified · 81 pairs.** Each view was captured on the held game clock in color and with browser grayscale simulation. Each pair preserves the reported camera, text, HUD rectangles, save, viewport, assets, time and game state. The audit decodes every PNG. The RGB range is the largest difference between channels at any pixel in a grayscale capture. This checks the simulation, while cue recognition and color-independent play still need people.

| Route | CSS viewport | Crests | Pairs | Max RGB range | Settings |
| --- | --- | --- | --- | --- | --- |
| [Game reduction · Free](Evidence/runs.md#r-385b4793dfaf2e) | portrait · 390 × 844 | 16 | 27 | 0 | [Settings](Evidence/captures.md#r-f554b2ae868a9a) · [Options](Evidence/captures.md#r-55357408d8d05a) |
| [System reduction · Free](Evidence/runs.md#r-a1de31672eb4c6) | landscape · 844 × 390 | 16 | 27 | 0 | [Settings](Evidence/captures.md#r-fbc10dd925786d) · [Options](Evidence/captures.md#r-b3662d9d7e093f) |
| [No reduction · Smart Follow](Evidence/runs.md#r-c95677b47864e6) | desktop · 1280 × 800 | 16 | 27 | 0 | [Settings](Evidence/captures.md#r-9741a4b98b2e24) · [Options](Evidence/captures.md#r-5cbe9f59d0200d) |

Performance was active, audio muted and all 15 optional environment switches off. The game and system reduction checks each disabled Smart Follow and selected Free. The Smart Follow run kept both reduction options off. The final views include a confirmed 16, victory, collection and postgame. These are keyboard routes on desktop Chrome with an emulated viewport where shown. No phone timing or physical recognition result is implied.

The [first trial](Evidence/runs.md#r-f228bda7178d7e) advanced two extra title ticks when waiting for setting changes. The harness stopped at input 25. The [corrected short trial](Evidence/runs.md#r-5e6f0a34832daf) waited for the storage lock without advancing the title clock. Its five pairs are outside the total. [All image samples and hashes](Records/dd75404-d5d4474f/Sight.json).

<a name="inspection"></a>
### Visual review of selected grayscale captures

The observations below concern individual frames on desktop and simulated portrait layouts. These runs also differ in camera and motion settings. Each color comparison is within one layout.

| Area | Input | Portrait | Desktop | Observation |
| --- | --- | --- | --- | --- |
| Skykeep | `at-140` | [Gray](Evidence/captures.md#r-bcabd1b2516963) / [Color](Evidence/captures.md#r-ee27a1d406d14b) | [Gray](Evidence/captures.md#r-91345e8e3d8d4f) / [Color](Evidence/captures.md#r-4def02b16952f7) | The inlaid leaf, the west arch and the word Open are visible on the same line of travel. Test discovery from the original starting direction. |
| Meadow | `at-7261` | [Gray](Evidence/captures.md#r-38c311479f196b) / [Color](Evidence/captures.md#r-8849b22ce49327) | [Gray](Evidence/captures.md#r-279e42c0394df7) / [Color](Evidence/captures.md#r-5c97ccb448a2b3) | The marker is already on the deck while Pip is airborne. The free portrait camera faces lengthwise and the deck fills the image. Smart Follow on desktop shows the open gap side-on. Separate camera and screen shape before drawing a conclusion about either. |
| Ring | `at-2117` | [Gray](Evidence/captures.md#r-b1a6aec73d5390) / [Color](Evidence/captures.md#r-0eae14fe3d6957) | [Gray](Evidence/captures.md#r-95c5fc125902a7) / [Color](Evidence/captures.md#r-7a2ca3a862663d) | The contact circle, top chevrons and far coin read as different shapes. The shuttle instruction crosses the side arrows in portrait and sits below the island on desktop. Check whether a rider understands the next jump. |
| Ember | `at-9570` | [Gray](Evidence/captures.md#r-ccf111503d3d94) / [Color](Evidence/captures.md#r-7a58657ef031dd) | [Gray](Evidence/captures.md#r-645e4d1e99aeb2) / [Color](Evidence/captures.md#r-e63819115cdbf0) | In the desktop view the chevrons on the near left wall stand out. Portrait shows the path and the next lip, with most of the near wall outside the frame. The prompt refers to Space because these particular routes use keyboard input. |
| Ember | `at-9783` | [Gray](Evidence/captures.md#r-1a063401ae70a4) / [Color](Evidence/captures.md#r-44fda3f760a0c9) | [Gray](Evidence/captures.md#r-8f3d5d11a69783) / [Color](Evidence/captures.md#r-049be3921e9c02) | A pale horizontal slab meets a dark face. The lava channels are visible to the sides on desktop. The slab fills the portrait width and hides the side channels. This frame cannot establish the hazard threshold. |
| Crown | `at-14150` | [Gray](Evidence/captures.md#r-6de6f815000320) / [Color](Evidence/captures.md#r-3d27b3fabd3039) | [Gray](Evidence/captures.md#r-0e225bd4382b5b) / [Color](Evidence/captures.md#r-3322dbdf92a0aa) | In portrait the arrows on the moving deck pass underneath Pip. The three stacked chevrons remain visible above the next lip. Verify the reversal by tracking the platform through the turn. |
| Crown | `at-14775` | [Gray](Evidence/captures.md#r-ad8b08a16ad805) / [Color](Evidence/captures.md#r-66600f25e0e129) | [Gray](Evidence/captures.md#r-8f827eb02512db) / [Color](Evidence/captures.md#r-f2f6f80d8b7e04) | The pickup, large compass and left wing share the middle of the narrow view. The lower instruction names the compass. The ring and right wing extend out of the portrait crop. |

### Every held view

| Input or panel | View | Area | Portrait · game | Landscape · system | Desktop · Smart Follow |
| --- | --- | --- | --- | --- | --- |
| `title` | Title | Skykeep | [Color](Evidence/captures.md#r-c3b5d1ea5016da) / [Gray](Evidence/captures.md#r-31324c9d222c7c) | [Color](Evidence/captures.md#r-002262857929ed) / [Gray](Evidence/captures.md#r-fe5276b4583176) | [Color](Evidence/captures.md#r-9388c697229856) / [Gray](Evidence/captures.md#r-aee693fa62a773) |
| `at-25` | Arrival | Skykeep | [Color](Evidence/captures.md#r-6b59e87cb6a5b2) / [Gray](Evidence/captures.md#r-badeffce33791b) | [Color](Evidence/captures.md#r-38b26d0750c859) / [Gray](Evidence/captures.md#r-e769f55d58c077) | [Color](Evidence/captures.md#r-bbbac7b399b676) / [Gray](Evidence/captures.md#r-4463d7e15e6a43) |
| `at-104` | Fountain side | Skykeep | [Color](Evidence/captures.md#r-1fd956052e9e26) / [Gray](Evidence/captures.md#r-0cd11d3e8a820d) | [Color](Evidence/captures.md#r-943a5d01520338) / [Gray](Evidence/captures.md#r-f25b0d46fed6d1) | [Color](Evidence/captures.md#r-3ce9d05df03e4f) / [Gray](Evidence/captures.md#r-ad35c2f63dcadc) |
| `at-140` | West path | Skykeep | [Color](Evidence/captures.md#r-ee27a1d406d14b) / [Gray](Evidence/captures.md#r-bcabd1b2516963) | [Color](Evidence/captures.md#r-00e1b588e330c0) / [Gray](Evidence/captures.md#r-bfd11abd2aafe2) | [Color](Evidence/captures.md#r-4def02b16952f7) / [Gray](Evidence/captures.md#r-91345e8e3d8d4f) |
| `at-317` | Meadow entry | Meadow Rise | [Color](Evidence/captures.md#r-f55e64ebc34f5c) / [Gray](Evidence/captures.md#r-ab365078192680) | [Color](Evidence/captures.md#r-d26e1f5b53ac71) / [Gray](Evidence/captures.md#r-32fbbffd1e8944) | [Color](Evidence/captures.md#r-55fe818c624fb8) / [Gray](Evidence/captures.md#r-6bad2e1e7b5673) |
| `at-461` | First climb | Meadow Rise | [Color](Evidence/captures.md#r-674ea51e3cacd9) / [Gray](Evidence/captures.md#r-b02d1719936cfa) | [Color](Evidence/captures.md#r-7cfcbe677a1c7f) / [Gray](Evidence/captures.md#r-40ae2b244ff759) | [Color](Evidence/captures.md#r-15c9ed693c03ad) / [Gray](Evidence/captures.md#r-9ec07cb2699883) |
| `at-614` | Summit approach | Meadow Rise | [Color](Evidence/captures.md#r-39acc037a41f29) / [Gray](Evidence/captures.md#r-132ab2d5138237) | [Color](Evidence/captures.md#r-1d8a083ee21ef9) / [Gray](Evidence/captures.md#r-e57144786257d6) | [Color](Evidence/captures.md#r-354935690a00d4) / [Gray](Evidence/captures.md#r-42694dd42b55d3) |
| `award-1` | Award 1 | Meadow Rise | [Color](Evidence/captures.md#r-b6cc78548944f3) / [Gray](Evidence/captures.md#r-d865418e916f02) | [Color](Evidence/captures.md#r-ff03921bac5cb5) / [Gray](Evidence/captures.md#r-d488a54adc43b0) | [Color](Evidence/captures.md#r-b88392741f09ac) / [Gray](Evidence/captures.md#r-6e7174aa859a81) |
| `at-1637` | Ring entry | Ring Isles | [Color](Evidence/captures.md#r-495fbcc1d36829) / [Gray](Evidence/captures.md#r-e9676b858c37bb) | [Color](Evidence/captures.md#r-491d8bb49b8f91) / [Gray](Evidence/captures.md#r-fa13f30fdf4ba6) | [Color](Evidence/captures.md#r-dcf3361ae0ac79) / [Gray](Evidence/captures.md#r-824753a870de02) |
| `at-2110` | Shuttle approach | Ring Isles | [Color](Evidence/captures.md#r-e026725af3fa77) / [Gray](Evidence/captures.md#r-fd90374523816f) | [Color](Evidence/captures.md#r-448b4fbc942586) / [Gray](Evidence/captures.md#r-d6a2cbe818092a) | [Color](Evidence/captures.md#r-b9e6feea2adb8c) / [Gray](Evidence/captures.md#r-5b718065ba1e2f) |
| `at-2117` | Shuttle landing | Ring Isles | [Color](Evidence/captures.md#r-0eae14fe3d6957) / [Gray](Evidence/captures.md#r-b1a6aec73d5390) | [Color](Evidence/captures.md#r-89fe3aba17e5ca) / [Gray](Evidence/captures.md#r-3dce41e122dd37) | [Color](Evidence/captures.md#r-7a2ca3a862663d) / [Gray](Evidence/captures.md#r-95c5fc125902a7) |
| `award-4` | Award 4 | Ring Isles | [Color](Evidence/captures.md#r-a702bac169f729) / [Gray](Evidence/captures.md#r-8c47fd95bb2e5b) | [Color](Evidence/captures.md#r-7725e48ca086d5) / [Gray](Evidence/captures.md#r-4d7b831b346743) | [Color](Evidence/captures.md#r-77e98153ca312e) / [Gray](Evidence/captures.md#r-a3ca5237fcc334) |
| `at-3315` | Nimbus approach | Ring Isles | [Color](Evidence/captures.md#r-31c4a0e1747cdf) / [Gray](Evidence/captures.md#r-6bb8972901b6db) | [Color](Evidence/captures.md#r-51173f47c8f1b9) / [Gray](Evidence/captures.md#r-bce0d607dd8d51) | [Color](Evidence/captures.md#r-45b461f05cf6c4) / [Gray](Evidence/captures.md#r-14a28d4a5a4b6a) |
| `at-4245` | Across the Wind branch | Ring Isles | [Color](Evidence/captures.md#r-c5567f8ba1df8e) / [Gray](Evidence/captures.md#r-fc4634f97d5fb6) | [Color](Evidence/captures.md#r-5b57066ff06d53) / [Gray](Evidence/captures.md#r-2e2bfb94263646) | [Color](Evidence/captures.md#r-f6f9abac88b157) / [Gray](Evidence/captures.md#r-724830e94f51f3) |
| `at-7228` | Timber | Meadow Rise | [Color](Evidence/captures.md#r-9363f9a2d6c29b) / [Gray](Evidence/captures.md#r-08a106408b15a5) | [Color](Evidence/captures.md#r-18cd2ac863115a) / [Gray](Evidence/captures.md#r-df9f887e679e57) | [Color](Evidence/captures.md#r-1b54323de68d91) / [Gray](Evidence/captures.md#r-262de831bab3c6) |
| `at-7261` | Timber approach | Meadow Rise | [Color](Evidence/captures.md#r-8849b22ce49327) / [Gray](Evidence/captures.md#r-38c311479f196b) | [Color](Evidence/captures.md#r-c8b1afd2115877) / [Gray](Evidence/captures.md#r-adb6a56b7277ac) | [Color](Evidence/captures.md#r-5c97ccb448a2b3) / [Gray](Evidence/captures.md#r-279e42c0394df7) |
| `at-9570` | Forge path | Ember Stair | [Color](Evidence/captures.md#r-7a58657ef031dd) / [Gray](Evidence/captures.md#r-ccf111503d3d94) | [Color](Evidence/captures.md#r-20c8c3ba6b6454) / [Gray](Evidence/captures.md#r-b006a62fc56dc0) | [Color](Evidence/captures.md#r-e63819115cdbf0) / [Gray](Evidence/captures.md#r-645e4d1e99aeb2) |
| `at-9783` | Approach to the pale lip | Ember Stair | [Color](Evidence/captures.md#r-44fda3f760a0c9) / [Gray](Evidence/captures.md#r-1a063401ae70a4) | [Color](Evidence/captures.md#r-6b227db87cd5ef) / [Gray](Evidence/captures.md#r-d6c560cf218c57) | [Color](Evidence/captures.md#r-049be3921e9c02) / [Gray](Evidence/captures.md#r-8f3d5d11a69783) |
| `at-10201` | Vault | Ember Stair | [Color](Evidence/captures.md#r-d5a23575d993e2) / [Gray](Evidence/captures.md#r-3ff890ee7fad0c) | [Color](Evidence/captures.md#r-708ddebebdbbee) / [Gray](Evidence/captures.md#r-4795be71b3ba94) | [Color](Evidence/captures.md#r-6fd0c89d892253) / [Gray](Evidence/captures.md#r-e4c00cefd9642d) |
| `award-12` | Award 12 | Ember Stair | [Color](Evidence/captures.md#r-38d19f0ec3c1dc) / [Gray](Evidence/captures.md#r-b8a5faa74b0e44) | [Color](Evidence/captures.md#r-1f56c8a61b9eb4) / [Gray](Evidence/captures.md#r-f435801091f79e) | [Color](Evidence/captures.md#r-11fc2e5abcc785) / [Gray](Evidence/captures.md#r-083f32ffaeb2da) |
| `at-13760` | Crown | Crown of Skykeep | [Color](Evidence/captures.md#r-97312a0828075b) / [Gray](Evidence/captures.md#r-967095497e4e23) | [Color](Evidence/captures.md#r-b2432edfee5418) / [Gray](Evidence/captures.md#r-89046f1329bdce) | [Color](Evidence/captures.md#r-c67f88788a840b) / [Gray](Evidence/captures.md#r-a7e4cfd317e3cb) |
| `at-14150` | Ascent | Crown of Skykeep | [Color](Evidence/captures.md#r-3d27b3fabd3039) / [Gray](Evidence/captures.md#r-6de6f815000320) | [Color](Evidence/captures.md#r-80469795a70948) / [Gray](Evidence/captures.md#r-652c88c7f81507) | [Color](Evidence/captures.md#r-3322dbdf92a0aa) / [Gray](Evidence/captures.md#r-0e225bd4382b5b) |
| `at-14775` | Compass | Crown of Skykeep | [Color](Evidence/captures.md#r-66600f25e0e129) / [Gray](Evidence/captures.md#r-ad8b08a16ad805) | [Color](Evidence/captures.md#r-825d3fabe8243b) / [Gray](Evidence/captures.md#r-eb6735e046aa12) | [Color](Evidence/captures.md#r-f2f6f80d8b7e04) / [Gray](Evidence/captures.md#r-8f827eb02512db) |
| `award-16` | Award 16 | Crown of Skykeep | [Color](Evidence/captures.md#r-5c9e42ea5da20c) / [Gray](Evidence/captures.md#r-695d9202e317ca) | [Color](Evidence/captures.md#r-7937a55ecf9a2a) / [Gray](Evidence/captures.md#r-f0839ca6f3225f) | [Color](Evidence/captures.md#r-23f3d452081640) / [Gray](Evidence/captures.md#r-9989d834b8719b) |
| `victory` | Victory | Skykeep | [Color](Evidence/captures.md#r-991a7970f7380a) / [Gray](Evidence/captures.md#r-624954ab06e465) | [Color](Evidence/captures.md#r-59ee245eae23eb) / [Gray](Evidence/captures.md#r-8c05f78f8ad186) | [Color](Evidence/captures.md#r-4d3de58a8cc288) / [Gray](Evidence/captures.md#r-949b21133e410d) |
| `collection` | Collection | Skykeep | [Color](Evidence/captures.md#r-04fa900d862dc8) / [Gray](Evidence/captures.md#r-057d5e2a548890) | [Color](Evidence/captures.md#r-f32f221de21992) / [Gray](Evidence/captures.md#r-556a54f65277d1) | [Color](Evidence/captures.md#r-12281d40fbc0dd) / [Gray](Evidence/captures.md#r-e23587bcd6adf9) |
| `home` | Postgame | Skykeep | [Color](Evidence/captures.md#r-19e5145adb786f) / [Gray](Evidence/captures.md#r-ece7489c3f0843) | [Color](Evidence/captures.md#r-2ff687acc99ba9) / [Gray](Evidence/captures.md#r-ef9c3af9ca4733) | [Color](Evidence/captures.md#r-c0a061f56f835a) / [Gray](Evidence/captures.md#r-0245d0b7bf4991) |
