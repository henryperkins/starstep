# Final Acceptance of M1 and Preproduction for M2

> **Historical M1 planning.** This proposal predates the accepted Pip reference, signed gameplay geometry and Stage 7 asset decisions. Use the [current art guide](../preproduction/Stage7-Art-Direction.md) and [owner decisions](../preproduction/stage7/owner-decisions.md) for production work.

> [!summary] Recommendation
> While M1 undergoes final acceptance, start with the **STARSTEP visual production bible**, **Pip’s character package**, and **movement-aware blueprints for Skykeep and Meadow Rise**. Develop replay and diagnostic tools in parallel: they support M1 acceptance now and can be reused for later courses.

The roadmap permits design, concept art, replay tooling, and diagnostics to proceed in parallel after M0. The goal is to enter M2 with approved designs, asset specifications, interface mockups, tooling prototypes, and reusable verification infrastructure.

**Decision boundaries:** M1 acceptance remains the gate for production integration. Campaign expansion depends on the M2 scope decision; planning a course does not commit it to M3.

## 1. Preproduction priorities

| Priority | Deliverable | Why it matters |
| ---: | --- | --- |
| 1 | Visual production bible | Establishes a consistent identity across courses. |
| 2 | Pip character design package | Resolves design questions before modeling, rigging, and animation. |
| 3 | Modular environment asset catalog | Lets courses share geometry instead of rebuilding similar assets. |
| 4 | Course design blueprints | Guides grayboxing, obstacle placement, and objective implementation. |
| 5 | UI design system | Resolves screen layouts and interaction behavior before integration. |
| 6 | Asset pipeline prototype | Exposes import, compression, and rendering problems early. |
| 7 | Replay authoring toolkit | Makes legal traversal and objective acquisition repeatably verifiable. |
| 8 | Campaign progression specification | Resolves gate, objective, and save migration rules before M3. |
| 9 | Audio production library | Gives players consistent feedback across courses. |
| 10 | Production and acceptance templates | Makes course development and verification repeatable. |

## 2. Visual direction and assets

### Pip character package

Create an original reference set that modelers, riggers, and animators can use without reopening character design decisions. The linked examples are **illustrative references, not generated or approved STARSTEP assets**.

| Design sheet | Required coverage | Reference example |
| --- | --- | --- |
| Character turnaround | Front, side, rear, and three-quarter views | [Turnaround reference](https://images.openai.com/static-rsc-4/fUMRa9wCoV0YDu2OZWaxXXwBW3ZJVADxmVRgmXvc7eVe6jX7N4UXRBuBdL2uMCyecvzDut6hQGwyDENLpObH3juDcWNeR9BwVkm3B3qXvGIrBvDLHzKpMXSNUwBxr6XFa2NhsLhUCYsUwMnglsic-tR_qaCJH4ZArvVQiOak73I?purpose=inline) |
| Movement poses | Key poses for every existing gameplay action | [Movement reference](https://images.openai.com/static-rsc-4/pyuMaTva9YhQAR7_s9jdNkxT1mopQtzfhxE0CEM23u-_ZEVbNfgS85xABX-E8sFclzFaANXjZF4lT8VchaXooj2w_NFkP1eh8ufVpu6icHZhfwA78WSkc8FxZOKocPzkcAlezoNErP-RbdMvWHoqixC048zQzXrq3RRFGOUVXd8?purpose=inline) |
| Materials | Fabric, leather, colors, and surface treatments | [Material reference](https://images.openai.com/static-rsc-4/fm5Px7DA69sIFju0NTBL5vQHbdaS2HN_0KwnZGXLTEUNenk0vDw_ufCfHIzmrdKfoOjstiFt_hANoxxg4y0zzfdw4uqLqvAJcWM0uTmL-HrPuPaWPYJ5b5gba4loPXtWIUVao6IxVsBSjB-RepAyy70kZ9qP-nuC4a9h0cc0Wtc?purpose=inline) |
| Expressions | Celebration, concentration, damage, and recovery | [Expression reference](https://images.openai.com/static-rsc-4/vcA-Atpu9DggVnIHwVq0KzEBAo-JCNl4cIwmn1Hf7c_1dMR1JnMcpYzce1n9xDRcFhhdAwd_aAAg90olN31jm3FVxk-xVznlnzBCv3KGZDP7JLyxdHPc2fX4JWibyN4q8Zg8V-5DtO7DJEeacUp5YTkoEzikgcS4SiLETF8xSrE?purpose=inline) |

Pair the sheets with production specifications:

- **Model:** Body proportions, scale, pivot alignment, and silhouette at gameplay camera distances.
- **Rig and animation:** Skeleton hierarchy, animation naming conventions, and compatibility with the authoritative simulation.
- **Materials:** Material and texture budgets.

### Modular environment kits

Prepare concept sheets, modular dimensions, and material specifications now. **Build final geometry after validating the grayboxes.**

| Kit | Components | Intended use |
| --- | --- | --- |
| [Architecture](https://images.openai.com/static-rsc-4/KmF20oiuS5hQu5vZVHS3LJ-TMcF3i3MJul34nfCQnC0ZP0Hy3DspHu8zbT-zSclYRCwVUxyYol4Nrn-KmhwFr-6MVDP48rxlS3rx3WGBX3RCFb4yURy58HkekLNZiqpwwIHbdqlgHidxNu604pCoyVV_5fDwyWeO0E4pKmGUaTs?purpose=inline) | Walls, arches, towers, roofs, stairs, doorways, columns, foundations | Skykeep, Ember Stair, finale |
| [Terrain](https://images.openai.com/static-rsc-4/I9-VZGRMvdqM4Q-lSoZKrPA60cD74MBsLqL5wne6Re7qjIZfsQrRdEUt8kVEUvCISK7naQya51FdOAj7V81mklc0_PWnaIntflj8RO8LDHLiRwEZUcxlpjZRhF6FmOuEtVNidcEWwwW_gJ2xS29QyEfwF6HqKXoENh-Nm5QA1Y8?purpose=inline) | Grass surfaces, soil sides, cliffs, ledges, steps, floating islands | Meadow Rise, Ring Isles, Moonwood Grove |
| [Timber](https://images.openai.com/static-rsc-4/gpMeP2IxVh15Up673Ba741qoOwEfU9ISing_jXvHhKaDrIwanAku4TYnapPBkIg7_Ln_PSzJ0uv_9NUe42WEU_50sJGQzmAM9QIIas6WubhmR6MRcDohCdwkBbK0-OY5Tdnnh4cGXMdszDTwL-YSomVJxSLbbVWJRvPuzcWLe8Y?purpose=inline) | Platforms, bridges, posts, railings, crates, moving-platform structures | Meadow Rise, Ring Isles, potentially Tideglass Harbor |
| [Shared gameplay objects](https://images.openai.com/static-rsc-4/dOdQ1IGrEUs8FPzgtO5ye3yzlwyiAMKrr-SUmzjfCC_4eE323vG1JAZY3sgnRYtlZD9WIuA5Oht90yBHntHhF_8MEVwqB83PXORXNHRcDSAFDPoj3rUqvC1Y4WEP_b1fphTyckyzeasvpaUidUVIJ3UiULH1yAb1OAhcCtR3AHk?purpose=inline) | Crests, coins, checkpoints, return portals, gate markers, restoration elements | Every course |

## 3. Course blueprints

| Area | Blueprint scope |
| --- | --- |
| Skykeep | Courtyard layout, practice areas, gates, and three crest routes |
| Meadow Rise | Main route, terraces, hedge secret, red loop, and timber mastery trail |
| Ring Isles | Island spacing, long-jump lessons, moving platforms, and return routes |
| Ember Stair | Wall-jump lessons, vault, hazards, checkpoints, and optional branches |
| Tideglass Harbor | Conditional harbor concept and movement challenges |
| Moonwood Grove | Conditional canopy concept and combined movement challenges |
| Finale | Three-stage challenge specification; defer final geometry |

**Use one dossier format per course:**

1. **Layout:** Overhead map, elevation drawings, and route graph.
2. **Gameplay:** Objectives, checkpoint positions, and obstacle specifications.
3. **Production:** Required assets and audio direction.
4. **Acceptance:** Scenarios for playtesting and deterministic traversal verification.

Size obstacles against STARSTEP’s measured movement capabilities. For a jump, mark the **takeoff, landing, and recovery areas** rather than specifying the gap alone. Verify final geometry through both human playtesting and deterministic replay.

## 4. Interface design system

Approve the screens as one responsive system before M2 implementation.

| Screen | Contents and interactions |
| --- | --- |
| Title screen | Start, Continue, Settings |
| Gameplay HUD | Health, crests, contextual objectives |
| Pause menu | Resume, restart, return, controls |
| Course journal | Discovered objectives, exploration hints |
| Crest celebration | Reward presentation, continuation choices |
| Settings | Audio, camera, accessibility |
| Gate interaction | Unlock requirements, destination |
| Victory screen | Restoration, completion, credits |

**Variants:** Desktop, mobile portrait, and mobile landscape.  
**Shared specifications:** Typography, color tokens, component states, controller focus behavior, and animation.

## 5. Engineering and verification

### Replay authoring

M1 used a **5,460-tick campaign replay** to prove eight legal crest acquisitions. M3 could contain **24 crests**. A reusable recorder would let course authors produce verification evidence as they play, rather than reconstructing routes at milestone close.

1. Play a legal route.
2. Record the player inputs as a deterministic fixture.
3. Replay the fixture.
4. Verify crest acquisition, gate access, recovery, return, and persistence.

### Tooling plan

| Tool | Purpose | Stage |
| --- | --- | --- |
| Collision visualization | Display colliders, support surfaces, and unsafe geometry. | Develop for M1 |
| Replay recorder | Capture legitimate player inputs as deterministic fixtures. | Develop now |
| Route analysis tool | Identify possible traversal paths and difficult obstacles. | Develop now |
| Movement-envelope visualizer | Compare obstacle dimensions with measured jump capabilities. | Prepare now |
| Save migration fixtures | Test future V2 behavior against representative V1 saves. | Prepare now |
| Asset manifest generator | Track stable IDs, file references, licenses, and metadata. | Prototype now |
| GLB validator | Check pivots, transforms, meshes, materials, and animation clips. | Prototype now |
| Asset budget reporter | Measure model sizes, textures, and geometry complexity. | Prototype now |
| Asset preview environment | Inspect models, lighting, animation, and scale in isolation. | Prototype now |
| Campaign graph simulator | Evaluate both proposed progression manifests. | Prototype now |
| Course validator | Detect invalid IDs, spawns, objectives, and return points. | Specify now; integrate after scope approval |

## 6. Audio preparation

Create an audio style specification and prototype original cues. Defer full course-specific soundtracks until course identities, production budgets, and licensing are established.

| Library | Sounds and cues |
| --- | --- |
| Movement | Footsteps, takeoff, landing, chain jumps, dive, slide, wall kicks |
| Interaction | Gate activation, checkpoint, menu selection |
| Collectibles | Regular coin, red coin, crest acquisition |
| Recovery | Damage, falling, respawn |
| Environment | Wind, birds, water, fire, ambient loops |
| Musical identity | Title theme, Skykeep theme, Meadow theme, restoration motif |

## 7. Parallel workstreams

| Track | Work during M1 acceptance |
| --- | --- |
| A · Art and character | Style bible, Pip reference package, modular asset concepts |
| B · Level design | Skykeep and Meadow Rise blueprints; Ring Isles and Ember Stair dossiers |
| C · Interface | HUD, menus, journal, settings, responsive prototypes |
| D · Engineering | Replay recorder, diagnostics, asset validation prototypes |
| E · Campaign planning | Both progression manifests, migration fixtures, course templates |

## 8. Versioned preproduction package

Organize the materials under **STARSTEP Preproduction**:

| Folder | Contents |
| --- | --- |
| 01 — Art Direction | Visual bible, palettes, composition, lighting |
| 02 — Character | Pip reference sheets, rig and animation specifications |
| 03 — Environment Kits | Modular asset catalogs, concept sheets |
| 04 — Course Blueprints | Layouts, elevations, objectives, route graphs |
| 05 — Interface | Screen designs, component specifications |
| 06 — Audio | Sound direction, cue catalog |
| 07 — Technical Contracts | Asset, content, progression, and save specifications |
| 08 — Production Tooling | Validators, recorders, isolated prototypes |
| 09 — Acceptance | Playtest protocols, evidence templates |

## 9. Production checklist

**Progress: 0 of 10 complete.** The order below prioritizes design decisions; replay and diagnostic tooling can proceed in parallel.

- [ ] **Visual production bible** — Establish the game’s visual identity.
- [ ] **Pip character package** — Prepare model-ready references and rig specifications.
- [ ] **Skykeep and Meadow Rise blueprints** — Document routes against measured movement capabilities.
- [ ] **Modular asset catalog** — Define reusable architecture, terrain, timber, and props.
- [ ] **UI design package** — Complete responsive screens and shared component specifications.
- [ ] **Asset pipeline prototype** — Validate one representative asset from source to runtime.
- [ ] **Replay authoring toolkit** — Make route recording and progression verification repeatable.
- [ ] **Ring Isles and Ember Stair dossiers** — Prepare the mandatory courses in the proposed M3 plan.
- [ ] **Campaign graph specifications** — Evaluate both proposed campaign scopes.
- [ ] **Audio reference library** — Define consistent gameplay cues and musical motifs.

> [!note] Planning status
> The proposed tools and package structure are additions to the roadmap, not existing implementation. No repository changes or production assets were generated in this planning pass. Treat AI-generated concepts as references—not rigged models, optimized GLBs, or playable levels. Approve the visual direction and validate the asset pipeline before producing models at scale.
