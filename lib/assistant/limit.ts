import "server-only";

// How many questions one signed-in person may ask (contracts/assistant.md §2). Kept in memory
// only: a restart forgets it. It reads no data and no clock.

export function createLimiter({ max, windowMs }: { max: number; windowMs: number }) {
  const takes = new Map<string, number[]>();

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
  };
}

export const questionLimiter = createLimiter({ max: 20, windowMs: 3_600_000 });
