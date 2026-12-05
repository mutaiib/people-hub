import { describe, expect, it } from "vitest";
import {
  blinkDelay,
  initialPetState,
  isDoubleBlink,
  isSuccessMessage,
  lookToward,
  nextPetDeadline,
  PET_TIMING,
  petReducer,
  type PetEvent,
  type PetState,
} from "./pet-mood";

function run(events: PetEvent[], start = initialPetState(0)): PetState {
  return events.reduce(petReducer, start);
}

describe("petReducer", () => {
  it("starts idle and follows once the pointer moves", () => {
    expect(initialPetState(0).mood).toBe("idle");
    expect(run([{ type: "pointer", now: 10 }]).mood).toBe("follow");
  });

  it("wags while the pointer is over a button or link, and stops after", () => {
    const over = run([{ type: "pointer", now: 0 }, { type: "hover", now: 5, isOver: true }]);
    expect(over.mood).toBe("wag");
    expect(petReducer(over, { type: "hover", now: 9, isOver: false }).mood).toBe("follow");
  });

  it("naps after 30 seconds with nothing, not before", () => {
    const awake = run([{ type: "pointer", now: 0 }]);
    expect(petReducer(awake, { type: "tick", now: PET_TIMING.napAfterMs - 1 }).mood).toBe("follow");
    expect(petReducer(awake, { type: "tick", now: PET_TIMING.napAfterMs }).mood).toBe("nap");
  });

  it("wakes with a stretch on a pointer or a key", () => {
    const asleep = run([{ type: "pointer", now: 0 }, { type: "tick", now: 30_000 }]);
    const byPointer = petReducer(asleep, { type: "pointer", now: 31_000 });
    expect(byPointer.mood).toBe("follow");
    expect(byPointer.stretchUntil).toBe(31_000 + PET_TIMING.stretchMs);
    const byKey = petReducer(asleep, { type: "key", now: 31_000 });
    expect(byKey.mood).toBe("follow");
    expect(byKey.stretchUntil).toBeGreaterThan(31_000);
  });

  it("drops the perk and the stretch to 0 once they end", () => {
    const perked = run([{ type: "message", now: 0, isSuccess: false }]);
    expect(petReducer(perked, { type: "tick", now: PET_TIMING.perkMs }).perkUntil).toBe(0);
    expect(petReducer(perked, { type: "tick", now: 10 }).perkUntil).toBe(PET_TIMING.perkMs);
  });

  it("does not stretch when it was already awake", () => {
    expect(run([{ type: "pointer", now: 0 }, { type: "pointer", now: 5 }]).stretchUntil).toBe(0);
  });

  it("listens while an answer loads, never naps then, and wags when it arrives", () => {
    const busy = run([{ type: "busy", now: 0, isBusy: true }]);
    expect(busy.mood).toBe("listen");
    expect(petReducer(busy, { type: "pointer", now: 5 }).mood).toBe("listen");
    expect(petReducer(busy, { type: "tick", now: 60_000 }).mood).toBe("listen");
    const done = petReducer(busy, { type: "busy", now: 2_000, isBusy: false });
    expect(done.mood).toBe("wag");
    expect(petReducer(done, { type: "tick", now: 2_000 + PET_TIMING.wagMs }).mood).toBe("idle");
  });

  it("perks at any message and hops only at a success", () => {
    const plain = run([{ type: "message", now: 100, isSuccess: false }]);
    expect(plain.perkUntil).toBe(100 + PET_TIMING.perkMs);
    expect(plain.mood).toBe("idle");
    const success = run([{ type: "pointer", now: 0 }, { type: "message", now: 100, isSuccess: true }]);
    expect(success.mood).toBe("happy");
    expect(petReducer(success, { type: "tick", now: 100 + PET_TIMING.happyMs }).mood).toBe("follow");
  });

  it("keeps a timed mood when the pointer moves or leaves a link", () => {
    const happy = run([{ type: "message", now: 0, isSuccess: true }]);
    expect(petReducer(happy, { type: "pointer", now: 10 }).mood).toBe("happy");
    expect(petReducer(happy, { type: "hover", now: 10, isOver: false }).mood).toBe("happy");
  });

  it("wakes from a nap at a message", () => {
    const asleep = run([{ type: "tick", now: 30_000 }]);
    expect(asleep.mood).toBe("nap");
    const woke = petReducer(asleep, { type: "message", now: 31_000, isSuccess: false });
    expect(woke.mood).toBe("idle");
    expect(woke.perkUntil).toBeGreaterThan(31_000);
  });
});

describe("nextPetDeadline", () => {
  it("is the nap time when nothing else is going on", () => {
    expect(nextPetDeadline(initialPetState(0), 0)).toBe(PET_TIMING.napAfterMs);
  });

  it("is the earliest of the timed mood, the perk and the nap", () => {
    const state = run([{ type: "message", now: 100, isSuccess: true }]);
    expect(nextPetDeadline(state, 100)).toBe(100 + PET_TIMING.happyMs);
  });

  it("is nothing while napping", () => {
    expect(nextPetDeadline(run([{ type: "tick", now: 30_000 }]), 30_000)).toBeNull();
  });
});

describe("isSuccessMessage", () => {
  it("knows the saved, approved and done words", () => {
    expect(isSuccessMessage("Contact details saved")).toBe(true);
    expect(isSuccessMessage("Leave approved for Asha")).toBe(true);
    expect(isSuccessMessage("Task done")).toBe(true);
    expect(isSuccessMessage("Something went wrong")).toBe(false);
  });
});

// Story 12 check 37 moved blinks from 3–6 s to 2–5 s: the research on lifelike blinking puts a
// relaxed blink every 2 to 5 seconds, and the slower pace read as staring.
describe("blinkDelay", () => {
  it("is 2 to 5 seconds", () => {
    expect(blinkDelay(0)).toBe(2_000);
    expect(blinkDelay(0.999)).toBeLessThan(5_000);
    expect(blinkDelay(0.5)).toBe(3_500);
  });
  it("makes about one blink in five a double blink", () => {
    expect(isDoubleBlink(0)).toBe(true);
    expect(isDoubleBlink(0.19)).toBe(true);
    expect(isDoubleBlink(0.2)).toBe(false);
    expect(isDoubleBlink(0.99)).toBe(false);
  });
});

describe("lookToward", () => {
  it("turns up to 14 degrees and moves the eyes up to 3 px", () => {
    expect(lookToward(2_000, 0)).toEqual({ turn: 14, shiftX: 1.5, shiftY: 0, eyeX: 3, eyeY: 0 });
    expect(lookToward(-2_000, -2_000)).toEqual({ turn: -14, shiftX: -1.5, shiftY: -1, eyeX: -3, eyeY: -2 });
    expect(lookToward(0, 0)).toEqual({ turn: 0, shiftX: 0, shiftY: 0, eyeX: 0, eyeY: 0 });
  });
});
