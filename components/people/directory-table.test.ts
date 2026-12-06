import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DirectoryTable } from "./directory-table";

// An Exited person on People shows the same "Left on <date> · <why>" line as their profile
// (006 Story 11 check 36). Nobody else gets one.

vi.useFakeTimers({ now: new Date("2026-12-05T06:00:00Z"), toFake: ["Date"] });

const base = {
  jobTitle: "Analyst",
  joinDate: "2023-02-01",
  departmentName: "Finance",
  managerId: null,
  managerName: null,
};

describe("DirectoryTable", () => {
  it("says when an Exited person left and why, and nothing of the kind for anyone else", () => {
    const html = renderToStaticMarkup(
      createElement(DirectoryTable, {
        rows: [
          { ...base, id: "a", fullName: "Rahul Verma", status: "exited", exitDate: "2026-12-04", exitReason: "let_go" },
          { ...base, id: "b", fullName: "Old Leaver", status: "exited", exitDate: "2025-06-30", exitReason: null },
          { ...base, id: "c", fullName: "Sara Khan", status: "active", exitDate: null, exitReason: null },
        ],
        searched: null,
        today: "2026-12-05",
      }),
    );

    // Short, so Status fits two lines: the badge and the day, then why (006 Story 12 check 26).
    expect(html).toContain("Left 4 Dec<");
    expect(html).toContain(">Let go<");
    expect(html).toContain("Left 30 Jun 2025<");
    expect(html).not.toContain("Left on");
  });

  it("gives no such line to someone who has not exited", () => {
    const html = renderToStaticMarkup(
      createElement(DirectoryTable, {
        rows: [{ ...base, id: "c", fullName: "Sara Khan", status: "active", exitDate: null, exitReason: null }],
        searched: null,
        today: "2026-12-05",
      }),
    );
    expect(html).not.toContain("Left ");
  });

  it("offers one way out when nothing matches", () => {
    const html = renderToStaticMarkup(createElement(DirectoryTable, { rows: [], searched: "zz", today: "2026-12-05" }));
    expect(html).toContain("Clear search and filters");
    expect(html).not.toContain("Clear filters");
    expect(html).not.toContain(">Clear search<");
  });
});
