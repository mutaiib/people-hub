import "server-only";

// How many questions one signed-in person may ask (contracts/assistant.md §2). Kept in memory
// only: a restart forgets it. It reads no data and no clock.

export function createLimiter({ max, windowMs }: { max: number; windowMs: number }) {
  const takes = new Map<string, number[]>();
  /** This user's takes still in the window at `nowMs`, oldest first. Reads only. */
  const inWindow = (userId: string, nowMs: number) => (takes.get(userId) ?? []).filter((time) => time > nowMs - windowMs);

  return {
    /** Records the take and returns true, or returns false if `max` takes are still in the window. */
    tryTake(userId: string, nowMs: number): boolean {
      const recent = (takes.get(userId) ?? []).filter((time) => time > nowMs - windowMs);
      if (recent.length === 0) takes.delete(userId);
      else takes.set(userId, recent);

      if (recent.length >= max) return false;
      takes.set(userId, [...recent, nowMs]);
      return true;
    },
    /** How many takes this user has left at `nowMs` (006 Story 12 check 3). Takes none. */
    remaining(userId: string, nowMs: number): number {
      return Math.max(0, max - inWindow(userId, nowMs).length);
    },
    /** When this user's oldest take in the window leaves it, so one more is free; null with none. */
    freesAt(userId: string, nowMs: number): number | null {
      const recent = inWindow(userId, nowMs);
      return recent.length === 0 ? null : Math.min(...recent) + windowMs;
    },
  };
}

export const questionLimiter = createLimiter({ max: 20, windowMs: 3_600_000 });
