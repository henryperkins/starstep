import type { CourseId } from "@/game/levels";
import type { Preset } from "@/game/graphics";
import type { Sim } from "@/game/sim";

export function breezeAt(x: number, z: number, time: number) {
  const phase = time * 1.37 - x * 0.35 - z * 0.23;
  return 0.16 * Math.sin(phase * 2.1) + 0.84 * Math.max(0, Math.sin(phase));
}

export const density = {
  performance: { particles: 12, marks: 5, visitors: 3, motes: 8 },
  balanced: { particles: 20, marks: 9, visitors: 7, motes: 16 },
  high: { particles: 28, marks: 14, visitors: 12, motes: 24 },
} satisfies Record<Preset, Record<string, number>>;

export function seedStream(seed: number) {
  // A missing course seed must fail, not silently coerce to stream zero.
  if (!Number.isInteger(seed)) throw new RangeError(`invalid presentation seed: ${seed}`);
  let value = seed >>> 0;
  return () => (value = (Math.imul(value, 1664525) + 1013904223) >>> 0) / 4294967296;
}

const seeds: Record<CourseId, number> = { keep: 731, meadow: 437, ember: 59, clouds: 941, crown: 613 };

/** Observes rendered play. Never writes to the simulation or advances while held. */
export class PresentationClock {
  private title = 0;
  private course = 0;
  time = 0;
  dt = 0;
  running = false;
  random = seedStream(seeds.keep);

  enter(id: CourseId) {
    this.course = this.time = this.dt = 0;
    this.running = false;
    this.random = seedStream(seeds[id]);
  }

  step(sim: Pick<Sim, "mode" | "pendingConfirm">, elapsed: number) {
    this.running = (sim.mode === "play" || sim.mode === "title") && !sim.pendingConfirm;
    this.dt = this.running && Number.isFinite(elapsed) ? Math.min(0.05, Math.max(0, elapsed)) : 0;
    if (sim.mode === "title") this.title += this.dt;
    else this.course += this.dt;
    this.time = sim.mode === "title" ? this.title : this.course;
  }
}
