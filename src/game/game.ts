import { bindGame } from "@/game/bridge";
import { controlsSurface, createFrameLog, diagEnabled, type ControlsProbe, type FrameSummary } from "@/game/diagnostics";
import { Input, LookDrag, releaseLookIfModeChanged } from "@/game/input";
import { World, type RenderCounts } from "@/game/render";
import { Sim } from "@/game/sim";
import { useHud } from "@/game/store";

declare global {
  interface Window {
    __controlsTest?: ControlsProbe;
    __starstepFrames?: () => FrameSummary | null;
    __starstepRender?: () => RenderCounts;
  }
}

export class Game {
  private input = new Input();
  private sim = new Sim();
  private world: World;
  private look = new LookDrag();
  private raf = 0;
  private dead = false;

  constructor(canvas: HTMLCanvasElement) {
    try {
      this.world = new World(canvas);
    } catch (err) {
      useHud.setState({ error: err instanceof Error ? err.message : "Couldn’t start the 3D view." });
      throw err;
    }
    this.world.load(this.sim);
    this.world.sync(this.sim, 0.016);
    this.world.render(this.sim);

    const onDown = (e: PointerEvent) => {
      if (!this.look.down(e, this.input)) return;
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      this.look.move(e, this.input);
    };
    const onUp = (e: PointerEvent) => {
      this.look.up(e, this.input, "up");
    };
    const onCancel = (e: PointerEvent) => {
      this.look.up(e, this.input, "cancel");
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onCancel);
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    window.__controlsTest = controlsSurface(this.sim, this.input, import.meta.env.DEV);
    const frames = diagEnabled(import.meta.env.DEV, window.location.search) ? createFrameLog() : null;
    if (frames) {
      window.__starstepFrames = () => frames.summary();
      window.__starstepRender = () => this.world.renderCounts();
    }

    const onHide = () => {
      if (document.visibilityState !== "hidden") return;
      this.input.cancelAll();
      this.input.dropLook();
      this.sim.pause();
    };
    document.addEventListener("visibilitychange", onHide);

    bindGame({
      start: () => this.sim.start(),
      resume: () => this.sim.resume(),
      pause: () => this.sim.pause(),
      restart: () => {
        this.sim.restart();
        this.world.load(this.sim);
      },
      hub: () => {
        this.sim.hub();
        this.world.load(this.sim);
      },
      toggleMute: () => this.sim.toggleMute(),
      retrySave: () => this.sim.retrySave(),
    });

    const onResize = () => this.world.resize();
    window.addEventListener("resize", onResize);
    const parent = canvas.parentElement;
    const ro = parent ? new ResizeObserver(() => this.world.resize()) : null;
    ro?.observe(parent ?? canvas);

    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      if (this.dead) return;
      const raw = Math.max(0, (now - last) / 1000);
      const frame = Math.min(0.05, raw);
      last = now;
      acc += frame;
      this.input.beginFrame();
      let first = true;
      let steps = 0;
      const fixed = 1 / 60;
      while (acc >= fixed && steps < 4) {
        const before = this.sim.level.id;
        const mode = this.sim.mode;
        this.sim.step(fixed, first, this.input);
        releaseLookIfModeChanged(mode, this.sim.mode, this.input);
        if (this.sim.level.id !== before) this.world.load(this.sim);
        first = false;
        this.input.clearEdges();
        acc -= fixed;
        steps++;
      }
      if (steps === 4) acc = 0;
      frames?.push(raw);
      this.world.sync(this.sim, frame);
      this.world.render(this.sim);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);

    this.disposeExtras = () => {
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onHide);
      ro?.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      if (window.__starstepFrames) delete window.__starstepFrames;
      if (window.__starstepRender) delete window.__starstepRender;
    };
  }

  private disposeExtras: () => void = () => {};

  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.disposeExtras();
    this.input.dispose();
    this.world.dispose();
    bindGame(null);
    if (window.__controlsTest) delete window.__controlsTest;
  }
}
