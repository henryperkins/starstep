# M3 · Environmental motion

December 22, 2026 · branch `environmental-motion` from `c27e2f9e8c0a801104bf1007b8eb7d1e5bae50fb` · [Approved design](../superpowers/specs/2026-12-21-environmental-motion-design.md) · [Production note](../zones/Full-course-production.md#current-local-development-checkpoint)

One gust now crosses Skykeep. The lawn leans as it arrives, the gate and star banners fill from the hem, the tower flag lifts and ripples downwind, and all of it settles as the gust passes. Clouds ahead of Pip travel the same way as the leaves. The title meadow moves with the same wave. With the wind off or reduced motion on, plants, cloth and clouds hold the pose they were in and continue from it later. Performance starts with the wind off, so its sky and tower flag now stand still until a player turns the wind on.

The change belongs to the integrated 16-crest entry, under a new comparison choice, "One breeze". Before shows the version at `c27e2f9`. The ordinary build never selects it and draws as it did.

Qualification remains paused. This record is not an approval.

## What was wrong

| Finding at `c27e2f9` | Now |
| --- | --- |
| No lawn grass or leafy plant moved between the spring and the Skykeep gates | The lawn leans with the gust on all three graphics levels |
| The star banners earned at 6, 11 and 16 crests never moved, and the tower flag turned like a signboard | The banners bend from a fixed rail. The flag ripples and sags on its pole |
| Clouds ahead of Pip drifted against the wind in all five courses | They drift with it, at the same speed |
| Wind off left the tower flag moving and returned the sky to its starting position, 41 degrees after three minutes. Reduced motion did the same to the sky | Both hold their place |
| With distant scenery off, as on Performance, the simple sky drifted against the wind, kept moving with the wind off, and jumped when reduced motion changed | Its clouds travel with the wind and hold with it |
| Cloud shadows returned to their starting position in the same way | They hold with the clouds |
| Reduced motion removed the loose grass in Skykeep and Meadow | The grass stays, in the pose it held |
| Ivy moved on High only | It moves on every level while the wind is on |
| The title's grass and flowers were still | They lean with the gust |
| One gate banner at the Crown cut 1.1 cm into its pier | All eight gate banners hang clear of the stone |

## Measurements

Two development servers ran the integrated entry, one at `c27e2f9` and one on this branch. Playwright drove Chromium with SwiftShader software rendering, held the frame loop and stepped the real renderer to exact moments. Scripts and full results are in [the evidence folder](evidence/m3-environmental-motion/).

### What moves

[`motion.mjs`](evidence/m3-environmental-motion/motion.mjs) drew each wind-driven object alone in a 480 × 300 view and counted the pixels that changed by 12 levels or more within 0.4 s. The table shows the largest of four steps, before and after. Performance starts with the wind off, so the script switched it on.

| Object | High | Balanced | Performance |
| --- | --- | --- | --- |
| Skykeep lawn | 0 → 81 | 0 → 82 | 0 → 68 |
| Star banners | 0 → 1,173 | 0 → 1,173 | 0 → 747 |
| Tower flag | 18,085 → 3,910 | 18,085 → 3,910 | 18,085 → 3,910 |
| Gate banners | 84 → 66 | 84 → 66 | 88 → 71 |
| Free-standing ivy | 33 → 33 | 0 → 33 | 0 → 29 |
| Wall ivy | 64 → 64 | 0 → 64 | 0 → 45 |
| Title grass and flowers | 0 → 3,118 | 0 → 3,118 | 0 → 2,482 |

The tower flag changes fewer pixels because it ripples downwind and no longer swings from side to side. The gate banners now rise and fall with the gust, so some moments are quieter than their old constant beat. On Performance the plants and star banners move at two thirds of their strength. The gate banners and the tower flag keep their full movement there, as the gate banners already did.

The samples that were still pending are the far clouds and the foliage away from the frame border. The far clouds change 69 to 110 pixels in 0.4 s on High and Balanced in all five courses, and Performance leaves them out by default. The soft clouds of its simple sky move too slowly for this sample, so they are measured over ten seconds below. The trees, fruit, wildflowers, hedge, turf edges, loose grass and gate ferns moved before this change. They still move on every level where they are drawn, and their counts are the same.

### What holds

The same script played two minutes of wind through the renderer's own frame path, then switched the wind off, waited ten seconds, switched it back on, and repeated this with reduced motion. It counted every pixel that differed at all between steps, from the play camera and from a high view, with every wind-driven object and the sky in the picture.

| Step | `c27e2f9` | This branch |
| --- | --- | --- |
| Wind switched off | up to 74,578 | 0 |
| Ten seconds with the wind off | up to 31,697 | 0 |
| Wind switched back on | up to 60,364 | 0 |
| Reduced motion switched on | up to 71,780 | 0 |
| Ten seconds with reduced motion | 0 | 0 |
| Reduced motion switched off | up to 79,903 | 0 |

The zeros cover five courses, three graphics levels and two views, 30 runs of the sequence. In four of them, all in Ember Stair, nothing wind-driven is in view even with the wind on, so those four show nothing either way. The view has 144,000 pixels. [`title.mjs`](evidence/m3-environmental-motion/title.mjs) repeated the sequence on the title with the same result.

### What still moves

The first version of these captures drew only a list of wind-driven objects. The review found that the list left out the simple sky, which was still on its old clock. [`still.mjs`](evidence/m3-environmental-motion/still.mjs) now looks at every object in view, 30 to 109 in each course, and draws each one alone before and after ten seconds of play.

- **Wind off.** Only Pip, coins and crests, the crest light, the beacon's glow, birds and bees, lava and its heat shimmer changed.
- **Reduced motion.** Nothing changed.
- **Wind on.** The plants, cloth and clouds changed. So did the ground under the cloud shadows, which stopped with the wind off, so the shadows do hold with the clouds.

| Performance's simple sky over ten seconds | Wind on | Wind off | Reduced motion |
| --- | --- | --- | --- |
| Skykeep | 31,028 | 0 | 0 |
| Meadow Rise | 31,111 | 0 | 0 |
| Ring Isles | 31,374 | 0 | 0 |

Ember Stair and the Crown draw no clouds in that sky.

### Clear of the stone

[`clearance.mjs`](evidence/m3-environmental-motion/clearance.mjs) ran the game's own banner code through ten minutes of wind against the finished gates. This is the closest either banner came to the stone around it.

| Gate | `c27e2f9` | This branch |
| --- | --- | --- |
| Meadow Rise | 0.7 cm | 4.6 cm |
| Ring Isles | 1.4 cm | 5.0 cm |
| Ember Stair | 4.6 cm | 6.6 cm |
| Crown | 1.1 cm inside | 1.4 cm |

A gust adds only outward swing, and cloth that leans with it lifts off the wall. The star banners never swing closer to the wall than they hang. Unit tests hold both.

### Before is today's version

[`same.mjs`](evidence/m3-environmental-motion/same.mjs) drew 60 finished frames at each graphics level: five courses, three views, and four states with wind, no wind, reduced motion and a later moment. With Before selected, all 180 match `c27e2f9` in every pixel. A second capture of `c27e2f9` also matches the first in every pixel, so the comparison adds no noise of its own. The nine title frames match too.

The ordinary game was compared the same way in Skykeep and Meadow. All 72 frames at the three graphics levels match in every pixel.

### Ceremonies and return visits

[`ceremony.mjs`](evidence/m3-environmental-motion/ceremony.mjs) checked what a held scene could break.

- **The finale's light.** Saved while the wind is off, the Sunwing light is complete on the first frame. With the wind on it sweeps as before and is complete 1.5 s later.
- **A new banner.** Earned with the wind off, it unrolls to full length within a second. Under reduced motion it hangs at full length at once.
- **Leaving and returning.** Four round trips between Skykeep and Meadow keep the same number of geometries, textures and shader programs, and the flag has the same shape each time.

### Finished builds

| Build | Desktop 1280 × 800 and phone 390 × 844 | Record |
| --- | --- | --- |
| Integrated | Title and play render, no overflow, no console errors. The project's smoke check passes and does not differ from the development run | [play](evidence/m3-environmental-motion/play-integrated.json) · [smoke](evidence/m3-environmental-motion/smoke-integrated.json) · [development smoke](evidence/m3-environmental-motion/smoke-dev.json) |
| Ordinary | Title and play render, no overflow, no console errors. The smoke check passes | [play](evidence/m3-environmental-motion/play-ordinary.json) · [smoke](evidence/m3-environmental-motion/smoke-ordinary.json) |

[`switches.mjs`](evidence/m3-environmental-motion/switches.mjs) used the menu's own buttons in the integrated build and compared the sky and the ivy on the far wall over two seconds. It ran once with the painted sky and once with the simple one. With the wind on, at least 4,518 and 1,251 of 22,400 pixels differed. With it off, and again with reduced motion on, none did.

### Cost

| Skykeep with all 16 crests | High | Balanced | Performance |
| --- | --- | --- | --- |
| Draw calls | 123 → 123 | 120 → 120 | 116 → 116 |
| Triangles | 150,506 → 150,866 | 146,421 → 146,733 | 137,201 → 137,561 |
| Shader programs | 54 → 56 | 52 → 55 | 49 → 52 |

The other courses keep their draw calls and shader programs, and the title gains one program. Submitted cloud triangles differ by up to 96 because a different part of the sky is in view. The tower flag also updates 65 points on the processor each frame while the wind is on. Frame time was not measured.

## Checks

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed with no warnings |
| `npm run test:game` | Passed. 804 of 804, which is 779 from before and 25 new |
| `npm run test:lib` | Passed. 59 of 59 |
| `npm run test:scripts` | 632 of 652 passed. The same 20 tests fail on an untouched checkout of `c27e2f9` on this machine |
| `npm run build`, integrated and ordinary | Passed |

## After merging main

Main gained the crest celebration and the production scope while this branch was in review. It was merged here at `9f5eab7`, from `924e900`. Both branches had changed the lines that animate Pip. The merge keeps this branch's held gust and main's reward timing and crest catch. Everything above was measured before the merge. These checks ran on the merged version.

| Check | Result |
| --- | --- |
| Typecheck, lint | Passed with no warnings |
| `npm run test:game` | Passed. 816 of 816, which is main's 791 and this branch's 25 |
| `npm run test:lib`, `npm run test:scripts` | 59 of 59, and 632 of 652 with the same 20 failures |
| Before against main, 180 frames | Every pixel matches, after one stray run described below |
| Ordinary game against main, 72 frames | Every pixel matches |
| Integrated and ordinary builds | Both pass the smoke check and play at both sizes with no console errors |

In the first Performance run, 12 Meadow frames from one browser session differed from main by 1 to 8 pixels. Two more runs of the same comparison matched in every pixel, and so did 16 further Meadow sessions, eight on each side. The cause was not found. The machine was heavily loaded at the time.

[`crest-breeze.mjs`](evidence/m3-environmental-motion/crest-breeze.mjs) earns a crest in the middle of a gust. While the card is open, the crest keeps its distance from Pip's paw and no wind-driven pixel changes. After Continue, the wind goes on from where it stopped, or stays held if it is off ([results](evidence/m3-environmental-motion/crest-breeze.json)).

Five sections of the crest record's own [`review.mjs`](evidence/m3-crest-celebration/review.mjs) ran as well: `still`, `switch`, `preference`, `facing` and `photos`. All 59 rows match the [recorded run](evidence/m3-crest-celebration/merge-fixed.json) except one position in the air, 0.006 units higher. Its two recorded runs already differ there by 0.003. The sections that measure the card's layout were not repeated, because this branch changes no styles.

## Pictures

Six moments across one gust: [lawn and gate](evidence/m3-environmental-motion/lawn-and-gate-after.jpg), [star banner](evidence/m3-environmental-motion/star-banner-after.jpg) ([before](evidence/m3-environmental-motion/star-banner-before.jpg)), [gate banners](evidence/m3-environmental-motion/gate-banner-after.jpg), [Crown gate from the side](evidence/m3-environmental-motion/crown-gate-side-after.jpg), [tower flag](evidence/m3-environmental-motion/tower-flag-after.jpg) ([before](evidence/m3-environmental-motion/tower-flag-before.jpg)) and [title](evidence/m3-environmental-motion/title-after.jpg). Clouds at 0, 60 and 120 seconds [before](evidence/m3-environmental-motion/clouds-before.jpg) and [after](evidence/m3-environmental-motion/clouds-after.jpg), and the simple sky at the same moments [before](evidence/m3-environmental-motion/simple-sky-before.jpg) and [after](evidence/m3-environmental-motion/simple-sky-after.jpg). The [Ring's mist](evidence/m3-environmental-motion/ring-vapor-after.jpg) at 0, 4 and 8 seconds.

## Small things left as they are

- In a Crown course entered with the wind already off, the red pennants take their waving shape in a single frame when the wind is first turned on.
- An Ember Stair entered with the wind already off shows a faint, still plume above its chimneys on High and Balanced. At `c27e2f9` it shows none.
- Flipping to Before on an ending view leaves the tower flag in its new shape until play resumes.
- Two details have no test of their own: that the plants' gust matches the one the flags use, and that the star banners' hems follow it late.

## Not covered

- Every run used software rendering. The look at normal speed on a phone and on a PC with a graphics card is still to come, and it belongs to the owner.
- Frame time on a real device was not measured.
- Drifting leaves and wildlife leave the scene when switched off, as before. The slow back-and-forth of the Ring, Crown and title clouds is unchanged.
- The dated browser check record and rows A11 and A21 of `docs/zones/Shared-assets.md` were not edited. They describe the recorded comparison output.
