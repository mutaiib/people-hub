import { describe, expect, it } from "vitest";
import type { FixedKind } from "@/lib/domain/assistant";
import type { Role } from "@/lib/types";
import { fixedReplyText, HELP_EXAMPLES, HELP_REPLY, outOfCreditsText, questionsLeftText, sourceLine, unavailableText } from "./text";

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
      "I can't answer that. I can help with your own leave balances, company holidays and the leave policy. For anything else, please ask the HR team.",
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

  it("says not_in_sources in the words of spec FR-022, with what Biscuit can help with (006 Story 12 check 2)", () => {
    expect(fixedReplyText("not_in_sources", "employee")).toBe(
      "I can't answer that. I can help with your own leave balances, company holidays and the leave policy. For anything else, please ask the HR team.",
    );
  });
});

describe("unavailableText", () => {
  it("is the sentence in spec FR-028", () => {
    expect(unavailableText).toBe(
      "The HR assistant isn't available right now. You can see your balances in My leave, or ask the HR team.",
    );
  });
});

// 006 Story 12 check 1: Biscuit's own answer to "what can you do?".
describe("the help reply", () => {
  it("says what Biscuit can and can't do in two sentences", () => {
    expect(HELP_REPLY).toBe(
      "I can answer questions about your own leave balances, company holidays and the leave policy. I can't change anything or see other people's leave.",
    );
  });

  it("offers three questions to tap", () => {
    expect(HELP_EXAMPLES).toEqual([
      "How many annual leave days do I have left?",
      "When is the next company holiday?",
      "Can I carry leave over to next year?",
    ]);
  });
});

// 006 Story 12 check 3: the quiet line under the box.
describe("questionsLeftText", () => {
  it("counts the questions left", () => {
    expect(questionsLeftText({ left: 18, againAt: null, waitMs: null })).toBe("18 questions left this hour");
    expect(questionsLeftText({ left: 20, againAt: null, waitMs: null })).toBe("20 questions left this hour");
  });

  it("says one question in the singular", () => {
    expect(questionsLeftText({ left: 1, againAt: null, waitMs: null })).toBe("1 question left this hour");
  });

  it("at zero, says when asking opens again", () => {
    expect(questionsLeftText({ left: 0, againAt: "15:40", waitMs: 60_000 })).toBe(
      "No questions left. You can ask again at 15:40.",
    );
  });

  it("at zero with no time known, says only that none are left", () => {
    expect(questionsLeftText({ left: 0, againAt: null, waitMs: null })).toBe("No questions left this hour.");
  });
});

describe("outOfCreditsText (owner, 5 Dec 2026)", () => {
  it("is the owner's words in the pet's own voice, with the sad face, naming no one", () => {
    expect(outOfCreditsText).toBe(
      "I've run out of credits for now \u2639\uFE0F You can still see your balances in My leave, or ask the HR team.",
    );
    expect(outOfCreditsText).toContain("☹️");
  });
});
