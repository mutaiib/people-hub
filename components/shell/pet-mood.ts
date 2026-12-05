// The pet's moods (006 check 39), as a pure reducer so the timings can be tested without a page.
//
// idle   awake, looking ahead (no pointer seen yet)
// follow awake, head and eyes turned toward the pointer
// wag    the pointer is over a button or link, or an answer just arrived
// listen an answer is loading: the head tilts
// happy  a success message: a small hop and a wag
// nap    nothing happened for a while: eyes closed, a "z", slow breathing
//
// Two short flags sit beside the mood: `perkUntil` (ears up at any message) and `stretchUntil`
// (a little stretch on waking). A tick sets an ended flag back to 0.

export type PetMood = "idle" | "follow" | "wag" | "listen" | "happy" | "nap";

export type PetState = {
  mood: PetMood;
  /** When a timed mood (wag after an answer, happy) ends; null while it is held or untimed. */
  until: number | null;
  /** The last pointer, key or message. Napping counts from here. */
  lastActive: number;
  /** A pointer has moved since the page opened, so awake means follow. */
  hasPointer: boolean;
  /** The pointer is over a button or link right now. */
  isHovering: boolean;
  /** An answer is loading. */
  isBusy: boolean;
  perkUntil: number;
  stretchUntil: number;
};

export type PetEvent =
  | { type: "pointer"; now: number }
  | { type: "key"; now: number }
  | { type: "hover"; now: number; isOver: boolean }
  | { type: "busy"; now: number; isBusy: boolean }
  | { type: "message"; now: number; isSuccess: boolean }
  | { type: "tick"; now: number };

export const PET_TIMING = {
  /** Nap after this long with no pointer, key or message. */
  napAfterMs: 30_000,
  /** The wag after an answer arrives. */
  wagMs: 1_600,
  /** The hop at a success message. */
  happyMs: 900,
  /** Ears up at any message. */
  perkMs: 1_400,
  /** The stretch on waking. */
  stretchMs: 700,
  /** A blink comes every 2 to 5 seconds, at uneven times (Story 12 check 37: 2 to 5 s reads as alive). */
  blinkMinMs: 2_000,
  blinkMaxMs: 5_000,
  /** About one blink in five is a double blink, the second this long after the first. */
  doubleBlinkShare: 0.2,
  doubleBlinkGapMs: 280,
} as const;

export function initialPetState(now: number): PetState {
  return {
    mood: "idle",
    until: null,
    lastActive: now,
    hasPointer: false,
    isHovering: false,
    isBusy: false,
    perkUntil: 0,
    stretchUntil: 0,
  };
}

/** The mood with nothing timed going on. */
function restingMood(state: PetState): PetMood {
  if (state.isBusy) return "listen";
  if (state.isHovering) return "wag";
  return state.hasPointer ? "follow" : "idle";
}

/** Any pointer, key or message: wakes a napping dog with a stretch. */
function wake(state: PetState, now: number): PetState {
  const woke = state.mood === "nap";
  const next = { ...state, lastActive: now };
  if (!woke) return next;
  return { ...next, mood: restingMood(next), until: null, stretchUntil: now + PET_TIMING.stretchMs };
}

/** A timed mood (wag after an answer, happy) keeps going until it ends. */
function isTimed(state: PetState, now: number): boolean {
  return state.until !== null && now < state.until;
}

export function petReducer(state: PetState, event: PetEvent): PetState {
  const { now } = event;
  switch (event.type) {
    case "pointer": {
      const next = wake({ ...state, hasPointer: true }, now);
      if (isTimed(next, now) || next.mood === "listen" || next.mood === "wag") return next;
      return { ...next, mood: restingMood(next) };
    }
    case "key":
      return wake(state, now);
    case "hover": {
      const next = wake({ ...state, isHovering: event.isOver }, now);
      if (isTimed(next, now)) return next;
      return { ...next, mood: restingMood(next), until: null };
    }
    case "busy": {
      const next = wake({ ...state, isBusy: event.isBusy }, now);
      if (event.isBusy) return { ...next, mood: "listen", until: null };
      // The answer arrived: wag for a moment.
      return { ...next, mood: "wag", until: now + PET_TIMING.wagMs };
    }
    case "message": {
      const next = wake(state, now);
      const perked = { ...next, perkUntil: now + PET_TIMING.perkMs };
      if (!event.isSuccess || next.isBusy) return perked;
      return { ...perked, mood: "happy", until: now + PET_TIMING.happyMs };
    }
    case "tick": {
      // Ended flags drop to 0, so the component reads them without a clock.
      const flags =
        (state.perkUntil !== 0 && now >= state.perkUntil) || (state.stretchUntil !== 0 && now >= state.stretchUntil)
          ? {
              ...state,
              perkUntil: now >= state.perkUntil ? 0 : state.perkUntil,
              stretchUntil: now >= state.stretchUntil ? 0 : state.stretchUntil,
            }
          : state;
      if (flags.until !== null && now >= flags.until) {
        const ended = { ...flags, until: null };
        return { ...ended, mood: restingMood(ended) };
      }
      if (isTimed(flags, now) || flags.isBusy || flags.mood === "nap") return flags;
      if (now - flags.lastActive >= PET_TIMING.napAfterMs) return { ...flags, mood: "nap", until: null, isHovering: false };
      return flags;
    }
  }
}

/** The next moment the state changes by itself, so the component sets one timer, not an interval. */
export function nextPetDeadline(state: PetState, now: number): number | null {
  const times: number[] = [];
  if (state.until !== null) times.push(state.until);
  if (state.perkUntil > now) times.push(state.perkUntil);
  if (state.stretchUntil > now) times.push(state.stretchUntil);
  if (state.mood !== "nap" && !state.isBusy) times.push(state.lastActive + PET_TIMING.napAfterMs);
  const future = times.filter((time) => time > now);
  return future.length > 0 ? Math.min(...future) : null;
}

/** A message counts as a success when it says something was saved, approved or done. */
const SUCCESS_WORDS = /\b(saved|approved|done|added|sent|submitted|updated|cancelled|canceled|applied)\b/i;

export function isSuccessMessage(text: string): boolean {
  return SUCCESS_WORDS.test(text);
}

/** Whether this blink is a double blink; `random` is in [0, 1). */
export function isDoubleBlink(random: number): boolean {
  return random < PET_TIMING.doubleBlinkShare;
}

/** The wait before the next blink, 2 to 5 seconds; `random` is in [0, 1). */
export function blinkDelay(random: number): number {
  return PET_TIMING.blinkMinMs + Math.floor(random * (PET_TIMING.blinkMaxMs - PET_TIMING.blinkMinMs));
}

/** Where the head and eyes turn for a pointer at (dx, dy) from the dog, in px. Each part is clamped. */
export function lookToward(dx: number, dy: number): { turn: number; shiftX: number; shiftY: number; eyeX: number; eyeY: number } {
  const clamp = (value: number) => Math.max(-1, Math.min(1, value));
  // Full turn once the pointer is about 400 px away sideways, 300 px up or down.
  const x = clamp(dx / 400);
  const y = clamp(dy / 300);
  return { turn: round(x * 14), shiftX: round(x * 1.5), shiftY: round(y * 1), eyeX: round(x * 3), eyeY: round(y * 2) };
}

function round(value: number): number {
  return Math.round(value * 100) / 100 || 0;
}
