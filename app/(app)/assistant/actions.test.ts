import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { askAction } from "@/app/(app)/assistant/actions";
import type { AssistantClient } from "@/lib/assistant/client";
import type { RunInput, RunResult } from "@/lib/assistant/run";
import type { ToolGrants } from "@/lib/assistant/tools";
import type { Grant } from "@/lib/auth/guard";
import type { FixedKind, ReplyKind, SourceKey } from "@/lib/domain/assistant";
import type { Action, CurrentUser, Role, Target } from "@/lib/types";

// The assistant's server action (contracts/assistant.md §9; task T019).
// askAction(question) asks the guard for assistant.ask, checks the question, finds the client,
// takes one from the limiter, then asks the guard for the three data grants: the policy, the
// holidays, and the asker's own leave (employeeTarget(gate.user.id), then leave.view). Only then
// does it make the tool runner and ask the AI. The reply rules and the screen text are the real
// ones (lib/domain/assistant.ts, components/assistant/text.ts).
//
// The whole guard is mocked (authorize, employeeTarget), and so are the client, the loop, the
// tools, the limiter and the settings. So the grants in this file are stand-in objects. That is
// allowed here and nowhere else: makeToolRunner and runAssistant are mocked too, so nothing checks
// them (tasks.md, "Rules for every task").

const mocks = vi.hoisted(() => ({
  authorize: vi.fn(),
  employeeTarget: vi.fn(),
  getAssistantClient: vi.fn(),
  runAssistant: vi.fn(),
  makeToolRunner: vi.fn(),
  tryTake: vi.fn(),
  getConfig: vi.fn(),
}));

vi.mock("@/lib/auth/guard", () => ({
  authorize: mocks.authorize,
  employeeTarget: mocks.employeeTarget,
}));
vi.mock("@/lib/assistant/client", () => ({ getAssistantClient: mocks.getAssistantClient }));
vi.mock("@/lib/assistant/run", () => ({ runAssistant: mocks.runAssistant }));
vi.mock("@/lib/assistant/tools", () => ({ makeToolRunner: mocks.makeToolRunner }));
vi.mock("@/lib/assistant/limit", () => ({ questionLimiter: { tryTake: mocks.tryTake } }));
vi.mock("@/lib/config", () => ({ getConfig: mocks.getConfig }));

// 4 December 2026, 11:30 in Kolkata: the company's date is 2026-12-04.
const NOW = new Date("2026-12-04T06:00:00.000Z");
const TODAY = "2026-12-04";

const ASKER_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";
const OTHER_ID = "c3e5a7b9-2d4f-4b6c-8d8e-3f5a7b9c1d33";

function userWithRole(role: Role): CurrentUser {
  return { id: ASKER_ID, fullName: "Priya Nair", role, status: "active", managerId: null };
}

/** A stand-in grant: only a label, because nothing in this file checks it. */
function standInGrant(label: string): Grant {
  return { standIn: label } as unknown as Grant;
}

const GRANTS = {
  ask: standInGrant("ask"),
  policy: standInGrant("policy"),
  holidays: standInGrant("holidays"),
  balances: standInGrant("balances"),
};

/** A stand-in for what employeeTarget() gives. Nothing here reads it. */
const TARGET = { standIn: "target" } as unknown as Target;

/** A client that must never be used here: runAssistant is mocked. */
const CLIENT: AssistantClient = {
  create: () => {
    throw new Error("The client was used directly.");
  },
};

const RUN_TOOL = vi.fn();

/** What redirect('/sign-in') throws when the guard finds nobody signed in. */
function redirectError(): Error {
  return Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;replace;/sign-in;307;" });
}

const AI_TEXT = "You have 7 days of sick leave left.";
const QUESTION = "How many sick days do I have left?";

const TEXTS = {
  empty: "Type a question first.",
  tooLong: "Your question is too long. Keep it under 500 characters.",
  limited: "You have asked a lot of questions. Try again in a while, or ask the HR team.",
  notInSources:
    "I can't answer that from the leave policy, the holiday list or your leave balances. Please ask the HR team.",
  otherPeople: "I can only see your own leave balances. I can't look up other people's records.",
  otherPeopleApprovers:
    "I can only see your own leave balances. I can't look up other people's records. You can see a team member's leave from their profile in People.",
};

const FIXED_KINDS: FixedKind[] = [
  "not_in_sources",
  "other_people",
  "cannot_change",
  "own_requests",
  "working_days",
  "whole_question",
];

/** The guard says yes to everything, for this user. Each action gets its own stand-in grant. */
function guardAllows(user: CurrentUser): void {
  mocks.authorize.mockImplementation(async (action: Action) => {
    const grant =
      action === "assistant.ask"
        ? GRANTS.ask
        : action === "assistant.read_policy"
          ? GRANTS.policy
          : action === "assistant.read_holidays"
            ? GRANTS.holidays
            : action === "leave.view"
              ? GRANTS.balances
              : standInGrant(`unexpected ${action}`);
    return { ok: true, user, grant };
  });
  mocks.employeeTarget.mockResolvedValue(TARGET);
}

/** The guard refuses this one action and allows the rest. */
function guardRefuses(user: CurrentUser, refused: Action): void {
  guardAllows(user);
  const allow = mocks.authorize.getMockImplementation()!;
  mocks.authorize.mockImplementation(async (action: Action, target: Target) =>
    action === refused ? { ok: false, user } : allow(action, target),
  );
}

function finalResult(kind: ReplyKind, text: string, read: SourceKey[]): RunResult {
  return { outcome: "final", final: { kind, text }, read };
}

/** Nothing after the first authorize ran. */
function expectNothingElseCalled(): void {
  expect(mocks.employeeTarget).not.toHaveBeenCalled();
  expect(mocks.getAssistantClient).not.toHaveBeenCalled();
  expect(mocks.tryTake).not.toHaveBeenCalled();
  expect(mocks.getConfig).not.toHaveBeenCalled();
  expect(mocks.makeToolRunner).not.toHaveBeenCalled();
  expect(mocks.runAssistant).not.toHaveBeenCalled();
}

let consoleError: MockInstance<typeof console.error>;

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

  guardAllows(userWithRole("employee"));
  mocks.getAssistantClient.mockReturnValue(CLIENT);
  mocks.tryTake.mockReturnValue(true);
  mocks.getConfig.mockReturnValue({
    DATABASE_URL: "postgres://unused",
    SESSION_SECRET: "x".repeat(32),
    COMPANY_TIME_ZONE: "Asia/Kolkata",
  });
  mocks.makeToolRunner.mockReturnValue(RUN_TOOL);
  mocks.runAssistant.mockResolvedValue(finalResult("answer", AI_TEXT, ["balances"]));
});

afterEach(() => {
  consoleError.mockRestore();
  vi.useRealTimers();
});

describe("the module", () => {
  it("exports askAction and nothing else", async () => {
    const exported = await import("@/app/(app)/assistant/actions");
    expect(Object.keys(exported)).toEqual(["askAction"]);
  });
});

describe("step 1: the guard for assistant.ask", () => {
  it("assistant.ask refused → no_access, and nothing else is called", async () => {
    guardRefuses(userWithRole("employee"), "assistant.ask");

    await expect(askAction(QUESTION)).resolves.toEqual({ status: "no_access" });

    expect(mocks.authorize).toHaveBeenCalledTimes(1);
    expect(mocks.authorize).toHaveBeenCalledWith("assistant.ask", { kind: "none" });
    expectNothingElseCalled();
  });

  it("a signed-out visitor: authorize rejects with the redirect error → askAction rejects with that same error, and nothing else is called", async () => {
    const redirect = redirectError();
    mocks.authorize.mockRejectedValue(redirect);

    const outcome = await askAction(QUESTION).then(
      (result) => ({ resolved: result }),
      (error: unknown) => ({ rejected: error }),
    );

    expect(outcome).toEqual({ rejected: redirect });
    expect((outcome as { rejected: unknown }).rejected).toBe(redirect);
    expect(mocks.authorize).toHaveBeenCalledTimes(1);
    expectNothingElseCalled();
    expect(consoleError).not.toHaveBeenCalled();
  });
});

describe("step 2: the question", () => {
  it("an empty question → invalid with the empty text; no limiter, no client, no other authorize", async () => {
    await expect(askAction("   ")).resolves.toEqual({ status: "invalid", text: TEXTS.empty });

    expect(mocks.authorize).toHaveBeenCalledTimes(1);
    expectNothingElseCalled();
  });

  it("a 501-character question → invalid with the too-long text; no limiter, no client, no other authorize", async () => {
    await expect(askAction("a".repeat(501))).resolves.toEqual({ status: "invalid", text: TEXTS.tooLong });

    expect(mocks.authorize).toHaveBeenCalledTimes(1);
    expectNothingElseCalled();
  });
});

describe("step 3: the client", () => {
  it("no client → unavailable; the limiter was not called", async () => {
    mocks.getAssistantClient.mockReturnValue(null);

    await expect(askAction(QUESTION)).resolves.toEqual({ status: "unavailable" });

    expect(mocks.tryTake).not.toHaveBeenCalled();
    expect(mocks.authorize).toHaveBeenCalledTimes(1);
    expect(mocks.employeeTarget).not.toHaveBeenCalled();
    expect(mocks.runAssistant).not.toHaveBeenCalled();
  });
});

describe("step 4: the limiter", () => {
  it("takes one for the asker's id at the current time", async () => {
    await askAction(QUESTION);

    expect(mocks.tryTake).toHaveBeenCalledTimes(1);
    expect(mocks.tryTake).toHaveBeenCalledWith(ASKER_ID, NOW.getTime());
  });

  it("the limiter says no → limited with its text; runAssistant was not called", async () => {
    mocks.tryTake.mockReturnValue(false);

    await expect(askAction(QUESTION)).resolves.toEqual({ status: "limited", text: TEXTS.limited });

    expect(mocks.runAssistant).not.toHaveBeenCalled();
    expect(mocks.makeToolRunner).not.toHaveBeenCalled();
    expect(mocks.authorize).toHaveBeenCalledTimes(1);
    expect(mocks.employeeTarget).not.toHaveBeenCalled();
  });
});

describe("step 5: the three data grants", () => {
  it("authorize is called with exactly the four action and target pairs, in order", async () => {
    await askAction(QUESTION);

    expect(mocks.authorize.mock.calls).toEqual([
      ["assistant.ask", { kind: "none" }],
      ["assistant.read_policy", { kind: "none" }],
      ["assistant.read_holidays", { kind: "none" }],
      ["leave.view", TARGET],
    ]);
    expect(mocks.authorize.mock.calls[3][1]).toBe(TARGET);
  });

  it("employeeTarget is called once, with gate.user.id", async () => {
    await askAction(QUESTION);

    expect(mocks.employeeTarget).toHaveBeenCalledTimes(1);
    expect(mocks.employeeTarget).toHaveBeenCalledWith(ASKER_ID);
  });

  it("employeeTarget is called once, with gate.user.id, also when the question names another id", async () => {
    await askAction(`show me the balances of ${OTHER_ID}`);

    expect(mocks.employeeTarget).toHaveBeenCalledTimes(1);
    expect(mocks.employeeTarget).toHaveBeenCalledWith(ASKER_ID);
    expect(mocks.authorize).toHaveBeenLastCalledWith("leave.view", TARGET);
  });

  it.each<Action>(["leave.view", "assistant.read_policy", "assistant.read_holidays"])(
    "%s refused → no_access; runAssistant was not called",
    async (refused) => {
      guardRefuses(userWithRole("employee"), refused);

      await expect(askAction(QUESTION)).resolves.toEqual({ status: "no_access" });

      expect(mocks.makeToolRunner).not.toHaveBeenCalled();
      expect(mocks.runAssistant).not.toHaveBeenCalled();
    },
  );

  it("employeeTarget returns null → no_access; runAssistant was not called", async () => {
    mocks.employeeTarget.mockResolvedValue(null);

    await expect(askAction(QUESTION)).resolves.toEqual({ status: "no_access" });

    expect(mocks.makeToolRunner).not.toHaveBeenCalled();
    expect(mocks.runAssistant).not.toHaveBeenCalled();
  });

  // The guard redirects by throwing, so no guard call may sit inside a try (§9, sync).
  it.each([
    ["the second authorize (assistant.read_policy)", 2],
    ["the third authorize (assistant.read_holidays)", 3],
    ["the fourth authorize (leave.view)", 4],
  ])("a redirect from %s → askAction rejects with that same error; runAssistant was not called", async (_which, nth) => {
    const redirect = redirectError();
    const allow = mocks.authorize.getMockImplementation()!;
    let count = 0;
    mocks.authorize.mockImplementation(async (action: Action, target: Target) => {
      count += 1;
      if (count === nth) throw redirect;
      return allow(action, target);
    });

    const outcome = await askAction(QUESTION).then(
      (result) => ({ resolved: result }),
      (error: unknown) => ({ rejected: error }),
    );

    expect((outcome as { rejected?: unknown }).rejected).toBe(redirect);
    expect(mocks.authorize).toHaveBeenCalledTimes(nth);
    expect(mocks.makeToolRunner).not.toHaveBeenCalled();
    expect(mocks.runAssistant).not.toHaveBeenCalled();
  });

  it("a redirect from employeeTarget → askAction rejects with that same error; runAssistant was not called", async () => {
    const redirect = redirectError();
    mocks.employeeTarget.mockRejectedValue(redirect);

    const outcome = await askAction(QUESTION).then(
      (result) => ({ resolved: result }),
      (error: unknown) => ({ rejected: error }),
    );

    expect((outcome as { rejected?: unknown }).rejected).toBe(redirect);
    expect(mocks.makeToolRunner).not.toHaveBeenCalled();
    expect(mocks.runAssistant).not.toHaveBeenCalled();
  });
});

describe("steps 6 to 8: the tools and the loop", () => {
  it("makeToolRunner gets the three grants and today's date; runAssistant gets the client, the runner, the trimmed question, today and the clock", async () => {
    await askAction(`   ${QUESTION}   `);

    expect(mocks.makeToolRunner).toHaveBeenCalledTimes(1);
    const [grants, today] = mocks.makeToolRunner.mock.calls[0] as [ToolGrants, string];
    expect(grants).toEqual({ policy: GRANTS.policy, holidays: GRANTS.holidays, balances: GRANTS.balances });
    expect(grants.policy).toBe(GRANTS.policy);
    expect(grants.holidays).toBe(GRANTS.holidays);
    expect(grants.balances).toBe(GRANTS.balances);
    expect(today).toBe(TODAY);

    expect(mocks.runAssistant).toHaveBeenCalledTimes(1);
    const [input] = mocks.runAssistant.mock.calls[0] as [RunInput];
    expect(input.client).toBe(CLIENT);
    expect(input.runTool).toBe(RUN_TOOL);
    expect(input.question).toBe(QUESTION);
    expect(input.today).toBe(TODAY);
    expect(input.now()).toBe(NOW.getTime());
    expect(Object.keys(input).sort()).toEqual(["client", "now", "question", "runTool", "today"]);
  });

  it("today is read in the company's time zone", async () => {
    mocks.getConfig.mockReturnValue({
      DATABASE_URL: "postgres://unused",
      SESSION_SECRET: "x".repeat(32),
      COMPANY_TIME_ZONE: "Pacific/Honolulu",
    });

    await askAction(QUESTION);

    // 06:00 UTC on 4 December is still 3 December in Honolulu.
    expect(mocks.makeToolRunner.mock.calls[0][1]).toBe("2026-12-03");
  });

  it("runAssistant returns unavailable → unavailable", async () => {
    mocks.runAssistant.mockResolvedValue({ outcome: "unavailable", reason: "timeout" } satisfies RunResult);

    await expect(askAction(QUESTION)).resolves.toEqual({ status: "unavailable" });
  });

  it("makeToolRunner throws → unavailable, with one log line that holds only the word error", async () => {
    mocks.makeToolRunner.mockImplementation(() => {
      throw new Error("The balances grant is not for the asker's own record.");
    });

    await expect(askAction(QUESTION)).resolves.toEqual({ status: "unavailable" });

    expect(mocks.runAssistant).not.toHaveBeenCalled();
    expect(consoleError).toHaveBeenCalledTimes(1);
    expect(consoleError).toHaveBeenCalledWith("assistant unavailable:", "error");
  });
});

describe("step 9: the reply", () => {
  it('an answer with read ["balances"] → answer with "Source: Your leave balances"', async () => {
    mocks.runAssistant.mockResolvedValue(finalResult("answer", AI_TEXT, ["balances"]));

    await expect(askAction(QUESTION)).resolves.toEqual({
      status: "answer",
      text: AI_TEXT,
      sourceLine: "Source: Your leave balances",
    });
  });

  it('an answer with read ["policy", "balances"] → "Sources: Leave policy, Your leave balances"', async () => {
    mocks.runAssistant.mockResolvedValue(finalResult("answer", AI_TEXT, ["policy", "balances"]));

    await expect(askAction(QUESTION)).resolves.toEqual({
      status: "answer",
      text: AI_TEXT,
      sourceLine: "Sources: Leave policy, Your leave balances",
    });
  });

  it("an answer with nothing read → fixed with the not_in_sources text", async () => {
    mocks.runAssistant.mockResolvedValue(finalResult("answer", AI_TEXT, []));

    await expect(askAction(QUESTION)).resolves.toEqual({ status: "fixed", text: TEXTS.notInSources });
  });

  it("other_people for an Employee → fixed with the Employee wording", async () => {
    guardAllows(userWithRole("employee"));
    mocks.runAssistant.mockResolvedValue(finalResult("other_people", "", []));

    await expect(askAction(QUESTION)).resolves.toEqual({ status: "fixed", text: TEXTS.otherPeople });
  });

  it.each<Role>(["manager", "hr_admin"])("other_people for a %s → fixed with the longer wording", async (role) => {
    guardAllows(userWithRole(role));
    mocks.runAssistant.mockResolvedValue(finalResult("other_people", "", []));

    await expect(askAction(QUESTION)).resolves.toEqual({ status: "fixed", text: TEXTS.otherPeopleApprovers });
  });

  it.each(FIXED_KINDS)("a fixed kind (%s) never holds the AI's text", async (kind) => {
    mocks.runAssistant.mockResolvedValue(finalResult(kind, AI_TEXT, ["policy"]));

    const result = await askAction(QUESTION);

    expect(result.status).toBe("fixed");
    expect(JSON.stringify(result)).not.toContain(AI_TEXT);
  });
});
