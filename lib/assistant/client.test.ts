import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  API_URL,
  AssistantHttpError,
  AssistantOutOfCreditsError,
  getAssistantClient,
  isOutOfCreditsBody,
  retryAfterMs,
  type ChatRequest,
} from "@/lib/assistant/client";

// The cases of contracts/assistant.md §6. The global fetch is a spy in every test, so nothing
// here can reach the network. The key is always stubbed, so no real one can leak in.

const KEY_NAME = "OPENAI_API_KEY";
const TEST_KEY = "test-key";

const body: ChatRequest = {
  model: "gpt-4.1",
  max_completion_tokens: 4096,
  temperature: 0,
  store: false,
  messages: [
    { role: "system", content: "You answer questions about leave." },
    { role: "user", content: "How many days of annual leave do I have left?" },
  ],
  tools: [],
  response_format: {
    type: "json_schema",
    json_schema: { name: "assistant_reply", strict: true, schema: { type: "object" } },
  },
};

const reply = { choices: [{ finish_reason: "stop", message: { content: '{"kind":"answer","text":"Ten."}' } }] };

let fetchSpy: ReturnType<typeof vi.fn<typeof fetch>>;

beforeEach(() => {
  fetchSpy = vi.fn<typeof fetch>(async () => {
    throw new Error("This test did not set a reply for fetch.");
  });
  vi.stubGlobal("fetch", fetchSpy);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

/** The client with the test key set. Fails the test if there is none. */
function clientWithKey() {
  vi.stubEnv(KEY_NAME, TEST_KEY);
  const client = getAssistantClient();
  expect(client).not.toBeNull();
  return client!;
}

describe("getAssistantClient without a key", () => {
  it("is null when the key is unset, and fetch is not called", () => {
    vi.stubEnv(KEY_NAME, undefined);

    expect(getAssistantClient()).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("is null when the key is empty, and fetch is not called", () => {
    vi.stubEnv(KEY_NAME, "");

    expect(getAssistantClient()).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("getAssistantClient with a key", () => {
  it("makes one POST to the address, with the two headers, the JSON body, a signal and no cache", async () => {
    fetchSpy.mockResolvedValue(Response.json(reply));
    const timeoutSpy = vi.spyOn(AbortSignal, "timeout");
    const client = clientWithKey();

    await client.create(body, { timeout: 5000 });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(API_URL);
    expect(init?.method).toBe("POST");
    expect(init?.headers).toEqual({ "Content-Type": "application/json", Authorization: `Bearer ${TEST_KEY}` });
    expect(init?.body).toBe(JSON.stringify(body));
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(timeoutSpy).toHaveBeenCalledWith(5000);
    expect(init?.cache).toBe("no-store");
  });

  it("resolves with the JSON reply when fetch answers ok", async () => {
    fetchSpy.mockResolvedValue(Response.json(reply));
    const client = clientWithKey();

    await expect(client.create(body, { timeout: 5000 })).resolves.toEqual(reply);
  });

  it.each([401, 429, 500])(
    "rejects with an AssistantHttpError holding %i, after exactly one fetch",
    async (status) => {
      const errorBody = `{"error":{"message":"Incorrect API key provided: ${TEST_KEY}"}}`;
      const res = new Response(errorBody, { status });
      fetchSpy.mockResolvedValue(res);
      const client = clientWithKey();

      const error = await client.create(body, { timeout: 5000 }).then(
        () => {
          throw new Error("create resolved; it should have rejected");
        },
        (e: unknown) => e,
      );

      expect(error).toBeInstanceOf(AssistantHttpError);
      expect((error as AssistantHttpError).status).toBe(status);
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect((error as Error).message).not.toContain(TEST_KEY);
      expect((error as Error).message).not.toContain(errorBody);
      expect((error as Error).message).not.toContain("Incorrect API key");
      // Only a 429 (or a 402) is read, to look for the out-of-credits code (owner, 5 Dec 2026).
      expect(res.bodyUsed).toBe(status === 429);
    },
  );

  it("rejects with the same error when fetch rejects", async () => {
    const lost = new TypeError("fetch failed");
    fetchSpy.mockRejectedValue(lost);
    const client = clientWithKey();

    await expect(client.create(body, { timeout: 5000 })).rejects.toBe(lost);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});

describe("retryAfterMs (D4)", () => {
  // A whole second, so that an HTTP date (which holds whole seconds) lands exactly on it.
  const NOW_MS = Date.UTC(2026, 11, 4, 10, 0, 0);

  it("is null for no header", () => {
    expect(retryAfterMs(null, NOW_MS)).toBeNull();
  });

  it.each<[string, number]>([
    ["2", 2000],
    ["0.5", 500],
    ["0", 0],
  ])("reads %j as a number of seconds: %i ms", (header, ms) => {
    expect(retryAfterMs(header, NOW_MS)).toBe(ms);
  });

  it.each(["-1", "abc", ""])("is null for %j", (header) => {
    expect(retryAfterMs(header, NOW_MS)).toBeNull();
  });

  it("reads an HTTP date 3 seconds after now as 3000 ms", () => {
    const header = new Date(NOW_MS + 3000).toUTCString();
    expect(retryAfterMs(header, NOW_MS)).toBe(3000);
  });

  it("reads an HTTP date in the past as 0", () => {
    const header = new Date(NOW_MS - 60_000).toUTCString();
    expect(retryAfterMs(header, NOW_MS)).toBe(0);
  });
});

describe("the wait the service asks for (D4)", () => {
  /** Calls create once and gives back what it rejected with. */
  async function rejection(res: Response): Promise<AssistantHttpError> {
    fetchSpy.mockResolvedValue(res);
    const client = clientWithKey();
    const error = await client.create(body, { timeout: 5000 }).then(
      () => {
        throw new Error("create resolved; it should have rejected");
      },
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(AssistantHttpError);
    return error as AssistantHttpError;
  }

  it("a 429 with Retry-After: 2 → retryAfterMs 2000; the body is read only for its code, and fetch ran once", async () => {
    const res = new Response('{"error":{"message":"Rate limit reached"}}', {
      status: 429,
      headers: { "Retry-After": "2" },
    });

    const error = await rejection(res);

    expect(error.status).toBe(429);
    expect(error.retryAfterMs).toBe(2000);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(error.message).not.toContain(TEST_KEY);
    expect(error.message).not.toContain("Rate limit reached");
  });

  it("a 503 with no Retry-After → retryAfterMs null; the body is not read and fetch ran once", async () => {
    const res = new Response("Service Unavailable", { status: 503 });

    const error = await rejection(res);

    expect(error.status).toBe(503);
    expect(error.retryAfterMs).toBeNull();
    expect(res.bodyUsed).toBe(false);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});

describe("out of credits (owner, 5 Dec 2026)", () => {
  /** Calls create once and gives back what it rejected with. */
  async function rejection(res: Response): Promise<unknown> {
    fetchSpy.mockResolvedValue(res);
    const client = clientWithKey();
    return client.create(body, { timeout: 5000 }).then(
      () => {
        throw new Error("create resolved; it should have rejected");
      },
      (e: unknown) => e,
    );
  }

  const billing = JSON.stringify({
    error: {
      message: "Your account is not active, please check your billing details on our website.",
      type: "billing_not_active",
      param: null,
      code: "billing_not_active",
    },
  });
  const quota = JSON.stringify({
    error: { message: "You exceeded your current quota.", type: "insufficient_quota", param: null, code: "insufficient_quota" },
  });
  const typeOnly = JSON.stringify({ error: { message: "No credits.", type: "insufficient_quota", code: null } });

  it.each<[string, number, string]>([
    ["billing_not_active, 429", 429, billing],
    ["insufficient_quota, 429", 429, quota],
    ["insufficient_quota as the type only, 429", 429, typeOnly],
    ["insufficient_quota, 402", 402, quota],
  ])("%s → AssistantOutOfCreditsError, after exactly one fetch, holding nothing from the body", async (_name, status, text) => {
    const error = await rejection(new Response(text, { status }));

    expect(error).toBeInstanceOf(AssistantOutOfCreditsError);
    expect(error).not.toBeInstanceOf(AssistantHttpError);
    expect((error as Error).name).toBe("AssistantOutOfCreditsError");
    expect((error as Error).message).not.toContain(TEST_KEY);
    expect((error as Error).message).not.toContain("billing details");
    expect((error as Error).message).not.toContain("quota");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("a 429 for too many requests stays an AssistantHttpError, so the loop may try again", async () => {
    const res = new Response(JSON.stringify({ error: { message: "Rate limit reached", type: "requests", code: "rate_limit_exceeded" } }), {
      status: 429,
    });
    const error = await rejection(res);
    expect(error).toBeInstanceOf(AssistantHttpError);
    expect((error as AssistantHttpError).status).toBe(429);
  });

  it.each(["", "Too Many Requests", "<html>busy</html>", "null", "[]", '{"error":"insufficient_quota"}'])(
    "a 429 whose body is %j stays an AssistantHttpError(429)",
    async (text) => {
      const error = await rejection(new Response(text, { status: 429 }));
      expect(error).toBeInstanceOf(AssistantHttpError);
      expect((error as AssistantHttpError).status).toBe(429);
    },
  );

  it("the out-of-credits code on a 500 or a 401 is not read: an AssistantHttpError, body unread", async () => {
    for (const status of [500, 401]) {
      const res = new Response(quota, { status });
      const error = await rejection(res);
      expect(error).toBeInstanceOf(AssistantHttpError);
      expect(res.bodyUsed).toBe(false);
    }
  });

  it("a 429 whose body can't be read stays an AssistantHttpError(429)", async () => {
    const broken = new ReadableStream({
      start(controller) {
        controller.error(new Error("stream broke"));
      },
    });
    const error = await rejection(new Response(broken, { status: 429 }));
    expect(error).toBeInstanceOf(AssistantHttpError);
  });

  it("isOutOfCreditsBody reads only error.code and error.type", () => {
    expect(isOutOfCreditsBody(billing)).toBe(true);
    expect(isOutOfCreditsBody(quota)).toBe(true);
    expect(isOutOfCreditsBody(typeOnly)).toBe(true);
    expect(isOutOfCreditsBody('{"error":{"message":"insufficient_quota"}}')).toBe(false);
    expect(isOutOfCreditsBody('{"code":"insufficient_quota"}')).toBe(false);
    expect(isOutOfCreditsBody("not json")).toBe(false);
    expect(isOutOfCreditsBody("")).toBe(false);
  });
});
