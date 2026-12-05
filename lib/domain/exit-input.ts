// Checks what HR typed on the exit page: why the person is leaving, an optional note and the last
// working day (006 Story 11 check 36; ER-1 red line of 5 Dec 2026). Pure: no database, clock or
// network. The caller passes the company's today and the person's stored join date.

import { isCalendarDate } from "@/lib/domain/dates";
import type { FieldErrors, InputCheck, RawInput } from "@/lib/domain/employee-input";

/** Why someone left, as stored in employees.exit_reason, in the order the form shows them. */
export const EXIT_REASONS = ["resigned", "let_go", "retired", "contract_ended", "other"] as const;

export type ExitReason = (typeof EXIT_REASONS)[number];

/** The most characters an exit note may hold (the database checks the same). */
export const EXIT_NOTE_MAX = 500;

/** A checked exit form. `note` null means no note. `lastDay` is YYYY-MM-DD. */
export type ExitInput = { reason: ExitReason; note: string | null; lastDay: string };

const KNOWN: readonly string[] = EXIT_REASONS;

export function isExitReason(text: unknown): text is ExitReason {
  return typeof text === "string" && KNOWN.includes(text);
}

/** Characters as the database's char_length counts them (code points, not UTF-16 units). */
function length(text: string): number {
  return [...text].length;
}

/**
 * Checks the exit form. Trims every value and returns every field error at once:
 * - `exitReason`: one of EXIT_REASONS, exactly → else `exit_reason_required`.
 * - `exitNote`: at most EXIT_NOTE_MAX characters → else `exit_note_too_long`; needed when the reason
 *   is "other" → else `exit_note_required`. Empty is no note (null).
 * - `lastDay`: empty is `today`. A real YYYY-MM-DD date → else `last_day_invalid`; not after
 *   `today` → else `last_day_future`; not before `joinDate` → else `last_day_before_join`.
 * Keys of `raw` that are not these three are ignored.
 */
export function checkExitInput(raw: RawInput, { today, joinDate }: { today: string; joinDate: string }): InputCheck<ExitInput> {
  const fieldErrors: FieldErrors = {};

  const reasonText = (raw.exitReason ?? "").trim();
  if (!isExitReason(reasonText)) fieldErrors.exitReason = "exit_reason_required";

  const note = (raw.exitNote ?? "").trim();
  if (length(note) > EXIT_NOTE_MAX) fieldErrors.exitNote = "exit_note_too_long";
  else if (note === "" && reasonText === "other") fieldErrors.exitNote = "exit_note_required";

  const lastDay = (raw.lastDay ?? "").trim() || today;
  // YYYY-MM-DD text compares as dates do.
  if (!isCalendarDate(lastDay)) fieldErrors.lastDay = "last_day_invalid";
  else if (lastDay > today) fieldErrors.lastDay = "last_day_future";
  else if (lastDay < joinDate) fieldErrors.lastDay = "last_day_before_join";

  if (Object.keys(fieldErrors).length > 0 || !isExitReason(reasonText)) return { ok: false, fieldErrors };
  return { ok: true, value: { reason: reasonText, note: note || null, lastDay } };
}
