# M3 · Living scenery

December 22, 2026 · branch `living-scenery` from `f4666da` · [Design](../superpowers/specs/2026-12-22-living-scenery-design.md) · [Production note](../zones/Full-course-production.md#current-local-development-checkpoint)

The breeze from the [environmental motion work](m3-environmental-motion.md) now reaches the rest of the campaign. Ember's furnaces flicker and smoke. Embers, ice flecks and petals ride the gusts. The cloud seas of Ring Isles and the Crown roll. The Crown's pennants fly on the same gust as Skykeep's flags, and cloud shade crosses the stone. Ring's far instruments turn, Skykeep's ivy leans far enough to notice, and home carries on behind the ending cards.

All eight changes belong to the integrated 16-crest entry, under one comparison choice, "Living scenery". Before shows the version at `f4666da`. The ordinary build never selects it and draws as it did. Meadow Rise does not change.

Qualification remains paused. This record is not an approval.

## What changed

| At `f4666da` | Now |
| --- | --- |
| Ember's furnace mouths and floor grates never flickered, and chimney smoke was too low to see | Flames pulse inside their openings. Smoke climbs from the far chimneys and trails downwind |
| Leaves drifted in Skykeep and Meadow only | Embers rise over open lava, ice flecks cross Ring and petals cross the Crown |
| Ring's cloud banks never moved, the Crown's barely did, and Ring's mist slid back and forth | Both seas and the high clouds above them swell and lean. The mist streams one way |
| The Crown's pennants kept a beat of their own, and snapped into motion when the wind was first turned on there | They trail downwind on the shared gust and ease in from rest |
| Cloud shade crossed grass but never stone | It crosses the fixed stone floors of Ring and the Crown, about half as strong as on grass |
| Ring's ringed globes stood still | Their rings turn slowly |
| Skykeep's ivy leaned 4.6 cm at most, and the far village's flags were still | The ivy leans up to 13.4 cm in the widest gust, and the flags stir |
| The scenery stopped for every ending card | It carries on. A photo and a pause still hold it |

## Measurements

Two development servers ran the integrated entry, one at `f4666da` and one on this branch. Playwright drove Chromium with SwiftShader software rendering, held the frame loop and stepped the real renderer to exact moments. Scripts and full results are in [the evidence folder](evidence/m3-living-scenery/). `stage.mjs`, `same.mjs`, `still.mjs` and `motion.mjs` are the ones from the [breeze's folder](evidence/m3-environmental-motion/).

The final code is `a28487c`. Three checks ran one commit earlier, at `f9d34f3`: the ending, Meadow Rise with After selected, and the survey outside Ember Stair. The commit between them only took the shade off Ring's shuttle and brass lip, and redrew Ember's smoke. Everything else ran on the final code.

### The same play views again

[`survey.mjs`](evidence/m3-living-scenery/survey.mjs) replayed the recorded 16-crest route through the game's own cameras and stopped at the same 339 moments as the review that led to this work: Smart Follow, Free and a phone-shaped screen, all on Balanced. At each one it held the game and the camera, let the scenery run for two seconds and counted the pixels that changed by 12 levels or more. Pip, coins and crests are left out. The table counts the views where under 1% of the picture changed.

| Course | Views | Under 1% before | Under 1% now | Middle view |
| --- | ---: | ---: | ---: | --- |
| Ring Isles | 91 | 82 | 17 | 0.37% → 1.64% |
| Crown of Skykeep | 37 | 31 | 12 | 0.67% → 1.84% |
| Ember Stair | 73 | 33 | 16 | 1.55% → 2.98% |
| Meadow Rise | 55 | 6 | 6 | 2.14% → 2.14% |
| Skykeep | 83 | 4 | 4 | 3.09% → 3.39% |

No view outside Meadow Rise moves less than it did. Four Meadow views read up to 0.04 points lower. Meadow's scenery is unchanged (see below), so this is noise, most likely Pip's own dust and sparkles, which the count includes.

On the phone-shaped screen, 14 of Ring's 25 views stay under 1% (they were 20), 7 of Ember's 21 (they were 10) and all 10 of the Crown's. Those ten show mostly stone, wood and glass with a strip of sky. Cloud shade does cross the stone there, but it changes the picture by fewer than 12 levels in two seconds.

### What moves

[`motion.mjs`](evidence/m3-environmental-motion/motion.mjs) drew each object alone in a 480 × 300 view and counted the pixels that changed by 12 levels or more within 0.4 s. The table shows the largest of four steps, before and after. Performance starts with the wind off, so the script switched it on.

| Object | High | Balanced | Performance |
| --- | --- | --- | --- |
| Skykeep's courtyard ivy | 33 → 67 | 33 → 67 | 29 → 52 |
| Skykeep's wall ivy | 64 → 138 | 64 → 138 | 45 → 99 |
| Far village flags | 0 → 13 | 0 → 17 | not drawn |
| Ring's cloud sea | 0 → 109 | 0 → 111 | not drawn |
| Ring's far instruments | 0 → 152 | 0 → 85 | not drawn |
| Ring's high clouds | 110 → 131 | 74 → 91 | not drawn |
| Ring's mist | 965 → 1769 | 965 → 1769 | 868 → 1696 |
| Ember's chimney smoke | 144 → 50 | 144 → 50 | not drawn |
| The Crown's cloud banks | 161 → 709 | 161 → 709 | 0 → 0 |
| The Crown's cloud sea | 0 → 93 | 0 → 105 | not drawn |
| The Crown's high clouds | 109 → 111 | 88 → 107 | not drawn |
| The Crown's pennants | 50 → 60 | 50 → 60 | 66 → 72 |
| Flecks: Ring, Ember, Crown | none → 43, 11, 89 | none → 34, 4, 89 | none → 16, 0, 20 |

The smoke reads lower by this measure because it is now one even plume, where the old puffs passed as separate discs. Over two seconds the plume changes far more than before: from the terrace, 4,360 pixels of its 9,559 change by 6 levels or more, against 119 of 233 at `f4666da`. On Performance the Crown's banks also need Distant scenery turned on, which this script does not do.

The furnace flames and the cloud shade are too slow or too small for a 0.4 s sample. [`still.mjs`](evidence/m3-environmental-motion/still.mjs) drew them ten seconds apart instead. On Balanced the flames change 853 pixels, and the shade 8,877 on Ring's stone and 1,866 on the Crown's paving. Performance starts with cloud shadows off, so it draws no shade.

### What holds

The same script switched the wind off, waited ten seconds, switched it back on, and repeated this with reduced motion.

- **While held, nothing changes.** Ten seconds with the wind off, and ten with reduced motion, change no pixel of any wind-driven object. That covers five courses, three graphics levels and two views.
- **At the switch, only the flecks change.** They leave the scene when the wind goes off, as Skykeep's leaves do. The 6 to 59 pixels that change in Ring, Ember and the Crown at each switch are the flecks. Skykeep and Meadow change none.

[`still.mjs`](evidence/m3-environmental-motion/still.mjs) looked at every object in view, 31 to 109 in each course, on all three levels. With the wind off, only Pip, coins and crests, the crest light, the beacon's glow, birds and bees, lava and its heat shimmer changed, as before. With reduced motion, nothing did.

### Before is today's version

[`same.mjs`](evidence/m3-environmental-motion/same.mjs) drew 60 finished frames at each graphics level: five courses, three views, and four states with wind, no wind, reduced motion and a later moment. With Before selected, all 180 match `f4666da` in every pixel. A second capture of `f4666da` matches the first as well. With After selected on Balanced, Meadow Rise still matches in all 12 of its frames.

The ordinary game was compared the same way in Skykeep and Meadow. All 72 frames at the three graphics levels match in every pixel.

### The ending

[`ending.mjs`](evidence/m3-living-scenery/ending.mjs) stepped the game's own ending for seven seconds, five ways, on each graphics level.

| Between 5 s and 7 s, of 144,000 pixels | High | Balanced | Performance, wind turned on |
| --- | --- | --- | --- |
| `f4666da` and Before | 0 | 0 | 0 |
| After | 22,060 | 22,026 | 21,408 |
| After, wind off | 44 | 40 | 0 |
| After, reduced motion | 0 | 0 | 0 |

Before matches `f4666da` in every pixel at all six sampled moments. The few pixels with the wind off are the birds, which do not depend on it. The ending leaves Pip, the camera and the simulation where they were, and every card still finishes under reduced motion and with the wind off.

### Shade on the stone

[`edges.mjs`](evidence/m3-living-scenery/edges.mjs) found the stone beside every edge in six views, and compared its contrast with what lies past the edge over a minute of drifting clouds, with the shade off and on.

| View | High | Balanced | Performance, wind and shadows on |
| --- | --- | --- | --- |
| Ring Isles, first isle | 1.98 → 1.86 | 1.99 → 1.86 | 2.61 → 2.47 |
| Ring Isles, main hall | 2.34 → 2.23 | 2.35 → 2.23 | 3.01 → 2.84 |
| Ring Isles, far isle | 2.36 → 2.21 | 2.36 → 2.21 | 2.87 → 2.72 |
| Crown, terrace | 4.05 → 3.92 | 4.11 → 3.92 | 5.65 → 5.38 |
| Crown, upper deck | 4.10 → 3.88 | 4.10 → 3.88 | 2.97 → 2.79 |
| Crown, summit | 1.97 → 2.03 | 1.97 → 2.03 | 2.53 → 2.36 |

The numbers are the middle contrast ratio across the edges in view, without and with shade. Of the edges that can be seen without shade, 97.1% to 100% can still be seen under it. The deepest shade takes 11 to 13 of 255 levels off the stone.

The shade never falls on brass rims, walls or moving decks. Patterns painted into the Crown's floors take it with the stone around them.

### Clear of Pip and the route

Unit tests hold these.

- Embers rise only over open lava. Ice flecks and petals stay above head height over a floor. All of them fade near Pip and near the lens.
- The Crown's banks lean by at most 0.6 units, and keep the 1.44 units of clear air from floors and carriages that the earlier test asks for.
- In the widest gust no ivy leaf reaches a wall or a gate sign. Some leaves brush the ferns beside them, and 2 of 12,420 sampled points touch the coping.

### Finished builds

The integrated and the ordinary build were made from separate copies of `a28487c`. Both open, start and play at 1280 × 800 and 390 × 844 with no console errors and no sideways scrolling, and both pass the project's smoke script. The integrated build shows the production Pip and the ordinary one the craft Pip, as before.

### Cost

[`cost.mjs`](evidence/m3-living-scenery/cost.mjs) measured the draw calls and the work before drawing in each course's opening view, with Before and After taking turns in one page.

| Course | High | Balanced | Performance |
| --- | --- | --- | --- |
| Ring Isles | 38 → 39 calls, 0.08 → 0.87 ms | 38 → 39 calls, 0.07 → 0.39 ms | 35 → 36 calls, 0.07 → 0.13 ms |
| Crown of Skykeep | 35 → 36 calls, 0.07 → 0.25 ms | 35 → 36 calls, 0.07 → 0.20 ms | 32 → 33 calls, 0.06 → 0.13 ms |
| Ember Stair | 19 → 20 calls, 1.05 → 1.32 ms | 18 → 19 calls, 1.04 → 1.25 ms | 12 → 13 calls, 0.99 → 1.08 ms |
| Meadow Rise | 60 → 60 calls, 0.18 → 0.18 ms | 57 → 57 calls, 0.14 → 0.16 ms | 53 → 53 calls, 0.10 → 0.11 ms |
| Skykeep | 123 → 123 calls, 0.45 → 0.49 ms | 120 → 120 calls, 0.42 → 0.47 ms | 116 → 116 calls, 0.41 → 0.41 ms |

The flecks add one draw call. At most 768 more triangles are drawn, and Ring, Ember and the Crown compile one to five more shader programs on entry. Most of the added work is Ring's turning rings and the flecks. These times come from a shared machine without a graphics card, so they compare the two versions and do not predict a phone.

## Play sequences

[`sequences.mjs`](evidence/m3-living-scenery/sequences.mjs) recorded the 24 views that the [production scope](../zones/Outstanding-production.md#3-environmental-motion-and-atmospheric-depth) asks for, four of them on a phone-shaped screen as well. Each starts at the same moment of the recorded route as its Before clip, and was taken as it plays, with the wind off and with reduced motion. The videos are on a private page that the owner has.

In the 18 standing clips, six seconds of reduced motion change no pixel. With the wind off, only things the wind does not drive still move: Ember's lava, with its heat on High (up to 5.67% of the picture), and birds, water and the beacon in other courses (up to 0.53%). The 10 walked clips take exactly the same steps in all three versions. Reduced motion also turns Smart Follow off in play, so those clips hold the picture and leave the recorded camera alone.

Ring's far instruments and the shade also have close clips. The shade is so slow that its clips are time-lapses, 30 seconds in 6.

## Checks

- `npm run typecheck` and `npm run lint` pass. All 843 game tests and all 59 library tests pass.
- `npm run test:scripts` passes 632 of 652. The other 20 also fail on `main`, by the same names.
- An independent review found nothing critical or important, and four minor points. Two were fixed before this record: cloud shade also dimmed Ring's moving shuttle and its painted brass lip, and Ember's smoke broke into a string of dots from three places. The other two are listed below.

## Pictures

Four play views before and after, on Balanced. Pink marks what changed by 12 levels or more within six seconds. Pip, coins and moving platforms are left out.

![Pink covers far more of the clouds, fires, ivy and banners after the change](evidence/m3-living-scenery/moved.webp)

## Small things left as they are

From the review:

- On Performance, the Crown's cloud banks roll only with both the wind and Distant scenery turned on.
- The specks in the air also show in the plain-shapes view used for reviews (`?p4-art=graybox`), and over plain blocks if a course's artwork fails to load.
- Switching between Before and After inside a photo leaves Ring's mist where After had it until play resumes. The game does not offer the switch there.
- After about six and a half minutes in one course, the swell of the high clouds runs across the wind instead of along it.
- A speck that passes close to the camera can look large, up to 91 pixels across. It is rare. A speck covered part of a coin or gem in at most 1.4% of frames.
- The far village's flags start their ripple at once when the wind comes on. It is about one pixel.
- 1 of 720 Skykeep pictures lost one or two far triangles after a series of unlikely setting changes.

Known before this work:

- A device's reduced-motion change during a photo waits until play resumes.
- With the wind off, the ambient sound keeps its slow swell. That was a choice in the breeze's design.

## Not covered

- Every run used software rendering. The look at normal speed on a phone and on a PC with a graphics card is still to come, and it belongs to the owner. It matters most for the shade on the stone.
- Frame time on a real device was not measured.
- The clouds behind Pip still drift the other way, and ivy shadows do not sway. Both were left alone on purpose.
