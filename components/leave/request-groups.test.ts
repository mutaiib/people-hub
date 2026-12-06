import { describe, expect, it } from "vitest";
import { firstTabWithRows, splitRequests } from "./request-groups";
import { REQUEST_GROUP_TEXT } from "./text";
import type { RequestRow } from "./request-table";

// Owner audit, 6 Dec 2026 (006 Story 12 check 32): the third tab is Closed, so a cancelled or
// rejected request for dates still ahead never reads as "Past"; the requests open on the first tab
// that has something in it.

const TODAY = "2026-12-06";
const row = (id: string, status: RequestRow["status"], startDate: string, endDate = startDate): RequestRow => ({
  id, typeName: "Annual", startDate, endDate, halfDay: false, workingDays: 1, reason: null, status, decidedByName: null, decisionComment: null,
});

describe("splitRequests", () => {
  it("puts ended leave and every cancelled or rejected request in Closed, whatever its dates", () => {
    const split = splitRequests(
      [row("ended", "approved", "2026-11-16", "2026-11-17"), row("cancelled-ahead", "cancelled", "2027-01-11"), row("rejected-ahead", "rejected", "2026-12-17"), row("coming", "approved", "2026-12-21"), row("waiting", "pending", "2026-12-31")],
      TODAY,
    );
    expect(split.closed.map((r) => r.id)).toEqual(["cancelled-ahead", "rejected-ahead", "ended"]);
    expect(split.coming.map((r) => r.id)).toEqual(["coming"]);
    expect(split.waiting.map((r) => r.id)).toEqual(["waiting"]);
  });

  it("names the tab Closed", () => {
    expect(REQUEST_GROUP_TEXT.closed.heading).toBe("Closed");
  });
});

describe("firstTabWithRows", () => {
  const groups = (waiting: number, coming: number, closed: number) => ({
    waiting: Array.from({ length: waiting }, (_, i) => row(`w${i}`, "pending", "2026-12-31")),
    coming: Array.from({ length: coming }, (_, i) => row(`c${i}`, "approved", "2026-12-21")),
    closed: Array.from({ length: closed }, (_, i) => row(`p${i}`, "approved", "2026-11-16")),
  });
  it("opens Waiting, then Coming, then Closed, whichever has something first", () => {
    expect(firstTabWithRows(groups(1, 1, 1))).toBe("waiting");
    expect(firstTabWithRows(groups(0, 1, 1))).toBe("coming");
    expect(firstTabWithRows(groups(0, 0, 2))).toBe("closed");
  });
  it("opens Coming when there is nothing at all", () => {
    expect(firstTabWithRows(groups(0, 0, 0))).toBe("coming");
  });
});
