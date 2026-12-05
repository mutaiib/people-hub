import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Profile } from "./profile";

// An Exited person's profile says "Left on <date>" to everyone, and why and HR's note only when the
// page hands them over: the page reads them with an employee.exit grant, which only HR Admins get
// (006 Story 11 check 36; lib/data/people.ts getExitDetails).

vi.useFakeTimers({ now: new Date("2026-12-05T06:00:00Z"), toFake: ["Date"] });

const exited = {
  fullName: "Rahul Verma",
  workEmail: "rahul@example.com",
  jobTitle: "Analyst",
  role: "employee" as const,
  status: "exited" as const,
  joinDate: "2023-02-01",
  exitDate: "2026-12-04",
  departmentName: "Finance",
  managerId: null,
  managerName: null,
  directReports: [],
};

const render = (props: Parameters<typeof Profile>[0]) => renderToStaticMarkup(createElement(Profile, props));

describe("Profile of an Exited person", () => {
  it("HR: says when they left, why, and the note", () => {
    const html = render({ person: exited, exitDetails: { reason: "resigned", note: "Took a role in Pune" } });
    expect(html).toContain("Left on");
    expect(html).toContain("Fri 4 Dec \u00b7 Resigned");
    expect(html).toContain("Exit note (only HR sees it)");
    expect(html).toContain("Took a role in Pune");
  });

  it("HR, an exit with no note: why, and no note label", () => {
    const html = render({ person: exited, exitDetails: { reason: "retired", note: null } });
    expect(html).toContain("Fri 4 Dec \u00b7 Retired");
    expect(html).not.toContain("Exit note");
  });

  it("everyone else: the day only, with no reason and no note", () => {
    const html = render({ person: exited });
    expect(html).toContain("Left on");
    expect(html).toContain("Fri 4 Dec<");
    for (const words of ["Resigned", "Let go", "Retired", "Contract ended", "Other", "\u00b7", "Exit note"]) {
      expect(html).not.toContain(words);
    }
  });

  it("says nothing about leaving for someone who has not exited", () => {
    const html = render({ person: { ...exited, status: "active", exitDate: null } });
    expect(html).not.toContain("Left on");
  });
});
