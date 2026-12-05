import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NAMES_BY_LOOK, NameByLook } from "@/components/assistant/name-by-look";
import { assistantIntro } from "@/components/assistant/text";
import { POLICY_TASK_TEXT } from "@/components/onboarding/text";
import { PET_LOOKS, petNameFor } from "@/components/shell/pet-look";

// 006 Story 12 check 37: the words the server draws on /assistant name the look's pet, and CSS
// shows the right one from the first paint.

const css = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");

/** The looks whose mark on <html> shows Biscuit's words, read from app/globals.css. */
function looksShowingBiscuit(): string[] {
  const rule = css.split("\n").find((line) => line.includes(".ph-name-biscuit { display: inline; }"));
  expect(rule).toBeDefined();
  return [...rule!.matchAll(/data-pet-look="([a-z]+)"/g)].map((match) => match[1]);
}

describe("NameByLook", () => {
  it("sends the words in both names, Orange's first", () => {
    expect(renderToStaticMarkup(createElement(NameByLook, { text: assistantIntro }))).toBe(
      '<span class="ph-name-orange">Orange answers from your leave, holidays and the leave policy. It sees only your own data.</span>' +
        '<span class="ph-name-biscuit">Biscuit answers from your leave, holidays and the leave policy. It sees only your own data.</span>',
    );
    expect(POLICY_TASK_TEXT.doneLead("Orange")).toBe("Read it? Ask Orange below if anything is unclear, then");
  });

  it("shows Biscuit's words for exactly the looks called Biscuit, and Orange's by default", () => {
    const biscuit = PET_LOOKS.filter(({ value }) => petNameFor(value) === NAMES_BY_LOOK.biscuit).map(({ value }) => value);
    expect(looksShowingBiscuit().sort()).toEqual([...biscuit].sort());
    expect(biscuit).not.toContain("orange");
    expect(css).toContain(".ph-name-biscuit { display: none; }");
    for (const look of biscuit) {
      expect(css).toMatch(new RegExp(`html:is\\([^)]*data-pet-look="${look}"[^)]*\\) \\.ph-name-orange \\{ display: none; \\}`));
    }
  });
});
