import assert from "node:assert/strict";
import { test } from "node:test";
import { ALL_STAMPS, COURIER_KEY } from "@/game/courier-record";
import { CourierSchool } from "@/game/courier-school";
import { useHud } from "@/game/store";
import { courseFixture, memoryStorage } from "@/game/test-fixture";
import { A, C, D, F, J, S, W, support } from "@/game/tests/simulation/courier-inputs";

// One continuous input recording. Durations are 60 Hz ticks. A number
// releases the keys, [duration, ...keys] holds a chord. The waits include
// the two moving stops. No station placement, forced landings or time resets.
type Stroke = number | [number, ...string[]];

for (const reduced of [false, true]) {
  test(`From Start through twelve stations and home with all nine stamps (reduced motion ${reduced})`, t => {
    const f = courseFixture("keep");
    t.after(() => f.input.dispose());
    const { sim } = f, p = sim.player, epoch = sim.effectEpoch;
    sim.setCameraMode("free");
    sim.setSystemReducedMotion(reduced);
    const saved = memoryStorage(), sounds: string[] = [], stamps: string[] = [];
    const school = new CourierSchool(sim, saved, {
      stamp: () => sounds.push("stamp"), bell: () => sounds.push("bell"), ferry: kind => sounds.push(kind),
    });
    let last = useHud.getState().stamp;
    let tick = 0;
    function run(leg: string, piece: number, ...moves: Stroke[]) {
      for (const move of moves) {
        const [frames, ...keys] = typeof move === "number" ? [move] as const : move;
        for (let n = 0; n < frames; n++) {
          if (sim.mode === "crest") sim.continueFromCrest();
          const practice = sim.practiceInstance;
          f.tick(keys);
          school.afterStep(sim, practice);
          tick++;
          if (p.health !== 8 || p.pos.y < 0 || sim.effectEpoch !== epoch ||
              (sim.mode !== "play" && sim.mode !== "crest") || sim.pendingConfirm) {
            assert.fail(`${leg}, tick ${tick}, ${p.action} with ${p.health} hearts`);
          }
          const { stamp } = useHud.getState();
          if (stamp && stamp !== last) stamps.push(stamp.id);
          last = stamp;
        }
      }
      assert.ok(p.grounded && p.support === support(piece), `${leg} at ${tick}, ${p.action} on ${p.support}`);
    }

    run("approach from spawn", 0, 67, [100, D], 16, [2, A], 7, [12, W], 16, [2, S], 7);
    run("jump onto step 9", 9, [8, D], [16, D, J], 16);
    run("hold to Lookout", 10, 35, [8, W], [10, W, J], [11, W], 16);
    run("reach first pad", 11, [24, D], 31, [15, A], 19, [5, D], 12, [57, S], 16, [2, W], 7, [6, D], [11, D, J], 16);
    run("long jump to 12 and coast off", 0, [5, D], 12, [3, D], 9, [4, W], 10, [2, W], 37, [14, W], [1, W, C, J], [18, W, J], 36);
    run("walk into low pair", 0, [4, D], 10, [64, W], 16, [3, S], 9);
    run("alternate low kicks", 0, [6, A], [2, A, J], [7, A], [1, D, J], [19, D], [1, A, J], 25);
    run("enter yard", 21, [38, S], 16, [2, W], 7, [63, D], 16, [2, A], 7, [74, W], 16, [2, S], 37);
    run("pull onto block", 72, [15, W], [32, W, J], [18, W], 4);
    run("step down and circle to lane", 83, [283, S], 16, [2, A], 7, [7, D], [11, D, J], 16, [5, D], 12, [3, D], 40);
    run("long jump across 3.8", 84, [19, W], [1, W, C, J], [23, W, J], 28);
    run("dive across 6.4 and slide off", 21, [11, S], 16, [2, W], 37, [38, W], [21, W, J], [1, W, F], [20, W], 52);
    run("pound wax", 75, [45, D], 16, [3, A], 9, [56, W], 16, [2, S], 42, [12, J], [1, C], 6);
    run("backflip onto balcony", 74, 31, [9, S], 11, [1, C, J], [29, W, J], 16);
    run("follow runway and grab", 76, [145, S], 16, [2, W], 7, [46, D], 16, [2, A], 7, [22, W], [26, W, J], [14, W], [26, W, J], [22, W], [26, W, J], [29, W], 4);
    run("enter shaft", 21, [34, S], 18, [4, W], 10, [48, D], 16, [2, A], 7, [42, W], 16, [2, S], 7);
    run("four kicks", 77, [5, A], [8, A, J], [4, A], [13, D, J], [11, D], [13, A, J], [11, A], [13, D, J], [11, D], [13, A, J], [13, A], 16);
    run("jump to roof", 82, [1, J], 13, [34, W, J], 16);
    run("descend west and ring manually", 79, [5, W], 12, [23, A], 33, [17, D], 16, [2, A], 7, [12, D], [14, D, J], 16, [13, D], 16, [2, A], 7, [6, W], 45, [13, J], 22);
    run("walk down the lattice", 21, [5, S], 12, [2, S], 7, [132, A], 16, [2, D], 7, [43, S], 33, [17, W], 16, [3, S], 9);
    run("graduate on the lattice", 73, 50, [138, W], 4);
    run("cross top of arch", 33, 135, [17, W], 16, [2, S], 7, [75, A], 16, [3, D], 9);
    run("board westbound", 86, 333, [11, W], [13, W, J], [12, W], 40);
    run("jump onto castle", 1, 219, [6, A], [13, A, J], [12, A], 16);
    run("board eastbound", 86, [3, A], 9, [3, W], 462, [9, D], [12, D, J], [22, D], 33);
    run("return to arch", 33, 207, [6, S], [13, S, J], [22, S], 16);
    run("drop to the walk", 0, [7, A], 16, [3, A], 198, [70, W], 16, [3, S], 9);
    run("under arch 33", 0, [63, S], 16, [2, W], 7);
    run("walk home", 0, [55, S], 16, [2, W], 7, [130, A], 16, [2, D], 7, [181, S], 16, [2, W], 7, [62, A], 16, [2, D], 7);
    run("come to rest", 0, 150);

    assert.deepEqual(stamps, ["high", "long", "wall", "ledge", "dive", "pound", "back", "triple", "climb"]);
    assert.deepEqual(sounds.filter(s => s === "board" || s === "bell"), ["bell", "bell", "board", "board"]);
    assert.equal(school.view.mask, ALL_STAMPS);
    const book = saved()?.getItem(COURIER_KEY);
    assert.ok(book);
    assert.equal(JSON.parse(book).mask, ALL_STAMPS);
    assert.deepEqual(f.access.initial?.stars, ["keep-lookout"]);
    assert.ok(Math.hypot(p.pos.x, p.pos.z - 16) < 0.15 && p.action === "idle");
  });
}
