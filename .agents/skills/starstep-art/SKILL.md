---
name: starstep-art
description: Use before any STARSTEP visual change, from a surface or skyline through characters, effects and the HUD. Plan, compare and document the art in the playable campaign.
---

# STARSTEP art

Use the [art direction guide](../../../docs/preproduction/Stage7-Art-Direction.md) and [owner decisions](../../../docs/preproduction/stage7/owner-decisions.md). Do the art work for Henry. Show him the choice in plain words.

## Choose a direction

Use [starstep-playtest](../starstep-playtest/SKILL.md) to take a real illustrated screenshot with the HUD at normal play distance. Record the pose, camera, time, save state, preset and viewport. Paint over this frame with the built-in image tool, using existing STARSTEP artwork as a style reference. Offer two or three distinct ideas with the same layout, sightlines and playable edges. A paint-over is a target. Never sample it for a texture. Wait for Henry’s choice before building. Keep any expressly requested experiments isolated and opt-in.

## Make the chosen art

- **Shapes.** Start with existing code kits or scripted Blender meshes. Generated 3D models are too dense for our budgets. Use them only for reference.
- **Surfaces.** Try a painting from `src/game/art/assets`, then paint in code, then make a new painting with the built-in image tool. Stop as soon as one works. For an already mapped piece, try Qwen-Image-Edit within the authorized spend. Overlay it on the original at equal size. Reject moved outlines, seams or panel edges.
- **Skies and distance.** Combine code gradients with painted cards. Keep distant contrast low.
- **Pip.** Keep the production model. Never regenerate or restyle him. Ignore any image model’s rendering of Pip.

## Check in play

Match Toon A under the existing light and fog. Check a 3 × 3 repeat and move across the surface at chase distance. Reject obvious seams, stripes or repeated landmarks. Follow [the WebP exporter](../../../scripts/skykeep/textures.mjs) with a separate output, preserving the lossless source. Compare downloaded bytes, resident textures, triangles and draw calls in matched frames. For Skykeep, check the [current limits](../../../docs/verification/README.md#physical-hardware-and-budgets) with `node scripts/skykeep/pack.mjs --check`. Additional art downloads must fit both the 1 MB opening artwork allowance and the 3 MB compressed startup.

Make a portable review folder with the target, original and matched options at 1280 × 800, 844 × 390 and 390 × 844. Inspect each image yourself. Include these questions for another model, such as Claude. What catches your eye first? Can you find Pip and the next safe landing? What feels out of place? What visibly repeats? Which option fits the target best, and why? Keep the review local for Henry to share. Its advice informs his decision.

Beside each original record tool, model version (or unknown), date, exact prompt, input images, hand edits, license and Henry’s verdict, initially pending. Describe brushwork in prompts. Never name a living artist or another game.
