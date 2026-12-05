"use server";

// The HR assistant's actions (contracts/assistant.md §9 to §9d). A server action is an address
// anyone can post to, so each asks the guard itself. Who is asking comes only from the guard, never
// from the question. They redirect nowhere, revalidate nothing and write nothing.

import { questionErrorText, fixedReplyText, HELP_EXAMPLES, HELP_REPLY, limitedText, outOfCreditsText, sourceLine } from "@/components/assistant/text";
import { lookFromRequest, petVoiceFor } from "@/components/shell/pet-look";
import { formatTimeOfDay } from "@/components/ui/format";
import { getAssistantClient } from "@/lib/assistant/client";
import { creditsMemory, watchCredits } from "@/lib/assistant/credits";
import { questionLimiter } from "@/lib/assistant/limit";
import { runAssistant } from "@/lib/assistant/run";
import { makeToolRunner } from "@/lib/assistant/tools";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { listEmployeeNames } from "@/lib/data/assistant";
import { chatLimiter, smallTalkChat, TIRED_REPLY } from "@/lib/assistant/chat";
import type { ChatResult } from "@/lib/domain/chat-result";
import { checkQuestion, decideReply, nextSteps, smallTalk, smallTalkReply, type QuestionsLeft } from "@/lib/domain/assistant";
import { todayInZone } from "@/lib/domain/dates";

/** The AI account has run out of credits (owner, 5 Dec 2026; contracts/assistant.md §9d). */
const OUT_OF_CREDITS = { status: "out_of_credits", text: outOfCreditsText, next: ["my_leave"] } as const satisfies ChatResult;

/**
 * One question from the signed-in person, answered only from their own sources. `look` is the pet's
 * look on this device (006 Story 12 check 37): it picks only the words of small talk, never who is
 * asking, what is read or what is allowed. Anything not on the list of looks is Orange.
 */
export async function askAction(question: string, look?: string): Promise<ChatResult> {
  // Steps 1 and 5 call the guard, which sends a signed-out visitor to the sign-in page by
  // throwing. So no guard call sits inside the try below: that redirect must reach Next.js.

  // 1. May this person ask at all?
  const gate = await authorize("assistant.ask", { kind: "none" });
  if (!gate.ok) return { status: "no_access" };

  // 2. The question, checked again on the server.
  const checked = checkQuestion(question);
  if (!checked.ok) return { status: "invalid", text: questionErrorText(checked.error) };

  // 2b. Only a greeting or a thank-you (006 check 39; contracts/assistant.md §9a).
  // Small talk goes to the AI with its own tiny prompt and no data, five a person every ten minutes; then
  // Biscuit is tired. A failed or held-back line falls back to the fixed friendly one.
  const talk = smallTalk(checked.question);
  // 2a. "What can you do?": PeopleHub's own reply and questions to tap (006 Story 12 check 1). No
  // AI, so it uses neither a question nor a small-talk line.
  if (talk === "help") return { status: "fixed", text: HELP_REPLY, examples: HELP_EXAMPLES };
  if (talk !== null) {
    const firstName = gate.user.fullName.trim().split(/\s+/)[0] ?? "";
    const voice = petVoiceFor(lookFromRequest(look));
    const fallback = { status: "fixed" as const, text: smallTalkReply(talk, firstName, voice) };
    const chatClient = getAssistantClient();
    if (chatClient === null) return fallback;
    // Out of credits a moment ago: the friendly fixed line at once, without the AI (owner, 5 Dec 2026).
    if (creditsMemory.isOut(Date.now())) return fallback;
    if (!chatLimiter.tryTake(gate.user.id, Date.now())) return { status: "fixed", text: TIRED_REPLY, isTired: true };
    const ownName = gate.user.fullName.trim().toLowerCase();
    const otherNames = (await listEmployeeNames(gate.grant)).filter((name) => name.trim().toLowerCase() !== ownName);
    const watched = watchCredits(chatClient);
    const line = await smallTalkChat(watched.client, checked.question, firstName, otherNames, voice);
    if (watched.ranOut()) noteOutOfCredits();
    return line === null ? fallback : { status: "fixed", text: line };
  }

  // 3. No key, no client: the rest of PeopleHub still works.
  const client = getAssistantClient();
  if (client === null) return { status: "unavailable" };

  // 3b. Out of credits a moment ago: say so at once, without the AI or the hourly count. The count
  // as it is comes with it, so the line under the box stays true (v1.2.1).
  if (creditsMemory.isOut(Date.now())) return { ...OUT_OF_CREDITS, questionsLeft: questionsLeftFor(gate.user.id) };

  // 4. Twenty questions an hour for each person.
  if (!questionLimiter.tryTake(gate.user.id, Date.now())) {
    return { status: "limited", text: limitedText, questionsLeft: questionsLeftFor(gate.user.id) };
  }

  // 5. The three data grants. The balances are always the asker's own: the id is gate.user.id.
  const policy = await authorize("assistant.read_policy", { kind: "none" });
  if (!policy.ok) return { status: "no_access" };
  const holidays = await authorize("assistant.read_holidays", { kind: "none" });
  if (!holidays.ok) return { status: "no_access" };
  const target = await employeeTarget(gate.user.id);
  if (!target) return { status: "no_access" };
  const balances = await authorize("leave.view", target);
  if (!balances.ok) return { status: "no_access" };

  // 6 to 9. Anything thrown here becomes "unavailable", with one line that names no one. So if the
  // names can't be read, the answer is never shown unchecked.
  try {
    const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
    const runTool = makeToolRunner({ policy: policy.grant, holidays: holidays.grant, balances: balances.grant }, today);
    const watched = watchCredits(client);
    const result = await runAssistant({
      client: watched.client,
      runTool,
      question: checked.question,
      today,
      now: Date.now,
      sleep: (ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
      random: Math.random,
    });
    // The question was taken even when Biscuit can't answer it, so these replies carry the new
    // count too, as an answer does (v1.2.1, 006 Story 12 check 3).
    if (watched.ranOut()) {
      noteOutOfCredits();
      return { ...OUT_OF_CREDITS, questionsLeft: questionsLeftFor(gate.user.id) };
    }
    if (result.outcome === "unavailable") return { status: "unavailable", questionsLeft: questionsLeftFor(gate.user.id) };

    // 9. (D4) The checks on the answer. The names are read only for an answer with a source, after
    // the AI's last message, and go to decideReply and nowhere else: not to the AI, the page or a
    // log. The asker's own name is left out, so an answer may name the person asking.
    let otherNames: string[] = [];
    if (result.final.kind === "answer" && result.read.length > 0) {
      const ownName = gate.user.fullName.trim().toLowerCase();
      const names = await listEmployeeNames(gate.grant);
      otherNames = names.filter((name) => name.trim().toLowerCase() !== ownName);
    }
    const decided = decideReply({
      final: result.final,
      read: result.read,
      toolResults: result.results,
      otherNames,
    });
    // One line that names the rule only: never the question, the answer, a name or a number.
    if (decided.heldBack !== null) console.error("assistant answer held back:", decided.heldBack);

    const reply = decided.reply;
    // The links under the reply, from its kind only (006 Story 10 check 12): outside the text.
    const next = nextSteps(reply, gate.user.role);
    const links = next.length > 0 ? { next } : {};
    // What is left after this question, for the line under the box (006 Story 12 check 3).
    const questionsLeft = questionsLeftFor(gate.user.id);
    if (reply.kind === "answer") {
      return { status: "answer", text: reply.text, sourceLine: sourceLine(reply.sources), ...links, questionsLeft };
    }
    // "Can't answer that" also offers questions to tap, so the person knows what to ask (check 2).
    const examples = reply.key === "not_in_sources" ? { examples: HELP_EXAMPLES } : {};
    return { status: "fixed", text: fixedReplyText(reply.key, gate.user.role), ...links, ...examples, questionsLeft };
  } catch {
    console.error("assistant unavailable:", "error");
    return { status: "unavailable", questionsLeft: questionsLeftFor(gate.user.id) };
  }
}

/**
 * How many questions the signed-in person has left this hour, for the line under the box when the
 * chat opens (006 Story 12 check 3). It reads the limiter and takes nothing. Null when the person
 * may not ask, or when there is no AI key (the chat then says the HR assistant isn't available).
 */
export async function questionsLeftAction(): Promise<QuestionsLeft | null> {
  const gate = await authorize("assistant.ask", { kind: "none" });
  if (!gate.ok) return null;
  if (getAssistantClient() === null) return null;
  return questionsLeftFor(gate.user.id);
}

/** The limiter's count for this person now; at 0, when the oldest question leaves the hour. */
function questionsLeftFor(userId: string): QuestionsLeft {
  const now = Date.now();
  const left = questionLimiter.remaining(userId, now);
  const freesAt = left === 0 ? questionLimiter.freesAt(userId, now) : null;
  if (freesAt === null) return { left, againAt: null, waitMs: null };
  return { left, againAt: formatTimeOfDay(freesAt, getConfig().COMPANY_TIME_ZONE), waitMs: Math.max(0, freesAt - now) };
}

/** Remembers it for five minutes, with one log line that names nothing else. */
function noteOutOfCredits(): void {
  creditsMemory.noteOut(Date.now());
  console.error("assistant out of credits");
}
