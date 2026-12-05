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
  // 006 Story 12 check 1: "what can you do?" is answered by PeopleHub itself, never by the AI.
  it.each([
    "what else can you do?",
    "What can you do",
    "what can you do biscuit?",
    "Biscuit, what can you help me with?",
    "help",
    "Help!",
    "help please",
    "please help",
    "can you help me?",
    "how can you help?",
    "What can I ask?",
    "what can i ask you",
    "what else can I ask?",
    "what do you know?",
    "What are you for?",
    "what are you good at",
    "what else",
    "what else?",
    "options",
    "menu",
    "Hi Biscuit, what can you do?",
    "ok so what can you do",
    "what can u do",
    "what questions can I ask?",
    "what can you tell me about?",
    "how does this work?",
    "show me what you can do",
    "what kind of questions can you answer",
  ])("knows %j as a question about what Biscuit can do", (question) => {
    expect(smallTalk(question)).toBe("help");
  });
  it.each([
    "what can I do with my unused leave?",
    "what else do I need to apply for leave",
    "can you help me apply for leave",
    "help me apply for leave",
    "what can you do about my leave balance",
    "what do you know about carry over?",
    "what are the options for half days",
    "what else is a holiday in January?",
    "how many annual days do I have left?",
  ])("sends %j, a real leave question, to the AI", (question) => {
    expect(smallTalk(question)).toBeNull();
  });
  it("greets by first name, or without one", () => {
    expect(smallTalkReply("hello", "Meera")).toBe("Hi Meera! I'm Biscuit. Ask me about your leave balances, company holidays or the leave policy.");
    expect(smallTalkReply("thanks", "")).toBe("You're welcome! Ask me anything else about your leave, holidays or the leave policy.");
  });
});
