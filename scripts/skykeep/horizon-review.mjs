// Imported only by the opt-in portable review. Use the same camera, renderer,
// lights, occlusion, and gameplay as the ordinary game.
import * as THREE from "three";
import { World as GameWorld } from "../../src/game/render.ts";
import islands from "../../artifacts/game-qa/skykeep/horizon/horizon.webp?url";
import clouds from "../../artifacts/game-qa/skykeep/horizon/clouds.webp?url";

const names = ["Islands", "Clouds", "Original"];

function backdrop(url, canvas) {
  const map = new THREE.TextureLoader().load(url, undefined, undefined, () => {
    canvas.dataset.horizon = "failed";
    console.error("Could not load the Skykeep panorama");
  });
  // The camera faces -Z. Align the panorama centre there, viewed from inside.
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.x = -1;
  map.offset.x = 1.25;
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({
    map,
    fog: false,
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: false,
  });
}

export class World extends GameWorld {
  constructor(canvas, options) {
    super(canvas, options);
    this.dome = this.scene.children.find((o) => o.material === this.skyMat);
    if (!this.dome) throw Error("Sky dome missing from the review scene");
    this.skies = [backdrop(islands, canvas), backdrop(clouds, canvas)];
    this.mode = 0;
    this.switcher = document.createElement("button");
    const button = this.switcher;
    button.type = "button";
    button.title = "Change the Skykeep horizon (H)";
    button.setAttribute("aria-keyshortcuts", "H");
    this.style = document.createElement("style");
    button.className = "sky-review";
    this.style.textContent = `
    .sky-review {
      position: fixed; top: max(12px, env(safe-area-inset-top));
      left: calc(max(12px, env(safe-area-inset-left)) + 172px); z-index: 15;
      min-height: 44px; width: 114px; border-radius: 16px;
      font: 600 15px var(--font-sans); background: var(--color-keep-ink);
      color: var(--color-keep-paper); box-shadow: 0 2px 6px #16254333;
      touch-action: manipulation;
    }
    .sky-review::before { content: "Sky · "; color: var(--color-keep-gold) }
    @media (max-width: 639px) {
      .sky-review { left: calc(max(12px, env(safe-area-inset-left)) + 126px);
        width: 74px; font-size: 14px }
      .sky-review::before { content: none }
    }
    @media (max-width: 379px) {
      .sky-review { left: auto; right: 12px; margin-top: 55px }
    }`;
    document.head.append(this.style);
    const change = () => {
      this.mode = (this.mode + 1) % names.length;
      this.label();
      button.blur();
    };
    this.hotkey = (e) => {
      if (button.hidden || e.code !== "KeyH" || e.repeat || e.altKey || e.ctrlKey || e.metaKey)
        return;
      e.preventDefault();
      change();
    };
    button.hidden = true;
    this.label();
    button.addEventListener("click", change);
    window.addEventListener("keydown", this.hotkey);
    canvas.parentElement.append(button);
  }

  label() {
    this.switcher.textContent = names[this.mode];
    this.switcher.setAttribute(
      "aria-label",
      "Sky " + names[this.mode] + ". Switch to " + names[(this.mode + 1) % names.length],
    );
  }

  render(sim) {
    const keep = sim.level.id === "keep";
    const hidden = !keep || sim.mode !== "play";
    if (this.switcher.hidden !== hidden) this.switcher.hidden = hidden;
    const selected = keep && this.skies[this.mode];
    const data = this.renderer.domElement.dataset;
    const ready = selected && selected.map.image;
    const state = !selected ? "Original" : ready ? names[this.mode] : "loading";
    if (data.horizon !== state && data.horizon !== "failed") data.horizon = state;
    if (!ready) return super.render(sim);
    this.dome.material = selected;
    this.dome.position.copy(this.camera.position);
    try {
      super.render(sim);
    } finally {
      this.dome.material = this.skyMat;
      this.dome.position.set(0, 0, 0);
    }
  }

  dispose() {
    window.removeEventListener("keydown", this.hotkey);
    this.switcher.remove();
    this.style.remove();
    for (const mat of this.skies) {
      mat.map.dispose();
      mat.dispose();
    }
    super.dispose();
  }
}
