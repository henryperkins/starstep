import * as T from "three";
import type { Sim } from "@/game/sim";

const { min, sin, PI } = Math;

// Storyboard proportions at Pip's own scale. The paw grips the crest's
// lowest ray a tenth of a metre past the wrist, with the crest at 0.62 of
// its world size. The hop rises 0.35 at the middle of the flight.
export const CREST_CATCH = { flight: 0.25, size: 0.62, reach: 0.1, rise: 0.9, hop: 0.35 } as const;
const RAY = 0.48; // compassCrest's long rays

type Model = Pick<Sim, "mode" | "crestId" | "reducedMotion" | "effectEpoch" | "camYaw">;

// The earned crest is its own pickup effect. A copy of the touched crest
// leaves the spot where it was drawn, hops into Pip's left paw on the
// salute's clock and stays there until the crest card closes, however it
// closes. It shares the world crest's geometry and material.
export function crestCatch(root: T.Object3D) {
  let crest: T.Mesh | undefined;
  let id: string | null = null, epoch = -1, t = 0;
  const from = new T.Vector3(), fromQ = new T.Quaternion(), fromS = new T.Vector3();
  const wrist = new T.Vector3(), elbow = new T.Vector3(), hold = new T.Vector3();
  const face = new T.Quaternion(), local = new T.Quaternion(), yaw = new T.Euler();

  function clear() {
    crest?.removeFromParent();
    crest = undefined;
    id = null;
  }

  // Root space, so a moved course root carries the crest with it.
  function toRoot(q: T.Quaternion) {
    return q.premultiply(root.getWorldQuaternion(local).invert());
  }

  function observe(sim: Model, dt: number, on: boolean, source?: T.Mesh, paw?: T.Object3D) {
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
      t = sim.reducedMotion ? CREST_CATCH.flight : 0;
    } else t += dt;

    paw.updateWorldMatrix(true, false);
    wrist.setFromMatrixPosition(paw.matrixWorld);
    elbow.setFromMatrixPosition(elbowJoint.matrixWorld);
    hold.subVectors(wrist, elbow).normalize().multiplyScalar(CREST_CATCH.reach).add(wrist);
    hold.y += RAY * CREST_CATCH.size * CREST_CATCH.rise;
    root.worldToLocal(hold);
    toRoot(face.setFromEuler(yaw.set(0, sim.camYaw, 0)));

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
