# Living scenery: motion in real play views

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../../scripts/README.md) for all development and testing.

**Status:** Approved by the owner on 2026-12-22 ("Merge PR 16, then build all eight improvements"), from a review with a video of every item. Built on branch `living-scenery`, from `main` at `f4666da`.

**Size:** Eight changes across several drawing files. No level, collision, save, control or camera change.

## Why

The breeze made Skykeep and Meadow Rise move. The recorded 16-crest route was then replayed through both cameras and a phone-shaped screen, and 339 play views on Balanced were measured. In these views under 1% of the picture changes in two seconds:

| Course | Views | Share |
|---|---|---|
| Ring Isles | 82 of 91 | 90% |
| Crown of Skykeep | 31 of 37 | 84% |
| Ember Stair | 33 of 73 | 45% |
| Meadow Rise | 6 of 55 | 11% |
| Skykeep | 4 of 83 | 5% |

## What the player sees

1. **Ember's fires.** Flames pulse gently inside the furnace mouths and floor grates. Smoke climbs from the far chimneys and trails downwind, high enough to see.
2. **Something in the air.** A few embers rise over the lava, ice flecks cross the isles and pale petals cross the Crown, on the same gusts.
3. **Cloud seas.** The big cloud banks in Ring and the Crown swell and lean with the breeze. Ring's mist streams one way.
4. **Crown pennants.** They trail downwind, lift and settle with the gusts, reach a little further and start smoothly.
5. **Cloud shade.** Soft shade crosses the stone in Ring and the Crown, fainter than on grass.
6. **Ring's instruments.** The rings of the far globes turn slowly.
7. **Skykeep's ivy and village.** The ivy moves enough to notice and the village flags stir.
8. **The ending.** The breeze, spring and birds carry on behind the ending cards.

## Goals

- Every new motion reads the breeze's own clock. With the wind off or reduced motion on, it holds its pose exactly, and later continues from it.
- One comparison choice, "Living scenery". Before is the version at `f4666da`, pixel for pixel.
- Landing edges, kick marks, coins, gems and signs read as clearly as before.

## Non-goals and protected work

- Meadow Rise, Skykeep's lawn and banners, Ember's lava, machinery and High-only heat, the Sunwing, and the clouds behind Pip stay as they are.
- Performance starts with the wind off and stays still until a player turns it on.
- The ordinary M2 build draws exactly what it draws now.
- No simulated cloth, smoke or water. No new textures.
- Qualification stays paused. This work records no approval.

## Approaches

| Approach | Trade-off | Result |
|---|---|---|
| **Move what is already drawn**, on the breeze's clock | Small shader and vertex changes. Adds one small draw per course for the airborne flecks | **Chosen** |
| New particle and volume systems | Richer, but costs frame time on phones and brings a second look beside the painted one | Not chosen |
| Prerendered loops on cards | Cheap to draw, but repeats visibly, and cannot follow the gust or hold a pose | Not chosen |

## Calls made in this design

These are the builder's calls, open to correction.

- **The forge runs on the breeze's clock.** Its wheels and bellows already stop with the wind, so the fires they feed stop too. The lava keeps flowing, as today.
- **Flecks leave when the wind is off,** like the drifting leaves. A petal hanging in mid-air would look broken.
- **Embers rise only over open lava,** never over a floor. Ice flecks and petals stay above head height over a floor. All of them fade near Pip and near the lens.
- **Shade falls on fixed, flat stone only.** Brass rims, corner fans, walls and moving decks keep today's brightness. The pale stone beside a rim dims by about 5% at most, so an edge keeps nearly all of its contrast. Patterns painted into the Crown's floors, such as the summit compass, take the shade evenly with the stone around them.
- **The Crown's banks lean by at most 0.6 units.** They keep the 1.44 units of clear air from floors and carriage sweeps that the present test asks for.
- **Every ending view stays alive,** including the credits and the card for all sixteen crests. A photo and a pause still hold the scene.
- **Before keeps today's paused ending.**

## How we will know it works

- Unit tests cover the switch, the hold, the rest poses, clearances and the flecks' rules.
- The same 339 views are measured again, with the same script and threshold.
- Stepped captures on High, Balanced and Performance show no changed pixel when the wind is off or motion is reduced.
- The Before view and the ordinary game match `f4666da` in the same captures.
- Type check, lint, the full test suites and both builds pass, and the built game renders with a clean console on desktop and phone sizes.
- The owner looks at it on a real phone and a PC, above all at the shade on the stone. Software rendering does not replace that look.
