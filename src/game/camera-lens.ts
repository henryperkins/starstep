/** Rendered chase-camera lens. Part of the campaign freeze; changing it reopens the camera row. */
export const CAMERA_LENS = { fov: 52, near: 0.12, far: 240 } as const;

export const CHASE_CAMERA = {
  distance: 5.7,
  targetOffsetY: 0.42,
  restPitch: 0.32,
  minPitch: -0.15,
  maxPitch: 1.05,
  nearPlanePad: 0.03,
  followResponse: 8,
  clipSnapDistanceSquared: 0.04,
  movingSpeedThreshold: 0.9,
  idleYawSpeed: 1.2,
  idlePitchSpeed: 0.45,
  mouseYawScale: 0.0042,
  mousePitchScale: 0.003,
  mouseHoldSeconds: 0.85,
  keyYawSpeed: 1.55,
  keyHoldSeconds: 0.5,
  stickYawSpeed: 1.8,
  stickPitchSpeed: 1.1,
  stickHoldSeconds: 0.4,
};
