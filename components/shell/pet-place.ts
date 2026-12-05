// Where Biscuit sits (006 check 39). The pet's home is the bottom-right corner; a drag or the
// arrow keys move it by an offset from home (dx and dy are 0 or less). These pure helpers keep it
// inside the screen and snap it to the nearest side edge or corner on a drop.

export type PetOffset = { dx: number; dy: number };

export type PetBounds = {
  /** The pet at home: its left and top edges, in px from the screen's top left. */
  homeLeft: number;
  homeTop: number;
  /** The nearest the pet may come to the left edge and to the top (below any top bar). */
  minLeft: number;
  minTop: number;
};

export const HOME: PetOffset = { dx: 0, dy: 0 };
/** Within this many px of the top or the bottom, a drop snaps into the corner. */
export const CORNER_SNAP_PX = 96;
/** One arrow-key press moves the pet this far. */
export const NUDGE_PX = 24;

export function clampOffset(offset: PetOffset, bounds: PetBounds): PetOffset {
  const minDx = Math.min(0, bounds.minLeft - bounds.homeLeft);
  const minDy = Math.min(0, bounds.minTop - bounds.homeTop);
  return {
    dx: Math.round(Math.max(minDx, Math.min(0, offset.dx))),
    dy: Math.round(Math.max(minDy, Math.min(0, offset.dy))),
  };
}

/** A drop: to the nearer side edge, and into a corner when it is close to the top or the bottom. */
export function snapOffset(offset: PetOffset, bounds: PetBounds): PetOffset {
  const kept = clampOffset(offset, bounds);
  const minDx = Math.min(0, bounds.minLeft - bounds.homeLeft);
  const minDy = Math.min(0, bounds.minTop - bounds.homeTop);
  const dx = kept.dx < minDx / 2 ? minDx : 0;
  let dy = kept.dy;
  if (dy - minDy < CORNER_SNAP_PX) dy = minDy;
  if (-dy < CORNER_SNAP_PX) dy = 0;
  return { dx, dy };
}

/** An arrow key moves the pet by one nudge, inside the screen. */
export function nudgeOffset(offset: PetOffset, key: string, bounds: PetBounds): PetOffset | null {
  const step: Record<string, PetOffset> = {
    ArrowLeft: { dx: -NUDGE_PX, dy: 0 },
    ArrowRight: { dx: NUDGE_PX, dy: 0 },
    ArrowUp: { dx: 0, dy: -NUDGE_PX },
    ArrowDown: { dx: 0, dy: NUDGE_PX },
  };
  if (key === "Home") return HOME;
  const move = step[key];
  if (!move) return null;
  return clampOffset({ dx: offset.dx + move.dx, dy: offset.dy + move.dy }, bounds);
}

/** A saved offset, or home when it is missing or not an offset. */
export function readOffset(saved: string | null): PetOffset {
  if (!saved) return HOME;
  try {
    const value: unknown = JSON.parse(saved);
    if (
      typeof value === "object" &&
      value !== null &&
      typeof (value as PetOffset).dx === "number" &&
      typeof (value as PetOffset).dy === "number" &&
      Number.isFinite((value as PetOffset).dx) &&
      Number.isFinite((value as PetOffset).dy)
    ) {
      return { dx: (value as PetOffset).dx, dy: (value as PetOffset).dy };
    }
  } catch {
    // A broken saved value sends the pet home.
  }
  return HOME;
}
