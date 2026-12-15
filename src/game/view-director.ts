import type { World } from "@/game/render";
import type { Sim } from "@/game/sim";
import { PhotoCamera, introSeconds } from "@/game/photo-camera";
import { useViewing, type Controls, type ViewKind } from "@/game/viewing";
import { useScenery } from "@/game/scenery";

export function directViews(world: World, sim: Sim, cancel: () => void, blocked: () => boolean) {
  let shot: { kind: ViewKind; lens: PhotoCamera; elapsed: number } | undefined;

  function exit() {
    if (!shot) return;
    shot = undefined;
    cancel();
    useViewing.setState({ mode: null });
  }

  function enter(kind: ViewKind) {
    if (shot || blocked() || sim.pendingConfirm || sim.mode !== (kind === "photo" ? "pause" : "play")) return;
    cancel();
    if (kind === "intro") world.sync(sim, 0);
    const lens = new PhotoCamera(world.camera, sim.player.pos, world.viewBounds(sim));
    if (!lens.ready) return;
    shot = { kind, lens, elapsed: 0 };
    useViewing.setState({ mode: kind });
  }

  const controls: Controls = {
    open: () => enter("photo"),
    exit,
    adjust(action, x, y) {
      if (shot?.kind === "photo" && !blocked()) shot.lens.move(action, x, y);
    },
    async save() {
      if (shot?.kind !== "photo" || blocked()) return false;
      try {
        const file = await world.capture(sim, shot.lens.camera);
        if (!file) return false;
        const url = URL.createObjectURL(file);
        const link = document.createElement("a");
        link.href = url;
        link.download = "STARSTEP-" + sim.level.id + "-" + Date.now() + ".png";
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        return true;
      } catch {
        return false;
      }
    },
  };
  useViewing.setState({ controls });

  return {
    active: () => !!shot,
    intro() {
      if (useScenery.getState().introductions && !sim.checkpointRank) enter("intro");
    },
    resize() {
      if (!shot) return;
      shot.lens.resize(world.camera.aspect);
      if (!shot.lens.ready) exit();
    },
    interrupt() {
      // A photo was already paused. Keep its controls for restoration. A
      // course interruption always returns to an explicit Resume action.
      if (shot?.kind === "intro") exit();
    },
    render(delta: number) {
      if (!shot) return;
      const { kind, lens } = shot;
      if (kind === "intro") {
        lens.intro(sim.level.id, shot.elapsed, sim.reducedMotion);
        shot.elapsed += Math.min(0.05, Math.max(0, delta));
      }
      world.render(sim, lens.camera);
      if (kind === "intro" && shot.elapsed >= introSeconds) exit();
    },
    dispose() {
      shot = undefined;
      if (useViewing.getState().controls === controls) useViewing.setState({ controls: null, mode: null });
    },
  };
}
