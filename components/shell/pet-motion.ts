// Biscuit's motion (006 check 39): one requestAnimationFrame loop moves every part that follows
// something (the head and eyes toward the pointer, the lean, the press squish, the place on the
// screen while dragged or dropped). Each value glides toward its target, by time, not by frame, so
// the motion is the same at 60 Hz and 120 Hz. CSS never adds a transition to these parts.

/** Smoothing: a value covers this share of the gap each 1/60 s (about 0.12, per the owner's review). */
export const FOLLOW_PER_FRAME = 0.12;
/** While dragged, the pet keeps up with the finger more closely. */
export const DRAG_PER_FRAME = 0.4;
const FRAME_MS = 1000 / 60;

/** The share of the gap a value covers in `ms`, for a per-frame share `perFrame` at 60 Hz. */
export function followShare(ms: number, perFrame: number): number {
  if (ms <= 0) return 0;
  return 1 - Math.pow(1 - perFrame, ms / FRAME_MS);
}

/** One step of a damped spring (for landings and the press release: one gentle overshoot). */
export function springStep(
  value: number,
  velocity: number,
  target: number,
  ms: number,
  stiffness = 260,
  damping = 22,
): { value: number; velocity: number } {
  // Small sub-steps keep the spring steady when a frame is late.
  let x = value;
  let v = velocity;
  let left = Math.min(ms, 64) / 1000;
  while (left > 0) {
    const dt = Math.min(left, 1 / 120);
    const force = -stiffness * (x - target) - damping * v;
    v += force * dt;
    x += v * dt;
    left -= dt;
  }
  return { value: x, velocity: v };
}

/** The values the loop moves. */
export type PetPose = {
  turn: number;
  shiftX: number;
  shiftY: number;
  eyeX: number;
  eyeY: number;
  pullX: number;
  pullY: number;
  /** The press and hover squish. */
  scale: number;
  /** The pet's place, as an offset from its home corner. */
  dx: number;
  dy: number;
};

export const REST_POSE: PetPose = { turn: 0, shiftX: 0, shiftY: 0, eyeX: 0, eyeY: 0, pullX: 0, pullY: 0, scale: 1, dx: 0, dy: 0 };

/** True once every value is within a hair of its target and has stopped moving. */
export function isSettled(now: PetPose, target: PetPose, speed: { scale: number; dx: number; dy: number }): boolean {
  const keys = Object.keys(now) as (keyof PetPose)[];
  const close = keys.every((key) => Math.abs(now[key] - target[key]) < (key === "scale" ? 0.0005 : 0.02));
  return close && Math.abs(speed.scale) < 0.001 && Math.abs(speed.dx) < 0.05 && Math.abs(speed.dy) < 0.05;
}
