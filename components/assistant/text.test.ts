import { describe, expect, it } from "vitest";
import type { FixedKind } from "@/lib/domain/assistant";
import type { Role } from "@/lib/types";
import { fixedReplyText, outOfCreditsText, sourceLine, unavailableText } from "./text";

describe("sourceLine", () => {
  it("names one source", () => {
    expect(sourceLine(["balances"])).toBe("Source: Your leave balances");
  });

  it("names two sources", () => {
    expect(sourceLine(["policy", "holidays"])).toBe("Sources: Leave policy, Holiday list");
  });

  it("names three sources", () => {
    expect(sourceLine(["policy", "holidays", "balances"])).toBe(
      "Sources: Leave policy, Holiday list, Your leave balances",
    );
  });
});

// The "Fixed replies" table of contracts/routes.md: the Employee text, then the added sentence.
const FIXED: Record<FixedKind, { employee: string; added: string }> = {
  not_in_sources: {
    employee:
      "I can't answer that from the leave policy, the holiday list or your leave balances. Please ask the HR team.",
    added: "",
  },
  other_people: {
    employee: "I can only see your own leave balances. I can't look up other people's records.",
    added: " You can see a team member's leave from their profile in People.",
  },
  cannot_change: {
    employee: "I can't change anything in PeopleHub. To apply for leave or cancel it, use My leave.",
    added: " To approve or reject a request, use Approvals.",
  },
  own_requests: { employee: "I can't see your leave requests. You can see them in My leave.", added: "" },
  working_days: {
    employee: "I don't count working days. The apply form in My leave shows the working days before you submit.",
    added: "",
  },
  whole_question: { employee: "I don't remember earlier questions. Please ask your whole question again.", added: "" },
};

const ROLES: Role[] = ["employee", "manager", "hr_admin"];

describe("fixedReplyText", () => {
  for (const [key, { employee, added }] of Object.entries(FIXED) as [FixedKind, (typeof FIXED)[FixedKind]][]) {
    for (const role of ROLES) {
      it(`${key} for ${role}`, () => {
        expect(fixedReplyText(key, role)).toBe(role === "employee" ? employee : employee + added);
      });
    }
  }

  it("says not_in_sources in the words of spec FR-022", () => {
    expect(fixedReplyText("not_in_sources", "employee")).toBe(
      "I can't answer that from the leave policy, the holiday list or your leave balances. Please ask the HR team.",
    );
  });
});

describe("unavailableText", () => {
  it("is the sentence in spec FR-028", () => {
    expect(unavailableText).toBe(
      "Biscuit isn't available right now. You can see your balances in My leave, or ask the HR team.",
    );
  });
});

describe("outOfCreditsText (owner, 5 Dec 2026)", () => {
  it("is the owner's words, with the sad face", () => {
    expect(outOfCreditsText).toBe(
      "Biscuit has run out of credits for now \u2639\uFE0F You can still see your balances in My leave, or ask the HR team.",
    );
    expect(outOfCreditsText).toContain("☹️");
  });
});
