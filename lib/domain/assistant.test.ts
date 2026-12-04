import { describe, expect, it } from "vitest";
import {
  QUESTION_MAX,
  REPLY_KINDS,
  SOURCE_ORDER,
  buildReply,
  checkQuestion,
  parseFinal,
  sourceKeys,
  type FixedKind,
  type ModelFinal,
  type SourceKey,
} from "@/lib/domain/assistant";

// The assistant's pure rules (contracts/assistant.md §1; spec FR-004, FR-019 to FR-023, FR-031).
// - checkQuestion: not a string or blank → empty; trimmed length above 500 (counted as the user
//   sees characters) → too_long; otherwise ok with the trimmed text.
// - parseFinal: the AI's last message must be JSON { kind, text } with a known kind and a string
//   text. An answer needs non-blank text (trimmed). Other kinds keep no text.
// - sourceKeys: the distinct keys read, in SOURCE_ORDER.
// - buildReply: an answer needs at least one source read, else it becomes not_in_sources. Every
//   other kind becomes a fixed reply with that key, and the AI's text is dropped.

const OTHER_KINDS: FixedKind[] = [
  "not_in_sources",
  "other_people",
  "cannot_change",
  "own_requests",
  "working_days",
  "whole_question",
];

describe("constants", () => {
  it("match the contract", () => {
    expect(QUESTION_MAX).toBe(500);
    expect(SOURCE_ORDER).toEqual(["policy", "holidays", "balances"]);
    expect(REPLY_KINDS).toEqual(["answer", ...OTHER_KINDS]);
  });
});

describe("checkQuestion", () => {
  it.each([
    ["undefined", undefined],
    ["a number", 42],
    ["an empty string", ""],
    ["only spaces", "   "],
  ])("%s → empty", (_label, raw) => {
    expect(checkQuestion(raw)).toEqual({ ok: false, error: "empty" });
  });

  it("trims the question", () => {
    expect(checkQuestion(" hi ")).toEqual({ ok: true, question: "hi" });
  });

  it("allows exactly 500 characters", () => {
    const text = "a".repeat(500);
    expect(checkQuestion(text)).toEqual({ ok: true, question: text });
  });

  it("refuses 501 characters", () => {
    expect(checkQuestion("a".repeat(501))).toEqual({ ok: false, error: "too_long" });
  });

  it("counts after trimming: 500 characters with spaces at both ends is ok", () => {
    const text = "a".repeat(500);
    expect(checkQuestion(`   ${text}  `)).toEqual({ ok: true, question: text });
  });

  it("counts an emoji as one character: 500 emoji is ok", () => {
    const text = "😀".repeat(500);
    expect(checkQuestion(text)).toEqual({ ok: true, question: text });
  });

  it("counts an emoji as one character: 501 emoji is too long", () => {
    expect(checkQuestion("😀".repeat(501))).toEqual({ ok: false, error: "too_long" });
  });
});

describe("parseFinal", () => {
  it("reads a good answer", () => {
    expect(parseFinal(JSON.stringify({ kind: "answer", text: "You have 12 days left." }))).toEqual({
      kind: "answer",
      text: "You have 12 days left.",
    });
  });

  it("reads a good not_in_sources and drops its text", () => {
    expect(
      parseFinal(JSON.stringify({ kind: "not_in_sources", text: "Some words from the AI." })),
    ).toEqual({ kind: "not_in_sources", text: "" });
    expect(parseFinal(JSON.stringify({ kind: "not_in_sources", text: "" }))).toEqual({
      kind: "not_in_sources",
      text: "",
    });
  });

  it("returns null for text that is not JSON", () => {
    expect(parseFinal("You have 12 days left.")).toBeNull();
    expect(parseFinal("")).toBeNull();
  });

  it('returns null for "null"', () => {
    expect(parseFinal("null")).toBeNull();
  });

  it("returns null for an array", () => {
    expect(parseFinal(JSON.stringify([{ kind: "answer", text: "x" }]))).toBeNull();
  });

  it("returns null when kind is missing", () => {
    expect(parseFinal(JSON.stringify({ text: "x" }))).toBeNull();
  });

  it("returns null for an unknown kind", () => {
    expect(parseFinal(JSON.stringify({ kind: "joke", text: "x" }))).toBeNull();
  });

  it("returns null when text is a number", () => {
    expect(parseFinal(JSON.stringify({ kind: "answer", text: 12 }))).toBeNull();
    expect(parseFinal(JSON.stringify({ kind: "not_in_sources", text: 12 }))).toBeNull();
  });

  it("returns null for an answer with empty or blank text", () => {
    expect(parseFinal(JSON.stringify({ kind: "answer", text: "" }))).toBeNull();
    expect(parseFinal(JSON.stringify({ kind: "answer", text: "  " }))).toBeNull();
  });

  it("trims the text of an answer", () => {
    expect(parseFinal(JSON.stringify({ kind: "answer", text: "  12 days.  " }))).toEqual({
      kind: "answer",
      text: "12 days.",
    });
  });

  it("ignores an extra field", () => {
    expect(
      parseFinal(JSON.stringify({ kind: "answer", text: "12 days.", sources: ["policy"] })),
    ).toStrictEqual({ kind: "answer", text: "12 days." });
  });
});

describe("sourceKeys", () => {
  it("[] → []", () => {
    expect(sourceKeys([])).toEqual([]);
  });

  it("drops repeats and puts keys in source order", () => {
    expect(sourceKeys(["balances", "policy", "balances"])).toEqual(["policy", "balances"]);
  });
});

describe("buildReply", () => {
  const AI_TEXT = "Text written by the AI that must not reach a fixed reply.";
  const answer: ModelFinal = { kind: "answer", text: "You have 12 days left." };

  it("an answer with balances read → an answer with that source", () => {
    expect(buildReply(answer, ["balances"])).toStrictEqual({
      kind: "answer",
      text: "You have 12 days left.",
      sources: ["balances"],
    });
  });

  it("an answer with holidays and policy read → sources in source order", () => {
    expect(buildReply(answer, ["holidays", "policy"])).toStrictEqual({
      kind: "answer",
      text: "You have 12 days left.",
      sources: ["policy", "holidays"],
    });
  });

  it("an answer with nothing read → fixed not_in_sources, without the AI's text", () => {
    const reply = buildReply({ kind: "answer", text: AI_TEXT }, []);
    expect(reply).toStrictEqual({ kind: "fixed", key: "not_in_sources" });
    expect(JSON.stringify(reply)).not.toContain(AI_TEXT);
  });

  const reads: [string, SourceKey[]][] = [
    ["nothing read", []],
    ["policy read", ["policy"]],
  ];

  for (const kind of OTHER_KINDS) {
    for (const [label, read] of reads) {
      it(`${kind}, ${label} → fixed ${kind}, no sources, no AI text`, () => {
        const reply = buildReply({ kind, text: AI_TEXT }, read);
        expect(reply).toStrictEqual({ kind: "fixed", key: kind });
        expect(reply).not.toHaveProperty("sources");
        expect(reply).not.toHaveProperty("text");
        expect(JSON.stringify(reply)).not.toContain(AI_TEXT);
      });
    }
  }
});
