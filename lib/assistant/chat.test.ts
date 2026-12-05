import { describe, expect, it } from "vitest";
import { chatRequest, checkChatReply, CHAT_PROMPT, smallTalkChat } from "@/lib/assistant/chat";
import type { AssistantClient } from "@/lib/assistant/client";
import { smallTalk } from "@/lib/domain/assistant";

const reply = (text: string): AssistantClient => ({
  create: async () => ({ choices: [{ message: { content: JSON.stringify({ reply: text }) } }] }),
});

describe("small talk with Biscuit (006 check 39)", () => {
  it("knows chat that isn't a question", () => {
    expect(smallTalk("How are you?")).toBe("chat");
    expect(smallTalk("what's up")).toBe("chat");
    expect(smallTalk("good dog!")).toBe("chat");
    expect(smallTalk("how many casual days are left")).toBeNull();
  });
  it("sends no tools and no data, only the message and the first name", () => {
    const body = chatRequest("how are you", "Meera");
    expect(body.tools).toBeUndefined();
    expect(body.messages).toHaveLength(2);
    expect(body.messages[0]).toEqual({ role: "system", content: CHAT_PROMPT });
    expect(body.messages[1]).toEqual({ role: "user", content: "(The person's first name is Meera.) how are you" });
  });
  it("holds back a line with a number, another person's name, or too many words", () => {
    expect(checkChatReply("I'm wagging! Ask me about your leave.", ["Sara Khan"])).toBe(true);
    expect(checkChatReply("You have 12 days left!", [])).toBe(false);
    expect(checkChatReply("Sara is on leave today!", ["Sara Khan"])).toBe(false);
    expect(checkChatReply("a".repeat(300), [])).toBe(false);
    expect(checkChatReply("   ", [])).toBe(false);
  });
  it("gives the checked line, or null when it fails a check or the call fails", async () => {
    expect(await smallTalkChat(reply("Woof, I'm great! Ask me about your leave."), "hi", "Meera", [])).toBe("Woof, I'm great! Ask me about your leave.");
    expect(await smallTalkChat(reply("You have 3 days."), "hi", "Meera", [])).toBeNull();
    const broken: AssistantClient = { create: async () => { throw new Error("down"); } };
    expect(await smallTalkChat(broken, "hi", "Meera", [])).toBeNull();
  });
});
