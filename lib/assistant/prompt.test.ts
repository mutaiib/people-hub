import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { FINAL_SCHEMA, systemPrompt } from "@/lib/assistant/prompt";
import { REPLY_KINDS } from "@/lib/domain/assistant";

// The system prompt and the reply shape (contracts/assistant.md §5, amended D2 and D4; tasks T017a, T048).
// The prompt must equal the text block of §5 word for word, so the test reads the contract from
// disk. Where a test looks for a sentence, it first turns every run of spaces and line breaks into
// one space, because the text is wrapped. No test calls the AI.

const CONTRACT_PATH = fileURLToPath(new URL("../../specs/005-assistant/contracts/assistant.md", import.meta.url));

/** The ```text block of §5: the first one after the heading that starts "## 5.". */
function contractPromptText(): string {
  const lines = readFileSync(CONTRACT_PATH, "utf8").split(/\r?\n/);
  const heading = lines.findIndex((line) => line.startsWith("## 5."));
  expect(heading, `${CONTRACT_PATH}: no heading starts "## 5."`).toBeGreaterThanOrEqual(0);
  const open = lines.findIndex((line, index) => index > heading && line === "```text");
  expect(open, `${CONTRACT_PATH}: no \`\`\`text block after "## 5."`).toBeGreaterThan(heading);
  const close = lines.findIndex((line, index) => index > open && line === "```");
  expect(close, `${CONTRACT_PATH}: the \`\`\`text block of §5 is not closed`).toBeGreaterThan(open);
  return lines.slice(open + 1, close).join("\n");
}

/** Every run of spaces and line breaks becomes one space. */
function flat(text: string): string {
  return text.replace(/\s+/g, " ");
}

const PLACEHOLDERS = ["<today>", "<year>", "<next_year>"];

describe("word for word", () => {
  it("systemPrompt({ today: '2026-12-04' }) equals the text block of contracts/assistant.md §5, line breaks included", () => {
    const expected = contractPromptText()
      .replaceAll("<today>", "Friday 4 December 2026")
      .replaceAll("<next_year>", "2027")
      .replaceAll("<year>", "2026");

    expect(systemPrompt({ today: "2026-12-04" })).toBe(expected);
  });
});

describe("the dates", () => {
  it("'2026-12-04': today with its weekday, this year 2026, next year 2027, and no placeholder left", () => {
    const prompt = systemPrompt({ today: "2026-12-04" });

    expect(flat(prompt)).toContain('Today is Friday 4 December 2026. "This year" means 2026. "Next year" means 2027.');
    for (const placeholder of PLACEHOLDERS) expect(prompt).not.toContain(placeholder);
  });

  it("'2026-12-31': next year is still 2027, and no placeholder left", () => {
    const prompt = systemPrompt({ today: "2026-12-31" });

    expect(flat(prompt)).toContain('Today is Thursday 31 December 2026. "This year" means 2026. "Next year" means 2027.');
    for (const placeholder of PLACEHOLDERS) expect(prompt).not.toContain(placeholder);
  });

  it("'2027-01-01': Friday 1 January 2027, this year 2027, next year 2028, and no placeholder left", () => {
    const prompt = systemPrompt({ today: "2027-01-01" });

    expect(flat(prompt)).toContain('Today is Friday 1 January 2027. "This year" means 2027. "Next year" means 2028.');
    for (const placeholder of PLACEHOLDERS) expect(prompt).not.toContain(placeholder);
  });
});

describe("the kind comes first", () => {
  it("says to decide the kind before any tool, ahead of the look-up paragraph for kind 7", () => {
    const prompt = flat(systemPrompt({ today: "2026-12-04" }));
    const first = prompt.indexOf("First decide the kind, before you call any tool.");
    const lookUp = prompt.indexOf("For kind 7, look things up");

    expect(first, "the sentence 'First decide the kind, before you call any tool.' is missing").toBeGreaterThanOrEqual(0);
    expect(lookUp, "the sentence starting 'For kind 7, look things up' is missing").toBeGreaterThanOrEqual(0);
    expect(first).toBeLessThan(lookUp);
  });
});

describe("the list", () => {
  const LIST = [
    '1. "whole_question"',
    '2. "cannot_change"',
    '3. "other_people"',
    '4. "own_requests"',
    '5. "working_days"',
    '6. "not_in_sources"',
    '7. "answer"',
  ];

  it("numbers the seven kinds in the contract's order, each once", () => {
    const prompt = flat(systemPrompt({ today: "2026-12-04" }));
    let previous = -1;
    for (const item of LIST) {
      expect(prompt.split(item).length - 1, `${item} should appear exactly once`).toBe(1);
      const at = prompt.indexOf(item);
      expect(at, `${item} should come after the item before it`).toBeGreaterThan(previous);
      previous = at;
    }
  });

  it("has every name in REPLY_KINDS as a numbered item of the list", () => {
    const prompt = flat(systemPrompt({ today: "2026-12-04" }));
    const numbered = [...prompt.matchAll(/\b[1-7]\. "([a-z_]+)"/g)].map((match) => match[1]);
    for (const kind of REPLY_KINDS) {
      expect(numbered, `"${kind}" is not a numbered item of the list`).toContain(kind);
    }
  });
});

describe("no tool for a fixed kind", () => {
  it('holds "For kinds 1 to 6, call no tool."', () => {
    expect(flat(systemPrompt({ today: "2026-12-04" }))).toContain("For kinds 1 to 6, call no tool.");
  });
});

describe("Dates go to the tool", () => {
  it("'2026-12-04': sends every date to get_holidays, which chooses the year, and keeps no year rule of its own", () => {
    const prompt = flat(systemPrompt({ today: "2026-12-04" }));

    expect(prompt).toContain("call get_holidays and let it choose the year");
    expect(prompt).toContain("Never work out the year or the weekday of a date yourself.");
    expect(prompt).toContain("always write the year in the answer");
    for (const gone of ["if it is today or still to come", "written without a year", "<date_ranges>"]) {
      expect(prompt, `the prompt still holds "${gone}"`).not.toContain(gone);
    }
    expect(prompt).toContain("the company's holiday list, by date, month or year (get_holidays)");
  });
});

describe("no person", () => {
  it("holds no role value and no sample person's name", () => {
    const prompt = systemPrompt({ today: "2026-12-04" }).toLowerCase();
    for (const word of ["employee", "hr_admin", "sara", "arjun", "priya", "kabir"]) {
      expect(prompt, `the prompt holds "${word}"`).not.toContain(word);
    }
  });
});

describe("the reply shape", () => {
  it("FINAL_SCHEMA has kind first, then text, and the kind enum equals REPLY_KINDS", () => {
    expect(Object.keys(FINAL_SCHEMA.properties)).toEqual(["kind", "text"]);
    expect(FINAL_SCHEMA.properties.kind.enum).toEqual([...REPLY_KINDS]);
  });
});
