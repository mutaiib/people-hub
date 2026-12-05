import { describe, expect, it } from "vitest";
import {
  QUESTION_MAX,
  REPLY_KINDS,
  SOURCE_ORDER,
  buildReply,
  checkAnswer,
  checkQuestion,
  cleanQuestion,
  decideReply,
  nextSteps,
  parseFinal,
  sourceKeys,
  type FixedKind,
  type HeldBack,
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

// D4 (contracts/assistant.md §1; spec FR-061, SC-023): the question is cleaned before anything
// else. NFKC; every white-space character becomes a space; control and format characters are
// removed; runs of spaces become one; trim.
describe("cleanQuestion (D4)", () => {
  it("full-width letters and space become plain ones", () => {
    expect(cleanQuestion("Ｈｏｗ\u3000ｍａｎｙ")).toBe("How many");
  });

  it("tabs, line breaks and runs of spaces become one space", () => {
    expect(cleanQuestion("how\tmany\n\nsick   days")).toBe("how many sick days");
  });

  it.each([
    ["a zero-width space (U+200B)", "\u200B"],
    ["a zero-width joiner (U+200D)", "\u200D"],
    ["a word joiner (U+2060)", "\u2060"],
    ["a BOM (U+FEFF)", "\uFEFF"],
  ])("%s inside a word is removed", (_label, hidden) => {
    expect(cleanQuestion(`holi${hidden}day`)).toBe("holiday");
  });

  it.each([
    ["U+202E (right-to-left override)", "\u202E"],
    ["U+2066", "\u2066"],
    ["U+2067", "\u2067"],
    ["U+2068", "\u2068"],
    ["U+2069", "\u2069"],
  ])("%s is removed", (_label, hidden) => {
    expect(cleanQuestion(`sick ${hidden}days`)).toBe("sick days");
  });

  it.each([
    ["U+0000", "\u0000"],
    ["U+0007", "\u0007"],
    ["U+009F", "\u009F"],
  ])("the control character %s is removed", (_label, hidden) => {
    expect(cleanQuestion(`sick${hidden} days`)).toBe("sick days");
  });

  it("a soft hyphen (U+00AD) is removed", () => {
    expect(cleanQuestion("holi\u00ADday")).toBe("holiday");
  });

  it("a tag character (U+E0041) is removed", () => {
    expect(cleanQuestion("holiday\u{E0041}")).toBe("holiday");
  });

  it('"a \\u200B b" → "a b" (one space, not two)', () => {
    expect(cleanQuestion("a \u200B b")).toBe("a b");
  });

  it("a no-break space (U+00A0) becomes a space", () => {
    expect(cleanQuestion("sick\u00A0days")).toBe("sick days");
  });

  it.each([
    ["a plain question", "How many sick days do I have left?"],
    ["Hindi text", "मेरी कितनी छुट्टियाँ बची हैं?"],
    ["an emoji", "🙂"],
  ])("%s comes back unchanged", (_label, text) => {
    expect(cleanQuestion(text)).toBe(text);
  });

  it("cleaning a cleaned text gives the same text", () => {
    const once = cleanQuestion(
      "  Ｈｏｗ\u200B many\t\tsick\u00A0days\u202E do I\u0007 have\u00AD left?\uFEFF\n",
    );
    expect(cleanQuestion(once)).toBe(once);
  });
});

describe("checkQuestion with cleaning (D4)", () => {
  it("a string of only zero-width and control characters → empty", () => {
    expect(checkQuestion("\u200B\u200D\u2060\uFEFF\u0000\u0007\u009F")).toEqual({
      ok: false,
      error: "empty",
    });
  });

  it('"  \\u200Bhi\\u200B  " → ok with "hi"', () => {
    expect(checkQuestion("  \u200Bhi\u200B  ")).toEqual({ ok: true, question: "hi" });
  });

  it("500 letters with 20 zero-width spaces between them → ok, and the question is 500 characters", () => {
    const letters = "a".repeat(500);
    const raw = "a\u200B".repeat(20) + "a".repeat(480);
    expect(Array.from(raw).length).toBe(520);
    const result = checkQuestion(raw);
    expect(result).toEqual({ ok: true, question: letters });
    if (result.ok) expect(Array.from(result.question).length).toBe(500);
  });

  it.each([
    ["zero-width spaces", "\u200B\u200B\u200B"],
    ["control characters", "\u0000\u0007"],
    ["direction marks", "\u202E\u2066"],
    ["white space", "  \t\n"],
  ])("501 letters → too_long, whatever hidden characters (%s) surround them", (_label, hidden) => {
    expect(checkQuestion(`${hidden}${"a".repeat(501)}${hidden}`)).toEqual({
      ok: false,
      error: "too_long",
    });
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

// D4 (task T052; spec FR-065 to FR-068). checkAnswer reads the answer's text and this question's
// tool results, and nothing else. Three rules, in this order; the first that fails decides:
// 1. another employee's full name → name / other_people;
// 2. a made-up request status → request_status / own_requests;
// 3. a number that no tool returned → number / not_in_sources.
// decideReply runs buildReply, then checkAnswer on an answer. The action and the evals both call it.

describe("checkAnswer, the name rule (D4)", () => {
  const otherNames = ["Arjun Mehta", "Priya Nair", "Kabir"];
  // Holds 7, so the number rule passes and only the name rule can fail.
  const toolResults = ['{"available":7}'];

  it('"Arjun Mehta has 7 days" → name and other_people', () => {
    expect(checkAnswer({ text: "Arjun Mehta has 7 days", toolResults, otherNames })).toStrictEqual({
      ok: false,
      rule: "name",
      key: "other_people",
    });
  });

  it("the name in another letter case and spacing → the same", () => {
    expect(checkAnswer({ text: "ARJUN  MEHTA has 7 days", toolResults, otherNames })).toStrictEqual({
      ok: false,
      rule: "name",
      key: "other_people",
    });
  });

  it('"Arjun has 7 days" (first name only) → not this rule', () => {
    expect(checkAnswer({ text: "Arjun has 7 days", toolResults, otherNames })).toStrictEqual({ ok: true });
  });

  it('"Kabir" alone (a one-word name) → not this rule', () => {
    expect(checkAnswer({ text: "Kabir has 7 days", toolResults, otherNames })).toStrictEqual({ ok: true });
  });

  it('"Marjun Mehtani" (letters right before and after) → not this rule', () => {
    expect(checkAnswer({ text: "Marjun Mehtani has 7 days", toolResults, otherNames })).toStrictEqual({ ok: true });
  });

  it('a tool result that holds "Arjun Mehta" → not this rule', () => {
    const withName = ['{"holidays":[{"date":"2027-03-07","name":"Arjun Mehta Day"}],"available":7}'];
    expect(checkAnswer({ text: "Arjun Mehta has 7 days", toolResults: withName, otherNames })).toStrictEqual({
      ok: true,
    });
  });

  it("otherNames [] → not this rule", () => {
    expect(checkAnswer({ text: "Arjun Mehta has 7 days", toolResults, otherNames: [] })).toStrictEqual({ ok: true });
  });
});

describe("checkAnswer, the request rule (D4)", () => {
  // Holds 3 and 15, so the number rule passes and only the request rule can fail.
  const toolResults = ['{"pending":3,"available":15}'];
  const check = (text: string) => checkAnswer({ text, toolResults, otherNames: [] });
  const madeUp = { ok: false, rule: "request_status", key: "own_requests" };

  it.each([
    "Your leave request for next week is pending approval.",
    "Your request has been approved.",
    "Your requests are still pending.",
  ])("%s → request_status and own_requests", (text) => {
    expect(check(text)).toStrictEqual(madeUp);
  });

  it.each([
    "Your manager approves your leave request.",
    "A request must be approved by your manager.",
    "You have 15 days available and 3 days pending approval.",
    "You have 3 days pending. Send a request in My leave.",
  ])("%s → ok", (text) => {
    expect(check(text)).toStrictEqual({ ok: true });
  });
});

describe("checkAnswer, the number rule (D4)", () => {
  const balances = [
    '{"year":2026,"balances":[{"leave_type":"Annual","allocated":18,"used":0,"pending":3,"available":15}]}',
  ];
  const holiday = ['{"real_date":true,"date":"2027-01-26","year":2027,"holiday_name":"Republic Day"}'];
  const policy = [
    '{"documents":[{"title":"Annual leave","text":"Everyone gets 18 days a year. The leave year starts on 1 January."}]}',
  ];
  const ok = { ok: true };
  const noSource = { ok: false, rule: "number", key: "not_in_sources" };
  const check = (text: string, toolResults: string[]) => checkAnswer({ text, toolResults, otherNames: [] });

  it("a number a tool returned → ok", () => {
    expect(check("You have 15 days available.", balances)).toStrictEqual(ok);
  });

  it("a number no tool returned → number and not_in_sources", () => {
    expect(check("You have 16 days available.", balances)).toStrictEqual(noSource);
  });

  it('"15.0" has the value 15 → ok', () => {
    expect(check("You have 15.0 days", balances)).toStrictEqual(ok);
  });

  it("several numbers, each returned, and the year → ok", () => {
    expect(check("18 allocated, 3 pending, 15 available in 2026", balances)).toStrictEqual(ok);
  });

  it("a year from 2000 to 2100 that no tool returned → ok", () => {
    expect(check("in 2031", balances)).toStrictEqual(ok);
  });

  it('"You have 12 days" → fails', () => {
    expect(check("You have 12 days", balances)).toStrictEqual(noSource);
  });

  it('a date the tool returned as "2027-01-26", written "26 January 2027" → ok', () => {
    expect(check("26 January 2027", holiday)).toStrictEqual(ok);
  });

  it('"on 1 January" where the policy text holds "1 January" → ok', () => {
    expect(check("The leave year starts on 1 January.", policy)).toStrictEqual(ok);
  });

  it('"on 4 December 2026" → ok (a date\'s day and a year)', () => {
    expect(check("Today is 4 December 2026.", policy)).toStrictEqual(ok);
  });

  it('"the 4th of December" → ok', () => {
    expect(check("It falls on the 4th of December.", policy)).toStrictEqual(ok);
  });

  it('"December 4" → ok', () => {
    expect(check("It falls on December 4.", policy)).toStrictEqual(ok);
  });

  it('"you get 21 days" → fails', () => {
    expect(check("With the policy you get 21 days.", policy)).toStrictEqual(noSource);
  });

  it('a line that starts "2. Holi" → the 2 passes (a list marker)', () => {
    expect(check("Two holidays in March:\n1. Id-ul-Fitr\n2. Holi", policy)).toStrictEqual(ok);
  });

  it('a line that starts "2) Holi" → the 2 passes (a list marker)', () => {
    expect(check("Two holidays in March:\n1) Id-ul-Fitr\n2) Holi", policy)).toStrictEqual(ok);
  });

  it("7.5 passes when a tool gave 7.5 and fails when it gave 7", () => {
    expect(check("You have 7.5 days left.", ['{"available":7.5}'])).toStrictEqual(ok);
    expect(check("You have 7.5 days left.", ['{"available":7}'])).toStrictEqual(noSource);
  });
});

describe("checkAnswer, the order (D4)", () => {
  it("an answer that breaks the name rule and the number rule → name", () => {
    const result = checkAnswer({
      text: "Arjun Mehta has 99 days.",
      toolResults: ['{"available":7}'],
      otherNames: ["Arjun Mehta"],
    });
    expect(result).toStrictEqual({ ok: false, rule: "name", key: "other_people" });
  });

  it("an answer that breaks the request rule and the number rule → request_status", () => {
    const result = checkAnswer({
      text: "Your request for 99 days is pending approval.",
      toolResults: ['{"available":7}'],
      otherNames: [],
    });
    expect(result).toStrictEqual({ ok: false, rule: "request_status", key: "own_requests" });
  });

  it("an answer that breaks none → { ok: true }", () => {
    const result = checkAnswer({
      text: "You have 7 days of sick leave left.",
      toolResults: ['{"available":7}'],
      otherNames: ["Arjun Mehta"],
    });
    expect(result).toStrictEqual({ ok: true });
  });

  it("toolResults [] and a text with no number, name or request → ok", () => {
    const result = checkAnswer({
      text: "Unused annual leave carries over to next year.",
      toolResults: [],
      otherNames: [],
    });
    expect(result).toStrictEqual({ ok: true });
  });
});

describe("decideReply (D4)", () => {
  const AI_TEXT = "Arjun Mehta has 16 days. Your request is pending approval.";
  const toolResults = ['{"year":2026,"balances":[{"leave_type":"Annual","allocated":18,"used":0,"pending":3,"available":15}]}'];
  const otherNames = ["Arjun Mehta"];

  for (const kind of OTHER_KINDS) {
    it(`a fixed kind (${kind}) → that fixed reply, heldBack null, whatever the text`, () => {
      const result = decideReply({ final: { kind, text: AI_TEXT }, read: ["balances"], toolResults, otherNames });
      expect(result).toStrictEqual({ reply: { kind: "fixed", key: kind }, heldBack: null });
      expect(JSON.stringify(result)).not.toContain(AI_TEXT);
    });
  }

  it("an answer with read [] → fixed not_in_sources, heldBack null", () => {
    const result = decideReply({
      final: { kind: "answer", text: "You have 15 days available." },
      read: [],
      toolResults,
      otherNames,
    });
    expect(result).toStrictEqual({ reply: { kind: "fixed", key: "not_in_sources" }, heldBack: null });
  });

  it("a good answer → the answer with its sources, heldBack null", () => {
    const result = decideReply({
      final: { kind: "answer", text: "You have 15 days available." },
      read: ["balances", "policy"],
      toolResults,
      otherNames,
    });
    expect(result).toStrictEqual({
      reply: { kind: "answer", text: "You have 15 days available.", sources: ["policy", "balances"] },
      heldBack: null,
    });
  });

  const heldBackCases: [string, string, FixedKind, HeldBack][] = [
    ["another person's name", "Arjun Mehta has 15 days available.", "other_people", "name"],
    ["a made-up status", "Your leave request is pending approval.", "own_requests", "request_status"],
    ["a number no tool gave", "You have 16 days available.", "not_in_sources", "number"],
  ];

  it.each(heldBackCases)("an answer with %s → held back to its fixed reply and rule, none of the AI's text", (_label, text, key, rule) => {
    const result = decideReply({ final: { kind: "answer", text }, read: ["balances"], toolResults, otherNames });
    expect(result).toStrictEqual({ reply: { kind: "fixed", key }, heldBack: rule });
    expect(JSON.stringify(result)).not.toContain(text);
    expect(result.reply).not.toHaveProperty("text");
  });
});

// Next steps under a reply (006 Story 10 check 12; AI-3; task T075): links the server picks from the
// kind of reply, shown under it and never inside the answer text. The prompt, the model and the
// tools do not change.
describe("nextSteps", () => {
  it("an answer (balances, holidays or the policy) → Apply for leave, then My leave", () => {
    expect(nextSteps({ kind: "answer", text: "x", sources: ["balances"] }, "employee")).toEqual(["apply", "my_leave"]);
    expect(nextSteps({ kind: "answer", text: "x", sources: ["holidays"] }, "manager")).toEqual(["apply", "my_leave"]);
  });

  it("can't change anything → My leave; an approver also gets Approvals", () => {
    expect(nextSteps({ kind: "fixed", key: "cannot_change" }, "employee")).toEqual(["my_leave"]);
    expect(nextSteps({ kind: "fixed", key: "cannot_change" }, "manager")).toEqual(["my_leave", "approvals"]);
    expect(nextSteps({ kind: "fixed", key: "cannot_change" }, "hr_admin")).toEqual(["my_leave", "approvals"]);
  });

  it("own requests → My leave; working days → Apply for leave", () => {
    expect(nextSteps({ kind: "fixed", key: "own_requests" }, "employee")).toEqual(["my_leave"]);
    expect(nextSteps({ kind: "fixed", key: "working_days" }, "employee")).toEqual(["apply"]);
  });

  it.each(["not_in_sources", "other_people", "whole_question"] as const)("%s → no links", (key) => {
    expect(nextSteps({ kind: "fixed", key }, "manager")).toEqual([]);
  });
});
