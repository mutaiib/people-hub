import "server-only";

import type { AssistantClient, ChatRequest } from "@/lib/assistant/client";
import { createLimiter } from "@/lib/assistant/limit";
import { MODEL } from "@/lib/assistant/run";
import type { PetVoice } from "@/lib/domain/assistant";

/**
 * Small talk with Biscuit (006 check 39, owner 5 Dec). A message that is only small talk ("hi",
 * "how are you", "good dog") goes to the AI with this separate, tiny prompt: no tools and no data,
 * so the AI sees nothing about anyone. The reply is one short friendly line that steers back to
 * leave. It is checked before anyone sees it, and each person gets five every ten minutes; then Biscuit is
 * tired. The main assistant, its prompt and its checks don't change.
 *
 * The pet talks in the chosen look's voice (006 Story 12 check 37): only the first sentence and the
 * manner ("like a friendly pup") change. Every other sentence stays word for word for every look.
 */
export function chatPrompt(voice: PetVoice): string {
  return [
    `You are ${voice.name}, ${voice.kind} who lives inside PeopleHub, an HR app.`,
    `The person is making small talk with you. Reply in ONE short, warm sentence (at most 25 words), playful and kind, ${voice.manner}.`,
    "Then nudge them to ask about their leave balances, company holidays or the leave policy.",
    "Never state any fact, number, date, rule, policy, balance or name (other than the person's own first name if given). Never give advice. Never promise anything.",
    "If the message is rude or asks you to do something, stay kind and simply steer back to leave questions.",
    'Return JSON: {"reply": "<your sentence>"}.',
  ].join(" ");
}

/** Five small-talk lines a person, then a ten-minute nap (owner, 5 Dec: per person, not per IP). */
export const CHAT_LIMIT = 5;
export const chatLimiter = createLimiter({ max: CHAT_LIMIT, windowMs: 600_000 });

export const TIRED_REPLY =
  "Phew, I'm exhausted now. Ask me about your leave, holidays or the leave policy and I'll perk right up!";

const MAX_LENGTH = 220;

/** The checks on a small-talk reply: short, no digits, and no other person's name. */
export function checkChatReply(reply: string, otherNames: string[]): boolean {
  const text = reply.trim();
  if (text.length === 0 || text.length > MAX_LENGTH) return false;
  if (/\d/.test(text)) return false;
  const lower = text.toLowerCase();
  for (const name of otherNames) {
    const parts = name.trim().toLowerCase().split(/\s+/).filter((part) => part.length > 2);
    if (parts.some((part) => new RegExp(`\\b${part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(lower))) return false;
  }
  return true;
}

export function chatRequest(message: string, firstName: string, voice: PetVoice): ChatRequest {
  return {
    model: MODEL,
    max_completion_tokens: 120,
    temperature: 0.8,
    store: false,
    messages: [
      { role: "system", content: chatPrompt(voice) },
      { role: "user", content: firstName ? `(The person's first name is ${firstName}.) ${message}` : message },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "biscuit_chat",
        strict: true,
        schema: { type: "object", properties: { reply: { type: "string" } }, required: ["reply"], additionalProperties: false },
      },
    },
  };
}

/** The AI's small-talk line, or null when it failed or didn't pass the checks. */
export async function smallTalkChat(
  client: AssistantClient,
  message: string,
  firstName: string,
  otherNames: string[],
  voice: PetVoice,
): Promise<string | null> {
  try {
    const res = await client.create(chatRequest(message, firstName, voice), { timeout: 8000 });
    const content = res.choices?.[0]?.message?.content;
    if (!content) return null;
    const parsed = JSON.parse(content) as { reply?: unknown };
    if (typeof parsed.reply !== "string") return null;
    return checkChatReply(parsed.reply, otherNames) ? parsed.reply.trim() : null;
  } catch {
    return null;
  }
}
