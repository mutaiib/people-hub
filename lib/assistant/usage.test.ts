import { describe, expect, it } from "vitest";
import { addUsage, costDollars, NO_USAGE, usageLine, usageOf } from "./usage";

describe("usageOf", () => {
  it("reads the tokens in, the cached part and the tokens out", () => {
    const reply = { usage: { prompt_tokens: 2400, completion_tokens: 90, prompt_tokens_details: { cached_tokens: 1920 } } };
    expect(usageOf(reply)).toEqual({ calls: 1, input: 2400, cached: 1920, output: 90 });
  });

  it("a reply with no usage counts as one call and no tokens", () => {
    expect(usageOf({ choices: [] })).toEqual({ calls: 1, input: 0, cached: 0, output: 0 });
    expect(usageOf(null)).toEqual({ calls: 1, input: 0, cached: 0, output: 0 });
  });

  it("odd numbers count as 0, and cached is never more than sent", () => {
    expect(usageOf({ usage: { prompt_tokens: "x", completion_tokens: -3, prompt_tokens_details: { cached_tokens: 50 } } })).toEqual({ calls: 1, input: 0, cached: 0, output: 0 });
    expect(usageOf({ usage: { prompt_tokens: 10, prompt_tokens_details: null } })).toEqual({ calls: 1, input: 10, cached: 0, output: 0 });
  });
});

describe("cost", () => {
  it("adds calls up", () => {
    const one = { calls: 1, input: 100, cached: 50, output: 10 };
    expect(addUsage(addUsage(NO_USAGE, one), one)).toEqual({ calls: 2, input: 200, cached: 100, output: 20 });
  });

  it("bills cached tokens at a quarter of the price on gpt-4.1", () => {
    // 1M fresh at $2, 1M cached at $0.50, 1M out at $8.
    expect(costDollars({ calls: 1, input: 2_000_000, cached: 1_000_000, output: 1_000_000 }, "gpt-4.1")).toBeCloseTo(10.5);
  });

  it("has no price for an unknown model", () => {
    expect(costDollars({ calls: 1, input: 1, cached: 0, output: 1 }, "other")).toBeNull();
  });

  it("writes one line with counts and cents only", () => {
    expect(usageLine({ calls: 2, input: 4000, cached: 3000, output: 150 }, "gpt-4.1")).toBe("in 4000 (3000 cached), out 150, 2 calls, 0.47 cents");
  });
});
