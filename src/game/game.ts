import { bindGame } from "@/game/bridge";
import { Input } from "@/game/input";
import { World } from "@/game/render";
import { Sim } from "@/game/sim";
import { useHud } from "@/game/store";

declare global {
  interface Window {
    __controlsTest?: {
      getYaw: () => number;
      getSpeed: () => number;
      setKeys?: (codes: string[]) => void;
      setSteer?: (v: number) => void;
      getPos?: () => { x: number; y: number; z: number; g: boolean; a: string; yv: number };
    };
  }
}

export class Game {
  private input = new Input();
  private sim = new Sim();
  private world: World;
  private raf = 0;
  private dead = false;
  private drag = { id: -1, x: 0, y: 0, moved: false, pointer: "" };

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
      if (e.pointerType === "touch") {
        this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, pointer: e.pointerType };
        this.input.setLooking(true);
        canvas.setPointerCapture(e.pointerId);
        return;
      }
      if (e.button !== 0 && e.button !== 2) return;
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, pointer: "mouse" };
      this.input.setLooking(true);
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== this.drag.id) return;
      const dx = e.clientX - this.drag.x;
      const dy = e.clientY - this.drag.y;
      if (Math.hypot(dx, dy) > 3) this.drag.moved = true;
      if (this.drag.moved) this.input.addLook(dx, dy);
      this.drag.x = e.clientX;
      this.drag.y = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== this.drag.id) return;
      if (this.drag.pointer === "mouse" && !this.drag.moved) this.input.requestAttack();
      this.drag.id = -1;
      this.input.setLooking(false);
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    window.__controlsTest = {
      getYaw: () => this.sim.player.yaw,
      getSpeed: () => Math.hypot(this.sim.player.vel.x, this.sim.player.vel.z),
      setKeys: (codes) => this.input.setOverride(codes),
      setSteer: (v) => this.input.setSteer(v),
      getPos: () => ({ ...this.sim.player.pos, g: this.sim.player.grounded, a: this.sim.player.action, yv: this.sim.player.vel.y }),
    };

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
      const frame = Math.min(0.05, (now - last) / 1000);
      last = now;
      acc += frame;
      this.input.beginFrame();
      let first = true;
      let steps = 0;
      const fixed = 1 / 60;
      while (acc >= fixed && steps < 4) {
        const before = this.sim.level.id;
        this.sim.step(fixed, first, this.input);
        if (this.sim.level.id !== before) this.world.load(this.sim);
        first = false;
        this.input.clearEdges();
        acc -= fixed;
        steps++;
      }
      if (steps === 4) acc = 0;
      this.world.sync(this.sim, frame);
      this.world.render(this.sim);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);

    this.disposeExtras = () => {
      window.removeEventListener("resize", onResize);
      ro?.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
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
