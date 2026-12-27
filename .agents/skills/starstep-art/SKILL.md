---
name: starstep-art
description: Use for STARSTEP environments, models, materials, lighting, effects, characters and HUD work in the integrated campaign.
---

# STARSTEP art

Apply the [Art Production Contract v0.5](../../../docs/preproduction/STARSTEP-Art-Production-Contract-v0.5.md) from Build 3 onward. It takes priority over generic graphics skill budgets, earlier production methods and the historical [Stage 7 guide](../../../docs/preproduction/Stage7-Art-Direction.md).

## Decide what needs a choice

Read the [owner decisions](../../../docs/preproduction/stage7/owner-decisions.md). Henry selects major new directions, environments and asset families. For those decisions, use [starstep-playtest](../starstep-playtest/SKILL.md) to capture the illustrated game at normal play distance with its HUD. Offer two or three distinct treatments of the same view. Keep a local comparison with the target, original, options and review questions about Pip, safe landings, repetition and fit. Record the choice and its scope. Keep unselected experiments opt-in.

Once a family is selected, implement, refine and optimize within it. The Royal Post is the Great Hall direction. Its staircase and camera still need playable testing. Routine changes need no additional concept round. Henry retains final artistic acceptance.

## Build within the direction

- Choose reuse, code, painting, Blender, generated art or a combination based on the result. Preserve editable originals, authorized inputs, tool and model versions, date, prompt, hand edits, rights, license and review status. No sampling from concept artwork or restyling production Pip. Describe brushwork directly. Avoid naming living artists or other games in prompts.
- Clean and optimize generated 3D before integration. Check scale, pivots, topology, bounds, normals, UVs, material counts, LOD, collision proxies, GLB validity and any rig or clips. Check tile repeats at 3 × 3, seams in motion and alignment against the original mapping. Keep lossless masters separate from [runtime exports](../../../scripts/skykeep/textures.mjs).
- Extend Toon A with compatible material and lighting families. Bake ambient occlusion and interior light, use projected or painted glass and local emissive accents, limit dynamic lights to capable hardware, and reserve optional bloom and atmosphere for High. Blend indoor and outdoor light. Keep Performance clear and complete.
- Plan per-environment loading, visible rendering and resident memory. Cache shared resources, defer hidden work, cull by region, instance repeats and release unused resources. Put new Skykeep exports in `src/game/art/assets/skykeep/`. Check the whole pool with `node scripts/skykeep/pack.mjs --check`.

## Verify in play

Match pose, camera, state, time, effective preset and viewport on the same route at 1280 × 800, 844 × 390 and 390 × 844. Inspect moving frames, approach, landing, return, low quality, grayscale and reduced motion. Confirm collision, camera clearance, route readability and accessibility. Check [transfer and frame budgets](../../../docs/verification/README.md#physical-hardware-and-budgets) and warmed resource stability. Correct hard failures before acceptance. Profile and document scene target misses while continuing development. Follow the [normal technical checks](../../../scripts/README.md) and reserve release certification for an explicit request.
