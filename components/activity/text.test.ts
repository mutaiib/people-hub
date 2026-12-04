import { describe, expect, it } from "vitest";
import { LOG_KINDS } from "@/lib/domain/activity";
import { fieldLabel, formatDateTime, logKindLabel, previousText } from "./text";

describe("logKindLabel", () => {
  it("has a label for every kind of change", () => {
    for (const action of LOG_KINDS) {
      expect(logKindLabel(action), action).not.toBe("Other change");
    }
  });

  it("falls back for an unknown action", () => {
    expect(logKindLabel("x.y")).toBe("Other change");
  });
});

describe("fieldLabel", () => {
  it("names a known key", () => {
    expect(fieldLabel("job_title")).toBe("Job title");
  });

  it("makes a label from an unknown key", () => {
    expect(fieldLabel("some_new_key")).toBe("Some new key");
  });
});

describe("formatDateTime", () => {
  it("writes the moment in the time zone passed in, on a 24-hour clock", () => {
    expect(formatDateTime("2026-12-04T20:00:00.000Z", "Asia/Kolkata")).toBe("5 December 2026, 01:30");
  });

  it("writes midnight as 00:00", () => {
    expect(formatDateTime("2026-12-04T00:00:00.000Z", "UTC")).toBe("4 December 2026, 00:00");
  });
});

describe("previousText", () => {
  it("counts the people per old value", () => {
    expect(previousText({ "18": 140, none: 7 })).toBe("140 people had 18 days; 7 people had no days set");
  });

  it('says "1 person"', () => {
    expect(previousText({ "18": 1, none: 1 })).toBe("1 person had 18 days; 1 person had no days set");
  });
});
