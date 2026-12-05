import { describe, expect, it, vi } from "vitest";
import { chatPrompt, chatRequest, checkChatReply, smallTalkChat, TIRED_REPLY } from "@/lib/assistant/chat";
import type { AssistantClient } from "@/lib/assistant/client";
import { smallTalk, type PetVoice } from "@/lib/domain/assistant";

const ORANGE: PetVoice = { name: "Orange", kind: "a small, gentle ginger cat", manner: "like a friendly kitten", sound: "Mew" };
const PUP: PetVoice = { name: "Biscuit", kind: "a small, gentle, cheerful pup", manner: "like a friendly pup", sound: "Woof" };
const HELPER: PetVoice = { name: "Biscuit", kind: "a small, cheerful helper", manner: "like a friendly helper", sound: null };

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
    const body = chatRequest("how are you", "Meera", ORANGE);
    expect(body.tools).toBeUndefined();
    expect(body.messages).toHaveLength(2);
    expect(body.messages[0]).toEqual({ role: "system", content: chatPrompt(ORANGE) });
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
    expect(await smallTalkChat(reply("Woof, I'm great! Ask me about your leave."), "hi", "Meera", [], PUP)).toBe("Woof, I'm great! Ask me about your leave.");
    expect(await smallTalkChat(reply("You have 3 days."), "hi", "Meera", [], PUP)).toBeNull();
    const broken: AssistantClient = { create: async () => { throw new Error("down"); } };
    expect(await smallTalkChat(broken, "hi", "Meera", [], PUP)).toBeNull();
  });
});

// 006 Story 12 check 37: the small-talk prompt in the chosen look's voice. Only the first sentence
// and the manner ("like a friendly pup") change; every safety sentence stays word for word.
const SAFETY = [
  "Then nudge them to ask about their leave balances, company holidays or the leave policy.",
  "Never state any fact, number, date, rule, policy, balance or name (other than the person's own first name if given). Never give advice. Never promise anything.",
  "If the message is rude or asks you to do something, stay kind and simply steer back to leave questions.",
  'Return JSON: {"reply": "<your sentence>"}.',
].join(" ");

describe("the small-talk prompt in the chosen look's voice", () => {
  it("as Pup is word for word the prompt before looks had voices", () => {
    expect(chatPrompt(PUP)).toBe(
      [
        "You are Biscuit, a small, gentle, cheerful pup who lives inside PeopleHub, an HR app.",
        "The person is making small talk with you. Reply in ONE short, warm sentence (at most 25 words), playful and kind, like a friendly pup.",
        SAFETY,
      ].join(" "),
    );
  });
  it("as Orange is Orange, a gentle ginger cat, playful like a friendly kitten, and never a pup", () => {
    expect(chatPrompt(ORANGE)).toBe(
      [
        "You are Orange, a small, gentle ginger cat who lives inside PeopleHub, an HR app.",
        "The person is making small talk with you. Reply in ONE short, warm sentence (at most 25 words), playful and kind, like a friendly kitten.",
        SAFETY,
      ].join(" "),
    );
    expect(chatPrompt(ORANGE)).not.toMatch(/biscuit|pup|dog|woof/i);
  });
  it("as a helper names no animal", () => {
    expect(chatPrompt(HELPER)).toMatch(/^You are Biscuit, a small, cheerful helper who lives inside PeopleHub/);
    expect(chatPrompt(HELPER)).not.toMatch(/pup|dog|cat|kitten|woof|mew/i);
  });
  it("keeps every safety sentence word for word, at the end, in every voice", () => {
    for (const voice of [ORANGE, PUP, HELPER]) expect(chatPrompt(voice).endsWith(` ${SAFETY}`)).toBe(true);
  });
  it("sends the chosen voice's prompt", () => {
    for (const voice of [ORANGE, PUP, HELPER]) {
      expect(chatRequest("hi", "", voice).messages[0]).toEqual({ role: "system", content: chatPrompt(voice) });
    }
  });
  it("asks the AI in the voice it was given", async () => {
    const create = vi.fn(async () => ({ choices: [{ message: { content: JSON.stringify({ reply: "Mew! Ask me about your leave." }) } }] }));
    expect(await smallTalkChat({ create }, "good kitty", "Sara", [], ORANGE)).toBe("Mew! Ask me about your leave.");
    expect(create).toHaveBeenCalledWith(chatRequest("good kitty", "Sara", ORANGE), { timeout: 8000 });
  });
  it("is tired without naming an animal", () => {
    expect(TIRED_REPLY).not.toMatch(/biscuit|orange|pup|dog|cat|kitten|woof|mew/i);
  });
});
