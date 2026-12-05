import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DateField } from "./date-field";

// QA 5 Dec 2026: the calendar's text box shows the date as words, so the form must post the
// YYYY-MM-DD value from its own hidden input, and only that input carries the name.
function render(value: string): string {
  return renderToStaticMarkup(createElement(DateField, { label: "Start date", name: "startDate", value, onChange: () => {} }));
}

describe("DateField posts YYYY-MM-DD", () => {
  it("posts the date as YYYY-MM-DD under its name, once", () => {
    const html = render("2026-12-29");
    expect(html).toContain('<input type="hidden" name="startDate" value="2026-12-29"/>');
    expect(html.match(/name="startDate"/g)).toHaveLength(1);
  });

  it("does not break on a value that is not a date", () => {
    expect(() => render("29 December 2026")).not.toThrow();
  });
});

// T091 (b): the calendar's marks.
import { dayMarks } from "./date-field";

describe("dayMarks", () => {
  const marks = { weekends: true, holidays: { "2026-12-25": "Christmas Day" }, booked: { "2026-12-29": "Your leave" } };

  it("dims a Saturday and a Sunday and says so", () => {
    expect(dayMarks("2026-12-26", marks)).toEqual({ kinds: ["weekend"], spoken: "weekend" });
    expect(dayMarks("2026-12-27", marks).kinds).toEqual(["weekend"]);
  });

  it("marks a holiday with its name", () => {
    expect(dayMarks("2026-12-25", marks)).toEqual({ kinds: ["holiday"], spoken: "holiday, Christmas Day" });
  });

  it("marks a booked day, and a holiday that falls on a weekend gets both", () => {
    expect(dayMarks("2026-12-29", marks)).toEqual({ kinds: ["booked"], spoken: "already booked, Your leave" });
    const both = dayMarks("2027-01-01", { weekends: true, holidays: { "2027-01-01": "New Year" } });
    expect(both.kinds).toEqual(["holiday"]);
    expect(dayMarks("2027-01-02", { weekends: true, holidays: { "2027-01-02": "Make-up day" } }).kinds).toEqual(["weekend", "holiday"]);
  });

  it("marks nothing on an ordinary day or without marks", () => {
    expect(dayMarks("2026-12-30", marks)).toEqual({ kinds: [], spoken: "" });
    expect(dayMarks("2026-12-26", {})).toEqual({ kinds: [], spoken: "" });
  });
});

// 006 Story 12 check 9 (T159): end dates past the days left can't be picked, and each says why.
describe("dayMarks: the end date's cap", () => {
  const marks = { weekends: true, limit: { after: "2026-12-15", label: "past your days left" } };

  it("marks each day after the cap with the reason, and none on or before it", () => {
    expect(dayMarks("2026-12-16", marks)).toEqual({ kinds: ["limit"], spoken: "past your days left" });
    expect(dayMarks("2026-12-15", marks)).toEqual({ kinds: [], spoken: "" });
    expect(dayMarks("2026-12-19", marks).kinds).toEqual(["weekend", "limit"]);
  });
});
