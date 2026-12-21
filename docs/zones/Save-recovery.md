# STARSTEP · Confirmed progress and return

[Zone index](README.md) · [How to play](README.md#play) · [Evidence guide](README.md#evidence)

[Skykeep](Skykeep.md) · [Meadow Rise](Meadow-Rise.md) · [Ring Isles](Ring-Isles.md) · [Ember Stair](Ember-Stair.md) · [Crown of Skykeep](Crown-of-Skykeep.md)

[Alignment report](Priority-5-Alignment.md) · [Play and compare M3](README.md#play) · [Before and After](Illustrated-comparisons.md) · [Seven changes](Refinements.md) · [Earlier matched views](Comparisons.md) · [41 earlier art comparisons](Switches.md) · [Shared assets](Shared-assets.md) · [Qualification](Qualification.md)

**21 December 2026 · Integrated M3 · `9d41e95`.** The startup worker is part of the source. The isolated build produced 70 files. The 59 focused tests, type check and changed-file lint passed. Startup timing, hardware qualification and acceptance remain open. [Build record](Records/9d41e95-cc9a37cf/Integration.json) · [Opening textures](Shared-assets.md#opening-worker).

**Illustrated comparisons · 084ea9b · 20 December 2026 Chicago · 21 December UTC**

**Implemented.** [The first pending warning](Illustrated-comparisons.md#warning) and [the final optional warning](Illustrated-comparisons.md#optional) now sit below the gate on return. [Restored home](Illustrated-comparisons.md#home) shows the crown and [the medal card](Illustrated-comparisons.md#medal) has a loading fallback. The rules for earning, confirming, retrying and reopening remain unchanged. [The focused observations](Refinements.md#input) identify prepared slots and dropped writes. Broader recovery checks are deferred.

### Earlier production record · dd75404

A crest enters the session when earned. Saved progress depends on the verified payload. In the tested denied and dropped writes, reopening without retry restored the previous IDs. A failed readback can follow a successful write. The outcome remains uncertain until verified. A saved finale enables the restored homecoming at 13 or more. The all-sixteen recognition requires every ID. [`skykeep.seal.pending`](Skykeep.md#asset-skykeep-seal-pending) · [`skykeep.feathers`](Skykeep.md#asset-skykeep-feathers) · [`skykeep.restored`](Skykeep.md#asset-skykeep-restored) · [`restoration.collection`](Crown-of-Skykeep.md#asset-restoration-collection)

[First trip](#first-crest) · [Same pose](#same-pose) · [Wall samples](#identity) · [Denied finale](#denied) · [At 13 and 16](#confirmation) · [Late model](#late) · [Postgame](#journeys) · [Readback and interruption](#interruptions)

<a name="first-crest"></a>
## The first crest and the trip home

**Technically verified · 14 routes with the full treatment and 14 focused repeats.** The table shows the full treatment with keyboard playback in desktop Chrome. The test reached Meadow through the west gate, missed a landing deliberately and returned to checkpoint 2. Each fall cost two health. Coins, reds, checkpoint and confirmed IDs persisted. The test then reached Top of the Rise and returned to Skykeep. In both fountain runs Pip landed on the fountain top and then on the courtyard beyond. With only Top saved, the prompt named Over the Gate, the crates left of Meadow and two more crests for Ring Isles. Phone-sized windows are emulation. The scripts know the path and do not establish uncoached discovery.

| Camera and layout | Sequence | Saved at start | Earned / saved on return | Reopened | Views |
| --- | --- | --- | --- | --- | --- |
| [Smart Follow · desktop](Evidence/runs.md#r-c46d0000690f6d) | Over fountain | 0 | 1 / 1 | 1 | [Reward](Evidence/captures.md#r-24c7d330c8f48d) · [Journal](Evidence/captures.md#r-18cd5d96dcf213) · [Reopen](Evidence/captures.md#r-0e11f59e1e21dc) |
| [Free · desktop](Evidence/runs.md#r-1a4cb37def98fc) | Over fountain | 0 | 1 / 1 | 1 | [Reward](Evidence/captures.md#r-bbd8e74ab8e10f) · [Journal](Evidence/captures.md#r-88d5949a53fecf) · [Reopen](Evidence/captures.md#r-7503dd08d9414b) |
| [Smart Follow · desktop](Evidence/runs.md#r-324f23d5a5da0d) | Summit portal | 0 | 1 / 1 | 1 | [Reward](Evidence/captures.md#r-9390cf5f0b239d) · [Journal](Evidence/captures.md#r-65103d6ea5f92d) · [Reopen](Evidence/captures.md#r-6494698333fd6d) |
| [Free · desktop](Evidence/runs.md#r-d07a7f9b645686) | Summit portal | 0 | 1 / 1 | 1 | [Reward](Evidence/captures.md#r-7833bb77275a47) · [Journal](Evidence/captures.md#r-7d9929781405f7) · [Reopen](Evidence/captures.md#r-bc2048aa3c81ec) |
| [Smart Follow · desktop](Evidence/runs.md#r-bfbd278f4e6085) | Lookout saved · Top pending · silent drop | 1 | 2 / 1 | 1 | [Reward](Evidence/captures.md#r-28b53c459c933c) · [Journal](Evidence/captures.md#r-d419fc462c5321) · [Reopen](Evidence/captures.md#r-3258f6d3470228) |
| [Free · desktop](Evidence/runs.md#r-c2a9c57597722e) | Lookout saved · Top pending · denied | 1 | 2 / 1 | 1 | [Reward](Evidence/captures.md#r-8db9a70f561238) · [Journal](Evidence/captures.md#r-d0d56dc09803c2) · [Reopen](Evidence/captures.md#r-fb69cc359fbfc2) |
| [Smart Follow · desktop](Evidence/runs.md#r-cc61f3e403c09d) | Lookout saved · retry Top · denied | 1 | 2 / 1 | 2 | [Reward](Evidence/captures.md#r-a257d69f28979c) · [Journal](Evidence/captures.md#r-3c77bfc3b6908a) · [Reopen](Evidence/captures.md#r-55d2e2a41fb6d8) |
| [Free · desktop](Evidence/runs.md#r-e0841425e248d7) | Lookout saved · retry Top · silent drop | 1 | 2 / 1 | 2 | [Reward](Evidence/captures.md#r-ece9edee438a89) · [Journal](Evidence/captures.md#r-9f8a57fd555182) · [Reopen](Evidence/captures.md#r-34882ead6a8fe5) |
| [Smart Follow · desktop](Evidence/runs.md#r-f60a6893c1fbde) | Top pending · denied | 0 | 1 / 0 | 0 | [Reward](Evidence/captures.md#r-6b8cffeddf836d) · [Journal](Evidence/captures.md#r-4b03c5cbd3a764) · [Reopen](Evidence/captures.md#r-c616478ec65be4) |
| [Free · desktop](Evidence/runs.md#r-a997801a2622cc) | Top pending · silent drop | 0 | 1 / 0 | 0 | [Reward](Evidence/captures.md#r-290ddaa7db9829) · [Journal](Evidence/captures.md#r-9fd77b8498c68d) · [Reopen](Evidence/captures.md#r-568fc0bf6d4844) |
| [Smart Follow · desktop](Evidence/runs.md#r-a4f06792ec7078) | Retry Top · silent drop | 0 | 1 / 0 | 1 | [Reward](Evidence/captures.md#r-efb515d47ee4e3) · [Journal](Evidence/captures.md#r-01a3de96cec4c4) · [Reopen](Evidence/captures.md#r-df30e0d6fbf89c) |
| [Free · desktop](Evidence/runs.md#r-039eb6ea5e7d4d) | Retry Top · denied | 0 | 1 / 0 | 1 | [Reward](Evidence/captures.md#r-ad99cf28e6f740) · [Journal](Evidence/captures.md#r-e222df780f9691) · [Reopen](Evidence/captures.md#r-495ab9db49bfb8) |
| [Smart Follow · portrait](Evidence/runs.md#r-561d7a65e40838) | Lookout saved · Top pending · denied | 1 | 2 / 1 | 1 | [Reward](Evidence/captures.md#r-035bf608f2799c) · [Journal](Evidence/captures.md#r-4eef4ec6a38aa5) · [Reopen](Evidence/captures.md#r-334e7859cb04df) |
| [Free · landscape](Evidence/runs.md#r-fa5767de26dc7b) | Lookout saved · retry Top · denied | 1 | 2 / 1 | 2 | [Reward](Evidence/captures.md#r-e9a5a8e16d3182) · [Journal](Evidence/captures.md#r-ee91c4e545440f) · [Reopen](Evidence/captures.md#r-0ecbdd29f20c81) |

With Lookout Lesson saved, a pending Top still left Lookout on disk. Leaving without retry reopened one, while retry reopened both. With an empty profile, those same outcomes reopened zero and one. Confirmed IDs and title data are in the linked reports. The HUD separates a failed write from an unconfirmed one.

| Camera | Approach | Gate | Meadow | Trace | Recovery | Return |
| --- | --- | --- | --- | --- | --- | --- |
| [Smart Follow · desktop](Evidence/runs.md#r-c46d0000690f6d) | [Fountain landing](Evidence/captures.md#r-a3a42f0b86b249) | [Enter Meadow](Evidence/captures.md#r-840fb400ced5f2) | [First contact](Evidence/captures.md#r-7fa91039d00329) | [Fall](Evidence/sources.md#r-5c20d38211f5f2) | [Recovered](Evidence/captures.md#r-3c2bf5a43685c3) | [Return](Evidence/captures.md#r-eb7304e7418c87) |
| [Free · desktop](Evidence/runs.md#r-1a4cb37def98fc) | [Fountain landing](Evidence/captures.md#r-dae6dfc459d625) | [Enter Meadow](Evidence/captures.md#r-06f1c6d222eabb) | [First contact](Evidence/captures.md#r-d84e563db2b7d8) | [Fall](Evidence/sources.md#r-79483d6e6a8cc4) | [Recovered](Evidence/captures.md#r-c95cea96443056) | [Return](Evidence/captures.md#r-9252c6121bab0f) |
| [Smart Follow · desktop](Evidence/runs.md#r-324f23d5a5da0d) | [West turn](Evidence/captures.md#r-bb0b8072c47404) | [Enter Meadow](Evidence/captures.md#r-b2062286ea0159) | [First contact](Evidence/captures.md#r-98518e56f22d9b) | [Fall](Evidence/sources.md#r-135d6c65b94c46) | [Recovered](Evidence/captures.md#r-a27674462dc56d) | [Portal](Evidence/captures.md#r-54f6ae222e4f33) |
| [Free · desktop](Evidence/runs.md#r-d07a7f9b645686) | [West turn](Evidence/captures.md#r-fd0672cb1fc5f5) | [Enter Meadow](Evidence/captures.md#r-dd53c515736b83) | [First contact](Evidence/captures.md#r-d96226a7c7555e) | [Fall](Evidence/sources.md#r-89247d93008f76) | [Recovered](Evidence/captures.md#r-a47c5dc1da5ec6) | [Portal](Evidence/captures.md#r-215d8b98dc9629) |

<a name="same-pose"></a>
## Home views from the same starting position

An all row switches the complete production treatment and Pip, while a restoration row isolates the saved feathers and keeps production Pip. Each pair switches in M3 while holding the player state, time, save, viewport, lens and recorded camera. 94 of 94 pairs meet that standard. “Same” also requires the home position and both matrices to match across that entire row, including the reopened profile. The game clock and saved IDs can change between cells. 28 of 28 rows meet the extra condition.

### All production changes

| Camera and layout | Case | Start | After Top | After retry | Reopened | Across row |
| --- | --- | --- | --- | --- | --- | --- |
| [Smart Follow · desktop](Evidence/runs.md#r-c46d0000690f6d) | Over fountain | [Before](Evidence/captures.md#r-222d2ccb7a2fa9) / [After](Evidence/captures.md#r-e5584998ad3dac) | [Before](Evidence/captures.md#r-423bb359c8e3a7) / [After](Evidence/captures.md#r-4c72be60e9bcfc) | — | [Before](Evidence/captures.md#r-97a9faeba3c199) / [After](Evidence/captures.md#r-0e11f59e1e21dc) | Same |
| [Free · desktop](Evidence/runs.md#r-1a4cb37def98fc) | Over fountain | [Before](Evidence/captures.md#r-ebb9536f345c4a) / [After](Evidence/captures.md#r-1ed0b7ad2b802b) | [Before](Evidence/captures.md#r-deb27f84af9d68) / [After](Evidence/captures.md#r-d68e1697348992) | — | [Before](Evidence/captures.md#r-8702e06c62dab8) / [After](Evidence/captures.md#r-7503dd08d9414b) | Same |
| [Smart Follow · desktop](Evidence/runs.md#r-324f23d5a5da0d) | Summit portal | [Before](Evidence/captures.md#r-58455478eae756) / [After](Evidence/captures.md#r-7a126bbd341f0d) | [Before](Evidence/captures.md#r-f5bfca50c0b852) / [After](Evidence/captures.md#r-51203ca9d1d066) | — | [Before](Evidence/captures.md#r-0dca0e0a3e1273) / [After](Evidence/captures.md#r-6494698333fd6d) | Same |
| [Free · desktop](Evidence/runs.md#r-d07a7f9b645686) | Summit portal | [Before](Evidence/captures.md#r-c9ed396e0b85d7) / [After](Evidence/captures.md#r-57c22b13f028f2) | [Before](Evidence/captures.md#r-8a2857729d4611) / [After](Evidence/captures.md#r-58fecddbdf0dd0) | — | [Before](Evidence/captures.md#r-cf6fef9b4263fd) / [After](Evidence/captures.md#r-bc2048aa3c81ec) | Same |
| [Smart Follow · desktop](Evidence/runs.md#r-bfbd278f4e6085) | Lookout saved · Top pending | [Before](Evidence/captures.md#r-77984b469ccf60) / [After](Evidence/captures.md#r-e1126c25b3a551) | [Before](Evidence/captures.md#r-13169ddb9ff239) / [After](Evidence/captures.md#r-94bc2a520bb57a) | — | [Before](Evidence/captures.md#r-e34267ea7e16b8) / [After](Evidence/captures.md#r-3258f6d3470228) | Same |
| [Free · desktop](Evidence/runs.md#r-c2a9c57597722e) | Lookout saved · Top pending | [Before](Evidence/captures.md#r-8bdb1172c1d12a) / [After](Evidence/captures.md#r-4a71f562de6046) | [Before](Evidence/captures.md#r-cad4777838b7cd) / [After](Evidence/captures.md#r-b4454e5d236546) | — | [Before](Evidence/captures.md#r-91c6d35532b437) / [After](Evidence/captures.md#r-fb69cc359fbfc2) | Same |
| [Smart Follow · desktop](Evidence/runs.md#r-cc61f3e403c09d) | Lookout saved · retry Top | [Before](Evidence/captures.md#r-349ba7cdaeadce) / [After](Evidence/captures.md#r-e9537bac485adc) | [Before](Evidence/captures.md#r-f29eaf359aa96e) / [After](Evidence/captures.md#r-49518aaa1968d2) | [Before](Evidence/captures.md#r-a3d7c89fa31c84) / [After](Evidence/captures.md#r-7cb745199cc1a5) | [Before](Evidence/captures.md#r-a42eaf903c5a17) / [After](Evidence/captures.md#r-55d2e2a41fb6d8) | Same |
| [Free · desktop](Evidence/runs.md#r-e0841425e248d7) | Lookout saved · retry Top | [Before](Evidence/captures.md#r-6d9e1ea65cc041) / [After](Evidence/captures.md#r-7dd4bc7a927ac8) | [Before](Evidence/captures.md#r-1538be2b88bbf3) / [After](Evidence/captures.md#r-baabf3f86772de) | [Before](Evidence/captures.md#r-422fc897a3551a) / [After](Evidence/captures.md#r-81a90a9600fb65) | [Before](Evidence/captures.md#r-30306f8aa4d8f3) / [After](Evidence/captures.md#r-34882ead6a8fe5) | Same |
| [Smart Follow · desktop](Evidence/runs.md#r-f60a6893c1fbde) | Top pending | [Before](Evidence/captures.md#r-79dfa25375d33b) / [After](Evidence/captures.md#r-3ec22a0a3c4fae) | [Before](Evidence/captures.md#r-c981b82b04bc49) / [After](Evidence/captures.md#r-8a424c94bbfa5a) | — | [Before](Evidence/captures.md#r-e10b3081ddd91c) / [After](Evidence/captures.md#r-c616478ec65be4) | Same |
| [Free · desktop](Evidence/runs.md#r-a997801a2622cc) | Top pending | [Before](Evidence/captures.md#r-4ed132c91c8791) / [After](Evidence/captures.md#r-4be948a3f2d2e6) | [Before](Evidence/captures.md#r-3675a3dc1bf97d) / [After](Evidence/captures.md#r-a9f172ce81e3a1) | — | [Before](Evidence/captures.md#r-34ea0b17c4c515) / [After](Evidence/captures.md#r-568fc0bf6d4844) | Same |
| [Smart Follow · desktop](Evidence/runs.md#r-a4f06792ec7078) | Retry Top | [Before](Evidence/captures.md#r-dbe92d13373ebd) / [After](Evidence/captures.md#r-bf76a511c2d7ba) | [Before](Evidence/captures.md#r-b7feeb3ec66e2c) / [After](Evidence/captures.md#r-31141ce9def357) | [Before](Evidence/captures.md#r-c3a082a324bc61) / [After](Evidence/captures.md#r-99200fd3268656) | [Before](Evidence/captures.md#r-88f20a921025e6) / [After](Evidence/captures.md#r-df30e0d6fbf89c) | Same |
| [Free · desktop](Evidence/runs.md#r-039eb6ea5e7d4d) | Retry Top | [Before](Evidence/captures.md#r-74fd322effd8c6) / [After](Evidence/captures.md#r-58b69c3e26fb65) | [Before](Evidence/captures.md#r-53e6e88b159a15) / [After](Evidence/captures.md#r-3770b99ab27a5e) | [Before](Evidence/captures.md#r-ba3060fcc02ba9) / [After](Evidence/captures.md#r-039a892191d556) | [Before](Evidence/captures.md#r-ac058c9ba965e1) / [After](Evidence/captures.md#r-495ab9db49bfb8) | Same |
| [Smart Follow · portrait](Evidence/runs.md#r-561d7a65e40838) | Lookout saved · Top pending | [Before](Evidence/captures.md#r-d5ace3c3a32ee5) / [After](Evidence/captures.md#r-b1527f96a85db8) | [Before](Evidence/captures.md#r-9c506432fcb165) / [After](Evidence/captures.md#r-5aa8eefb400799) | — | [Before](Evidence/captures.md#r-695531eaf1d576) / [After](Evidence/captures.md#r-334e7859cb04df) | Same |
| [Free · landscape](Evidence/runs.md#r-fa5767de26dc7b) | Lookout saved · retry Top | [Before](Evidence/captures.md#r-2a1476207ce63e) / [After](Evidence/captures.md#r-49833bd4c06caf) | [Before](Evidence/captures.md#r-218c8a660506ab) / [After](Evidence/captures.md#r-f6a1411639379e) | [Before](Evidence/captures.md#r-aa83da9f6a3f66) / [After](Evidence/captures.md#r-1af91e10bd07d6) | [Before](Evidence/captures.md#r-a5ba9a7470c8d8) / [After](Evidence/captures.md#r-0ecbdd29f20c81) | Same |

### Saved feathers only

| Camera and layout | Case | Start | After Top | After retry | Reopened | Across row |
| --- | --- | --- | --- | --- | --- | --- |
| [Smart Follow · portrait](Evidence/runs.md#r-b24a147899662f) | Lookout saved · Top pending | [Before](Evidence/captures.md#r-1d582153d5f1a5) / [After](Evidence/captures.md#r-132e61d01a0301) | [Before](Evidence/captures.md#r-4690ec3bb3b24c) / [After](Evidence/captures.md#r-ddeb6028379828) | — | [Before](Evidence/captures.md#r-2433e57179edaf) / [After](Evidence/captures.md#r-12d45f44319aff) | Same |
| [Free · landscape](Evidence/runs.md#r-2e9e37f169127f) | Lookout saved · retry Top | [Before](Evidence/captures.md#r-d22c3ad3defb06) / [After](Evidence/captures.md#r-9e9f0f04a1535b) | [Before](Evidence/captures.md#r-2b528592f19ee3) / [After](Evidence/captures.md#r-b043f613cd5fcb) | [Before](Evidence/captures.md#r-916bde4e95ef9e) / [After](Evidence/captures.md#r-f64e5c3677b95a) | [Before](Evidence/captures.md#r-302ed7fe37f4b3) / [After](Evidence/captures.md#r-a6e8eb3bd49667) | Same |
| [Smart Follow · desktop](Evidence/runs.md#r-99a57d8b675725) | Over fountain | [Before](Evidence/captures.md#r-251e15f2ed36db) / [After](Evidence/captures.md#r-8cb156a028593c) | [Before](Evidence/captures.md#r-c79ee7564cd4cd) / [After](Evidence/captures.md#r-7b6a283306f983) | — | [Before](Evidence/captures.md#r-84fdcc7c4682cc) / [After](Evidence/captures.md#r-090e205f62deee) | Same |
| [Free · desktop](Evidence/runs.md#r-9aed7c0cf7e724) | Over fountain | [Before](Evidence/captures.md#r-e34d9030080b4e) / [After](Evidence/captures.md#r-c1ef766937610d) | [Before](Evidence/captures.md#r-099f6fce48b24b) / [After](Evidence/captures.md#r-0c6304395752ac) | — | [Before](Evidence/captures.md#r-843b64504974b5) / [After](Evidence/captures.md#r-945c703687735c) | Same |
| [Smart Follow · desktop](Evidence/runs.md#r-a2edadc406f27c) | Summit portal | [Before](Evidence/captures.md#r-622585b836194b) / [After](Evidence/captures.md#r-bfff919beb4ba7) | [Before](Evidence/captures.md#r-1608fd4bff2abb) / [After](Evidence/captures.md#r-64c9220b660bce) | — | [Before](Evidence/captures.md#r-a72982420d2ae8) / [After](Evidence/captures.md#r-6b2207e137b977) | Same |
| [Free · desktop](Evidence/runs.md#r-5a9efaf521a345) | Summit portal | [Before](Evidence/captures.md#r-3a5c8bd558e106) / [After](Evidence/captures.md#r-b91985edd9dd27) | [Before](Evidence/captures.md#r-88a9dd3b7bf0ec) / [After](Evidence/captures.md#r-f02c155c79db38) | — | [Before](Evidence/captures.md#r-9f08ecb84c8b8f) / [After](Evidence/captures.md#r-9597f0271b3b86) | Same |
| [Free · desktop](Evidence/runs.md#r-a9a49d2f521684) | Lookout saved · Top pending | [Before](Evidence/captures.md#r-5a626c73e1a0c1) / [After](Evidence/captures.md#r-6da9016ce21a46) | [Before](Evidence/captures.md#r-fd387420b3fb4b) / [After](Evidence/captures.md#r-f4a1b4bbaf320c) | — | [Before](Evidence/captures.md#r-e348e30611c2d3) / [After](Evidence/captures.md#r-bca7519ce4949f) | Same |
| [Smart Follow · desktop](Evidence/runs.md#r-2240cfab667ec2) | Lookout saved · retry Top | [Before](Evidence/captures.md#r-6560f3b481d7af) / [After](Evidence/captures.md#r-680729af567478) | [Before](Evidence/captures.md#r-c4d7f5e1e19de8) / [After](Evidence/captures.md#r-2cf6397ed12e60) | [Before](Evidence/captures.md#r-cc1f1557b9d6ae) / [After](Evidence/captures.md#r-7564091543f86c) | [Before](Evidence/captures.md#r-45015b960bda79) / [After](Evidence/captures.md#r-cfa1d8caced997) | Same |
| [Smart Follow · desktop](Evidence/runs.md#r-80116e5724e785) | Top pending | [Before](Evidence/captures.md#r-2fae5045ade66e) / [After](Evidence/captures.md#r-4e5e1ae4c92e13) | [Before](Evidence/captures.md#r-b150577892cea0) / [After](Evidence/captures.md#r-2dba28baf8c145) | — | [Before](Evidence/captures.md#r-70d74938b99082) / [After](Evidence/captures.md#r-4973b5a8c24f9d) | Same |
| [Free · desktop](Evidence/runs.md#r-2dcacbe96c4448) | Retry Top | [Before](Evidence/captures.md#r-059cbd2a9b2f30) / [After](Evidence/captures.md#r-fc74523e2433b6) | [Before](Evidence/captures.md#r-b88cf171595c81) / [After](Evidence/captures.md#r-4f884ffabda0f1) | [Before](Evidence/captures.md#r-910599e69aa386) / [After](Evidence/captures.md#r-ce631c73c2d622) | [Before](Evidence/captures.md#r-cdb980f54c7801) / [After](Evidence/captures.md#r-df95ccc6c8a097) | Same |
| [Smart Follow · desktop](Evidence/runs.md#r-53cb4d681776e3) | Lookout saved · Top pending | [Before](Evidence/captures.md#r-f63b4d6a73c9a3) / [After](Evidence/captures.md#r-80bc6fc323f083) | [Before](Evidence/captures.md#r-0c4304ab300356) / [After](Evidence/captures.md#r-5e4c99aec35187) | — | [Before](Evidence/captures.md#r-e0b4b71d2b3882) / [After](Evidence/captures.md#r-08d19b074b6800) | Same |
| [Free · desktop](Evidence/runs.md#r-3a9445d55346d2) | Lookout saved · retry Top | [Before](Evidence/captures.md#r-9ea375853b20bc) / [After](Evidence/captures.md#r-935c6d0eae8d1d) | [Before](Evidence/captures.md#r-84bc54acdb13e8) / [After](Evidence/captures.md#r-02b4e855888daf) | [Before](Evidence/captures.md#r-98290ff1e09216) / [After](Evidence/captures.md#r-831115fb875da7) | [Before](Evidence/captures.md#r-1e64b85b77fa34) / [After](Evidence/captures.md#r-f19f28baa46a3d) | Same |
| [Free · desktop](Evidence/runs.md#r-ac74baaaca4fcd) | Top pending | [Before](Evidence/captures.md#r-7099a0dc01dbc6) / [After](Evidence/captures.md#r-210d1e03b1c525) | [Before](Evidence/captures.md#r-c33d7b2a3019d3) / [After](Evidence/captures.md#r-e1ea3332c1d797) | — | [Before](Evidence/captures.md#r-0d8eef8a259d72) / [After](Evidence/captures.md#r-dacc037bbda2ba) | Same |
| [Smart Follow · desktop](Evidence/runs.md#r-6a6a834d1a691b) | Retry Top | [Before](Evidence/captures.md#r-d47ecb98e950e1) / [After](Evidence/captures.md#r-cef98b5bc80d81) | [Before](Evidence/captures.md#r-6a9c5a0e5e5489) / [After](Evidence/captures.md#r-94fca604bdabe3) | [Before](Evidence/captures.md#r-7577a8534dbff9) / [After](Evidence/captures.md#r-9386f3fc9dff44) | [Before](Evidence/captures.md#r-175a62ad63117a) / [After](Evidence/captures.md#r-ff07cd3546694e) | Same |

**Visually reviewed · focused [portrait view](Evidence/captures.md#r-ddeb6028379828).** The Lookout tile is solid gold while four gold corners frame the pending Top tile. The central beacon stays lit. A coin sits in front of the lower Ring gate label. The separate bottom instruction is readable. The [full portrait treatment](Evidence/captures.md#r-5aa8eefb400799) also shows one saved, one pending and one more crest to Ring. That last instruction counts the current session. [Reopening without retry](Evidence/captures.md#r-334e7859cb04df) brings back Lookout alone and the opening movement hint. Test whether a player can predict that outcome.

<a name="notice"></a>
**Visually reviewed · desktop Smart Follow.** In the [one-crest return](Evidence/captures.md#r-4c72be60e9bcfc) a coin sits over the lower Ring label. In the [unconfirmed Top return](Evidence/captures.md#r-94bc2a520bb57a) at 1280 × 800, the warning hides the Crown name and most of the arch. The count, retry action and bottom guidance stay readable. These are still-frame observations. Check the duration and effect on navigation in play.

The [Fixed-hold miss](Evidence/runs.md#r-84a904dfe58a43) ended in play beside the summit crest after an earlier patrol contact and fall. The player regained checkpoint 2 near x = 0. The fixed left input was still held after recovery and carried Pip to x = −1.65. The later Free run released left at damage and resumed from the checkpoint. The failed attempt gives no reward or reload credit.

Four earlier silent-drop tests incorrectly required the journal message for a rejected write. An uncertain write shows the verification warning and keeps the saved tally separate. The retests checked these independently. [smart · mixed](Evidence/runs.md#r-3a5906bfb3a746) · [free · retry](Evidence/runs.md#r-ea3a56edd5b1f4) · [free · denied](Evidence/runs.md#r-1f8afa6e37fdee) · [smart · save](Evidence/runs.md#r-26e2d114742189).

The [Smart Follow · portrait](Evidence/runs.md#r-b80eb36569cc60) and [Free · landscape](Evidence/runs.md#r-ebf0d0567834c7) pilot captures were taken 25 frames after arrival. Player positions agreed but the recorded cameras differed. These views are excluded. The retest waited another 72 control frames at rest. In the second pilot the test also assumed one Down press reached Retry. The comparison switch was next. In the corrected run the actual focus order was Back → Compare → Retry save. The camera matrix check runs independently for each switch.

A [separate test](Evidence/runs.md#r-a68cc43b41d55d) assumed each Down press moves focus. On short displays [journal navigation](../../src/components/game/dialog-menu.ts) may scroll the panel first. In the [focused landscape repeat](Evidence/runs.md#r-2e9e37f169127f), the 277 px journal had 188 px visible. One Down scrolled the remaining 89 px while the comparison retained focus. The next Down reached Retry save. Shift+Tab and Tab returned to Compare and back to Retry save. Retry returned focus to Back. Check focus and the notice against real phone insets.

<a name="identity"></a>
## Same count, different saved crest

**Technically verified · desktop Smart Follow and Free.** Two one-crest saves give different results at the same home camera. The lit tile and matching feather move from Lookout Lesson to Top of the Rise. With Lookout saved and Top pending, the beacon remains bright. The Top tile center stays dim. The corner treatment identifies it as pending. After retry both light up.

The rows show image brightness from 0 to 255. The first value in each pair is the center of a tile and the second samples one face of the corresponding feather. These are local observations on the full production M3 After frames. They do not measure accessibility contrast or prove perception on a phone.

| Camera | Return | Saved | Beacon | Lookout tile / feather | Top tile / feather |
| --- | --- | --- | --- | --- | --- |
| Smart Follow | [Empty](Evidence/captures.md#r-e5584998ad3dac) | 0 | 56 | 109 / 149 | 107 / 146 |
| Smart Follow | [Top pending](Evidence/captures.md#r-8a424c94bbfa5a) | 0 | 120 | 109 / 149 | 107 / 146 |
| Smart Follow | [Only Top saved](Evidence/captures.md#r-4c72be60e9bcfc) | 1 | 246 | 109 / 149 | 223 / 219 |
| Smart Follow | [Only Top reopened](Evidence/captures.md#r-0e11f59e1e21dc) | 1 | 246 | 109 / 149 | 223 / 219 |
| Smart Follow | [Only Lookout saved](Evidence/captures.md#r-e1126c25b3a551) | 1 | 246 | 224 / 220 | 107 / 146 |
| Smart Follow | [Lookout saved, Top pending](Evidence/captures.md#r-94bc2a520bb57a) | 1 | 246 | 224 / 220 | 107 / 146 |
| Smart Follow | [Only Lookout reopened](Evidence/captures.md#r-3258f6d3470228) | 1 | 246 | 224 / 220 | 107 / 146 |
| Smart Follow | [Both saved](Evidence/captures.md#r-7cb745199cc1a5) | 2 | 246 | 224 / 220 | 223 / 219 |
| Smart Follow | [Both reopened](Evidence/captures.md#r-55d2e2a41fb6d8) | 2 | 246 | 224 / 220 | 223 / 219 |

| Camera | Return | Saved | Beacon | Lookout tile / feather | Top tile / feather |
| --- | --- | --- | --- | --- | --- |
| Free | [Empty](Evidence/captures.md#r-1ed0b7ad2b802b) | 0 | 56 | 109 / 149 | 107 / 146 |
| Free | [Top pending](Evidence/captures.md#r-a9f172ce81e3a1) | 0 | 120 | 109 / 149 | 107 / 146 |
| Free | [Only Top saved](Evidence/captures.md#r-d68e1697348992) | 1 | 246 | 109 / 149 | 223 / 219 |
| Free | [Only Top reopened](Evidence/captures.md#r-7503dd08d9414b) | 1 | 246 | 109 / 149 | 223 / 219 |
| Free | [Only Lookout saved](Evidence/captures.md#r-4a71f562de6046) | 1 | 246 | 224 / 220 | 107 / 146 |
| Free | [Lookout saved, Top pending](Evidence/captures.md#r-b4454e5d236546) | 1 | 246 | 224 / 220 | 107 / 146 |
| Free | [Only Lookout reopened](Evidence/captures.md#r-fb69cc359fbfc2) | 1 | 246 | 224 / 220 | 107 / 146 |
| Free | [Both saved](Evidence/captures.md#r-81a90a9600fb65) | 2 | 246 | 224 / 220 | 223 / 219 |
| Free | [Both reopened](Evidence/captures.md#r-34882ead6a8fe5) | 2 | 246 | 224 / 220 | 223 / 219 |

Method · project all 16 tile centers and feather positions through the recorded view and projection matrices. Sample a 5 × 5 patch for each tile and beacon and 3 × 3 for each feather. Compare the rounded RGB brightness (0.2126 R + 0.7152 G + 0.0722 B) with the empty view. A rise above 40 image levels flags a visibly brighter sample for this diagnostic only. Per-image RGB, sample coordinates and all differences between the two one-crest views are retained. Compare the marked corners by eye separately.

[skykeep.ts](../../src/game/art/skykeep.ts) · [skykeep-finish.ts](../../src/game/art/skykeep-finish.ts) · [court-banner.ts](../../src/game/art/court-banner.ts) · [Samples](Records/dd75404-d5d4474f/Returns.json)

[Home poses and failed attempts](Records/dd75404-d5d4474f/Returns.json) · [`prop.keep.beacon`](Skykeep.md#asset-prop-keep-beacon) · [`skykeep.seal.pending`](Skykeep.md#asset-skykeep-seal-pending)

<a name="denied"></a>
## Denied last crest

**Technically verified · four controlled browser cases.** The test injected a one-write quota error on the finale after 15 confirmed crests. The reward, pause and journal pairs retained 16 earned, 15 saved and the same stored data. The in-game Return warning appeared. The departure guard canceled a synthetic event. A native browser prompt was outside the check. Retrying in the journal changed the stored set and completion flag. Reopening without retry retained 15 with completion false. The two file adapters are separately tested on the first crest.

| Camera and viewport | Save action | Earned / saved | After reopen | Browser evidence |
| --- | --- | --- | --- | --- |
| Free · portrait · 390 × 844 | Retry, then reopen | 16 / 15 | 16/16 · completed true | [Card](Views/dd75404-d5d4474f/Recovery/free-portrait-retry-card-after.webp) · [Journal](Views/dd75404-d5d4474f/Recovery/free-portrait-retry-journal-after.webp) · [Saved](Views/dd75404-d5d4474f/Recovery/free-portrait-retry-saved.webp) · [Home](Views/dd75404-d5d4474f/Recovery/free-portrait-retry-reload.webp) · [Report](Evidence/runs.md#r-1658e2417e2133) |
| Smart Follow · landscape · 844 × 390 | Reopen without retry | 16 / 15 | 15/16 · completed false | [Card](Views/dd75404-d5d4474f/Recovery/smart-landscape-reload-card-after.webp) · [Journal](Views/dd75404-d5d4474f/Recovery/smart-landscape-reload-journal-after.webp) · [Home](Views/dd75404-d5d4474f/Recovery/smart-landscape-reload-reload.webp) · [Report](Evidence/runs.md#r-3431710e3a6b79) |
| Smart Follow · desktop · 1280 × 800 | Retry, then reopen | 16 / 15 | 16/16 · completed true | [Card](Views/dd75404-d5d4474f/Recovery/smart-desktop-retry-card-after.webp) · [Journal](Views/dd75404-d5d4474f/Recovery/smart-desktop-retry-journal-after.webp) · [Saved](Views/dd75404-d5d4474f/Recovery/smart-desktop-retry-saved.webp) · [Home](Views/dd75404-d5d4474f/Recovery/smart-desktop-retry-reload.webp) · [Report](Evidence/runs.md#r-75aa4326eb3183) |
| Free · desktop · 1280 × 800 | Reopen without retry | 16 / 15 | 15/16 · completed false | [Card](Views/dd75404-d5d4474f/Recovery/free-desktop-reload-card-after.webp) · [Journal](Views/dd75404-d5d4474f/Recovery/free-desktop-reload-journal-after.webp) · [Home](Views/dd75404-d5d4474f/Recovery/free-desktop-reload-reload.webp) · [Report](Evidence/runs.md#r-f71a53a573d9fc) |

Portrait and landscape here are emulated layouts. The routes use keyboard events and desktop Chrome. A controlled denial of one write does not reproduce every storage failure. [Structured receipts](Records/dd75404-d5d4474f/Save-recovery.json) · [File checks](Evidence/sources.md#r-8cd504f3d43737)

<a name="confirmation"></a>
## What the courtyard shows after a save failure

**Technically verified · 10 browser paths.** At the same earned count, the world can legitimately differ. A denied finale leaves the victory flag false. A pending optional crest after a confirmed finale retains restoration. A new session reopens the verified set. In the optional retry case, the collection panel follows confirmation, then play resumes without repeating the victory presentation in the observed interval.

| Award | Layout and fault | Earned / saved | While pending | Action | Reopened | Views |
| --- | --- | --- | --- | --- | --- | --- |
| [Ember Reds at 16](Evidence/runs.md#r-412ec2baa48523) | desktop · quota denial | 16 / 15 | Restored | Journal retry | 16 · restored | [Pending](Evidence/captures.md#r-bf13f047e82e9a) · [Journal](Evidence/captures.md#r-7960a12e3f6386) · [Retried](Evidence/captures.md#r-279adcb2ddb57a) · [Recognition](Evidence/captures.md#r-e3ac5b978be8ec) · [Reopened](Evidence/captures.md#r-fbbbda854aacab) |
| [Crown at 13](Evidence/runs.md#r-c4df7446618077) | portrait · quota denial | 13 / 12 | Unrestored | Leave pending | 12 · unrestored | [Pending](Evidence/captures.md#r-9745e807884438) · [Journal](Evidence/captures.md#r-3e9e9df9480bea) · [Reopened](Evidence/captures.md#r-bd0b0a9f10025a) |
| [Crown at 13](Evidence/runs.md#r-f2f54368356ff3) | desktop · quota denial | 13 / 12 | Unrestored | Journal retry | 13 · restored | [Pending](Evidence/captures.md#r-545cc616c1569f) · [Journal](Evidence/captures.md#r-7a2d7243c00f49) · [Retried](Evidence/captures.md#r-7038d4c5f4c979) · [Recognition](Evidence/captures.md#r-c5cdb83eec0242) · [Reopened](Evidence/captures.md#r-4b0f1c7cdf7417) |
| [Crown at 16](Evidence/runs.md#r-e578766d78b146) | landscape · quota denial | 16 / 15 | Unrestored | Journal retry | 16 · restored | [Pending](Evidence/captures.md#r-09d3431091b6f4) · [Journal](Evidence/captures.md#r-a732a61729de83) · [Retried](Evidence/captures.md#r-8ed4fa855a980d) · [Recognition](Evidence/captures.md#r-f82764ab60b32d) · [Reopened](Evidence/captures.md#r-652f595aaeb4f9) |
| [Ember Reds at 16](Evidence/runs.md#r-fcf804d0320675) | desktop · silent drop | 16 / 15 | Restored | Leave pending | 15 · restored | [Pending](Evidence/captures.md#r-dac7c3b8847b62) · [Journal](Evidence/captures.md#r-19c0b0ec6e726a) · [Reopened](Evidence/captures.md#r-9dcc345c633b09) |
| [Crown at 13](Evidence/runs.md#r-518757c23ab62c) | desktop · silent drop | 13 / 12 | Unrestored | Journal retry | 13 · restored | [Pending](Evidence/captures.md#r-55b3a5fd5bb63e) · [Journal](Evidence/captures.md#r-afb2e2cebc8a42) · [Retried](Evidence/captures.md#r-762a3c2623f4f6) · [Recognition](Evidence/captures.md#r-cee96ed3c5146d) · [Reopened](Evidence/captures.md#r-7830960fe0674e) |
| [Crown at 16](Evidence/runs.md#r-2e7ef0b2455588) | desktop · silent drop | 16 / 15 | Unrestored | Leave pending | 15 · unrestored | [Pending](Evidence/captures.md#r-b2a2e20a2a7c23) · [Journal](Evidence/captures.md#r-7394a80a949eca) · [Reopened](Evidence/captures.md#r-1de462bb731c6a) |
| [Ember Reds at 16](Evidence/runs.md#r-888883c22b1fec) | portrait · silent drop | 16 / 15 | Restored | Journal retry | 16 · restored | [Pending](Evidence/captures.md#r-10794851cec4ca) · [Journal](Evidence/captures.md#r-462a2fbf7f99cc) · [Retried](Evidence/captures.md#r-45a75f342791fe) · [Recognition](Evidence/captures.md#r-c56b4e72a1a0cb) · [Reopened](Evidence/captures.md#r-3c77abdc45e31d) |
| [Crown at 16](Evidence/runs.md#r-087be50e7087fd) | desktop · silent drop | 16 / 15 | Unrestored | Journal retry | 16 · restored | [Pending](Evidence/captures.md#r-68c9dbe124732c) · [Journal](Evidence/captures.md#r-093eb883b5d846) · [Retried](Evidence/captures.md#r-1e80c8f58ef0d4) · [Recognition](Evidence/captures.md#r-cca0a0a272adba) · [Reopened](Evidence/captures.md#r-3a4a196f46d265) |
| [Crown at 13](Evidence/runs.md#r-a5053ffaf09ebf) | desktop · silent drop | 13 / 12 | Unrestored | Leave pending | 12 · unrestored | [Pending](Evidence/captures.md#r-2bdd54c994000e) · [Journal](Evidence/captures.md#r-8e5a036a8b1eb9) · [Reopened](Evidence/captures.md#r-f1ad0b7a2408f5) |

All runs use the Smart Follow default and keyboard playback. Desktop uses Balanced. The phone layouts use the High default in desktop Chrome. A silent drop omits the one tested write without throwing. A quota denial throws. The separate Last Isle tests cover uncertainty during readback. A return through the in-game confirmation and a new browser session are distinct from a native leave prompt.

The game names the dropped write “Save unconfirmed” and the rejected write “Not saved yet”. The [HUD logic](../../src/game/hud-model.ts) distinguishes them. Earlier checks incorrectly expected the rejection phrase for both. The following attempts stopped at that assertion and give no recovery credit. [optional · desktop](Evidence/runs.md#r-79ab384af6092b) · [minimum · desktop](Evidence/runs.md#r-60befb1e7252aa) · [full · desktop](Evidence/runs.md#r-483a9358d393d1) · [optional · portrait](Evidence/runs.md#r-417a0daed0d3e7).

<a name="late"></a>
## Delayed or unavailable restoration

| Route | Controlled condition | Captured evidence |
| --- | --- | --- |
| [Ember Reds at 16](Evidence/runs.md#r-412ec2baa48523) | Body held until released | [Simple mark](Evidence/captures.md#r-1bcb3dd96059bc) · [Model installed](Evidence/captures.md#r-0c2fb3a271634d) |
| [Crown at 13](Evidence/runs.md#r-f2f54368356ff3) | Body held until released | [Simple mark](Evidence/captures.md#r-595b75295f74e2) · [Model installed](Evidence/captures.md#r-2ee0cad459f3e4) |
| [Crown at 13](Evidence/runs.md#r-518757c23ab62c) | Controlled HTTP 503 | [Simple mark](Evidence/captures.md#r-be407845d60d68) · [Fallback log](Evidence/sources.md#r-7c8240abd1196b) · [After a clean reopen](Evidence/captures.md#r-7830960fe0674e) |
| [Crown at 16](Evidence/runs.md#r-087be50e7087fd) | Controlled HTTP 503 | [Simple mark](Evidence/captures.md#r-c8503798740c2d) · [Fallback log](Evidence/sources.md#r-b8490a4fc5c2c8) · [After a clean reopen](Evidence/captures.md#r-3a4a196f46d265) |

The held comparison matches game state, save bytes, elapsed game time, viewport and recorded camera steady while releasing a delayed [restored model](../../src/game/art/assets/restored-sky.glb). The test checks its hash and the 18,300 and 2,856 indexed elements also seen in the two corresponding draw calls. The loading marker uses [simple regalia](../../src/game/art/court-trim.ts). A similarly sized instanced draw can occur elsewhere. The counts alone are insufficient to identify artwork, so the record pairs them with requests, saved state and images. The failed-load tests recorded the simple-crown warning, then reopened without that fault. Reopened views are separate visits.

**Visually reviewed · desktop.** At 13 the small compass gives way to the winged mark. The top edge crops the upper ornament at the starting camera. At 15 confirmed with Ember Reds pending, the lower row has one outlined socket, the winged mark remains and the retry notice partly covers the Crown emblem. Its gate name remains visible. Check the skyline and notice on phones before making a visual decision.

[Restoration receipts](Records/dd75404-d5d4474f/Courtyard.json) · [`skykeep.restored`](Skykeep.md#asset-skykeep-restored) · [`restoration.collection`](Crown-of-Skykeep.md#asset-restoration-collection)

<a name="journeys"></a>
## Minimum victory, collection and postgame

**Technically verified · four additional M3 routes.** The first three routes start with 13 at victory, reopen the same profile, identify the remaining objectives in the journal, collect them and reach 100%. The fourth saves all 16 in its first ending. Each route revisits Crown, returns home, closes the browser and verifies a quiet reopen. The 12 byte-for-byte checks include eight distinct payload hashes. Several reopens intentionally check the same payload again after postgame. The numbered links identify the saved count and title state.

| Route | Viewport, scale and ending | First victory | Saved after victory, in order | Reopened | Views |
| --- | --- | --- | --- | --- | --- |
| [Mixed route](Evidence/runs.md#r-bd0d82dc57b372) | 1280 × 800 × 1 · Watch | 13 | `ember-secret`, `ember-mastery`, `ember-reds` | [13](Evidence/sources.md#r-1fe75535fbf8f3) → [14](Evidence/sources.md#r-97617e64e429d5) → [16](Evidence/sources.md#r-714f9be0ce0b11) → [Postgame](Evidence/sources.md#r-b766ab6798b843) | [Home](Evidence/captures.md#r-b958cd169d0aa3) · [To find](Evidence/captures.md#r-1cc09c66ec7ba8) · [Collection](Evidence/captures.md#r-b362fe5d33a860) · [After revisit](Evidence/captures.md#r-eff7432f193b38) |
| [No red sets before victory](Evidence/runs.md#r-fa9c764e2fbfbc) | 390 × 844 × 3 · Skip | 13 | `clouds-reds`, `meadow-reds`, `ember-reds` | [13](Evidence/sources.md#r-1c5afcf7136306) → [16](Evidence/sources.md#r-dfde4908e41293) → [Postgame](Evidence/sources.md#r-e1aefa8ed7642f) | [Home](Evidence/captures.md#r-3ec03f369e0603) · [To find](Evidence/captures.md#r-2d4aa9d9189838) · [Collection](Evidence/captures.md#r-15eefa02034635) · [After revisit](Evidence/captures.md#r-cb1331fb8f1f7b) |
| [No mastery before victory](Evidence/runs.md#r-f8883a147c7877) | 1280 × 800 × 1 · Reduced motion | 13 | `clouds-mastery`, `meadow-mastery`, `ember-mastery` | [13](Evidence/sources.md#r-42ea4e7a7e72d4) → [16](Evidence/sources.md#r-e9d44141935913) → [Postgame](Evidence/sources.md#r-506ee3d05877a2) | [Home](Evidence/captures.md#r-0e41c754b29a9d) · [To find](Evidence/captures.md#r-dbc1bd3d9c53d1) · [Collection](Evidence/captures.md#r-b91cf651fda616) · [After revisit](Evidence/captures.md#r-9e045c441e98b9) |
| [All sixteen in the first ending](Evidence/runs.md#r-92cca06b439d43) | 390 × 844 × 3 · Skip | 16 | All saved | [16](Evidence/sources.md#r-c8fc1e6667ea07) → [Postgame](Evidence/sources.md#r-fc696a86c0f1e7) | [Home](Evidence/captures.md#r-8e56ffe85f56da) · [Collection](Evidence/captures.md#r-225a7ccc00ad68) · [After revisit](Evidence/captures.md#r-24204db71eebc3) |

The [mixed route denial](Evidence/sources.md#r-a8c83c400f7252) preserved 12 saved IDs while the 13th was pending. The pending message survived a tab change. After retry the payload showing completion matched the new browser session at 13. The other three routes exercise the normal write path. These checks use the supplied input recordings and game clock. Phone-sized views on desktop Chrome are simulations.

**Visually reviewed · mixed desktop views.** The [restored courtyard](Evidence/captures.md#r-ac2700fbaf8c24) has a winged crest, three unlit spaces and a direction to Cinder Alcove. The [13-crest journal](Evidence/captures.md#r-1cc09c66ec7ba8) shows Ember 1/4 and Crown 1/1. It names Cinder Alcove, Ember Reds and The Twin Chimneys. The [collection card](Evidence/captures.md#r-b362fe5d33a860) has the medal and sixteen seals. The card covers much of the court. Use a clear gameplay view to judge the skyline.

[Course data](../../docs/verification/m3-campaign-freeze.json) · [journey](../../scripts/m3-browser/journey.mjs) · [session](../../scripts/m3-browser/session.mjs) · [recovery](../../scripts/m3-browser/recovery.mjs) · [controls](../../scripts/m3-browser/controls.mjs) · [crown-interruption](../../scripts/m3-browser/crown-interruption.mjs) · [Journey evidence](Records/dd75404-d5d4474f/Journeys.json)

<a name="interruptions"></a>
## Input, interruption and readback

**Technically verified in desktop Chrome.** Both input checks visited the locked Crown gate with no crests. It named the 12-crest requirement, Top of the Rise, Last Isle and The Vault. A successful camera reset does not test west-turn visibility, motion comfort or thumb reach.

| Case | Observed outcome | Evidence |
| --- | --- | --- |
| [Desktop](Evidence/runs.md#r-f6defbeb68a396) | Keyboard A and D moved left and right during forward motion. Pause and simulated gamepad resume restored focus. R restored forward travel after orbit. | [Input](Evidence/sources.md#r-cf72900fb03c7c) · [Camera](Evidence/sources.md#r-792f324f04be70) · [Gate](Evidence/sources.md#r-191b786f23a499) · [Journal](Evidence/captures.md#r-f446a446df7ada) |
| [Touch simulation](Evidence/runs.md#r-f0630fad20b2df) | Four controls reached at their centers. Smallest 44 × 44 CSS px. The double tap reset the camera. The portrait run includes an 844 × 390 resize. | [Input](Evidence/sources.md#r-6a31060c497db4) · [Camera](Evidence/sources.md#r-749189f35805df) · [Gate](Evidence/sources.md#r-20c1b1608f5e2a) · [Journal](Evidence/captures.md#r-b4ad34279cc228) |
| [Crown skyline](Evidence/runs.md#r-d7bfbabceeb139) | With 12 crests saved, two delayed 152,476-byte Sunwing reads completed after departure. Neither replaced the courtyard. The third visit loaded the skyline. At checkpoint 1 and during a jump, forced graphics loss paused play. Both recoveries waited for Resume and preserved the save. | [Leave 1](Evidence/sources.md#r-6f8f6e6f6c43aa) · [Leave 2](Evidence/sources.md#r-e3cb902af5e175) · [Jump](Evidence/sources.md#r-6fcf84640b4ee0) · [Checkpoint](Evidence/sources.md#r-ef01e6f976d949) · [View](Evidence/captures.md#r-6b1de11ed3b553) |
| [Last Isle · tab switch](Evidence/runs.md#r-524d14b63b9a6b) | Two writes were denied, including a mute change. The award remained pending across a tab change. Retry confirmed Last Isle and mute. Reopening restored both. | [Recovery](Evidence/sources.md#r-802ae7db02aa8b) · [Retry](Evidence/captures.md#r-c62491f501a825) · [Reopen](Evidence/sources.md#r-23319ded574b10) |
| [Last Isle · graphics loss](Evidence/runs.md#r-ba4803b429327f) | With three saved, a rejected fourth remained pending. Retrying during forced graphics loss confirmed four without advancing play. Graphics recovered to pause. Four reopened. | [Recovery](Evidence/sources.md#r-600c3fd6f469a6) · [Retry](Evidence/captures.md#r-4f520b9dc3365a) · [Reopen](Evidence/sources.md#r-a43be3cf2e9120) |
| [Last Isle · leave pending](Evidence/runs.md#r-d153e20c98c60c) | Closed the disposable profile with Last Isle earned and unconfirmed. The same profile reopened with its three earlier crests. The fourth was absent. | [Before](Evidence/captures.md#r-b66bda426f3979) · [After](Evidence/sources.md#r-682cb1c25c5680) |
| [Last Isle · rollback](Evidence/runs.md#r-7f1e2847493d4e) | The write completed. The test restored the exact three-crest payload before the second read. The game kept the award pending until retry. Four reopened. | [Trace](Evidence/sources.md#r-ea7aca3cdfd32b) · [Unconfirmed](Evidence/captures.md#r-0d31e17d11ebb1) · [Saved](Evidence/captures.md#r-61fe9d8c8e318e) · [Reopen](Evidence/sources.md#r-cea5edafd230ce) |
| [Last Isle · written](Evidence/runs.md#r-8db47b97970d44) | The write completed but its first readback failed. A second read matched the submitted data and confirmed the fourth crest without a retry. Four reopened. | [Trace](Evidence/sources.md#r-e6fc1c663b21e0) · [Unconfirmed](Evidence/captures.md#r-259240098da27b) · [Saved](Evidence/captures.md#r-d45ab7909b6594) · [Reopen](Evidence/sources.md#r-e655daab0cf4d5) |
| [Last Isle · lost](Evidence/runs.md#r-cc6294ee35f74f) | The write was lost and the initial readback failed. The second read found the three-crest payload. The award stayed pending until retry. Four reopened. | [Trace](Evidence/sources.md#r-e429138fea4336) · [Unconfirmed](Evidence/captures.md#r-b8cd0a5960123e) · [Saved](Evidence/captures.md#r-b037f0653f7bbc) · [Reopen](Evidence/sources.md#r-bfd0028c3c364c) |

A rejected write and an unconfirmed write have different implications. In the written case, four IDs were already stored when the game counted three confirmed. In the lost case, the same warning accompanied only three stored IDs. The rollback restored the previous three before the second read. The checks above let that second read finish.

All of these cases used disposable browser profiles. A synthetic rollback, forced graphics interruption and script-driven controller input have separate limits. They do not establish resilience to an actual device shutdown, operating system eviction, network loss or natural player errors.

<a name="early-exit"></a>
## Closing before confirmation

**Technically verified · two Smart Follow cases in desktop Chrome.** With Last Isle earned, the harness caused the first verification read to fail. It closed only the disposable browser profile while the warning was visible, before another simulation frame, without retry. On one run the fourth ID had been written. On the other the write was dropped. The reopened title and the courtyard exactly matched the bytes already in storage in both cases.

| Case | Earned | Confirmed on card | In storage | Reopened | Evidence |
| --- | --- | --- | --- | --- | --- |
| [Write landed](Evidence/runs.md#r-9a6983dd6ebfdf) | 4 | 3 | 4 | 4 | [Before closure](Evidence/captures.md#r-6bdc42d796747d) · [Title](Evidence/sources.md#r-7fdbde7408b22e) · [New session](Evidence/captures.md#r-5e69c28fc27ecb) |
| [Write lost](Evidence/runs.md#r-d87046f1e49796) | 4 | 3 | 3 | 3 | [Before closure](Evidence/captures.md#r-37ff8f468a43fa) · [Title](Evidence/sources.md#r-bc2238765cf9e8) · [New session](Evidence/captures.md#r-9007439c53a165) |

The message was the same in both cases. Treat an unconfirmed save as uncertain and retry before leaving. A closed browser profile is distinct from physical power loss. No native prompt was tested.

**Free · In progress.** Reusing the earlier Smart Follow input recording in Free missed the first entry. Both attempts stopped in the courtyard with zero crests, before Last Isle and the controlled read failure. No Free result is claimed for this closing interval. Broader qualification is paused. [Written attempt](Evidence/runs.md#r-43bb2f76a94677) · [Lost attempt](Evidence/runs.md#r-11150c2ee74de7) · [Structured evidence](Records/dd75404-d5d4474f/Early-exit.json)

## What remains open

- Ask players to distinguish the two one-crest sets by their feathers and tiles. Repeat with more mixed sets and both phone orientations. [34](Checks.md#case-34) · [35](Checks.md#case-35) · [676](Checks.md#case-676).
- Have a new player read the states aloud before closing and verify the prediction after returning. Check the hero pose, upper wing and beacon on the real display.
- Repeat on both phones and with a physical controller. Include real suspension, rotation, an actual departure prompt where supported and an interruption during the reveal. Record audio, focus, safe areas and heat.

[Qualification](Qualification.md) · [Save tests](../../src/game/tests) · [Campaign](../../src/game/content/campaign.ts) · [Ending](../../src/components/game/victory.tsx)
