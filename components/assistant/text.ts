// Screen text for the HR assistant, word for word from specs/005-assistant/contracts/routes.md.

import { COMMON_TEXT } from "@/components/people/text";
import type { FixedKind, NextStep, SourceKey } from "@/lib/domain/assistant";
import type { Role } from "@/lib/types";

export const ASSISTANT_TEXT = {
  heading: "HR assistant",
  intro: "Your leave, holidays and the leave policy. It sees only your own data.",
  secondLine:
    "It can only see your own balances, and it can't change anything. Each question is answered on its own, so ask the whole question each time.",
  boxLabel: "Your question",
  hint: "Up to 500 characters.",
  ask: "Ask",
  asking: "Asking…",
  examplesHeading: "Try asking",
  visitHeading: "This visit",
  youAsked: "You asked:",
  lookingUp: "Looking that up…",
  loadError: "We can't load the HR assistant.",
};

export const EXAMPLES: readonly string[] = [
  "How many sick days do I have left?",
  "Is 26 January a holiday?",
  "Do unused days carry over to next year?",
];

export const tryAgain = COMMON_TEXT.tryAgain;

const SOURCE_NAMES: Record<SourceKey, string> = {
  policy: "Leave policy",
  holidays: "Holiday list",
  balances: "Your leave balances",
};

export function sourceName(key: SourceKey): string {
  return SOURCE_NAMES[key];
}

/** The line under an answer. The sources come already in order (sourceKeys). */
export function sourceLine(sources: readonly SourceKey[]): string {
  const names = sources.map(sourceName).join(", ");
  return sources.length === 1 ? `Source: ${names}` : `Sources: ${names}`;
}

const FIXED_REPLIES: Record<FixedKind, { text: string; forApprovers?: string }> = {
  not_in_sources: {
    text: "I can't answer that from the leave policy, the holiday list or your leave balances. Please ask the HR team.",
  },
  other_people: {
    text: "I can only see your own leave balances. I can't look up other people's records.",
    forApprovers: "You can see a team member's leave from their profile in People.",
  },
  cannot_change: {
    text: "I can't change anything in PeopleHub. To apply for leave or cancel it, use My leave.",
    forApprovers: "To approve or reject a request, use Approvals.",
  },
  own_requests: { text: "I can't see your leave requests. You can see them in My leave." },
  working_days: {
    text: "I don't count working days. The apply form in My leave shows the working days before you submit.",
  },
  whole_question: { text: "I don't remember earlier questions. Please ask your whole question again." },
};

/** A Manager and an HR Admin get one more sentence on some replies. */
export function fixedReplyText(key: FixedKind, role: Role): string {
  const { text, forApprovers } = FIXED_REPLIES[key];
  return role !== "employee" && forApprovers ? `${text} ${forApprovers}` : text;
}

const QUESTION_ERRORS = {
  empty: "Type a question first.",
  too_long: "Your question is too long. Keep it under 500 characters.",
};

export function questionErrorText(error: "empty" | "too_long"): string {
  return QUESTION_ERRORS[error];
}

export const limitedText = "You have asked a lot of questions. Try again in a while, or ask the HR team.";

export const unavailableText =
  "The HR assistant isn't available right now. You can see your balances in My leave, or ask the HR team.";

export const noAccessText = "You don't have access to this";

/** The links under a reply, outside its text (006 Story 10 check 12). */
export const NEXT_STEP_LINKS: Record<NextStep, { label: string; href: string }> = {
  apply: { label: "Apply for leave", href: "/my-leave/apply" },
  my_leave: { label: "My leave", href: "/my-leave" },
  approvals: { label: "Approvals", href: "/approvals" },
};

/** Names the group of links for a screen reader. */
export const NEXT_STEPS_LABEL = "Next steps";
