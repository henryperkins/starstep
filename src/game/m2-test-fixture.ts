import { m2Context } from "@/game/content/m2-context";
import { Input } from "@/game/input";
import type { CourseId, Spawn } from "@/game/levels";
import type { CampaignContext } from "@/game/progression";
import { Sim } from "@/game/sim";

Object.assign(globalThis, { window: new EventTarget(), document: new EventTarget() });

export function courseFixture(course: CourseId, pos?: Omit<Spawn, "yaw">, context: CampaignContext = m2Context) {
  const storage = new Map<string, string>();
  let denial = false;
  const access = () => ({
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (denial) throw new Error("storage denied");
      storage.set(key, value);
    },
  });
  const sim = new Sim(access, "smart", context);
  const input = new Input();
  sim.start();
  if (course !== "keep") sim.load(course, false);
  if (pos) Object.assign(sim.player.pos, pos);
  function tick(keys: string[] = [], count = 1) {
    for (let i = 0; i < count; i++) {
      input.setOverride(keys);
      input.beginFrame();
      sim.step(1 / 60, true, input);
      input.clearEdges();
    }
  }
  return { sim, input, tick, storage, access, denyWrites: (value: boolean) => { denial = value; } };
}
