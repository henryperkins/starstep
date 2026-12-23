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
/** How far above or below Pip's feet somebody can be and still count as beside Pip. The ledge over Burr is 1.1 up, and hides Burr. */
const step = 1;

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
  /** Whether they have something new to say. */
  news(who: Who, on: boolean): void;
  /** Every talk Pip has heard to the end. */
  heard(talks: ReadonlySet<string>): void;
  /** Pip's answer to somebody. */
  shake(): void;
  /** Whom the picture should show beside Pip, with each bubble. Null when the talk is over. */
  face(at: Place["at"] | null): void;
};

export function createStory(stage: Stage, record = openRecord()) {
  let talk: { id: string; place: Place; lines: readonly Line[]; at: number; epoch: number; line: View["line"] } | null = null;
  const prepared = new Set<string>();

  /** A menu, a gate or a knock comes before a chat. */
  const free = (sim: Sim) => sim.mode === "play" && !sim.pendingConfirm && sim.player.action !== "hurt" &&
    !useHud.getState().prompt;

  const near = ({ level, player: { pos } }: Sim, { who, land, at: [x, , z] }: Place, within: number) =>
    land === level.id && Math.hypot(pos.x - x, pos.z - z) <= within && stage.standing(who);
  const beside = (sim: Sim, place: Place, within: number) => near(sim, place, within) &&
    !(sim.player.grounded && Math.abs(sim.player.pos.y - TUNE.halfY - place.at[1]) > step);

  /** What everybody here would say next. */
  const find = (sim: Sim, here: (place: Place) => boolean) => PLACES.filter(here).flatMap(place => {
    const next = nextTalk(TALKS, place.who, place.land, sim.found, record.heard);
    return next ? [{ place, ...next }] : [];
  });

  /** A sign goes over everybody in this land with something new to say, until they are saying it. */
  function announce(sim: Sim) {
    for (const place of PLACES) {
      if (place.land !== sim.level.id) continue;
      const next = nextTalk(TALKS, place.who, place.land, sim.found, record.heard);
      stage.news(place.who, sim.mode === "play" && !sim.pendingConfirm && next?.again === false && talk?.place !== place);
    }
    stage.heard(record.heard);
  }

  /** Everybody nearby gets their recordings ready, with the line they would say after. */
  function prepare(sim: Sim) {
    if (sim.mode !== "play") return;
    const clips = find(sim, place => near(sim, place, reach.near)).flatMap(({ talk, lines }) => talk.again ? [...lines, talk.again] : lines)
      .map(line => line.audio).filter(clip => !prepared.has(clip));
    if (!clips.length) return;
    for (const clip of clips) prepared.add(clip);
    stage.prepare(clips);
  }

  // Nobody stands so near somebody else that Pip could be beside both.
  const offered = (sim: Sim) => free(sim) && sim.player.grounded ? find(sim, place => beside(sim, place, reach.talk))[0] : undefined;

  function say(at: number) {
    if (!talk) return;
    const { id, lines, place } = talk, { text, audio } = lines[at];
    talk.at = at;
    talk.line = { id: audio, name: NAMES[place.who].full, text };
    // Showing the last bubble is what counts. Leave before it and they start again.
    if (at === lines.length - 1) record.hear(id);
    stage.say(audio);
    stage.face(place.at);
  }

  function close() {
    if (!talk) return;
    talk = null;
    stage.hush();
    stage.face(null);
  }

  return {
    /** Call straight after each step, while the press that step used can still be read. */
    tick(sim: Sim, pressed: boolean) {
      if (talk && !(free(sim) && sim.effectEpoch === talk.epoch && beside(sim, talk.place, reach.leave))) close();
      else if (pressed && talk) {
        if (talk.lines[talk.at].pip) stage.shake();
        if (talk.at < talk.lines.length - 1) say(talk.at + 1);
        else close();
      } else if (pressed) {
        const next = offered(sim);
        if (next) {
          const { place, talk: { id }, lines } = next;
          talk = { id, place, lines, at: 0, epoch: sim.effectEpoch, line: null };
          say(0);
        }
      }
      announce(sim);
      prepare(sim);
      if (talk) {
        const { lines, at, line } = talk;
        show(lines[at].button ?? (at < lines.length - 1 ? "Next" : "Done"), line);
        return;
      }
      const next = offered(sim);
      show(next ? `Talk to ${NAMES[next.place.who].short}` : null);
    },
    /** For moments when no step runs: a hidden page, lost graphics, the end of the game. */
    interrupt() {
      close();
      show(null);
      for (const { who } of PLACES) stage.news(who, false);
    },
  };
}
