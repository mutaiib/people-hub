import { describe, expect, it } from "vitest";
import { clampOffset, HOME, nudgeOffset, readOffset, snapOffset, type PetBounds } from "./pet-place";

// A 1440 × 900 screen, a 100 px pet at home 16 px from the right and bottom.
const bounds: PetBounds = { homeLeft: 1324, homeTop: 784, minLeft: 16, minTop: 16 };

describe("clampOffset", () => {
  it("keeps the pet inside the screen", () => {
    expect(clampOffset({ dx: -5000, dy: -5000 }, bounds)).toEqual({ dx: -1308, dy: -768 });
    expect(clampOffset({ dx: 40, dy: 40 }, bounds)).toEqual(HOME);
  });
});

describe("snapOffset", () => {
  it("snaps to the nearer side edge and keeps the height", () => {
    expect(snapOffset({ dx: -300, dy: -400 }, bounds)).toEqual({ dx: 0, dy: -400 });
    expect(snapOffset({ dx: -900, dy: -400 }, bounds)).toEqual({ dx: -1308, dy: -400 });
  });

  it("snaps into a corner near the top or the bottom", () => {
    expect(snapOffset({ dx: -900, dy: -30 }, bounds)).toEqual({ dx: -1308, dy: 0 });
    expect(snapOffset({ dx: -100, dy: -740 }, bounds)).toEqual({ dx: 0, dy: -768 });
  });
});

describe("nudgeOffset", () => {
  it("moves 24 px per arrow key, inside the screen, and Home goes home", () => {
    expect(nudgeOffset(HOME, "ArrowLeft", bounds)).toEqual({ dx: -24, dy: 0 });
    expect(nudgeOffset(HOME, "ArrowRight", bounds)).toEqual(HOME);
    expect(nudgeOffset({ dx: -48, dy: -48 }, "ArrowDown", bounds)).toEqual({ dx: -48, dy: -24 });
    expect(nudgeOffset({ dx: -48, dy: -48 }, "Home", bounds)).toEqual(HOME);
    expect(nudgeOffset(HOME, "Enter", bounds)).toBeNull();
  });
});

describe("readOffset", () => {
  it("reads a saved offset and falls back to home", () => {
    expect(readOffset('{"dx":-10,"dy":-20}')).toEqual({ dx: -10, dy: -20 });
    expect(readOffset(null)).toEqual(HOME);
    expect(readOffset("nope")).toEqual(HOME);
    expect(readOffset('{"dx":"a"}')).toEqual(HOME);
  });
});
