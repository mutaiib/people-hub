import { describe, expect, it } from "vitest";
import { smallTalk, smallTalkReply } from "@/lib/domain/assistant";

describe("small talk (006 check 39)", () => {
  it("knows a bare greeting or thank-you", () => {
    expect(smallTalk("hi")).toBe("hello");
    expect(smallTalk("Hello!")).toBe("hello");
    expect(smallTalk("  Hey Biscuit :) ")).toBe("hello");
    expect(smallTalk("Good morning")).toBe("hello");
    expect(smallTalk("Thanks!")).toBe("thanks");
    expect(smallTalk("thank you so much")).toBe("thanks");
  });
  it("sends anything with a real question to the AI", () => {
    expect(smallTalk("hi, how many sick days do I have?")).toBeNull();
    expect(smallTalk("Is 26 January a holiday?")).toBeNull();
    expect(smallTalk("thanks, and casual leave?")).toBeNull();
    expect(smallTalk("")).toBeNull();
  });
  it("greets by first name, or without one", () => {
    expect(smallTalkReply("hello", "Meera")).toBe("Hi Meera! I'm Biscuit. Ask me about your leave balances, company holidays or the leave policy.");
    expect(smallTalkReply("thanks", "")).toBe("You're welcome! Ask me anything else about your leave, holidays or the leave policy.");
  });
});
