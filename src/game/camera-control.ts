import { CHASE_CAMERA } from "@/game/camera-lens";

export type CameraMode = "smart" | "free";
export type CameraRules = CameraMode | "legacy";

/** Fixed-step input tuning. Changes to these values affect recorded input. */
export const FOLLOW = {
  commitSeconds: 0.24,
  easeSeconds: 0.18,
  manualSeconds: 1,
  turnRadiansPerSecond: 2.1,
  turnResponse: 4.8,
  pitchResponse: 2.6,
  stickTurn: 0.14,
  reverseY: -0.4,
} as const;

type Orbit = { camYaw: number; camPitch: number; moveYaw: number; camManual: number };

/** Only Sim advances this state. The renderer's collision offsets never steer Pip. */
export class RunCamera {
  x = 0;
  y = 0;
  steady = 0;

  release() {
    this.x = this.y = this.steady = 0;
  }

  // Sample the view at the beginning of the new gesture, before this tick's
  // look delta. Compare with the accepted direction, so gradual turns count.
  steer(orbit: Orbit, view: number, x: number, y: number, active: boolean) {
    if (!active) {
      this.release();
      orbit.moveYaw = orbit.camYaw;
      return;
    }
    if (this.x * x + this.y * y < Math.cos(FOLLOW.stickTurn)) {
      this.x = x;
      this.y = y;
      orbit.moveYaw = view;
      this.steady = 0;
    }
  }

  follow(orbit: Orbit, running: boolean, vx: number, vz: number, dt: number) {
    const speed = Math.hypot(vx, vz);
    if (!running || this.y < FOLLOW.reverseY || speed <= CHASE_CAMERA.movingSpeedThreshold) {
      this.steady = 0;
      return;
    }
    const heading = Math.atan2(-vx, -vz);
    const intended = orbit.moveYaw - Math.atan2(this.x, this.y);
    // Bumping into a wall or sliding sideways is not a request to turn.
    if (Math.cos(heading - intended) < 0.96) {
      this.steady = 0;
      return;
    }
    // A run can become committed during the manual hold, but its easing
    // starts only after the player has had the full second to look around.
    const cap = FOLLOW.commitSeconds + (orbit.camManual > 0 ? 0 : FOLLOW.easeSeconds);
    this.steady = Math.min(this.steady + dt, cap);
    if (this.steady <= FOLLOW.commitSeconds) return;
    const ramp = (this.steady - FOLLOW.commitSeconds) / FOLLOW.easeSeconds;
    const ease = ramp * ramp * (3 - 2 * ramp);
    const angle = heading - orbit.camYaw;
    const arc = Math.atan2(Math.sin(angle), Math.cos(angle));
    const limit = FOLLOW.turnRadiansPerSecond * dt;
    const turn = arc * (1 - Math.exp(-FOLLOW.turnResponse * dt));
    orbit.camYaw += ease * Math.max(-limit, Math.min(limit, turn));
    orbit.camPitch += ease * (CHASE_CAMERA.restPitch - orbit.camPitch) * (1 - Math.exp(-FOLLOW.pitchResponse * dt));
  }
}
