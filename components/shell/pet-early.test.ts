import { describe, expect, it } from "vitest";
import { PET_EARLY_SCRIPT } from "@/components/shell/device-settings";
import { PET_AWAY_KEY } from "@/components/shell/pet-away";
import { PET_LOOK_KEY } from "@/components/shell/pet-look";

/** Runs the root layout's early script against a stored nap and look; returns <html>'s marks. */
function run(stored: Record<string, string>, isBlocked = false) {
  const root = { dataset: {} as Record<string, string> };
  const localStorage = {
    getItem: (key: string) => {
      if (isBlocked) throw new Error("blocked");
      return stored[key] ?? null;
    },
  };
  new Function("document", "localStorage", PET_EARLY_SCRIPT)({ documentElement: root }, localStorage);
  return root.dataset;
}

describe("the pet's early script (before the first paint)", () => {
  it("reads the same keys as pet-away.ts and pet-look.ts", () => {
    expect(PET_EARLY_SCRIPT).toContain(`"${PET_AWAY_KEY}"`);
    expect(PET_EARLY_SCRIPT).toContain(`"${PET_LOOK_KEY}"`);
  });
  it("marks a napping pet and the kept look", () => {
    expect(run({ [PET_AWAY_KEY]: "1", [PET_LOOK_KEY]: "orb" })).toEqual({ petAway: "1", petLook: "orb" });
  });
  it("marks nothing on a device with no choices", () => {
    expect(run({})).toEqual({});
  });
  it("reads the old name dog as the pup", () => {
    expect(run({ [PET_LOOK_KEY]: "dog" })).toEqual({ petLook: "pup" });
  });
  it("only a kept 1 is a nap", () => {
    expect(run({ [PET_AWAY_KEY]: "yes" })).toEqual({});
  });
  it("does nothing when storage is blocked", () => {
    expect(run({ [PET_AWAY_KEY]: "1" }, true)).toEqual({});
  });
});
