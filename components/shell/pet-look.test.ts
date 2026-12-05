import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import { DEFAULT_LOOK, PET_LOOK_KEY, PET_LOOKS, petNameFor, readLook, saveLook, toLook } from "@/components/shell/pet-look";

function stubWindow(stored: string | null, search: string) {
  vi.stubGlobal("window", {
    location: { pathname: "/", search },
    localStorage: { getItem: () => stored, setItem: vi.fn() },
  });
}

afterEach(() => vi.unstubAllGlobals());

describe("Biscuit's look", () => {
  it("is Orange until someone picks a look (owner, 6 Dec 2026)", () => {
    expect(DEFAULT_LOOK).toBe("orange");
    stubWindow(null, "");
    expect(readLook()).toBe("orange");
  });
  it("ignores ?pet= in the page address", () => {
    stubWindow(null, "?pet=orb");
    expect(readLook()).toBe("orange");
    stubWindow("pup", "?pet=off");
    expect(readLook()).toBe("pup");
  });
  it("keeps a device's earlier pick, and reads the old name dog as the pup", () => {
    stubWindow("pup", "");
    expect(readLook()).toBe("pup");
    stubWindow("orb", "");
    expect(readLook()).toBe("orb");
    stubWindow("dog", "");
    expect(readLook()).toBe("pup");
    stubWindow("off", "");
    expect(readLook()).toBe("off");
    expect(PET_LOOK_KEY).toBe("ph-pet");
  });
  it("reads each look on offer, and falls back to Orange for anything else", () => {
    for (const look of ["pup", "corgi", "orb", "mochi", "orange", "off"]) {
      stubWindow(look, "");
      expect(readLook()).toBe(look);
    }
    for (const unknown of ["kitten", "cat", "ORANGE", "", "pup "]) {
      stubWindow(unknown, "");
      expect(readLook()).toBe("orange");
    }
    expect(toLook(null)).toBeNull();
  });
  it("offers every look once, the default first and Off last", () => {
    const values = PET_LOOKS.map((look) => look.value);
    expect(values[0]).toBe(DEFAULT_LOOK);
    expect(new Set(values).size).toBe(values.length);
    expect(values.at(-1)).toBe("off");
    expect(PET_LOOKS.find((look) => look.value === "orange")?.label).toBe("Orange");
  });
  it("is called Orange as the orange cat, else Biscuit", () => {
    expect(petNameFor("orange")).toBe("Orange");
    expect(petNameFor("pup")).toBe("Biscuit");
    expect(petNameFor("mochi")).toBe("Biscuit");
  });
  it("keeps a pick on this page when storage is blocked, and marks <html>", () => {
    const blocked = () => {
      throw new Error("blocked");
    };
    const root = { dataset: {} as Record<string, string> };
    vi.stubGlobal("window", { location: { pathname: "/", search: "" }, localStorage: { getItem: blocked, setItem: blocked }, dispatchEvent: vi.fn() });
    vi.stubGlobal("CustomEvent", Event);
    vi.stubGlobal("document", { documentElement: root });
    saveLook("mochi");
    expect(readLook()).toBe("mochi");
    expect(root.dataset.petLook).toBe("mochi");
    saveLook("orange");
    expect(readLook()).toBe("orange");
  });
  it("is Orange when storage is blocked", () => {
    vi.stubGlobal("window", { location: { pathname: "/", search: "" }, localStorage: { getItem: () => { throw new Error("blocked"); } } });
    expect(readLook()).toBe("orange");
  });
});

describe("robots", () => {
  it("disallows all crawling", () => {
    expect(robots().rules).toEqual({ userAgent: "*", disallow: "/" });
  });
});
