import { describe, expect, it } from "vitest";
import { keepsScroll } from "./view-scroll";

const here = { pathname: "/my-leave", search: "?tab=coming" };

describe("keepsScroll", () => {
  it("keeps the scroll for a tab on the same page", () => {
    expect(keepsScroll("/my-leave?tab=closed", here)).toBe(true);
    expect(keepsScroll("?tab=closed", here)).toBe(true);
    expect(keepsScroll("/my-leave", here)).toBe(true);
  });

  it("goes to the top for another page", () => {
    expect(keepsScroll("/my-leave/apply", here)).toBe(false);
    expect(keepsScroll("/people", here)).toBe(false);
  });

  it("goes to the top when a list turns its page", () => {
    expect(keepsScroll("/activity-log?page=2", { pathname: "/activity-log", search: "" })).toBe(false);
    expect(keepsScroll("/activity-log?page=2&from=2026-11-01", { pathname: "/activity-log", search: "?page=1&from=2026-11-01" })).toBe(false);
  });

  it("keeps the scroll for a filter that leaves the page number alone", () => {
    expect(keepsScroll("/people?department=d1", { pathname: "/people", search: "" })).toBe(true);
  });

  it("goes to the top for another site", () => {
    expect(keepsScroll("https://example.com/my-leave", here)).toBe(false);
  });
});
