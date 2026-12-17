// Local playtest only. The game and the ordinary portable build never import this module.
// Give the middle bay more room in a narrow view. It has no notion of the next objective.
function smooth(low, high, value) {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
}

export function sideRoom(sim, aspect, previous, dt) {
  if (aspect >= 0.85 || sim.level.id !== "keep" || sim.cameraMode !== "smart" ||
      sim.reducedMotion || sim.mode !== "play" || sim.legacyCamera) return 0;
  const { pos, grounded, support, vel } = sim.player;
  const middle = sim.level.doors.find(d => d.course === "clouds");
  if (!middle) return 0;
  const dx = middle.x - pos.x;
  const gap = pos.z - middle.z;
  const lateral = smooth(0.4, 3, Math.abs(dx)) * (1 - smooth(3.35, 5, Math.abs(dx)));
  const depth = smooth(14, 1.5, gap) * smooth(-0.6, 0.3, gap);
  const facing = smooth(0.72, 0.99, Math.cos(sim.camYaw));
  const narrow = 1 - smooth(0.48, 0.85, aspect);
  const release = sim.camManual > 0 || vel.z > 0.9 || (grounded && support !== 0);
  // Do not initiate a pan while stopped, jumping or looking around.
  if (!release && (!grounded || Math.hypot(vel.x, vel.z) < 0.1)) return previous;
  const target = release ? 0 : Math.sign(dx) * lateral * depth * facing * narrow;
  const next = previous + (target - previous) * (1 - Math.exp(-(release ? 12 : 6) * dt));
  return Math.abs(next) < 0.0005 ? 0 : next;
}

// The chase solver still owns eye, pivot and obstruction response. Expand the
// projection towards the inside of the courtyard without writing any Sim state.
export function installSideRoom(World, { visualSolidBoxes, nearRectIntersectsAabb }) {
  const proto = World.prototype;
  const follow = proto.frameCamera;
  if (typeof follow !== "function" || proto.sideRoomInstalled) throw Error("Unexpected chase camera");
  const state = new WeakMap();
  function frame(sim, dt) {
    const old = sim.snapCam ? 0 : (state.get(this) ?? 0);
    follow.call(this, sim, dt);
    const camera = this.camera;
    const amount = sideRoom(sim, camera.aspect, old, dt);
    state.set(this, amount);
    if (!amount) return;
    // One continuous expansion, with room on both sides of Pip. No gate lock,
    // tracking of a target point, altered yaw, or steering feedback.
    const h = 1 + 1.08 * Math.abs(amount);
    const w = camera.aspect * h;
    camera.setViewOffset(camera.aspect, 1, (camera.aspect - w) / 2 + w * 0.27 * amount, (1 - h) / 2, w, h);
    const { nearRect } = this.cameraDebug();
    if (visualSolidBoxes(sim.solids).some(box => nearRectIntersectsAabb(nearRect, box))) {
      camera.clearViewOffset();
      state.delete(this);
    }
  }
  proto.frameCamera = frame;
  proto.sideRoomInstalled = true;
  return () => {
    if (proto.frameCamera !== frame) throw Error("Another test replaced the camera");
    proto.frameCamera = follow;
    delete proto.sideRoomInstalled;
  };
}
