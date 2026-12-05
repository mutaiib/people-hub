import { describe, expect, it } from "vitest";
import { policyBlocks } from "@/components/onboarding/policy-text";
import { POLICY_BODY } from "@/lib/seed/generate";

// 006 Story 12 check 40: the policy text keeps HR's words; only its shape is read.

describe("policyBlocks", () => {
  it("splits the sample policy into its five paragraphs, word for word", () => {
    const blocks = policyBlocks(POLICY_BODY);
    expect(blocks).toHaveLength(5);
    expect(blocks.every((block) => block.kind === "paragraph")).toBe(true);
    expect(blocks.map((block) => (block.kind === "paragraph" ? block.text : "")).join("\n\n")).toBe(POLICY_BODY);
  });

  it("shows lines that start with a dash, star or bullet as one list", () => {
    expect(policyBlocks("Rules:\n- Ask first\n* Sick: ask soon\n• Half days are fine\nThat is all.")).toEqual([
      { kind: "paragraph", text: "Rules:" },
      { kind: "list", items: ["Ask first", "Sick: ask soon", "Half days are fine"] },
      { kind: "paragraph", text: "That is all." },
    ]);
  });

  it("keeps a single line break, drops empty space and reads Windows line ends", () => {
    expect(policyBlocks("  One\r\ntwo\r\n\r\n\r\n  Three  \n\n")).toEqual([
      { kind: "paragraph", text: "One\ntwo" },
      { kind: "paragraph", text: "Three" },
    ]);
  });

  it("gives nothing for an empty policy", () => {
    expect(policyBlocks("")).toEqual([]);
    expect(policyBlocks(" \n \n")).toEqual([]);
  });

  it("does not read a dash inside a sentence or a negative number as a list", () => {
    expect(policyBlocks("Days - not hours.\n-5 is not a bullet")).toEqual([{ kind: "paragraph", text: "Days - not hours.\n-5 is not a bullet" }]);
  });
});
