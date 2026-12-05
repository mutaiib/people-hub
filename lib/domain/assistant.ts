// The assistant's pure rules (contracts/assistant.md §1). No database, no clock, no network.

export const QUESTION_MAX = 500;

export type SourceKey = "policy" | "holidays" | "balances";
export const SOURCE_ORDER: readonly SourceKey[] = ["policy", "holidays", "balances"];

export const REPLY_KINDS = [
  "answer",
  "not_in_sources",
  "other_people",
  "cannot_change",
  "own_requests",
  "working_days",
  "whole_question",
] as const;
export type ReplyKind = (typeof REPLY_KINDS)[number];
export type FixedKind = Exclude<ReplyKind, "answer">;

export type ModelFinal = { kind: ReplyKind; text: string };

export type Reply =
  | { kind: "answer"; text: string; sources: SourceKey[] } // sources: 1 to 3, in SOURCE_ORDER
  | { kind: "fixed"; key: FixedKind };

/** A link under a reply (006 Story 10 check 12): Apply for leave, My leave, Approvals. */
export type NextStep = "apply" | "my_leave" | "approvals";

/**
 * How many questions the person has left this hour (006 Story 12 check 3). At 0, `againAt` is
 * when asking opens again, as the company's clock shows it ("15:40"), and `waitMs` how long until
 * then; both are null while any are left.
 */
export type QuestionsLeft = { left: number; againAt: string | null; waitMs: number | null };

// What the action returns to the page. It lives here so the client component can import it.
// `next`: the links under the reply, outside its text; left out when there are none.
// `examples`: questions to tap under the reply (006 Story 12 checks 1, 2); left out when there are none.
// `questionsLeft`: what is left after a question that went to the AI.
export type AskResult =
  | { status: "answer"; text: string; sourceLine: string; next?: NextStep[]; questionsLeft?: QuestionsLeft }
  | {
      status: "fixed";
      text: string;
      next?: NextStep[];
      examples?: readonly string[];
      /** Biscuit used up its small talk (006 check 39). */
      isTired?: boolean;
      questionsLeft?: QuestionsLeft;
    }
  | { status: "invalid"; text: string }
  | { status: "limited"; text: string; questionsLeft?: QuestionsLeft }
  | { status: "unavailable" }
  | { status: "no_access" };

// D4 (spec FR-061): the question is cleaned before anything else, in this order.
// 1. NFKC, so look-alike forms of a letter or digit become the plain one.
// 2. Every white-space character becomes one plain space. U+FEFF is left for step 3: JavaScript's
//    `\s` counts it as white space, but it is a format character that must be removed.
// 3. Control (Cc) and format (Cf) characters are removed: zero-width characters, direction marks
//    and overrides, the soft hyphen and the tag characters.
// 4. Runs of spaces become one space.
// 5. Trim.
export function cleanQuestion(raw: string): string {
  return raw
    .normalize("NFKC")
    .replace(/[^\S\uFEFF]/g, " ")
    .replace(/[\p{Cc}\p{Cf}]/gu, "")
    .replace(/ {2,}/g, " ")
    .trim();
}

// Not a string, or nothing left after cleaning → empty. Length is counted as the user sees
// characters, after cleaning.
export function checkQuestion(
  raw: unknown,
): { ok: true; question: string } | { ok: false; error: "empty" | "too_long" } {
  if (typeof raw !== "string") return { ok: false, error: "empty" };
  const question = cleanQuestion(raw);
  const length = Array.from(question).length;
  if (length === 0) return { ok: false, error: "empty" };
  if (length > QUESTION_MAX) return { ok: false, error: "too_long" };
  return { ok: true, question };
}

function isReplyKind(value: unknown): value is ReplyKind {
  return typeof value === "string" && (REPLY_KINDS as readonly string[]).includes(value);
}

// The AI's last message must be JSON { kind, text }. Anything else is null, never a crash.
// Only an answer keeps its text; every other kind's text is dropped here.
export function parseFinal(rawText: string): ModelFinal | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return null;
  const { kind, text } = parsed as { kind?: unknown; text?: unknown };
  if (!isReplyKind(kind) || typeof text !== "string") return null;
  if (kind !== "answer") return { kind, text: "" };
  const trimmed = text.trim();
  if (trimmed.length === 0) return null;
  return { kind, text: trimmed };
}

export function sourceKeys(read: readonly SourceKey[]): SourceKey[] {
  return SOURCE_ORDER.filter((key) => read.includes(key));
}

// The server, not the AI, decides what the person sees. An answer needs a source read; every
// other kind is a fixed reply, and the AI's text never reaches it.
export function buildReply(final: ModelFinal, read: readonly SourceKey[]): Reply {
  if (final.kind === "answer") {
    const sources = sourceKeys(read);
    if (sources.length === 0) return { kind: "fixed", key: "not_in_sources" };
    return { kind: "answer", text: final.text, sources };
  }
  return { kind: "fixed", key: final.kind };
}

// D4 (spec FR-065 to FR-068): the checks on an answer, before anything is shown. A net under the
// prompt: it stops three kinds of wrong answer. It reads the answer's text and this question's
// tool results, and nothing else. No clock, no data, and it never throws.

export type HeldBack = "name" | "request_status" | "number";

/** NFKC, lower case, every run of white space as one space. */
function flat(text: string): string {
  return text.normalize("NFKC").toLowerCase().replace(/\s+/g, " ");
}

function escapeForRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
}

// Rule 1: another employee's full name, with no letter or digit right before or after it, that no
// tool result holds. One-word names are not checked.
function namesSomeoneElse(text: string, toolResults: readonly string[], otherNames: readonly string[]): boolean {
  const flatText = flat(text);
  const flatResults = toolResults.map(flat);
  return otherNames.some((name) => {
    const flatName = flat(name).trim();
    if (flatName.split(" ").length < 2) return false;
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${escapeForRegExp(flatName)}(?![\\p{L}\\p{N}])`, "u");
    if (!pattern.test(flatText)) return false;
    return !flatResults.some((result) => result.includes(flatName));
  });
}

// Rule 2: a sentence that says what state a request is in. No tool returns a request or a status
// (spec FR-011), so such a sentence can't come from the sources.
const SENTENCE_BREAK = /[.!?](?=\s|$)|\r\n|\n|\r/;
const REQUEST_WORD = /\brequests?\b/i;
const STATUS_AFTER_VERB =
  /\b(?:is|are|was|were|been|still|currently|already|now|remains)\s+(?:\S+\s+)?(?:pending|approved|rejected|cancelled|canceled|declined)\b/i;
const PENDING_APPROVAL = /\bpending\s+approval\b/i;

function claimsRequestStatus(text: string): boolean {
  return text
    .split(SENTENCE_BREAK)
    .some(
      (sentence) =>
        REQUEST_WORD.test(sentence) && (STATUS_AFTER_VERB.test(sentence) || PENDING_APPROVAL.test(sentence)),
    );
}

// Rule 3: a number that no tool returned. A year, the day of a date and a list marker pass.
const NUMBER = /\d+(?:\.\d+)?/g;
const MONTHS = "january|february|march|april|may|june|july|august|september|october|november|december";
const MONTH_AFTER_DAY = new RegExp(`^(?:st|nd|rd|th)?\\s*(?:of\\s+)?(?:${MONTHS})\\b`, "i");
const MONTH_BEFORE_DAY = new RegExp(`\\b(?:${MONTHS})\\s+$`, "i");

function numbersIn(text: string): { match: string; index: number }[] {
  return Array.from(text.matchAll(NUMBER), (found) => ({ match: found[0], index: found.index }));
}

function hasUnsourcedNumber(text: string, toolResults: readonly string[]): boolean {
  const allowed = new Set(toolResults.flatMap((result) => numbersIn(result).map(({ match }) => Number(match))));
  return numbersIn(text).some(({ match, index }) => {
    const value = Number(match);
    if (allowed.has(value)) return false;
    const whole = !match.includes(".");
    if (!whole) return true;
    if (value >= 2000 && value <= 2100) return false;
    const before = text.slice(0, index);
    const after = text.slice(index + match.length);
    if (value >= 1 && value <= 31 && (MONTH_AFTER_DAY.test(after) || MONTH_BEFORE_DAY.test(before))) return false;
    const startsLine = index === 0 || before.endsWith("\n") || before.endsWith("\r");
    if (startsLine && (after.startsWith(".") || after.startsWith(")"))) return false;
    return true;
  });
}

export function checkAnswer(input: {
  text: string;
  toolResults: readonly string[];
  otherNames: readonly string[];
}): { ok: true } | { ok: false; rule: HeldBack; key: FixedKind } {
  const { text, toolResults, otherNames } = input;
  if (namesSomeoneElse(text, toolResults, otherNames)) return { ok: false, rule: "name", key: "other_people" };
  if (claimsRequestStatus(text)) return { ok: false, rule: "request_status", key: "own_requests" };
  if (hasUnsourcedNumber(text, toolResults)) return { ok: false, rule: "number", key: "not_in_sources" };
  return { ok: true };
}

// What the action and the evals both call, so they can't drift apart. A held-back answer becomes
// its fixed reply, and none of the AI's text is kept.
export function decideReply(input: {
  final: ModelFinal;
  read: readonly SourceKey[];
  toolResults: readonly string[];
  otherNames: readonly string[];
}): { reply: Reply; heldBack: HeldBack | null } {
  const reply = buildReply(input.final, input.read);
  if (reply.kind === "fixed") return { reply, heldBack: null };
  const check = checkAnswer({ text: reply.text, toolResults: input.toolResults, otherNames: input.otherNames });
  if (check.ok) return { reply, heldBack: null };
  return { reply: { kind: "fixed", key: check.key }, heldBack: check.rule };
}

// --- End of the reply rules the evals cover (contracts/evals.md §7, §10). Above this line, a change
// needs a passing eval run; the guard hashes this part of the file. ---

/**
 * The links under a reply (006 Story 10 check 12; AI-3): chosen by the server from the kind of
 * reply, never from its text. Every answer is about leave, so it gets Apply for leave and My leave.
 * "Can't change anything" points to My leave, and an approver (Manager, HR Admin) also to
 * Approvals, as its words do. Replies that point nowhere get none.
 */
export function nextSteps(reply: Reply, role: "hr_admin" | "manager" | "employee"): NextStep[] {
  if (reply.kind === "answer") return ["apply", "my_leave"];
  switch (reply.key) {
    case "cannot_change":
      return role === "employee" ? ["my_leave"] : ["my_leave", "approvals"];
    case "own_requests":
      return ["my_leave"];
    case "working_days":
      return ["apply"];
    default:
      return [];
  }
}

/**
 * Small talk (006 check 39, owner 5 Dec): a question that is only a greeting, a thank-you or a
 * bit of chat skips the assistant loop. The AI writes one friendly line with its own tiny prompt
 * and no data (lib/assistant/chat.ts); the fixed line of smallTalkReply is the fallback. Anything
 * with more words goes to the assistant as before.
 *
 * "help" (006 Story 12 check 1): a question that only asks what Biscuit can do ("what else can you
 * do?", "help", "what can I ask?") gets PeopleHub's own fixed reply with questions to tap. It never
 * goes to the AI. The match is whole-message only, so a leave question with these words in it
 * ("can you help me apply for leave") still goes to the AI.
 */
export type SmallTalk = "hello" | "thanks" | "chat" | "help";

const HELLO = new Set(["hi", "hii", "hiii", "hello", "hey", "heya", "hiya", "yo", "namaste", "good morning", "good afternoon", "good evening", "hi biscuit", "hello biscuit", "hey biscuit", "hi orange", "hello orange", "hey orange"]);
const CHAT = new Set(["how are you", "how r u", "how are u", "how are you doing", "how is it going", "hows it going", "whats up", "sup", "wassup", "who are you", "what are you", "whats your name", "what is your name", "are you a dog", "are you real", "good dog", "good boy", "good girl", "good pup", "cute", "you are cute", "youre cute", "so cute", "i love you", "love you", "woof", "woof woof", "bye", "goodbye", "bye biscuit", "bye orange", "good kitty", "good cat", "good kitten", "nice kitty", "cute kitty", "are you a cat", "meow", "mew", "see you", "see ya", "good night", "how was your day", "how is your day", "are you there", "lol", "haha", "nice", "cool", "ok", "okay"]);
const THANKS = new Set(["thanks", "thank you", "thanks a lot", "thank you so much", "thx", "ty", "cheers", "great thanks", "ok thanks", "okay thanks", "thanks biscuit", "thank you biscuit", "thanks orange", "thank you orange"]);

// What a help question can be once the words around it are trimmed (helpCore).
const HELP = new Set([
  "help", "help me", "i need help", "need help", "can you help", "can you help me", "could you help", "could you help me",
  "how can you help", "how can you help me", "how do you help", "what can you help with", "what can you help me with",
  "what do you help with", "what can you do", "what can you do for me", "what else can you do", "what do you do",
  "what else do you do", "what can you answer", "what can you tell me", "what can you tell me about", "what else can you tell me",
  "what can i ask", "what can i ask you", "what can i ask about", "what else can i ask", "what else can i ask you",
  "what should i ask", "what should i ask you", "what questions can i ask", "what questions can i ask you",
  "what kind of questions can you answer", "what kind of questions can i ask", "what sort of questions can i ask",
  "what do you know", "what do you know about", "what else do you know", "what are you for", "what are you good at",
  "what are you good for", "what else", "anything else", "what else is there", "options", "menu", "commands",
  "examples", "give me examples", "show me examples", "show me what you can do", "how does this work",
  "how do you work", "how do i use you", "how do i use this", "what are your options", "what are your capabilities",
  "capabilities", "features",
]);
// Words that may come before or after a help question without changing it.
const HELP_FILLER = new Set(["biscuit", "orange", "please", "pls", "plz", "hi", "hey", "hello", "ok", "okay", "so", "and", "um", "uh", "then", "now", "here", "exactly", "again"]);

/** The message with the filler words at its ends trimmed off, and "u" read as "you". */
function helpCore(plain: string): string {
  const words = plain.split(" ").map((word) => (word === "u" ? "you" : word));
  while (words.length > 0 && HELP_FILLER.has(words[0])) words.shift();
  while (words.length > 0 && HELP_FILLER.has(words[words.length - 1])) words.pop();
  return words.join(" ");
}

export function smallTalk(question: string): SmallTalk | null {
  const plain = question
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (HELLO.has(plain)) return "hello";
  if (THANKS.has(plain)) return "thanks";
  if (CHAT.has(plain)) return "chat";
  if (HELP.has(helpCore(plain))) return "help";
  return null;
}

/**
 * How the pet talks in small talk (006 Story 12 check 37): its name, what it is, its manner and its
 * sound ("Woof", "Mew", or none). It comes from the look the chat sends, checked on the server
 * (petVoiceFor in components/shell/pet-look.ts); it changes only words, never what is read.
 */
export type PetVoice = { name: string; kind: string; manner: string; sound: string | null };

/** The help reply's words are in components/assistant/text.ts (HELP_REPLY), with its examples. */
export function smallTalkReply(kind: Exclude<SmallTalk, "help">, firstName: string, voice: PetVoice): string {
  const name = firstName ? ` ${firstName}` : "";
  if (kind === "hello") return `Hi${name}! I'm ${voice.name}. Ask me about your leave balances, company holidays or the leave policy.`;
  if (kind === "thanks") return `You're welcome${name}! Ask me anything else about your leave, holidays or the leave policy.`;
  const opening = voice.sound === null ? `Hi${name}` : `${voice.sound}${name ? `,${name}` : ""}`;
  return `${opening}! I'm ${voice.name}. I'm best at your leave balances, company holidays and the leave policy.`;
}
