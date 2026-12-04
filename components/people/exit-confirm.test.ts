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
    createElement(ExitConfirm, { action: async () => state, first: "Meera", cancelHref: "/people/meera" }),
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
      expect(html).not.toContain("will no longer be able to sign in");
    },
  );

  it("shows the confirmation, the button and Cancel before any refusal", () => {
    const html = render({ values: {}, fieldErrors: {} });

    expect(html).toContain("will no longer be able to sign in");
    expect(html).toContain("<button");
    expect(html).toContain('href="/people/meera"');
  });
});
