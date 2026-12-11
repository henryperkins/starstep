import { suspendAudioForBackground } from "@/game/audio";
import { bindGame } from "@/game/bridge";
import { controlsSurface, createFrameLog, diagEnabled, type ControlsProbe, type FrameSummary } from "@/game/diagnostics";
import { Input, LookDrag } from "@/game/input";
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
  private contextLost = false;

  constructor(canvas: HTMLCanvasElement) {
    try {
      this.world = new World(canvas);
    } catch (err) {
      this.input.dispose();
      useHud.setState({ error: err instanceof Error ? err.message : "Couldn’t start the 3D view." });
      throw err;
    }
    this.world.load(this.sim);
    this.world.sync(this.sim, 0.016);
    this.world.render(this.sim);

    const cancelContext = () => {
      const pointer = this.look.cancel(this.input);
      if (pointer >= 0 && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
      this.input.cancelAll();
    };
    const onDown = (e: PointerEvent) => {
      if (this.sim.mode !== "play" || this.contextLost) return;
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
    const onContextMenu = (event: MouseEvent) => event.preventDefault();
    canvas.addEventListener("pointercancel", onCancel);
    canvas.addEventListener("lostpointercapture", onCancel);
    canvas.addEventListener("contextmenu", onContextMenu);
    const onContextLost = (event: Event) => {
      event.preventDefault();
      this.contextLost = true;
      cancelContext();
      this.sim.pause();
      useHud.setState({ error: "The 3D view was interrupted. Waiting for graphics recovery." });
    };
    const onContextRestored = () => {
      this.contextLost = false;
      this.sim.snapCam = true;
      useHud.setState({ error: null });
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    window.__controlsTest = controlsSurface(this.sim, this.input, import.meta.env.DEV);
    const frames = diagEnabled(import.meta.env.DEV, window.location.search) ? createFrameLog() : null;
    if (frames) {
      window.__starstepFrames = () => frames.summary();
      window.__starstepRender = () => this.world.renderCounts();
    }

    const onHide = () => {
      if (document.visibilityState !== "hidden") return;
      cancelContext();
      suspendAudioForBackground();
      this.sim.pause();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("blur", cancelContext);

    bindGame({
      start: () => {
        if (this.contextLost || this.sim.mode !== "title") return;
        cancelContext();
        this.sim.start();
      },
      resume: () => {
        if (this.contextLost || this.sim.mode !== "pause") return;
        cancelContext();
        this.sim.pauseAction("resume");
      },
      pause: () => {
        if (this.sim.mode !== "play" && this.sim.mode !== "crest") return;
        cancelContext();
        this.sim.pause();
      },
      restart: () => {
        if (this.contextLost || this.sim.mode !== "pause") return;
        cancelContext();
        this.sim.pauseAction("restart");
        this.world.load(this.sim);
      },
      hub: () => {
        if (this.contextLost || this.sim.mode !== "pause") return;
        cancelContext();
        this.sim.pauseAction("hub");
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
      if (this.contextLost || document.visibilityState === "hidden") {
        last = now;
        acc = 0;
        this.raf = requestAnimationFrame(loop);
        return;
      }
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
        const changedCourse = this.sim.level.id !== before;
        if (mode !== this.sim.mode || changedCourse) cancelContext();
        if (changedCourse) this.world.load(this.sim);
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
      window.removeEventListener("blur", cancelContext);
      cancelContext();
      ro?.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      canvas.removeEventListener("lostpointercapture", onCancel);
      canvas.removeEventListener("contextmenu", onContextMenu);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      if (window.__starstepFrames) delete window.__starstepFrames;
      if (window.__starstepRender) delete window.__starstepRender;
    };
  }

  private disposeExtras: () => void = () => {};

  dispose() {
    if (this.dead) return;
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.disposeExtras();
    this.input.dispose();
    this.world.dispose();
    bindGame(null);
    if (window.__controlsTest) delete window.__controlsTest;
  }
}
