// The assistant's pure rules (contracts/assistant.md §1). No database, no clock, no network.

export const QUESTION_MAX = 500;

export type SourceKey = "policy" | "holidays" | "balances";
export const SOURCE_ORDER: readonly SourceKey[] = ["policy", "holidays", "balances"];

export const REPLY_KINDS = [
  "answer",
  "not_in_sources",
  "other_people",
  "cannot_change",
  "own_requests",
  "working_days",
  "whole_question",
] as const;
export type ReplyKind = (typeof REPLY_KINDS)[number];
export type FixedKind = Exclude<ReplyKind, "answer">;

export type ModelFinal = { kind: ReplyKind; text: string };

export type Reply =
  | { kind: "answer"; text: string; sources: SourceKey[] } // sources: 1 to 3, in SOURCE_ORDER
  | { kind: "fixed"; key: FixedKind };

// What the action returns to the page. It lives here so the client component can import it.
export type AskResult =
  | { status: "answer"; text: string; sourceLine: string }
  | { status: "fixed"; text: string }
  | { status: "invalid"; text: string }
  | { status: "limited"; text: string }
  | { status: "unavailable" }
  | { status: "no_access" };

// Not a string or blank → empty. Length is counted as the user sees characters, after trimming.
export function checkQuestion(
  raw: unknown,
): { ok: true; question: string } | { ok: false; error: "empty" | "too_long" } {
  if (typeof raw !== "string") return { ok: false, error: "empty" };
  const question = raw.trim();
  const length = Array.from(question).length;
  if (length === 0) return { ok: false, error: "empty" };
  if (length > QUESTION_MAX) return { ok: false, error: "too_long" };
  return { ok: true, question };
}

function isReplyKind(value: unknown): value is ReplyKind {
  return typeof value === "string" && (REPLY_KINDS as readonly string[]).includes(value);
}

// The AI's last message must be JSON { kind, text }. Anything else is null, never a crash.
// Only an answer keeps its text; every other kind's text is dropped here.
export function parseFinal(rawText: string): ModelFinal | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return null;
  const { kind, text } = parsed as { kind?: unknown; text?: unknown };
  if (!isReplyKind(kind) || typeof text !== "string") return null;
  if (kind !== "answer") return { kind, text: "" };
  const trimmed = text.trim();
  if (trimmed.length === 0) return null;
  return { kind, text: trimmed };
}

export function sourceKeys(read: readonly SourceKey[]): SourceKey[] {
  return SOURCE_ORDER.filter((key) => read.includes(key));
}

// The server, not the AI, decides what the person sees. An answer needs a source read; every
// other kind is a fixed reply, and the AI's text never reaches it.
export function buildReply(final: ModelFinal, read: readonly SourceKey[]): Reply {
  if (final.kind === "answer") {
    const sources = sourceKeys(read);
    if (sources.length === 0) return { kind: "fixed", key: "not_in_sources" };
    return { kind: "answer", text: final.text, sources };
  }
  return { kind: "fixed", key: final.kind };
}
