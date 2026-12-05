"use server";

// The HR assistant's one action (contracts/assistant.md §9). A server action is an address anyone
// can post to, so it asks the guard itself. Who is asking comes only from the guard, never from
// the question. It redirects nowhere, revalidates nothing and writes nothing.

import { questionErrorText, fixedReplyText, limitedText, sourceLine } from "@/components/assistant/text";
import { getAssistantClient } from "@/lib/assistant/client";
import { questionLimiter } from "@/lib/assistant/limit";
import { runAssistant } from "@/lib/assistant/run";
import { makeToolRunner } from "@/lib/assistant/tools";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { listEmployeeNames } from "@/lib/data/assistant";
import { checkQuestion, decideReply, nextSteps, smallTalk, smallTalkReply, type AskResult } from "@/lib/domain/assistant";
import { todayInZone } from "@/lib/domain/dates";

/** One question from the signed-in person, answered only from their own sources. */
export async function askAction(question: string): Promise<AskResult> {
  // Steps 1 and 5 call the guard, which sends a signed-out visitor to the sign-in page by
  // throwing. So no guard call sits inside the try below: that redirect must reach Next.js.

  // 1. May this person ask at all?
  const gate = await authorize("assistant.ask", { kind: "none" });
  if (!gate.ok) return { status: "no_access" };

  // 2. The question, checked again on the server.
  const checked = checkQuestion(question);
  if (!checked.ok) return { status: "invalid", text: questionErrorText(checked.error) };

  // 2b. Only a greeting or a thank-you: PeopleHub answers itself, without the AI (006 check 39).
  const talk = smallTalk(checked.question);
  if (talk !== null) return { status: "fixed", text: smallTalkReply(talk, gate.user.fullName.trim().split(/\s+/)[0] ?? "") };

  // 3. No key, no client: the rest of PeopleHub still works.
  const client = getAssistantClient();
  if (client === null) return { status: "unavailable" };

  // 4. Twenty questions an hour for each person.
  if (!questionLimiter.tryTake(gate.user.id, Date.now())) return { status: "limited", text: limitedText };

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
    const result = await runAssistant({
      client,
      runTool,
      question: checked.question,
      today,
      now: Date.now,
      sleep: (ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
      random: Math.random,
    });
    if (result.outcome === "unavailable") return { status: "unavailable" };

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
    if (reply.kind === "answer") {
      return { status: "answer", text: reply.text, sourceLine: sourceLine(reply.sources), ...links };
    }
    return { status: "fixed", text: fixedReplyText(reply.key, gate.user.role), ...links };
  } catch {
    console.error("assistant unavailable:", "error");
    return { status: "unavailable" };
  }
}
