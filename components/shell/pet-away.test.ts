import { afterEach, describe, expect, it, vi } from "vitest";
import { PET_AWAY_EVENT, PET_AWAY_KEY, readAway, saveAway } from "@/components/shell/pet-away";

function stubStorage(initial: string | null) {
  let stored = initial;
  const events: Event[] = [];
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => (key === PET_AWAY_KEY ? stored : null),
      setItem: (_key: string, value: string) => {
        stored = value;
      },
      removeItem: () => {
        stored = null;
      },
    },
    dispatchEvent: (event: Event) => events.push(event),
  });
  vi.stubGlobal("CustomEvent", class extends Event {
    detail: unknown;
    constructor(type: string, init?: { detail?: unknown }) {
      super(type);
      this.detail = init?.detail;
    }
  });
  return { stored: () => stored, events };
}

afterEach(() => vi.unstubAllGlobals());

describe("the pet napping off-screen", () => {
  it("is awake unless this device kept it away", () => {
    stubStorage(null);
    expect(readAway()).toBe(false);
    stubStorage("1");
    expect(readAway()).toBe(true);
    stubStorage("yes");
    expect(readAway()).toBe(false);
  });
  it("keeps the choice and tells the page", () => {
    const store = stubStorage(null);
    saveAway(true);
    expect(store.stored()).toBe("1");
    expect(readAway()).toBe(true);
    saveAway(false);
    expect(store.stored()).toBeNull();
    expect(readAway()).toBe(false);
    expect(store.events.map((event) => event.type)).toEqual([PET_AWAY_EVENT, PET_AWAY_EVENT]);
  });
  it("is awake when storage is blocked", () => {
    vi.stubGlobal("window", { localStorage: { getItem: () => { throw new Error("blocked"); } } });
    expect(readAway()).toBe(false);
  });
});
