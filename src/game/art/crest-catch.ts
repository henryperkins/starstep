import * as T from "three";
import type { Sim } from "@/game/sim";

const { atan2, cos, max, min, sin, PI } = Math;

// Storyboard proportions at Pip's own scale. The paw grips the crest's
// lowest ray a tenth of a metre past the wrist, with the crest at 0.62 of
// its world size. The hop rises 0.35 at the middle of the flight.
export const CREST_CATCH = { flight: 0.25, size: 0.62, reach: 0.1, rise: 0.9, hop: 0.35 } as const;
const RAY = 0.48; // compassCrest's long rays

type Model = Pick<Sim, "mode" | "crestId" | "reducedMotion" | "effectEpoch" | "camYaw" | "player">;

// Reduced motion keeps Pip facing the path, and so does switching the turn off,
// so the raised paw could end up behind the hat. On those headings the arm
// swings round to the nearer side of the picture and the crest tips outward
// about the paw. Heading 0 runs straight away from the camera and rises towards
// picture right. It is fixed while the card is open, so neither one moves.
export function crestStill({ camYaw, player }: Pick<Sim, "camYaw" | "player">) {
  const turn = camYaw - player.yaw, heading = atan2(sin(turn), cos(turn));
  if (heading < -0.35 || heading > 2.65) return { swing: 0, tip: 0 };
  return heading < 1.24 ? { swing: max(0, heading), tip: 0.87 } : { swing: heading - 2.65, tip: -0.87 };
}

// The earned crest is its own pickup effect. A copy of the touched crest
// leaves the spot where it was drawn, hops into Pip's left paw on the
// salute's clock and stays there until the crest card closes, however it
// closes. It shares the world crest's geometry and material.
export function crestCatch(root: T.Object3D) {
  let crest: T.Mesh | undefined;
  let id: string | null = null, epoch = -1, t = 0;
  const from = new T.Vector3(), fromQ = new T.Quaternion(), fromS = new T.Vector3();
  const wrist = new T.Vector3(), elbow = new T.Vector3(), hold = new T.Vector3(), ray = new T.Vector3();
  const face = new T.Quaternion(), local = new T.Quaternion(), turn = new T.Euler();

  function clear() {
    crest?.removeFromParent();
    crest = undefined;
    id = null;
  }

  // Root space, so a moved course root carries the crest with it.
  function toRoot(q: T.Quaternion) {
    return q.premultiply(root.getWorldQuaternion(local).invert());
  }

  function observe(sim: Model, dt: number, on: boolean, source?: T.Mesh, paw?: T.Object3D, turns = true) {
    const elbowJoint = paw?.parent;
    if (!on || sim.mode !== "crest" || !sim.crestId || !paw || !elbowJoint) {
      clear();
      return;
    }
    root.updateWorldMatrix(true, false);
    if (!crest || id !== sim.crestId || epoch !== sim.effectEpoch) {
      clear();
      if (!source) return;
      crest = new T.Mesh(source.geometry, source.material);
      crest.castShadow = true;
      root.add(crest);
      source.updateWorldMatrix(true, false);
      source.matrixWorld.decompose(from, fromQ, fromS);
      root.worldToLocal(from);
      toRoot(fromQ);
      fromS.divide(root.getWorldScale(hold));
      id = sim.crestId;
      epoch = sim.effectEpoch;
      t = 0;
    } else t += dt;
    // No flight with reduced motion, including when it is turned on partway.
    if (sim.reducedMotion) t = CREST_CATCH.flight;

    paw.updateWorldMatrix(true, false);
    wrist.setFromMatrixPosition(paw.matrixWorld);
    elbow.setFromMatrixPosition(elbowJoint.matrixWorld);
    hold.subVectors(wrist, elbow).normalize().multiplyScalar(CREST_CATCH.reach).add(wrist);
    face.setFromEuler(turn.set(0, sim.camYaw, turns && !sim.reducedMotion ? 0 : crestStill(sim).tip));
    hold.add(ray.set(0, RAY * CREST_CATCH.size * CREST_CATCH.rise, 0).applyQuaternion(face));
    root.worldToLocal(hold);
    toRoot(face);

    const u = min(1, t / CREST_CATCH.flight), e = 1 - (1 - u) * (1 - u);
    crest.position.lerpVectors(from, hold, e);
    crest.position.y += CREST_CATCH.hop * sin(PI * u);
    crest.quaternion.slerpQuaternions(fromQ, face, e);
    crest.scale.setScalar(fromS.x + (CREST_CATCH.size - fromS.x) * e);
  }

  return {
    observe,
    clear,
    get crest() { return crest; },
    // While a crest is caught, its pickup has no sparkle or burst of its own.
    claims(fx: { kind: string }) { return !!crest && fx.kind === "star"; },
  };
}
