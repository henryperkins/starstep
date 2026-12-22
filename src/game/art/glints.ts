import * as T from "three";
import type { Preset } from "@/game/graphics";
import type { Vec3 } from "@/game/view-clip";

export function pickupGlints(root: T.Group, preset: Preset) {
  const trail = preset === "performance" ? 3 : 6;
  const cap = 4;
  const star = new T.Shape();
  for (let i = 0; i < 8; i++) {
    const radius = i % 2 ? 0.25 : 1, a = i * Math.PI / 4;
    star[i ? "lineTo" : "moveTo"](Math.cos(a) * radius, Math.sin(a) * radius);
  }
  star.closePath();
  const mesh = new T.InstancedMesh(new T.ShapeGeometry(star),
    new T.MeshBasicMaterial({ side: T.DoubleSide, color: 0xfff7cf }), cap * trail);
  mesh.name = "pickup-glints";
  mesh.frustumCulled = false;
  mesh.count = 0;
  root.add(mesh);
  const pose = new T.Object3D();
  const picks: (Vec3 & { at: number; span: number; crest: boolean })[] = [];
  return {
    clear() { picks.length = 0; mesh.count = 0; },
    // The next show() draws whatever is left, so coins keep their trails.
    retireCrests() {
      for (let i = picks.length - 1; i >= 0; i--) if (picks[i].crest) picks.splice(i, 1);
    },
    add(point: Vec3, crest: boolean, time: number) {
      if (picks.length === cap) picks.shift();
      picks.push({ ...point, at: time, span: crest ? 0.45 : 0.26, crest });
    },
    show(to: Vec3, camera: T.Camera, time: number, still: boolean) {
      let n = 0;
      for (const p of picks) {
        const progress = (time - p.at) / p.span;
        if (progress < 0 || progress > 1) continue;
        for (let i = 0; i < (still ? 1 : trail); i++) {
          const t = still ? 0 : progress - i * 0.051;
          if (t < 0) break;
          pose.position.set(p.x + (to.x - p.x) * t, p.y + (to.y + 0.35 - p.y) * t + 0.62 * Math.sin(Math.PI * t),
            p.z + (to.z - p.z) * t);
          pose.quaternion.copy(camera.quaternion);
          pose.rotateZ(t * Math.PI);
          pose.scale.setScalar(still ? 0.119 : (0.126 - i * 0.019) * (1 - t * t));
          pose.updateMatrix();
          mesh.setMatrixAt(n++, pose.matrix);
        }
      }
      mesh.count = n;
      if (n) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
