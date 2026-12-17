import type { CameraMode } from "@/game/camera-control";
import { m2Context } from "@/game/content/m2-context";
import { Input, setTouchMove } from "@/game/input";
import { m2Campaign } from "@/game/m2-routes";
import type { CampaignContext } from "@/game/progression";
import { applyRecordedCommand, captureTick, createRecorder } from "@/game/replay-recording";
import { Sim } from "@/game/sim";

// A fixed stick track for each live camera. Reuse the 6,508 authored button
// timings, including pauses, wall kicks and gate interactions. Encode changes
// of stick basis in radians at one-based ticks instead of repeating thousands
// of vectors. These are recorded inputs. Never read the running camera to
// correct the route, and never write position, velocity, progress or geometry.
const stickBasis = new Map<number, number>([
  [932, .02], [934, .04], [936, .06], [938, .08], [1011, .1], [1019, .14],
  [1022, .16], [1025, .18], [1028, .2], [1033, .22], [1036, .24], [1177, .2],
  [1180, .18], [1183, .16], [1186, .14], [1189, .12], [1194, .1], [1445, .08],
  [1448, .04], [1463, .02], [1535, 0], [1551, -.02], [1554, -.04], [1582, -.06],
  [1770, -.08], [1773, -.1], [1776, -.12], [1779, -.14], [1782, -.16], [1789, -.18],
  [1793, -.2], [1797, -.22], [1800, -.24], [1803, -.26], [1805, -.28], [1811, -.3],
  [1816, -.32], [1819, -.34], [2013, 0], [2355, -.12], [2429, -.04], [2473, .04],
  [2493, .1], [2520, .12], [2622, .22], [2658, .2], [2754, 0], [2775, -.08],
  [2779, -.14], [2782, -.16], [2785, -.18], [2790, -.2], [2793, -.22], [2800, -.24],
  [2803, -.26], [2809, -.28], [2816, -.3], [3075, -.28], [3078, -.26], [3081, -.24],
  [3084, -.22], [3087, -.2], [3092, -.18], [3097, -.16], [3144, 0], [3357, -.2],
  [3401, -.18], [3500, .08], [3759, .1], [3879, .08], [3991, .12], [4112, .28],
  [4140, .42], [4183, .48], [4272, 0], [4738, -.06], [4820, -.4], [4912, -.38],
  [4976, -.36], [5012, -.38], [5043, -.36], [5264, -.44], [5315, -.56],
  [5366, -.88], [5486, 0], [5795, .22], [5902, 0], [6373, .22],
]);
const followTurns = new Map<number, number>([
  [105, .7814230982], [261, 0], [757, .7814230982], [913, 0], [2115, .7814230982],
  [2295, 0], [4374, -.7814230982], [4554, 0], [5588, 1.5289048251], [5628, 0],
  [5795, -1.5678068961], [5902, 0], [6004, .7814230982], [6184, 0], [6373, -1.569651695],
]);
const directions = new Set(["KeyW", "KeyS", "KeyD", "KeyA", "ArrowLeft"]);

// Alternate device fixtures can feed the same stick and button timings
// through Input's ordinary polling path. No simulation state is exposed.
type Drive = (input: Input, x: number, y: number, keys: readonly string[], tick: number) => void;

export function cameraCampaign(
  mode: CameraMode, observe?: (sim: Sim, tick: number) => void, drive?: Drive, context: CampaignContext = m2Context,
) {
  const memory = new Map<string, string>();
  const storage = () => ({
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => { memory.set(key, value); },
  });
  const sim = new Sim(storage, mode, context);
  const input = new Input();
  const recorder = createRecorder(sim, storage);
  const release = () => {
    input.cancelAll();
    if (drive) {
      // Observe a neutral device between menu actions, even when the
      // next press falls on the first simulation tick after the dialog.
      drive(input, 0, 0, [], 0);
      input.beginFrame();
    }
  };
  let basis = 0, turn = 0;
  try {
    for (const [index, { command, menu, keys }] of m2Campaign.tickInputs.entries()) {
      const tick = index + 1;
      const action = command ?? menu;
      if (action) {
        if (!applyRecordedCommand(sim, action)) throw new Error(`${mode}: invalid ${action} at tick ${tick}`);
        release();
        recorder.command(action);
      }
      const before = sim.mode, course = sim.level.id, confirm = sim.pendingConfirm;
      basis = stickBasis.get(tick) ?? basis;
      if (mode === "smart") turn = followTurns.get(tick) ?? turn;
      const x = Number(keys.includes("KeyD")) - Number(keys.includes("KeyA") || keys.includes("ArrowLeft"));
      const y = Number(keys.includes("KeyW")) - Number(keys.includes("KeyS"));
      const direction = Math.atan2(x, y) + basis + turn;
      const right = x || y ? Math.sin(direction) : 0;
      const forward = x || y ? Math.cos(direction) : 0;
      const buttons = keys.filter((key) => !directions.has(key));
      if (drive) drive(input, right, forward, buttons, tick);
      else {
        setTouchMove(right, forward);
        input.applyReplayKeys(buttons);
      }
      input.beginFrame();
      const captured = captureTick(input, true);
      sim.step(1 / 60, true, input);
      recorder.tick(captured);
      if (before !== sim.mode || course !== sim.level.id || confirm !== sim.pendingConfirm) release();
      input.clearEdges();
      observe?.(sim, tick);
    }
    return recorder.finish();
  } finally {
    input.cancelAll();
    input.dispose();
  }
}
