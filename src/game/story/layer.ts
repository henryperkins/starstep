import { create } from "zustand";
import { TUNE, type Sim } from "@/game/sim";
import { useHud } from "@/game/store";
import { openRecord } from "@/game/story/record";
import { NAMES, PLACES, TALKS, type Line, type Place, type Who } from "@/game/story/script";
import { nextTalk } from "@/game/story/talk-rule";

// The story reads the game after each step and never writes to it. The same
// input leaves the same run, whether or not anybody was spoken to.

/** Units along the ground, so a jump on the spot changes nothing. */
const reach = { talk: 2.2, leave: 3, near: 8 };
/** How far above or below Pip's feet somebody can be and still count as beside Pip. */
const step = 1.5;

type View = {
  /** What the interact button would do now. Null leaves it to the gates. */
  button: string | null;
  line: { id: string; name: string; text: string } | null;
};
export const useStory = create<View>(() => ({ button: null, line: null }));

function show(button: string | null, line: View["line"] = null) {
  const now = useStory.getState();
  if (now.button !== button || now.line !== line) useStory.setState({ button, line });
}

export type Stage = {
  /** Whether they can be seen. Nobody talks while loading, after a failure or in the Before view. */
  standing(who: Who): boolean;
  prepare(clips: readonly string[]): void;
  /** Also cuts off the line before it. */
  say(clip: string): void;
  hush(): void;
};

export function createStory(stage: Stage, record = openRecord()) {
  let talk: { place: Place; lines: readonly Line[]; at: number; hear?: string; epoch: number; line: View["line"] } | null = null;
  let prepared = "";

  /** A menu, a gate or a knock comes before a chat. */
  const free = (sim: Sim) => sim.mode === "play" && !sim.pendingConfirm && sim.player.action !== "hurt" &&
    !useHud.getState().prompt;

  function beside({ level, player: { pos, grounded } }: Sim, { who, land, at: [x, y, z] }: Place, within: number) {
    return land === level.id && Math.hypot(pos.x - x, pos.z - z) <= within &&
      !(grounded && Math.abs(pos.y - TUNE.halfY - y) > step) && stage.standing(who);
  }

  function find(sim: Sim, within: number) {
    for (const place of PLACES) {
      const next = beside(sim, place, within) && nextTalk(TALKS, place.who, place.land, sim.found, record.heard);
      if (next) return { place, ...next };
    }
  }

  const offered = (sim: Sim) => free(sim) && sim.player.grounded ? find(sim, reach.talk) : undefined;

  function say(at: number) {
    if (!talk) return;
    const { lines, place, hear } = talk, { text, audio } = lines[at];
    talk.at = at;
    talk.line = { id: audio, name: NAMES[place.who].full, text };
    // Showing the last bubble is what counts. Leave before it and they start again.
    if (hear && at === lines.length - 1) record.hear(hear);
    stage.say(audio);
  }

  function close() {
    if (!talk) return;
    talk = null;
    stage.hush();
  }

  return {
    /** Call straight after each step, while the press that step used can still be read. */
    tick(sim: Sim, pressed: boolean) {
      if (talk && !(free(sim) && sim.effectEpoch === talk.epoch && beside(sim, talk.place, reach.leave))) close();
      else if (pressed && talk) {
        if (talk.at < talk.lines.length - 1) say(talk.at + 1);
        else close();
      } else if (pressed) {
        const next = offered(sim);
        if (next) {
          const { place, talk: { id, lines, again }, again: repeat } = next;
          talk = { place, lines: repeat ? [again] : lines, at: 0, hear: repeat ? undefined : id, epoch: sim.effectEpoch, line: null };
          say(0);
        }
      }
      if (talk) {
        show(talk.at < talk.lines.length - 1 ? "Next" : "Done", talk.line);
        return;
      }
      const next = offered(sim);
      show(next ? `Talk to ${NAMES[next.place.who].short}` : null);
      const soon = sim.mode === "play" ? next ?? find(sim, reach.near) : undefined;
      if (soon && soon.talk.id !== prepared) {
        prepared = soon.talk.id;
        stage.prepare([...soon.talk.lines, soon.talk.again].map(line => line.audio));
      }
    },
    /** For moments when no step runs: a hidden page, lost graphics, the end of the game. */
    interrupt() {
      close();
      show(null);
    },
  };
}
