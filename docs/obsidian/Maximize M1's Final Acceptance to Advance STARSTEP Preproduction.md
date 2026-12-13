# STARSTEP — Preproduction During M1 Final Acceptance

> **Historical M1 planning.** This proposal predates the accepted Pip reference, signed gameplay geometry and Stage 7 asset decisions. Use the [current art guide](../preproduction/Stage7-Art-Direction.md) and [owner decisions](../preproduction/stage7/owner-decisions.md) for production work.

**Start with the visual production bible, Pip’s character package, and movement-aware blueprints for Skykeep and Meadow Rise.** Together, these establish what the game should look like, how Pip should read at gameplay distance, and which routes the environment must support. Develop replay and diagnostic tools in parallel so they serve both M1 acceptance and later course production.

The roadmap permits design, concept art, replay tooling, and diagnostics after M0. Use that time to prepare approved designs, asset specifications, interface mockups, and tested tooling prototypes for M2.

> [!important] Production gates
> - **M1 acceptance** is required before production integration begins.
> - **Validated grayboxes** should precede final environment geometry.
> - **The M2 scope decision** determines campaign expansion. Planning both M3 options does not commit the team to building both.

## 1. Preproduction priorities

| Priority | Deliverable | Why it matters |
| ---: | --- | --- |
| 1 | Visual production bible | Establishes a consistent identity across courses. |
| 2 | Pip character design package | Resolves proportions, materials, and movement references before modeling and rigging. |
| 3 | Modular environment asset catalog | Lets courses share geometry instead of rebuilding similar assets. |
| 4 | Course design blueprints | Gives grayboxing and objective implementation a measured starting point. |
| 5 | UI design system | Resolves layout and interaction behavior before integration. |
| 6 | Asset pipeline prototype | Exposes import, compression, and rendering problems on one asset before they affect many. |
| 7 | Replay authoring toolkit | Makes legal traversal and crest acquisition repeatably verifiable. |
| 8 | Campaign progression specification | Defines gate, objective, and migration rules for both proposed scopes. |
| 9 | Audio production library | Gives players consistent feedback across courses. |
| 10 | Production and acceptance templates | Makes course authoring, playtesting, and evidence collection repeatable. |

## 2. Visual direction and assets

### Pip character package

Create an original set of design sheets that modelers, riggers, and animators can use without reopening character design decisions. The links below are **illustrative references, not approved STARSTEP assets**.

| Design sheet | Required coverage | Reference |
| --- | --- | --- |
| Character turnaround | Front, side, rear, and three-quarter views | [Turnaround example](https://images.openai.com/static-rsc-4/fUMRa9wCoV0YDu2OZWaxXXwBW3ZJVADxmVRgmXvc7eVe6jX7N4UXRBuBdL2uMCyecvzDut6hQGwyDENLpObH3juDcWNeR9BwVkm3B3qXvGIrBvDLHzKpMXSNUwBxr6XFa2NhsLhUCYsUwMnglsic-tR_qaCJH4ZArvVQiOak73I?purpose=inline) |
| Movement poses | Key poses for every existing gameplay action | [Movement example](https://images.openai.com/static-rsc-4/pyuMaTva9YhQAR7_s9jdNkxT1mopQtzfhxE0CEM23u-_ZEVbNfgS85xABX-E8sFclzFaANXjZF4lT8VchaXooj2w_NFkP1eh8ufVpu6icHZhfwA78WSkc8FxZOKocPzkcAlezoNErP-RbdMvWHoqixC048zQzXrq3RRFGOUVXd8?purpose=inline) |
| Materials | Fabric, leather, colors, and surface treatments | [Material example](https://images.openai.com/static-rsc-4/fm5Px7DA69sIFju0NTBL5vQHbdaS2HN_0KwnZGXLTEUNenk0vDw_ufCfHIzmrdKfoOjstiFt_hANoxxg4y0zzfdw4uqLqvAJcWM0uTmL-HrPuPaWPYJ5b5gba4loPXtWIUVao6IxVsBSjB-RepAyy70kZ9qP-nuC4a9h0cc0Wtc?purpose=inline) |
| Expressions | Celebration, concentration, damage, and recovery | [Expression example](https://images.openai.com/static-rsc-4/vcA-Atpu9DggVnIHwVq0KzEBAo-JCNl4cIwmn1Hf7c_1dMR1JnMcpYzce1n9xDRcFhhdAwd_aAAg90olN31jm3FVxk-xVznlnzBCv3KGZDP7JLyxdHPc2fX4JWibyN4q8Zg8V-5DtO7DJEeacUp5YTkoEzikgcS4SiLETF8xSrE?purpose=inline) |

Pair the sheets with three production specifications:

- **Model and readability:** Body proportions, scale, pivot alignment, and silhouette at actual gameplay camera distances.
- **Rig and animation:** Skeleton hierarchy, animation naming conventions, coverage of every existing action, and compatibility with the authoritative simulation.
- **Materials:** Material and texture budgets.

### Modular environment kits

Prepare concept sheets, dimensions, and material specifications for reusable pieces. Use validated course grayboxes to determine the final geometry.

| Kit | Components | Intended use | Reference |
| --- | --- | --- | --- |
| Architecture | Walls, arches, towers, roofs, stairs, doorways, columns, foundations | Skykeep, Ember Stair, finale | [Stone wall](https://images.openai.com/static-rsc-4/KmF20oiuS5hQu5vZVHS3LJ-TMcF3i3MJul34nfCQnC0ZP0Hy3DspHu8zbT-zSclYRCwVUxyYol4Nrn-KmhwFr-6MVDP48rxlS3rx3WGBX3RCFb4yURy58HkekLNZiqpwwIHbdqlgHidxNu604pCoyVV_5fDwyWeO0E4pKmGUaTs?purpose=inline) |
| Terrain | Grass surfaces, soil sides, cliffs, ledges, steps, floating islands | Meadow Rise, Ring Isles, Moonwood Grove if selected | [Modular terrain](https://images.openai.com/static-rsc-4/I9-VZGRMvdqM4Q-lSoZKrPA60cD74MBsLqL5wne6Re7qjIZfsQrRdEUt8kVEUvCISK7naQya51FdOAj7V81mklc0_PWnaIntflj8RO8LDHLiRwEZUcxlpjZRhF6FmOuEtVNidcEWwwW_gJ2xS29QyEfwF6HqKXoENh-Nm5QA1Y8?purpose=inline) |
| Timber | Platforms, bridges, posts, railings, crates, moving-platform structures | Meadow Rise, Ring Isles, Tideglass Harbor if selected | [Timber bridge](https://images.openai.com/static-rsc-4/gpMeP2IxVh15Up673Ba741qoOwEfU9ISing_jXvHhKaDrIwanAku4TYnapPBkIg7_Ln_PSzJ0uv_9NUe42WEU_50sJGQzmAM9QIIas6WubhmR6MRcDohCdwkBbK0-OY5Tdnnh4cGXMdszDTwL-YSomVJxSLbbVWJRvPuzcWLe8Y?purpose=inline) |
| Shared gameplay objects | Crests, coins, checkpoints, return portals, gate markers, restoration elements | Every course | [Beacon concept](https://images.openai.com/static-rsc-4/dOdQ1IGrEUs8FPzgtO5ye3yzlwyiAMKrr-SUmzjfCC_4eE323vG1JAZY3sgnRYtlZD9WIuA5Oht90yBHntHhF_8MEVwqB83PXORXNHRcDSAFDPoj3rUqvC1Y4WEP_b1fphTyckyzeasvpaUidUVIJ3UiULH1yAb1OAhcCtR3AHk?purpose=inline) |

## 3. Course blueprints

| Area | Blueprint to prepare |
| --- | --- |
| Skykeep | Courtyard layout, practice areas, gates, and three crest routes |
| Meadow Rise | Main route, terraces, hedge secret, red-coin loop, and timber mastery trail |
| Ring Isles | Island spacing, long-jump lessons, moving platforms, and return routes |
| Ember Stair | Wall-jump lessons, vault, hazards, checkpoints, and optional branches |
| Tideglass Harbor | Conditional harbor layout and movement challenges |
| Moonwood Grove | Conditional canopy layout and combined movement challenges |
| Finale | Three challenge stages; defer final geometry |

Use one **course dossier** format throughout:

1. **Layout:** Overhead map, elevation drawings, and route graph.
2. **Traversal:** Objective locations, checkpoint positions, obstacle dimensions, and recovery areas.
3. **Production:** Required assets and audio direction.
4. **Acceptance:** Scenarios for human playtesting and deterministic replay.

For each jump, mark the **takeoff, landing, and recovery areas**, not just the gap. Size the obstacle against STARSTEP’s measured movement capabilities. Verify final geometry through both human traversal and deterministic replay.

## 4. Interface design system

Approve the screens as a single responsive system before implementing them in M2.

| Screen | Content and interactions |
| --- | --- |
| Title screen | Start, Continue, Settings |
| Gameplay HUD | Health, crests, contextual objectives |
| Pause menu | Resume, restart, return, controls |
| Course journal | Discovered objectives and exploration hints |
| Crest celebration | Reward presentation and continuation choices |
| Settings | Audio, camera, accessibility |
| Gate interaction | Unlock requirements and destination |
| Victory screen | Restoration, completion, credits |

**Variants:** Desktop, mobile portrait, and mobile landscape.  
**Shared specifications:** Typography, color tokens, component states, controller focus behavior, and animation.

## 5. Engineering and verification

### Replay authoring

M1 used a **5,460-tick campaign replay** to prove eight legal crest acquisitions. M3 could contain **24 crests**. A reusable recorder would let course authors capture evidence while testing a route rather than reconstructing it at milestone close.

1. Play the route using legal inputs.
2. Record the inputs as a deterministic fixture.
3. Replay the fixture.
4. Verify crest acquisition, gate access, recovery, return, and persistence.

### Tooling plan

| Tool | Purpose | Next step |
| --- | --- | --- |
| Collision visualization | Show colliders, support surfaces, and unsafe geometry. | Develop for M1 |
| Replay recorder | Capture legal player inputs as deterministic fixtures. | Develop now |
| Route analysis tool | Identify possible traversal paths and difficult obstacles. | Develop now |
| Movement-envelope visualizer | Compare obstacle dimensions with measured jump capabilities. | Prepare now |
| Save migration fixtures | Test future V2 behavior using representative V1 saves. | Prepare now |
| Asset manifest generator | Track stable IDs, file references, licenses, and metadata. | Prototype now |
| GLB validator | Check pivots, transforms, meshes, materials, and animation clips. | Prototype now |
| Asset budget reporter | Measure model sizes, textures, and geometry complexity. | Prototype now |
| Asset preview environment | Inspect models, lighting, animation, and scale in isolation. | Prototype now |
| Campaign graph simulator | Evaluate both proposed progression manifests. | Prototype now |
| Course validator | Detect invalid IDs, spawns, objectives, and return points. | Specify now; integrate after scope approval |

## 6. Audio preparation

Write an audio style specification and prototype original cues that can be reused across courses.

| Library | Cues |
| --- | --- |
| Movement | Footsteps, takeoff, landing, chain jumps, dive, slide, wall kicks |
| Interaction | Gate activation, checkpoint activation, menu selection |
| Collectibles | Regular coin, red coin, crest acquisition |
| Recovery | Damage, falling, respawn |
| Environment | Wind, birds, water, fire, ambient loops |
| Musical identity | Title theme, Skykeep theme, Meadow Rise theme, restoration motif |

Defer full course-specific soundtracks until course identities, production budgets, and licensing are established.

## 7. Parallel workstreams

| Track | Work during M1 acceptance |
| --- | --- |
| A — Art and character | Visual bible, Pip reference package, modular asset concepts |
| B — Level design | Skykeep and Meadow Rise blueprints; Ring Isles and Ember Stair dossiers |
| C — Interface design | HUD, menus, journal, settings, responsive prototypes |
| D — Engineering tools | Replay recorder, diagnostics, asset validation prototypes |
| E — Campaign planning | Both progression manifests, migration fixtures, course templates |

## 8. Versioned preproduction package

Organize the proposed materials under **STARSTEP Preproduction**:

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

## 9. Delivery checklist

**Planning baseline: 0 / 10 complete.** The sequence below prioritizes design decisions. Replay and diagnostic work can run alongside the first three items.

- [ ] **Visual production bible** — Establish one visual identity for the game.
- [ ] **Pip character package** — Prepare model-ready references and production specifications.
- [ ] **Skykeep and Meadow Rise blueprints** — Document routes against measured movement capabilities.
- [ ] **Modular asset catalog** — Define reusable architecture, terrain, timber, and props.
- [ ] **UI design package** — Complete responsive screens and shared component specifications.
- [ ] **Asset pipeline prototype** — Take one representative asset from source to runtime validation.
- [ ] **Replay authoring toolkit** — Make route recording and progression verification repeatable.
- [ ] **Ring Isles and Ember Stair dossiers** — Prepare the courses required in both proposed M3 scopes.
- [ ] **Campaign graph specifications** — Evaluate both proposed campaign scopes.
- [ ] **Audio reference library** — Define consistent gameplay cues and musical motifs.

**Planning status:** The tools and package structure are proposals, not existing implementations. This planning pass produced no repository changes or production assets. AI-generated concept images can guide production, but they are not rigged models, optimized GLBs, or playable levels. Approve the art direction and validate the pipeline with one representative asset before scaling up model production.
