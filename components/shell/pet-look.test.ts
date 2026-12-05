import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import { PET_LOOK_KEY, PET_LOOKS, petNameFor, readLook, toLook } from "@/components/shell/pet-look";

function stubWindow(stored: string | null, search: string) {
  vi.stubGlobal("window", {
    location: { pathname: "/", search },
    localStorage: { getItem: () => stored, setItem: vi.fn() },
  });
}

afterEach(() => vi.unstubAllGlobals());

describe("Biscuit's look", () => {
  it("ignores ?pet= in the page address", () => {
    stubWindow(null, "?pet=orb");
    expect(readLook()).toBe("pup");
    stubWindow("pup", "?pet=off");
    expect(readLook()).toBe("pup");
  });
  it("reads the kept choice, and the old name dog", () => {
    stubWindow("orb", "");
    expect(readLook()).toBe("orb");
    stubWindow("dog", "");
    expect(readLook()).toBe("pup");
    stubWindow("off", "");
    expect(readLook()).toBe("off");
    expect(PET_LOOK_KEY).toBe("ph-pet");
  });
  it("reads each look on offer, and falls back to a pup for anything else", () => {
    for (const look of ["pup", "corgi", "orb", "mochi", "orange", "off"]) {
      stubWindow(look, "");
      expect(readLook()).toBe(look);
    }
    for (const unknown of ["kitten", "cat", "ORANGE", "", "pup "]) {
      stubWindow(unknown, "");
      expect(readLook()).toBe("pup");
    }
    expect(toLook(null)).toBeNull();
  });
  it("offers every look once, with Off last", () => {
    const values = PET_LOOKS.map((look) => look.value);
    expect(new Set(values).size).toBe(values.length);
    expect(values.at(-1)).toBe("off");
    expect(PET_LOOKS.find((look) => look.value === "orange")?.label).toBe("Orange");
  });
  it("is called Orange as the orange cat, else Biscuit", () => {
    expect(petNameFor("orange")).toBe("Orange");
    expect(petNameFor("pup")).toBe("Biscuit");
    expect(petNameFor("mochi")).toBe("Biscuit");
  });
  it("is a pup when storage is blocked", () => {
    vi.stubGlobal("window", { location: { pathname: "/", search: "" }, localStorage: { getItem: () => { throw new Error("blocked"); } } });
    expect(readLook()).toBe("pup");
  });
});

describe("robots", () => {
  it("disallows all crawling", () => {
    expect(robots().rules).toEqual({ userAgent: "*", disallow: "/" });
  });
});
