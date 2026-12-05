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
