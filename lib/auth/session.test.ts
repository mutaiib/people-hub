import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearSession, readSessionEmployeeId, setSession } from "@/lib/auth/session";
import { signSession, verifySession } from "@/lib/domain/session-token";

// The demo session cookie (research.md section 1; tasks T023 and T023a). cookies() is a fake store
// that records every get, set and delete. The settings are a fixed secret, so nothing is read from
// the environment except NODE_ENV, which each test sets itself. The signing code is the real one.

// vi.mock runs before this file's other lines, so the secret it uses is made with vi.hoisted.
const { SECRET } = vi.hoisted(() => ({ SECRET: "test-session-secret-0123456789abcdef" }));
const PRIYA_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";
const SARA_ID = "c3e5a7b9-2d4f-4b6c-8d8e-3f5a7b9c1d33";

type CookieOptions = Record<string, unknown>;

const store = vi.hoisted(() => {
  const values = new Map<string, string>();
  return {
    values,
    get: vi.fn((name: string) => {
      const value = values.get(name);
      return value === undefined ? undefined : { name, value };
    }),
    set: vi.fn((name: string, value: string, options?: Record<string, unknown>) => {
      void options;
      values.set(name, value);
    }),
    delete: vi.fn((name: string) => {
      values.delete(name);
    }),
  };
});

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: store.get, set: store.set, delete: store.delete }),
}));

vi.mock("@/lib/config", () => ({
  getConfig: () => ({
    DATABASE_URL: "postgres://unused",
    SESSION_SECRET: SECRET,
    COMPANY_TIME_ZONE: "Asia/Kolkata",
  }),
}));

beforeEach(() => {
  store.values.clear();
  store.get.mockClear();
  store.set.mockClear();
  store.delete.mockClear();
  // Not production unless a test says so.
  vi.stubEnv("NODE_ENV", "development");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

/** The one set() call: its name, value and options. */
function onlySetCall(): { name: string; value: string; options: CookieOptions } {
  expect(store.set).toHaveBeenCalledTimes(1);
  const [name, value, options] = store.set.mock.calls[0];
  return { name, value, options: options as CookieOptions };
}

describe("setSession", () => {
  it("sets exactly one cookie, ph_session, holding a signed token for the id", async () => {
    await setSession(PRIYA_ID);

    const { name, value } = onlySetCall();
    expect(name).toBe("ph_session");
    expect(verifySession(value, SECRET)).toBe(PRIYA_ID);
    expect(store.delete).not.toHaveBeenCalled();
  });

  it("uses exactly httpOnly, sameSite lax, path / and not secure, with no maxAge or expires", async () => {
    await setSession(PRIYA_ID);

    const { options } = onlySetCall();
    expect(options).toStrictEqual({
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      path: "/",
    });
    expect(options).not.toHaveProperty("maxAge");
    expect(options).not.toHaveProperty("expires");
  });

  it("marks the cookie secure in production", async () => {
    vi.stubEnv("NODE_ENV", "production");

    await setSession(PRIYA_ID);

    const { options } = onlySetCall();
    expect(options).toStrictEqual({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
    });
  });
});

describe("readSessionEmployeeId", () => {
  it("returns the id for a good token", async () => {
    store.values.set("ph_session", signSession(PRIYA_ID, SECRET));

    await expect(readSessionEmployeeId()).resolves.toBe(PRIYA_ID);
    expect(store.get).toHaveBeenCalledWith("ph_session");
  });

  it("returns the id for the token setSession wrote", async () => {
    await setSession(SARA_ID);

    await expect(readSessionEmployeeId()).resolves.toBe(SARA_ID);
  });

  it("returns null when the id in the token was changed", async () => {
    const signature = signSession(PRIYA_ID, SECRET).split(".")[2];
    store.values.set("ph_session", `v1.${SARA_ID}.${signature}`);

    await expect(readSessionEmployeeId()).resolves.toBeNull();
  });

  it("returns null when the signature in the token was changed", async () => {
    const token = signSession(PRIYA_ID, SECRET);
    const last = token.at(-1);
    store.values.set("ph_session", `${token.slice(0, -1)}${last === "A" ? "B" : "A"}`);

    await expect(readSessionEmployeeId()).resolves.toBeNull();
  });

  it("returns null when there is no cookie", async () => {
    await expect(readSessionEmployeeId()).resolves.toBeNull();
    expect(store.get).toHaveBeenCalledWith("ph_session");
  });
});

describe("clearSession", () => {
  it("deletes ph_session and sets nothing", async () => {
    store.values.set("ph_session", signSession(PRIYA_ID, SECRET));

    await clearSession();

    expect(store.delete).toHaveBeenCalledTimes(1);
    expect(store.delete).toHaveBeenCalledWith("ph_session");
    expect(store.set).not.toHaveBeenCalled();
    await expect(readSessionEmployeeId()).resolves.toBeNull();
  });
});
