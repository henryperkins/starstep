# STARSTEP audio

Open Settings from the title screen or Pause. Test sound plays two notes through Sound effects. If that channel is at zero, it uses Music. The test respects mute and Master volume. A blocked controller start asks for one tap or key press. The browser can produce an audio signal even if the operating system has no active speakers or headphones.

## Mix and lifecycle

M3 stores Master volume, mute, Music and Sound effects in [Save V2 settings](../../src/game/m3-persistence.ts). Music and Sound effects default to 65% and 100%. M2’s legacy values live in V1 preferences, the game save and the versioned mix record at `PREFS_KEY + "-mix"`. Changing the mix or testing audio leaves recorded simulation commands intact.

- Title and Settings start no background track. A direct Start, Resume or Test sound can activate Web Audio. Gameplay events that occur while the browser has audio suspended are discarded.
- Skykeep and Meadow Rise use their own scores. Ring Isles, Ember Stair and Crown of Skykeep have no score loop. **Nature sounds** in [Graphics → Scenery](../../docs/STARSTEP-Graphics-Update.md#how-effects-scale) enables ambient air, Ember’s crackle near the lava and spring contact splashes through Sound effects. The distance-based fountain loop and gameplay cues are separate from that switch.
- Changing course keeps the previous music playing until the next loop is decoded. The two gain ramps overlap for 180 ms. Pause fades out and stores the position in the phrase. Earning a crest lowers the music during the reward. Hiding the game disconnects the old graph and suspends its clock. A deliberate resume rebuilds the graph.
- The game uses one context with separate gains for the two channels feeding the master. The shared bank layers soft or firm contact sounds onto Pip's procedural movement. The fountain follows distance to the actual pool in Skykeep. A missing bank leaves procedural cues available. A missing score leaves the game playable and can retry after resuming.

## Source and reproduction

The two original scores share the four-note G, B, A, D motif. Skykeep uses a 600 ms beat with bells and soft keys. Meadow Rise uses a 540 ms beat with a wooden mallet voice and plucked accompaniment. Both have eight bars and loop using the Web Audio clock. The encoded files include 120 ms of wraparound on each side of the musical phrase.

| File under `src/game/music/` | Content | Encoded bytes |
| --- | --- | ---: |
| `skykeep.mp3` | 19.2 s Skykeep loop | 97,676 |
| `meadow.mp3` | 17.28 s Meadow Rise loop | 88,076 |
| `foley.mp3` | 4.8 s fountain plus two 200 ms boot sounds | 22,124 |

The initial Skykeep audio files total 119,800 bytes. The web build requests no audio files on the title screen. The local single-file review embeds all three assets to work without an audio service. Neither build needs an ElevenLabs key.

Use Node and an FFmpeg build with libmp3lame to regenerate the assets. FFmpeg 7.1 and Node 22.17.0 were used for these encodes. The score script writes 48 kHz mono WAV masters and separate melody, harmony, rhythm and air stems under `artifacts/game-qa/audio-masters/`. The MP3 files use 24 kHz mono at 40 kb/s for music and 32 kb/s for the effects bank. FFmpeg is only needed for authoring.

```sh
node scripts/audio/score.mjs
node scripts/audio/foley.mjs
node --test scripts/audio/score.test.mjs
npm run test:game
```

Both scripts accept an optional final path to the FFmpeg executable. After editing a reviewed game input, update its preview hash in `scripts/stage7-assets/playable-art.json`. The signed game and graybox baselines stay separate.

## Sound sources

The game sound bank is synthesized by `scripts/audio/foley.mjs`. Filtered noise and short resonances produce the fountain loop. Two shaped impacts give hard and soft surfaces distinct boot sounds.

The local audio study used fountain and boot recordings from [ElevenLabs Sound Effects v2](https://elevenlabs.io/sound-effects).

The game synthesizes the jump voice, tones, impact accents, rewards and other cues during play.

## Playback checks

1. Start with fresh storage and confirm the title is silent. Test sound should play a two-note chime without saving. Verify keyboard, controller and touch navigation.
2. Set Master volume to zero, then set both channels to zero with Master above zero. Pause should point to Settings in each case. Restore one channel at a time, reload and check the levels.
3. Approach and leave the fountain. Jump on grass and wood, collect coins and a crest. Check that Music alone has no footsteps and Sound effects alone has no melody.
4. Enter Meadow Rise, return to Skykeep, pause mid-phrase, resume and hide the page. Check that incidental input after returning does not restart the clock.
5. Start with a controller before any browser gesture. Where playback is blocked, one direct input should start the current audio without replaying earlier jumps. Press and hold Enable sound in Pause. Releasing the button must leave sound on.
