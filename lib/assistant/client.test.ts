import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { API_URL, AssistantHttpError, getAssistantClient, type ChatRequest } from "@/lib/assistant/client";

// The cases of contracts/assistant.md §6. The global fetch is a spy in every test, so nothing
// here can reach the network. The key is always stubbed, so no real one can leak in.

const KEY_NAME = "OPENAI_API_KEY";
const TEST_KEY = "test-key";

const body: ChatRequest = {
  model: "gpt-4.1-mini",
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
      expect(res.bodyUsed).toBe(false);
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
