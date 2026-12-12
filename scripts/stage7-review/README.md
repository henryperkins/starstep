# Meadow Rise owner review

[Owner record](../../docs/preproduction/stage7/owner-decisions.md) · [D8 condition](../../docs/preproduction/stage7/meadow-reference.json) · [Earlier route comparisons](../stage7-meadow/README.md)

This is detached preparation tooling. It reads clean signed checkouts and the earlier evidence packages. It does not edit the game. The R2 capture combines the chosen 0.58 post, stamped ordinary gold, omitted M05 trees and retained M03 trunk with the accepted Pip and provisional A. The signed procedural sky, camera, lighting, terrain and simulation stay in place. The earlier panorama is only raster-checked. The prior tools and original captures remain reproducible separately.

## Reproduce the reference

Use [the same two checkouts and Node 22.24 setup](../stage7-meadow/README.md#repeat-the-signed-capture). Supply the Stage 7 evidence directory with `Arrival/manifest.json`, `Meadow/manifest.json`, `Direction/Sources.json` and the two offline fonts in `Materials/Device/assets/`. The footing study also reads the three summit runs from `Meadow/runs/`. Keep the evidence and both output directories outside the checkouts.

```sh
node scripts/stage7-meadow/gates.mjs "$signed" "$lab/gates"
node scripts/stage7-review/reference.mjs --game "$signed" --art "$studies" \
  --evidence "$stage7" --gates "$lab/gates" --out "$lab/Reference"
node scripts/stage7-review/verify.mjs "$lab/Reference" "$stage7"
node scripts/stage7-review/footing.mjs "$stage7"
```

The capture uses the original arrival scene and route switches through a virtual module. The scene runs in an isolated browser with only pinned local inputs. The R2 image is `ART-MR-V01-61adf95-rest-A-r2.png`. The original `rest-A.png` is the old control. The verifier checks the new filename, digest, paired images, HUD, input, camera, lights, save, supports, patrol and disposal against the previous manifest. Browser and rasterizer differences require investigation. Never transfer acceptance to a changed image.

At rest, the actual eye is (0, 2.7930293955, 23.4106418831) with a 5.7-unit distance. Tick 305 is a separate replay view at 5.7049758193. The original signed controls reproduce byte for byte at seven poses and three viewports with and without HUD. Plate zero is posed. All positive ticks follow a legal empty-save entry through Skykeep. Desktop is 1920 × 1080. Phone emulation uses 390 × 844 and 844 × 390, DPR 2 capped at 1.35 for the 3D canvas. The first critter leaves the portrait frame at 370 and fully returns at 547.

## Summit footing

The footing check clips the actual seven-vertex trunk outline against the signed support and against the 1.012× visual cap. All three profiles agree. On M03, 50% of the planar base lies on the signed top and 89.14% is within the painted cap. The west edge overhangs the support by 0.1123 and the cap by 0.0403 units. Both M05 bases miss the shelf entirely. Keep M03 in place for review. The diagnostic does not move or resize any tree or surface.
