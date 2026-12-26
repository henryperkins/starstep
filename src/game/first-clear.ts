import { recorder, sha } from "@/game/m3-replay";
import { crownTraversal, sectionRoute, type SectionTick } from "@/game/m3-routes";
import { replayDigest } from "@/game/replay-recording";

/** Independent reference for the first timed tour in the mounted game.
 * The four main recordings use other prefixes, including the Meadow ring. */
export async function firstClear() {
  const prefix = sectionRoute("integrated").tickInputs;
  const run = await recorder();
  const finish: SectionTick[] = [];
  try {
    await run.play(prefix);
    for (const frame of crownTraversal(run.sim)) {
      finish.push(frame);
      await run.play([frame]);
      while (run.view()) {
        const command = run.view() === "victory" ? "credits" : "exit";
        await run.act({ type: "menu", command });
      }
    }
    const trace = run.finish();
    if (trace.result !== "resolved" || !trace.end.save?.completed || trace.end.save.stars.length !== 16 ||
        trace.end.snapshot.course !== "keep" || trace.end.snapshot.mode !== "play") throw Error("Incomplete first clear");
    const all = [...prefix, ...finish];
    return { ticks: all.length, finishTicks: finish.length, finishSHA256: sha(finish), inputsSHA256: sha(all),
      traceDigest: replayDigest(all), awards: trace.events.flatMap(e => e.award ? [{ id: e.award, tick: e.tick }] : []),
      displays: trace.events.flatMap(e => e.display ?? []), save: trace.end.save };
  } finally { run.dispose(); }
}
