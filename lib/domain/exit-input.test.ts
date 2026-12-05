import { describe, expect, it } from "vitest";
import { EXIT_NOTE_MAX, EXIT_REASONS, checkExitInput } from "@/lib/domain/exit-input";

// checkExitInput(raw, { today, joinDate }): what HR typed on the exit page (006 Story 11 check 36;
// ER-1 red line of 5 Dec 2026). Why they are leaving is one of five; the note is optional, at most
// 500 characters, and needed for "other"; the last working day is not after today (company time)
// and not before the join date, and is today when left empty.

const TODAY = "2026-12-05";
const JOINED = "2024-01-15";
const dates = { today: TODAY, joinDate: JOINED };

describe("checkExitInput", () => {
  it("lists the five reasons in the order the form shows them", () => {
    expect(EXIT_REASONS).toEqual(["resigned", "let_go", "retired", "contract_ended", "other"]);
    expect(EXIT_NOTE_MAX).toBe(500);
  });

  it.each(EXIT_REASONS.filter((reason) => reason !== "other"))("accepts %s with no note and no day: the day is today", (reason) => {
    expect(checkExitInput({ exitReason: reason }, dates)).toEqual({
      ok: true,
      value: { reason, note: null, lastDay: TODAY },
    });
  });

  it("trims the reason, the note and the day", () => {
    expect(checkExitInput({ exitReason: " resigned ", exitNote: "  Moving to Pune  ", lastDay: " 2026-12-04 " }, dates)).toEqual({
      ok: true,
      value: { reason: "resigned", note: "Moving to Pune", lastDay: "2026-12-04" },
    });
  });

  it("a note of spaces only is no note", () => {
    expect(checkExitInput({ exitReason: "retired", exitNote: "   " }, dates)).toEqual({
      ok: true,
      value: { reason: "retired", note: null, lastDay: TODAY },
    });
  });

  it.each([
    ["missing", undefined],
    ["empty", ""],
    ["unknown", "fired"],
    ["the label, not the value", "Let go"],
    ["upper case", "RESIGNED"],
  ])("refuses a reason that is %s: exit_reason_required", (_name, exitReason) => {
    expect(checkExitInput({ exitReason }, dates)).toEqual({ ok: false, fieldErrors: { exitReason: "exit_reason_required" } });
  });

  it("refuses other without a note: exit_note_required", () => {
    expect(checkExitInput({ exitReason: "other", exitNote: "  " }, dates)).toEqual({
      ok: false,
      fieldErrors: { exitNote: "exit_note_required" },
    });
  });

  it("accepts other with a note", () => {
    expect(checkExitInput({ exitReason: "other", exitNote: "Moved abroad with family" }, dates)).toEqual({
      ok: true,
      value: { reason: "other", note: "Moved abroad with family", lastDay: TODAY },
    });
  });

  it("accepts a note of exactly 500 characters, counted as the database counts them", () => {
    const note = "\u{1F600}".repeat(EXIT_NOTE_MAX);
    expect(checkExitInput({ exitReason: "resigned", exitNote: note }, dates)).toMatchObject({ ok: true, value: { note } });
  });

  it("refuses a note of 501 characters: exit_note_too_long", () => {
    expect(checkExitInput({ exitReason: "resigned", exitNote: "a".repeat(EXIT_NOTE_MAX + 1) }, dates)).toEqual({
      ok: false,
      fieldErrors: { exitNote: "exit_note_too_long" },
    });
  });

  it("refuses an over-long note with other as too long, not missing", () => {
    expect(checkExitInput({ exitReason: "other", exitNote: "a".repeat(EXIT_NOTE_MAX + 1) }, dates)).toEqual({
      ok: false,
      fieldErrors: { exitNote: "exit_note_too_long" },
    });
  });

  it("accepts today as the last working day", () => {
    expect(checkExitInput({ exitReason: "resigned", lastDay: TODAY }, dates)).toMatchObject({ ok: true, value: { lastDay: TODAY } });
  });

  it("refuses tomorrow: last_day_future", () => {
    expect(checkExitInput({ exitReason: "resigned", lastDay: "2026-12-06" }, dates)).toEqual({
      ok: false,
      fieldErrors: { lastDay: "last_day_future" },
    });
  });

  it("accepts the join date itself", () => {
    expect(checkExitInput({ exitReason: "resigned", lastDay: JOINED }, dates)).toMatchObject({ ok: true, value: { lastDay: JOINED } });
  });

  it("refuses the day before the join date: last_day_before_join", () => {
    expect(checkExitInput({ exitReason: "resigned", lastDay: "2024-01-14" }, dates)).toEqual({
      ok: false,
      fieldErrors: { lastDay: "last_day_before_join" },
    });
  });

  it("someone who joins in the future can only leave on their join date or after, so today is refused", () => {
    expect(checkExitInput({ exitReason: "resigned" }, { today: TODAY, joinDate: "2026-12-10" })).toEqual({
      ok: false,
      fieldErrors: { lastDay: "last_day_before_join" },
    });
  });

  it.each([["not a date", "next week"], ["no such day", "2026-02-30"], ["another format", "04/12/2026"]])(
    "refuses a day that is %s: last_day_invalid",
    (_name, lastDay) => {
      expect(checkExitInput({ exitReason: "resigned", lastDay }, dates)).toEqual({
        ok: false,
        fieldErrors: { lastDay: "last_day_invalid" },
      });
    },
  );

  it("returns every field error at once", () => {
    expect(checkExitInput({ exitReason: "", exitNote: "a".repeat(501), lastDay: "2027-01-01" }, dates)).toEqual({
      ok: false,
      fieldErrors: { exitReason: "exit_reason_required", exitNote: "exit_note_too_long", lastDay: "last_day_future" },
    });
  });

  it("ignores every other key", () => {
    expect(checkExitInput({ exitReason: "retired", status: "active", exit_date: "2020-01-01" }, dates)).toEqual({
      ok: true,
      value: { reason: "retired", note: null, lastDay: TODAY },
    });
  });
});
