// What an activity log row records for a change (contracts/changes.md §3; DA-2, FR-035, FR-036).
// Pure: no database, clock or network.

/**
 * The activity_log row for one saved change. `actor_id` comes from the grant, not from here.
 * Written here, not in lib/data/write.ts, so no file in lib/domain/ imports from lib/data/
 * (contracts/changes.md §1, amendment B5).
 */
export type LogEntry = {
  /** For example "employee.edit". */
  action: string;
  /** For example "employee". */
  entityType: string;
  entityId: string;
  /** Null for a create. */
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
};

export type FieldDiff = {
  before: Record<string, unknown>;
  after: Record<string, unknown>;
};

/**
 * Compares the keys of `after` with the same keys in `before`. Returns only the keys whose values
 * differ, with their old and new values, or null when none differ. Keys only in `before` are
 * ignored. null and undefined count as the same, and an undefined value is recorded as null.
 */
export function diffFields(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): FieldDiff | null {
  const diff: FieldDiff = { before: {}, after: {} };
  let changed = false;

  for (const key of Object.keys(after)) {
    const oldValue = (Object.hasOwn(before, key) ? before[key] : undefined) ?? null;
    const newValue = after[key] ?? null;
    if (oldValue !== newValue) {
      diff.before[key] = oldValue;
      diff.after[key] = newValue;
      changed = true;
    }
  }

  return changed ? diff : null;
}
