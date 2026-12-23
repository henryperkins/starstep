import { Vector3 } from "three";
import { bindGame } from "@/game/bridge";
import { reviewBuild } from "@/game/comparison";
import { audioDebug, installAudio, placeListener, setAudioScene, suspendAudioForBackground } from "@/game/audio";
import { CHASE_CAMERA } from "@/game/camera-lens";
import { controlsSurface, createFrameLog, diagEnabled, type ControlsProbe, type FrameSummary } from "@/game/diagnostics";
import { Input, LookDrag } from "@/game/input";
import { captureTick, contentFingerprint, createRecorder, type ReplayCommand } from "@/game/replay-recording";
import { createSessionDiagnostics } from "@/game/session-diagnostics";
import { World, type RenderCounts } from "@/game/render";
import { directViews } from "@/game/view-director";
import { openStory } from "@/game/story/open";
import { launchGraphics, reportGraphics } from "@/game/graphics-store";
import type { CampaignBoot } from "@/game/m3-persistence";
import { m2Context } from "@/game/content/m2-context";
import { browserStorage } from "@/game/save";
import { sceneryDefaults, useScenery } from "@/game/scenery";
import { Sim } from "@/game/sim";
import { createStepClock, STEP } from "@/game/step-clock";
import { nextArtFallback } from "@/game/hud-model";
import { useHud } from "@/game/store";

declare global {
  interface Window {
    __controlsTest?: ControlsProbe;
    __starstepFrames?: () => FrameSummary | null;
    __starstepRender?: () => RenderCounts;
    __starstepQA?: QaSurface;
  }
}

type QaSurface = {
  campaignTour?: (revisit?: boolean) => Promise<unknown>;
  campaignSave?: () => unknown;
  graphics: () => ReturnType<World["graphicsInfo"]>;
  status: () => { recording: ReturnType<ReturnType<typeof createRecorder>["status"]> | null; tracing: boolean; ticks: number };
  finishRecording: () => ReturnType<ReturnType<typeof createRecorder>["finish"]>;
  startTrace: (captureRoute?: boolean) => void;
  stopTrace: () => object;
  downloadRecording: () => void;
  downloadTrace: () => void;
};

function downloadJson(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export class Game {
  private input = new Input();
  private sim: Sim;
  private world: World;
  private look = new LookDrag();
  private raf = 0;
  private dead = false;
  private contextLost = false;

  /**
   * M2 persists through its V1 records. An M3 entry passes `boot`: its context and a
   * campaign already open on Save V2, which the caller disposes after this game.
   */
  constructor(canvas: HTMLCanvasElement, boot: CampaignBoot | null = null) {
    const campaign = boot?.campaign ?? null;
    useHud.setState({ artFallback: null });
    this.sim = boot ? new Sim(boot.campaign.port, "smart", boot.context) : new Sim(browserStorage, "smart", m2Context);
    // In the browser the title menu owns activation. Headless replays use Sim's title bindings.
    this.sim.uiCaptured = true;
    const query = new URLSearchParams(window.location.search);
    const qaEnabled = diagEnabled(import.meta.env.DEV, window.location.search);
    const mountStartedAt = qaEnabled ? performance.now() : 0;
    let world: World | undefined;
    try {
      // Touch WebKit can stop presenting a live WebGL context when its buffer changes size.
      const stableBuffer = navigator.vendor?.startsWith("Apple") &&
        (navigator.maxTouchPoints > 0 || window.matchMedia("(pointer: coarse)").matches);
      // A review's treatment is fixed at build time, including on URLs with a legacy art switch.
      const context = boot?.context;
      // Same 16-crest campaign, study Pip and HUD. Deliberately omit only
      // the environment kit for the labelled geometry comparison.
      const plain = reviewBuild && context?.stage === "integrated" && query.get("p4-art") === "graybox";
      world = new World(canvas, {
        stableBuffer, requested: launchGraphics(undefined, undefined, campaign?.preset),
        art: context ? (plain || context.treatment === "graybox" ? "graybox" : "stage7") : undefined,
        studyPip: !!context,
        artKits: plain ? undefined : boot?.artKits,
        onArtStatus: (course, status) => {
          if (this.dead) return;
          const next = nextArtFallback(useHud.getState().artFallback, course, status);
          if (next !== useHud.getState().artFallback) useHud.setState({ artFallback: next });
        },
      });
      if (boot) {
        canvas.dataset.campaign = JSON.stringify(plain ? { ...boot.summary, treatment: "graybox" } : boot.summary);
        if (boot.context.stage !== "integrated") canvas.dataset.review = canvas.dataset.campaign;
      }
      useScenery.setState(sceneryDefaults(world.graphicsInfo().effective));
      world.load(this.sim);
      world.sync(this.sim, 0.016);
      world.render(this.sim);
      reportGraphics(world.graphicsInfo());
    } catch (err) {
      this.input.dispose();
      world?.dispose();
      throw err;
    }
    this.world = world;
    const disposeAudio = installAudio(campaign?.mix);
    setAudioScene(useHud.getState());
    const unsubscribeAudio = useHud.subscribe(setAudioScene);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.sim.setSystemReducedMotion(motion.matches);

    const titleSubmittedAt = qaEnabled ? performance.now() : null;
    let playEnteredAt: number | null = null;
    let playSubmittedAt: number | null = null;
    const visited = new Set<string>([this.sim.level.id]);
    const revision = import.meta.env.VITE_STARSTEP_REVISION;
    const sourceRevision = typeof revision === "string" && /^[a-f0-9]{40}$/.test(revision) ? revision : null;
    const recorder = qaEnabled && query.get("record") === "1"
      ? createRecorder(this.sim, () => localStorage, sourceRevision)
      : null;
    const syncMotion = () => {
      recorder?.invalidate("system motion preference changed during recording");
      this.sim.setSystemReducedMotion(motion.matches);
    };
    motion.addEventListener("change", syncMotion);
    let trace: ReturnType<typeof createSessionDiagnostics> | null = null;
    let traceStart = 0;
    let ticks = 0;
    const markPlay = () => {
      if (qaEnabled && this.sim.mode === "play" && playEnteredAt === null) playEnteredAt = performance.now();
    };
    const recordCommand = (command: ReplayCommand) => {
      markPlay();
      if (this.input.debugInjected) recorder?.invalidate("debug input injection used");
      recorder?.command(command);
      campaign?.session.command(command);
      trace?.tick(this.sim, ticks);
    };
    let resuming = false;
    const interrupt = (kind: string) => {
      if (kind === "visible" || kind === "webgl-context-restored") resuming = true;
      trace?.interrupt(kind, ticks);
    };
    const loadWorld = (reason: "gate" | "restart" | "hub", from: string, startMs: number) => {
      const to = this.sim.level.id;
      const firstVisitThisMount = !visited.has(to);
      const before = trace ? performance.now() : 0;
      this.world.load(this.sim);
      if (reason === "gate") views.intro();
      if (qaEnabled) visited.add(to);
      if (trace) trace.transitionLoaded({ reason, from, to, tick: ticks, firstVisitThisMount, startMs, worldLoadMs: performance.now() - before });
    };
    const finishRecording = () => {
      if (!recorder) throw new Error("Open a fresh dev page with ?diag=1&record=1 before starting");
      if (this.input.debugInjected) recorder.invalidate("debug input injection used");
      return recorder.finish();
    };
    const startTrace = (captureRoute = false) => {
      if (trace) throw new Error("Stop the existing trace first");
      trace = createSessionDiagnostics(captureRoute);
      traceStart = performance.now();
      trace.tick(this.sim, ticks);
    };
    const stopTrace = () => {
      if (!trace) throw new Error("No active trace");
      const stoppedAt = performance.now();
      const report = trace.report();
      trace = null;
      let gpu: string | null = null;
      try {
        const gl = this.world.renderer.getContext();
        const debug = gl.getExtension("WEBGL_debug_renderer_info");
        gpu = debug ? String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
      } catch { /* Renderer identity can be unavailable after context loss. */ }
      return {
        sourceRevision, content: contentFingerprint(false, this.sim.context),
        wallElapsedMs: stoppedAt - traceStart,
        boot: {
          navigationToTitleSubmissionMs: titleSubmittedAt,
          constructorToTitleSubmissionMs: titleSubmittedAt === null ? null : titleSubmittedAt - mountStartedAt,
          navigationToFirstPlaySubmissionMs: playSubmittedAt,
          enteredPlayToFirstSubmissionMs: playSubmittedAt === null || playEnteredAt === null ? null : playSubmittedAt - playEnteredAt,
        },
        userAgent: navigator.userAgent,
        viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
        graphics: this.world.graphicsInfo(),
        gpu,
        audioAtExport: audioDebug(),
        recordedWithReplay: Boolean(recorder),
        ...report,
      };
    };
    let qaPanel: HTMLDetailsElement | null = null;
    if (qaEnabled) {
      window.__starstepQA = {
        graphics: () => this.world.graphicsInfo(),
        status: () => ({ recording: recorder?.status() ?? null, tracing: trace !== null, ticks }),
        finishRecording, startTrace, stopTrace,
        downloadRecording: () => downloadJson("starstep-replay-v2.json", finishRecording()),
        downloadTrace: () => downloadJson("starstep-session.json", stopTrace()),
      };
      if (query.get("panel") === "1") {
        qaPanel = document.createElement("details");
        qaPanel.setAttribute("aria-label", "Local game QA tools");
        qaPanel.style.cssText = "position:fixed;top:45%;right:0;z-index:10000;padding:4px;background:#182629;color:#fff;border-radius:5px;font:12px system-ui";
        const summary = document.createElement("summary");
        summary.textContent = "QA";
        summary.style.cssText = "min-height:36px;display:flex;align-items:center;cursor:pointer";
        qaPanel.append(summary);
        const note = document.createElement("span");
        note.setAttribute("role", "status");
        note.textContent = "QA";
        const action = (label: string, run: () => void) => {
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = label;
          button.style.cssText = "display:block;min-height:44px;padding:4px 6px;border:1px solid #aac4bb;border-radius:3px;background:#263c36;color:white";
          button.addEventListener("click", () => {
            try { run(); note.textContent = "QA · OK"; if (qaPanel) qaPanel.open = false; }
            catch (err) { note.textContent = String(err); }
            button.blur();
          });
          qaPanel?.append(button);
        };
        qaPanel.append(note);
        if (recorder) action("Save replay", () => downloadJson("starstep-replay-v2.json", finishRecording()));
        action("Start metrics", () => startTrace(false));
        action("Start route", () => startTrace(true));
        action("Save trace", () => downloadJson("starstep-session.json", stopTrace()));
        document.body.append(qaPanel);
      }
    }

    const cancelLook = () => {
      const pointer = this.look.cancel(this.input);
      if (pointer >= 0 && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
    };
    const cancelContext = () => {
      cancelLook();
      this.input.cancelAll();
    };
    const views = directViews(this.world, this.sim, () => {
      cancelContext();
      resuming = true;
    }, () => this.contextLost || this.dead || document.visibilityState === "hidden");
    const story = reviewBuild ? openStory(this.world) : undefined;
    const onDown = (e: PointerEvent) => {
      if (this.sim.mode !== "play" || this.sim.pendingConfirm || this.contextLost || views.active()) return;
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
      views.interrupt();
      story?.interrupt();
      cancelContext();
      const was = this.sim.mode;
      this.sim.pause();
      if (was !== this.sim.mode) recordCommand("pause");
      interrupt("webgl-context-lost");
      useHud.setState({ error: "The 3D view was interrupted. Waiting for graphics recovery.", errorKind: "graphics" });
    };
    const onContextRestored = () => {
      cancelContext();
      this.contextLost = false;
      interrupt("webgl-context-restored");
      if (!views.active()) this.sim.snapCam = true;
      useHud.setState({ error: null, errorKind: null });
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    const controls = controlsSurface(this.sim, this.input, import.meta.env.DEV);
    let qaFrameHeld = false;
    let paintingTourTitle = false;
    if (import.meta.env.DEV && qaEnabled) {
      // The qualification tool owns a disposable loopback origin. Its explicit
      // full-tour URL holds the first title at tick zero, preserving the shuttle
      // phase while the renderer loads. Ordinary play and diagnostics never wait.
      if (boot && window.__starstepQA && location.origin === "http://127.0.0.1:8092" &&
          query.get("campaignTour") === "1" && (boot.context.stage === "integrated" || boot.context.stage === "crown")) {
        paintingTourTitle = qaFrameHeld = !boot.campaign.port.initial;
        let busy = false;
        window.__starstepQA.campaignSave = () => boot.campaign.session.view();
        window.__starstepQA.campaignTour = async (revisit = false) => {
          if (busy || recorder || trace || this.contextLost || this.dead) throw new Error("Tour requires an idle game");
          paintingTourTitle = false;
          busy = qaFrameHeld = true;
          try {
            const { runMountedTour } = await import("@/game/campaign-tour");
            return await runMountedTour({
              boot, sim: this.sim, input: this.input, canvas,
              alive: () => !this.dead && !this.contextLost,
              advanced: () => { ticks++; boot.campaign.session.tick(); markPlay(); },
              transition: from => {
                cancelContext();
                loadWorld(this.sim.level.id === "keep" ? "hub" : "gate", from, performance.now());
              },
              draw: () => {
                views.celebrate();
                if (views.active()) views.render(0);
                else { this.world.sync(this.sim, 1 / 60); this.world.render(this.sim); }
              },
            }, revisit);
          } finally {
            this.input.applyReplayKeys([]);
            cancelContext();
            busy = qaFrameHeld = false;
            resuming = true;
          }
        };
      }
      controls.holdFrame = (held) => {
        qaFrameHeld = held;
        if (held) recorder?.invalidate("QA frame hold used; this session is not a legal replay");
      };
      controls.landingAnchor = () => this.world.landingAnchor();
      controls.pose = ({ course, pos, camYaw = 0, camPitch = CHASE_CAMERA.restPitch, support = -1 }) => {
        if (this.sim.mode !== "play" || this.sim.pendingConfirm) throw new Error("QA pose requires active play");
        recorder?.invalidate("QA pose used; this session is not a legal replay");
        cancelContext();
        if (this.sim.level.id !== course) {
          this.sim.load(course, false);
          this.world.load(this.sim);
        }
        const player = this.sim.player;
        Object.assign(player.pos, pos);
        Object.assign(player.vel, { x: 0, y: 0, z: 0 });
        player.yaw = camYaw;
        player.grounded = true;
        player.support = support;
        player.action = "idle";
        this.sim.camYaw = this.sim.moveYaw = camYaw;
        this.sim.camPitch = camPitch;
        this.sim.camManual = 2;
        this.sim.shake = 0;
        this.sim.snapCam = true;
        this.world.sync(this.sim, 1 / 60);
        this.world.render(this.sim);
        return this.sim.snapshot();
      };
      controls.project = (point) => {
        const p = new Vector3(...point).project(this.world.camera);
        const r = canvas.getBoundingClientRect();
        return {
          x: r.left + (p.x + 1) * r.width / 2,
          y: r.top + (1 - p.y) * r.height / 2,
          visible: Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && Math.abs(p.z) <= 1,
        };
      };
    }
    window.__controlsTest = controls;
    const frames = diagEnabled(import.meta.env.DEV, window.location.search) ? createFrameLog() : null;
    if (frames) {
      window.__starstepFrames = () => frames.summary();
      window.__starstepRender = () => this.world.renderCounts();
    }

    const onHide = () => {
      if (document.visibilityState !== "hidden") { interrupt("visible"); return; }
      views.interrupt();
      story?.interrupt();
      cancelContext();
      suspendAudioForBackground();
      const was = this.sim.mode;
      this.sim.pause();
      if (was !== this.sim.mode) recordCommand("pause");
      interrupt("hidden");
    };
    document.addEventListener("visibilitychange", onHide);
    const onBlur = () => { cancelContext(); interrupt("blur"); };
    window.addEventListener("blur", onBlur);

    bindGame({
      start: () => {
        if (this.contextLost || this.sim.mode !== "title") return;
        this.sim.uiCaptured = false;
        cancelContext();
        this.sim.start();
        recordCommand("start");
        views.intro();
      },
      resume: () => {
        if (this.contextLost || views.active() || this.sim.mode !== "pause") return;
        if (!this.sim.pauseAction("resume")) return;
        cancelContext();
        recordCommand("resume");
      },
      pause: () => {
        if (views.active()) return;
        if (this.sim.mode !== "play" && this.sim.mode !== "crest") return;
        cancelContext();
        this.sim.pause();
        recordCommand("pause");
      },
      restart: () => {
        if (this.contextLost || views.active() || this.sim.mode !== "pause") return;
        cancelContext();
        const from = this.sim.level.id;
        const startMs = trace ? performance.now() : 0;
        if (!this.sim.pauseAction("restart")) return;
        recordCommand("restart");
        if (!this.sim.pendingConfirm) loadWorld("restart", from, startMs);
      },
      hub: () => {
        if (this.contextLost || views.active() || this.sim.mode !== "pause") return;
        cancelContext();
        const from = this.sim.level.id;
        const startMs = trace ? performance.now() : 0;
        if (!this.sim.pauseAction("hub")) return;
        recordCommand("hub");
        if (!this.sim.pendingConfirm) loadWorld("hub", from, startMs);
      },
      toggleMute: () => { this.sim.toggleMute(); recordCommand("toggleMute"); },
      retrySave: () => { this.sim.retrySave(); recordCommand("retrySave"); },
      continueFromCrest: () => {
        if (this.contextLost || !this.sim.continueFromCrest()) return;
        cancelContext();
        recordCommand("continue");
      },
      returnFromCrest: () => {
        if (this.contextLost) return;
        const from = this.sim.level.id;
        const startMs = trace ? performance.now() : 0;
        if (!this.sim.returnFromCrest()) return;
        cancelContext();
        recordCommand("return");
        if (!this.sim.pendingConfirm) loadWorld("hub", from, startMs);
      },
      confirmPending: (token, choice = "execute") => {
        // Retrying storage can retire a pending warning without changing course.
        if (this.contextLost && choice !== "retry-save") return;
        const pending = this.sim.pendingConfirm;
        if (!pending || pending.token !== token) return;
        const from = this.sim.level.id;
        const startMs = trace ? performance.now() : 0;
        if (!this.sim.confirmPending(token, choice)) return;
        cancelContext();
        recordCommand(choice === "execute" ? "confirm" : "retry-save");
        if (choice === "execute") loadWorld(pending.kind === "restart" ? "restart" : "hub", from, startMs);
      },
      cancelConfirm: () => {
        if (!this.sim.cancelConfirm()) return;
        cancelContext();
        recordCommand("stay");
      },
      updatePrefs: (patch) => {
        recorder?.invalidate("settings changed during recording; start a fresh recording to use them");
        this.sim.updatePrefs(patch);
      },
      setCameraMode: (mode) => {
        if (this.sim.pendingConfirm || (this.sim.mode !== "title" && this.sim.mode !== "pause")) return;
        if (this.sim.setCameraMode(mode)) recordCommand(mode === "smart" ? "camera-smart" : "camera-free");
      },
      setUiCapture: (on) => {
        if (this.sim.mode === "title") return;
        if (on === this.sim.uiCaptured) return;
        this.sim.uiCaptured = on;
        cancelContext();
      },
    });

    const resizeWorld = () => {
      this.world.resize();
      views.resize();
      reportGraphics(this.world.graphicsInfo());
    };
    const onResize = () => {
      // The next pointer position is in a different viewport. Don't turn
      // that coordinate change into an orbit or interrupt held keys/pads.
      cancelLook();
      resizeWorld();
      interrupt("resize");
    };
    window.addEventListener("resize", onResize);
    const parent = canvas.parentElement;
    const ro = parent ? new ResizeObserver(resizeWorld) : null;
    ro?.observe(parent ?? canvas);

    let last = performance.now();
    const clock = createStepClock();
    const loop = (now: number) => {
      if (this.dead) return;
      if (this.contextLost || qaFrameHeld || document.visibilityState === "hidden") {
        // The graphics recovery dialog can still retry a V2 save. Drain the
        // result on this boundary without advancing simulation or rendering.
        if (this.contextLost && !qaFrameHeld) campaign?.drain(this.sim);
        // The tour freezes simulation at tick zero, including the moving
        // islands. Let the ordinary title draws finish the asynchronous
        // courier and courtyard without advancing input, clocks or saves.
        if (paintingTourTitle && qaFrameHeld && !this.contextLost && document.visibilityState === "visible") {
          this.world.sync(this.sim, 0);
          this.world.render(this.sim);
        }
        last = now;
        clock.reset();
        this.raf = requestAnimationFrame(loop);
        return;
      }
      if (resuming) {
        last = now;
        clock.reset();
        resuming = false;
      }
      const raw = Math.max(0, (now - last) / 1000);
      const cpuStart = trace ? performance.now() : 0;
      last = now;
      if (views.active()) {
        clock.reset();
        views.render(raw);
        // Hear a gust behind an ending as it is seen. With the wind off the
        // sound keeps its slow swell, as it does in play.
        if (views.ending()) {
          placeListener(this.sim.level, this.sim.player.pos, this.world.sceneryTime, [], this.world.poolRadius);
        }
        this.raf = requestAnimationFrame(loop);
        return;
      }
      const { elapsed, steps, discarded } = clock.frame(raw);
      this.input.beginFrame();
      let first = true;
      for (let step = 0; step < steps; step++) {
        // Save outcomes land only between ticks, in the order they arrived.
        campaign?.drain(this.sim);
        const before = this.sim.level.id;
        const mode = this.sim.mode;
        const pending = this.sim.pendingConfirm;
        if (this.input.debugInjected) recorder?.invalidate("debug input injection used");
        const captured = this.sim.uiCaptured && (mode === "title" || mode === "pause");
        const recorded = recorder?.active() ? captureTick(this.input, first, captured) : null;
        const tickStartedAt = trace ? performance.now() : 0;
        this.sim.step(STEP, first, this.input);
        if (story) {
          const { interactPressed, camResetPressed } = this.input.sample();
          story.tick(this.sim, first && interactPressed);
          if (first && camResetPressed) this.world.resetCamera();
        }
        campaign?.session.tick();
        markPlay();
        ticks++;
        if (recorded) recorder?.tick(recorded);
        trace?.tick(this.sim, ticks);
        const changedCourse = this.sim.level.id !== before;
        if (mode !== this.sim.mode || changedCourse || this.sim.pendingConfirm !== pending) cancelContext();
        if (changedCourse) loadWorld(this.sim.level.id === "keep" ? "hub" : "gate", before, tickStartedAt);
        if (this.sim.context.campaign.finale) views.celebrate();
        first = false;
        this.input.clearEdges();
        // A gate can open an introduction inside the first substep. Do
        // not run extra ticks or consume lesson time before the first view.
        if (views.active()) {
          story?.interrupt();
          clock.reset();
          views.render(0);
          this.raf = requestAnimationFrame(loop);
          return;
        }
      }
      frames?.push(raw);
      const renderStart = trace ? performance.now() : 0;
      // Read the same contacts as the renderer before it drains the queue.
      placeListener(this.sim.level, this.sim.player.pos, this.world.sceneryTime, this.sim.fx, this.world.poolRadius);
      this.world.sync(this.sim, elapsed);
      this.world.render(this.sim);
      if (qaEnabled && this.sim.mode === "play" && playSubmittedAt === null) playSubmittedAt = performance.now();
      if (trace) {
        trace.transitionRendered(performance.now());
        const course = this.sim.level.id;
        const mode = this.sim.mode;
        trace.frame({
          tick: ticks, course, mode, rawMs: raw * 1000, simulatedTicks: steps,
          discardedMs: discarded * 1000, simCpuMs: renderStart - cpuStart,
          renderCpuMs: performance.now() - renderStart,
        }, () => ({
          tick: ticks, course, mode, counts: this.world.renderCounts(),
          camera: this.world.cameraDebug(), audio: audioDebug(),
        }));
      }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);

    this.disposeExtras = () => {
      views.dispose();
      story?.interrupt();
      unsubscribeAudio();
      disposeAudio();
      motion.removeEventListener("change", syncMotion);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("blur", onBlur);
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
      qaPanel?.remove();
      if (window.__starstepQA) delete window.__starstepQA;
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
    if (useHud.getState().artFallback) useHud.setState({ artFallback: null });
    bindGame(null);
    if (window.__controlsTest) delete window.__controlsTest;
  }
}
