import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { FormState } from "@/app/(app)/people/actions";
import { ExitConfirm } from "./exit-confirm";

// The refusal comes back from the server action, so the test hands the component that answer.
const answer = vi.hoisted(() => ({ state: undefined as unknown }));
vi.mock("react", async (load) => ({
  ...(await load<typeof import("react")>()),
  useActionState: () => [answer.state, () => {}, false],
}));

function render(state: FormState): string {
  answer.state = state;
  return renderToStaticMarkup(
    createElement(ExitConfirm, {
      action: async () => state,
      first: "Meera",
      fullName: "Meera Iyer",
      cancelHref: "/people/meera",
      today: "2026-12-05",
      defaultDay: "2026-12-04",
      joinDate: "2024-01-15",
    }),
  );
}

describe("ExitConfirm after a refusal (B8)", () => {
  it.each(["exit_has_reports", "already_exited"] as const)(
    "shows the message only: the page already has the link back (%s)",
    (formError) => {
      const html = render({ values: {}, fieldErrors: {}, formError, names: { [formError]: { first: "Meera Iyer", count: 2 } } });

      expect(html).toContain(formError === "already_exited" ? "Meera has already exited." : "2 people report to Meera.");
      expect(html).not.toContain("<a ");
      expect(html).not.toContain("<button");
      expect(html).not.toContain("be undone");
    },
  );

  it("shows the confirmation, the button and Cancel before any refusal", () => {
    const html = render({ values: {}, fieldErrors: {} });

    expect(html).toContain("You can&#x27;t undo Meera&#x27;s exit");
    expect(html).toContain("<button");
    expect(html).toContain('href="/people/meera"');
  });
});

// Why and when (006 Story 11 check 36; ER-1 red line of 5 Dec 2026).
describe("ExitConfirm asks why and the last working day", () => {
  it("offers the five reasons, the last working day starting on the last working day (Story 12 check 15), and the note only HR sees", () => {
    const html = render({ values: {}, fieldErrors: {} });

    expect(html).toContain("Why are they leaving?");
    for (const words of ["Resigned", "Let go", "Retired", "Contract ended", "Other"]) expect(html).toContain(words);
    for (const value of ["resigned", "let_go", "retired", "contract_ended", "other"]) expect(html).toContain(`value="${value}"`);
    expect(html).toContain('name="exitReason"');
    expect(html).toContain("Last working day");
    expect(html).toContain('name="lastDay"');
    expect(html).toContain('value="2026-12-04"');
    expect(html).toContain("Note (optional; only HR sees it)");
    expect(html).toContain('name="exitNote"');
  });

  it("shows a refused field by the field and in the line under the buttons, and keeps what was typed", () => {
    const html = render({
      values: { exitReason: "other", exitNote: "", lastDay: "2026-12-09" },
      fieldErrors: { exitNote: "exit_note_required", lastDay: "last_day_future" },
    });

    // By each field, its message; under the buttons, the fields that need attention, by name.
    expect(html).toContain("Add a note to say why");
    expect(html).toContain("Choose today or an earlier day");
    expect(html).toContain("2 fields need attention");
    expect(html).toMatch(/>Note</);
    expect(html).toMatch(/>Last working day</);
    expect(html).toContain('value="2026-12-09"');
  });
});
