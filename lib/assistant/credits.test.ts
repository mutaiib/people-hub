import { describe, expect, it, vi } from "vitest";
import { AssistantHttpError, AssistantOutOfCreditsError, type AssistantClient, type ChatRequest } from "@/lib/assistant/client";
import { createCreditsMemory, OUT_OF_CREDITS_HOLD_MS, watchCredits } from "@/lib/assistant/credits";

// Out of credits (owner, 5 Dec 2026): the five-minute memory and the watched client.

const BODY = {} as ChatRequest;
const T0 = Date.UTC(2026, 11, 5, 10, 0, 0);

describe("createCreditsMemory", () => {
  it("holds for five minutes, then lets the AI be tried again", () => {
    expect(OUT_OF_CREDITS_HOLD_MS).toBe(300_000);
    const memory = createCreditsMemory({ holdMs: OUT_OF_CREDITS_HOLD_MS });

    expect(memory.isOut(T0)).toBe(false);
    memory.noteOut(T0);
    expect(memory.isOut(T0)).toBe(true);
    expect(memory.isOut(T0 + 299_999)).toBe(true);
    expect(memory.isOut(T0 + 300_000)).toBe(false);
  });

  it("a new out-of-credits reply starts the five minutes again; clear forgets it", () => {
    const memory = createCreditsMemory({ holdMs: 1000 });
    memory.noteOut(T0);
    memory.noteOut(T0 + 900);
    expect(memory.isOut(T0 + 1500)).toBe(true);
    memory.clear();
    expect(memory.isOut(T0 + 1500)).toBe(false);
  });
});

describe("watchCredits", () => {
  it("passes a reply through and has not run out", async () => {
    const reply = { choices: [] };
    const inner: AssistantClient = { create: vi.fn(async () => reply) };
    const watched = watchCredits(inner);

    await expect(watched.client.create(BODY, { timeout: 5 })).resolves.toBe(reply);
    expect(inner.create).toHaveBeenCalledWith(BODY, { timeout: 5 });
    expect(watched.ranOut()).toBe(false);
  });

  it("notes an out-of-credits error and throws the same error on", async () => {
    const error = new AssistantOutOfCreditsError();
    const watched = watchCredits({ create: async () => Promise.reject(error) });

    await expect(watched.client.create(BODY, { timeout: 5 })).rejects.toBe(error);
    expect(watched.ranOut()).toBe(true);
  });

  it.each([new AssistantHttpError(429), new TypeError("fetch failed"), new Error("other")])(
    "throws %s on without noting it",
    async (error) => {
      const watched = watchCredits({ create: async () => Promise.reject(error) });
      await expect(watched.client.create(BODY, { timeout: 5 })).rejects.toBe(error);
      expect(watched.ranOut()).toBe(false);
    },
  );
});
