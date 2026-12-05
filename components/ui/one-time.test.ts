import { describe, expect, it } from "vitest";
import { ONE_TIME_PARAMS, viewHref, withNonce, withoutOneTime } from "./one-time";

describe("withNonce", () => {
  it("adds n after a query", () => {
    expect(withNonce("/leave-settings?tab=holidays&notice=holiday_added", 1_000)).toBe("/leave-settings?tab=holidays&notice=holiday_added&n=rs");
  });

  it("starts a query when there is none", () => {
    expect(withNonce("/leave-settings", 35)).toBe("/leave-settings?n=z");
  });

  it("two saves a moment apart land on different addresses", () => {
    const address = "/leave-settings?tab=holidays&year=2026&notice=holiday_added";
    expect(withNonce(address, 1_000)).not.toBe(withNonce(address, 1_001));
  });
});

describe("withoutOneTime", () => {
  it("drops the notice, what it names and the nonce, and keeps the view", () => {
    const query = new URLSearchParams("tab=holidays&year=2027&notice=holiday_removed&date=2027-01-26&n=abc&show=all&request=r&approved=a&refused=b&why=c");
    expect(withoutOneTime(query).toString()).toBe("tab=holidays&year=2027&show=all");
  });

  it("keeps a list's own filters: the Activity log's from and to survive paging (code review, 5 Dec)", () => {
    const query = new URLSearchParams("from=2026-11-01&to=2026-11-30&page=1&notice=moved&moved_to=m2&moved=r1");
    expect(withoutOneTime(query).toString()).toBe("from=2026-11-01&to=2026-11-30&page=1");
  });

  it("names every one-time parameter", () => {
    expect([...ONE_TIME_PARAMS]).toEqual(["notice", "request", "approved", "refused", "undone", "kept", "why", "date", "task", "moved", "moved_to", "n"]);
  });
});

describe("viewHref", () => {
  const query = { tab: "holidays", year: "2027", notice: "holiday_added", n: "abc", date: ["2027-01-26"] };

  it("sets the choice and drops the one-time parameters", () => {
    expect(viewHref("/leave-settings", query, "tab", "allocations", "types")).toBe("/leave-settings?year=2027&tab=allocations");
  });

  it("the default choice needs no parameter", () => {
    expect(viewHref("/leave-settings", { tab: "holidays" }, "tab", "types", "types")).toBe("/leave-settings");
  });

  it("keeps each value of a repeated parameter", () => {
    expect(viewHref("/people", { dept: ["a", "b"] }, "page", "2", "1")).toBe("/people?dept=a&dept=b&page=2");
  });
});
