import type { World } from "@/game/render";
import type { Sim } from "@/game/sim";
import { PhotoCamera, introSeconds } from "@/game/photo-camera";
import { useViewing, type Controls, type EndingView } from "@/game/viewing";
import { useScenery } from "@/game/scenery";
import { frameRestoration, revealSeconds } from "@/game/victory";

export function directViews(world: World, sim: Sim, cancel: () => void, blocked: () => boolean) {
  let shot: { kind: "intro" | "photo"; lens: PhotoCamera; elapsed: number } | undefined;
  let ending: { kind: EndingView; elapsed: number; lens?: World["camera"] } | undefined;

  function show(kind: EndingView) {
    cancel();
    ending = { kind, elapsed: 0, lens: ending?.lens };
    useViewing.setState({ mode: kind });
  }

  function close() {
    if (!shot && !ending) return;
    shot = undefined;
    ending = undefined;
    cancel();
    useViewing.setState({ mode: null });
  }

  function exit() {
    if (ending?.kind === "reveal") return show("victory");
    // Finishing with the sixteenth crest earns two independent moments.
    if (ending && sim.mode === "play" && sim.takeCelebration() === "complete") return show("complete");
    close();
  }

  function enter(kind: "intro" | "photo") {
    if (shot || ending || blocked() || sim.pendingConfirm || sim.mode !== (kind === "photo" ? "pause" : "play")) return;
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
    credits() {
      const { finale } = sim.context.campaign;
      if (!finale || !sim.durableFound.has(finale) || blocked() || sim.pendingConfirm || shot) return;
      if (ending?.kind === "victory" || (!ending && sim.mode === "pause")) show("credits");
    },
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
    active: () => !!shot || !!ending,
    ending: () => !!ending,
    celebrate() {
      if (shot || ending || blocked()) return;
      const reward = sim.takeCelebration();
      if (!reward) return;
      world.sync(sim, 0);
      const kind = reward === "victory" && !sim.reducedMotion ? "reveal" : reward;
      ending = { kind, elapsed: 0, lens: reward === "victory" ? world.camera.clone() : undefined };
      show(kind);
    },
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
      if (ending || shot?.kind === "intro") close();
    },
    render(delta: number) {
      if (ending) {
        if (ending.kind === "reveal") {
          ending.elapsed += Math.max(0, delta);
          if (sim.reducedMotion || ending.elapsed >= revealSeconds) show("victory");
        }
        world.linger(sim, Math.max(0, delta));
        if (ending.lens) {
          ending.lens.aspect = world.camera.aspect;
          frameRestoration(ending.lens, sim.context.campaign.facade,
            ending.kind === "reveal" ? ending.elapsed : revealSeconds, sim.level.castle);
        }
        world.render(sim, ending.lens ?? world.camera);
        return;
      }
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
      ending = undefined;
      if (useViewing.getState().controls === controls) useViewing.setState({ controls: null, mode: null });
    },
  };
}
