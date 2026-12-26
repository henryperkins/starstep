# One breeze: environmental motion for the 16-crest M3 campaign

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../../scripts/README.md) for all development and testing.

**Status:** Approved by the owner in conversation on 2026-12-21, and built on branch `environmental-motion`. The [verification record](../../verification/m3-environmental-motion.md) has the results. The owner added two items that the first draft left out: ivy below High, and the grass on the title screen.

**Size:** A small change across several drawing files. No level, collision, save, control or camera change.

## Why

Production package 3 asks for foliage, cloth, clouds and atmospheric effects to be refined and verified. The five courses were stepped through exact moments on merged `main` (`c27e2f9`) and compared frame by frame. Most of the scenery already moves and stops as it should. These parts do not:

| Finding | What was measured |
|---|---|
| The courtyard lawn is still | Between the spring and the Skykeep gates, none of the lawn grass or leafy plants moves on any preset |
| Three star banners are stiff | The banners earned at 6, 11 and 16 crests never move. The tower flag turns like a signboard |
| Clouds oppose the wind | Ahead of Pip the clouds drift left in all five courses, while plants, flags and seeds go right |
| The wind switch is incomplete | Wind off does not stop the tower flag. It returns the sky to its starting position, 41 degrees after three minutes. Reduced motion does the same |
| Grass disappears | Reduced motion removes the loose grass clumps in Skykeep and Meadow |
| Ivy is still below High | It sways on High only |
| The title meadow is still | Grass and flowers around Pip never move |

`docs/STARSTEP-Graphics-Update.md` already sets the direction: "One breeze across the scene", anchored stems and ivy roots, a scene that settles when the gust passes, and still foliage with reduced motion. `docs/zones/Skykeep.md` asks for weighted hems that move around fixed attachments without covering the high nameplates.

## Decided by the owner

1. Skykeep's lawn, banners and tower flag follow the gusts that already move the trees and Pip's scarf, then settle.
2. The clouds turn around, at the same slow speed.
3. Off means still. Clouds and flags stop where they are, and the grass stays in place.
4. One Before and After comparison. Before shows today's version.
5. The missing motion samples are recorded on all three graphics levels.
6. Ivy also moves below High. The title screen's grass and flowers move.

The owner was also promised an easy way to look at the result on a real phone and at full speed on a PC.

## What the player sees

A gust crosses the courtyard from the west. The lawn leans as it arrives, the gate banners and star banners fill from the hem, the tower flag lifts and ripples downwind, and everything eases back as it passes. Clouds ahead of Pip travel the same way. On the title screen the same slow wave moves through the grass and flowers around Pip.

With Wind and leaves off, or reduced motion on, the scene holds the pose it was in. Nothing jumps and no grass disappears. Turning it back on continues from the same moment.

## Goals

- One gust field and one clock drive every wind-moved object.
- The hold is exact: no change between frames while held, and no jump on hold or release.
- A course opened with reduced motion already on shows today's rest poses. Ember Stair's chimney smoke is the exception. It hangs as a faint, still plume, so turning motion back on does not make it pop in.

## Non-goals

- Simulated cloth, new plants, new textures or new draw calls.
- The slow back-and-forth of the Ring, Crown and title clouds.
- Course routes, Pip's model or animation, wildlife behavior and the soundscape's design.
- Qualification. It remains paused, and this work records no approval.

## Anti-goals

- Motion that competes with jumping, or that covers a sign, nameplate, coin or landing.
- A courtyard where everything swings in unison.
- Any visible change in the ordinary M2 build, or in the Before view.

## Constraints

- M2 is a regression reference and must draw as it does now.
- Protected work stays as approved: Toon A, the Meadow R2 rest image, Pip, the five orchard placements and both M05 omissions.
- Banners stay pinned at the rail and in front of the wall behind them.
- The Crown's finale light and the banners' unfurling are ceremonies. They must still finish when the wind is held.
- The tower flag's cloth material is cached between visits, so it cannot take a one-time shader attachment.

## Approaches

| Approach | Trade-off | Result |
|---|---|---|
| Fix only the faults (sky direction, switch, vanishing grass) | Smallest change. Leaves the lawn and star banners stiff | Not chosen |
| Simulated cloth and grass | Richest motion. More cost and more movement than this restrained style needs | Not chosen |
| **One shared breeze** | Reuses the gust already in the trees and scarf. Small shader and vertex changes, no new objects | **Chosen by the owner** |

## Calls made in this design

These are the builder's calls, open to correction.

- **One comparison choice, "One breeze",** covers every change here. The ordinary build never selects it.
- **A separate wind clock** advances with play only while the wind is on and motion is allowed. Both the title and the course keep their own reading, as the existing clock does.
- **The gate banners follow the gusts too.** They already move, but at a constant rate.
- **Forge smoke and the Ring's wisps hold as well.** Today the smoke vanishes and the wisps snap to center.
- **Drifting leaves and wildlife still leave the scene** when switched off, as today. A leaf hanging in mid-air would look broken.
- **Sound follows the visible gusts** while the wind is on, and keeps breathing as it does today when the wind is off. Reduced motion is not a request for silence.
- **Performance keeps wind off by default,** so its tower flag and its simple sky are now still. Turning wind on moves the plants and star banners there at the existing lighter strength. The gate banners and tower flag keep their full movement, as the gate banners already did.

## Added while building

- **Cloud shadows hold with the clouds.** They reset with the sky on wind off, a fault the first survey missed. They now travel and hold on the same clock.
- **The comparison keeps the finished world on both sides.** Other single-artwork comparisons switch off all other new artwork. This one changes only the breeze, so Before is today's version.
- **Before hangs the original star banner cloth.** The cut that lets the cloth bend moved one slanted edge by up to 6 pixels, so it is used only in the new view.
- **The simple sky follows the same clock.** With distant scenery off, as on Performance, the sky draws its own clouds. The first build missed them, and the review found them.
- **A gust adds only outward swing to the gate banners.** The first build carried a hem corner several centimeters into the stone behind it.

## Left to the builder

Sway amounts, ripple shape, how far each hem lags, and how the evidence is staged.

## How we will know it works

- Unit tests cover the wind clock, pinned edges, wall clearance, the hold, the rest poses and the finale light.
- Stepped captures on High, Balanced and Performance show the lawn, ivy, star banners, tower flag, clouds and title meadow moving with wind on, and no changed pixels when held.
- The Before view matches `c27e2f9` in the same captures.
- Type check, lint, the full test suites and both builds pass. The built game renders with a clean console on desktop and phone sizes.
- The owner looks at it on a real phone and a PC. That look is not replaced by software rendering.
