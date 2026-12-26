# The return walk and yard · 26 December 2026

Henry chose **B · Star chart** and [yard version 3](../skykeep-yard/README.md) for `art-workflow`. That branch was subsequently integrated locally into `skykeep-castle`. Henry accepted both surfaces with [Build 1](../../superpowers/plans/2026-12-25-skykeep-castle-build-1.md#accepted-checkpoint--26-december-2026) at `a3b084a` on 26 December 2026.

## Return walk

At normal play distance on piece 87, look west from (40, −24) toward the hall. The copper lane and its arrows lead back through the arch. Beside them, a sea-glass and ivory circle carries a thin brass compass, cloud curls and star lines. The room for the circle ends before the lane. Three swifts mark the masonry above the grass, and four east windows have fanlights. Mist separates the two ridges behind the village.

- The [painting code](../../../src/game/art/skykeep-chart.ts) draws onto the existing castle sheet. Its lower square covers one 9.56 m circle centered at (38.18, −28.96). The strokes stay flat, with no collectible, prop, platform, collider or shadow caster. The swifts share the masonry batch and the mist uses the existing valley pass.
- The original 512 × 256 sheet now measures 512 × 768. That costs about 1.33 MiB more with RGBA8 mipmaps and no new texture slot. The castle batch uses 9,992 triangles, including 72 on the chart and 16 on the windows. The separate 570-triangle shadow pass stays unchanged.
- The local art review includes the two successive B painting prompts and original inputs under `Sources/walk.json`. The illustration came from the built-in image tool. Its model version was unavailable. The game uses original TypeScript and canvas brushwork. No pixels from the concept or generated character art enter the game.

## Compare in play

Start a disposable illustrated game. Head east to the yard. Walk through the arch at the west end of the yard’s north wall, then turn right onto the return walk. Turn toward the hall to compare with B. Tilt down at the chart, run over the four points and follow the arrows back. Check that the compass reads as stonework, the swifts sit on the wall, and the grass edge and exit remain obvious. Include landscape and portrait touch views. Use the [artwork and performance limits](../../verification/README.md#physical-hardware-and-budgets) for future edits.
