"use client";

import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Minus, X } from "lucide-react";
import { askAction, questionsLeftAction } from "@/app/(app)/assistant/actions";
import { AskPanel } from "@/components/assistant/ask-panel";
import { ASSISTANT_TEXT, petAskLabel, petChatHello, petGreeting, petHello, petWakeLabel } from "@/components/assistant/text";
import type { ChatResult } from "@/lib/domain/chat-result";
import { PetArt } from "@/components/shell/pet-art";
import { PET_AWAY_EVENT, readAway, saveAway, subscribeAway } from "@/components/shell/pet-away";
import { isMotionOff, PET_POS_KEY, PET_HOME_EVENT, PET_POS_EVENT, subscribeMotion } from "@/components/shell/device-settings";
import { DEFAULT_LOOK, PET_LOOK_EVENT, PET_OPEN_EVENT, type PetLook, petNameFor, readLook, subscribeLook } from "@/components/shell/pet-look";
import { clampOffset, HOME, nudgeOffset, type PetBounds, type PetOffset, readOffset, snapOffset } from "@/components/shell/pet-place";
import { DRAG_PER_FRAME, FOLLOW_PER_FRAME, followShare, isSettled, type PetPose, REST_POSE, springStep } from "@/components/shell/pet-motion";
import { blinkDelay, initialPetState, isDoubleBlink, isSuccessMessage, lookToward, nextPetDeadline, PET_TIMING, petReducer } from "@/components/shell/pet-mood";

// Biscuit, the pet (006 check 39), at the bottom right of every page. Each person picks a look on My
// profile (pet-look.ts): Orange the cat (the default), the pup, the corgi, the orb or the mochi
// (Story 12 check 37; as Orange, the pet's name on screen is Orange). Every look but the orb is
// variant "dog" in the markup (one box, one set of parts) and says which drawing it is in data-look.
// Each follows the pointer, blinks, naps, perks at a message and hops at a success. A double click
// or double tap sends it to nap off-screen, leaving a small "zzz" button that wakes it (check 38). A click opens the assistant in a chat bubble that springs out of the pet. The bubble is a modal <dialog>
// (focus stays inside, Esc closes, focus goes back to the orb) and stays mounted while closed, so
// the chat lasts while the person stays on the page. Its action asks the guard itself, as the
// /assistant page's does.

const GREETED_KEY = "ph-pet-greeted";
const GREETING_MS = 4_000;
/** After a wake, the hover set waits this long, so the stretch is not lost under it. */
const WAKE_CALM_MS = 1_400;
/** The bubble's closing spring; with reduced motion it closes at once. */
const CLOSE_MS = 180;
/** The pointer counts as near inside this many px of the orb's middle. */
const NEAR_PX = 200;
/** A pointer faster than this (px per ms) twitches the ears. */
const FAST = 2.2;
const POSITION_KEY = PET_POS_KEY;
/** A press that moves this far is a drag, not a click. */
const DRAG_PX = 6;
/** A single click waits this long for a second one (a double click sends the pet home). */
const DOUBLE_MS = 220;
/** An idle yawn or sneeze comes every 10 to 18 seconds. */
const IDLE_MIN_MS = 10_000;
const IDLE_MAX_MS = 18_000;
/** From this hour the blinks are slower and sleepier; before this one, a morning stretch. */
const EVENING_HOUR = 19;
const MORNING_HOUR = 11;
/** Words in a message that mean something went wrong: a worried look. */
const PROBLEM_WORDS = /\b(can't|cannot|couldn't|failed|error|not available|try again|problem)\b/i;

type Drag = {
  id: number;
  x0: number;
  y0: number;
  from: PetOffset;
  bounds: PetBounds;
  isMoving: boolean;
  /** A touch held still for HOLD_MS lifts the pet; only then does a finger drag it (a quick swipe scrolls the page). */
  isLifted: boolean;
  isTouch: boolean;
  lastX: number;
  lastY: number;
  lastT: number;
};

/** The screen the pet may use: below the phone's top bar and inside the edges. */
/** How the pet goes to a new place: a spring, a close follow while dragged, or at once. */
type PlaceMode = "spring" | "drag" | "jump";
/** The window event that makes Biscuit tired (detail `{ isTired: false }` wakes it). */
export const PET_TIRED_EVENT = "ph-pet-tired";
/** How long Biscuit looks sad after the out-of-credits reply, unless a new question comes first. */
const SAD_MS = 60_000;
/** The chat bubble on a computer: 26 rem wide (CSS) and up to 38 rem tall, kept inside the screen. */
const BUBBLE_MAX_PX = 608;
const FRAME_MS = 1000 / 60;

function boundsFor(spot: HTMLElement, offset: PetOffset): PetBounds {
  const box = spot.getBoundingClientRect();
  const isPhone = window.innerWidth < 768;
  // 20 px from the left edge: the pet's hops and wags reach past its box (T204), so it is never cut off.
  return { homeLeft: box.left - offset.dx, homeTop: box.top - offset.dy, minLeft: 20, minTop: isPhone ? 64 : 20 };
}

/** Inside this many px the pet leans toward the pointer, up to PULL_MAX px. */
const PULL_PX = 120;
const PULL_MAX = 6;
/** A hover this long, and the pup waves. A touch held this long plays the hover set. */
const LONG_HOVER_MS = 1_500;
const HOLD_MS = 300;
/** On a phone the pet slides half off its edge while the page scrolls, and comes back this long after it stops. */
const TUCK_MS = 700;
/** A "Woof!" on hover or focus shows this long, and not again within the gap. */
const WOOF_MS = 1_200;
const WOOF_GAP_MS = 3_000;
/** Minimise folds the bubble into Biscuit a little slower than Close. */
const MINIMISE_MS = 280;
/** How often a steady pointer or key counts as activity again (the head follows every frame). */
const ACTIVITY_EVERY_MS = 1_000;

function subscribeHidden(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

/** A flag set straight on the orb for a moment, so the page does not render again. */
function flash(element: HTMLElement | null, key: string, ms: number) {
  if (!element) return;
  element.dataset[key] = "true";
  window.setTimeout(() => {
    delete element.dataset[key];
  }, ms);
}

export function Pet({ firstName }: { firstName: string }) {
  const [state, dispatch] = useReducer(petReducer, 0, initialPetState);
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isGreeting, setIsGreeting] = useState(false);
  const [hearts, setHearts] = useState<number[]>([]);
  // An answer came while the bubble was put away: a small navy dot on Biscuit.
  const [hasNews, setHasNews] = useState(false);
  const [closeMode, setCloseMode] = useState<"close" | "minimise">("close");
  const isOpenRef = useRef(false);
  const avatar = useRef<HTMLSpanElement>(null);
  const sheetDrag = useRef<{ id: number; y0: number } | null>(null);
  // On the server and under reduced motion the pet is still.
  const isStill = useSyncExternalStore(subscribeMotion, isMotionOff, () => true);
  const isHidden = useSyncExternalStore(subscribeHidden, () => document.hidden, () => false);
  const look = useSyncExternalStore(subscribeLook, readLook, (): PetLook => DEFAULT_LOOK);
  const variant = look === "orb" ? "orb" : "dog";
  const shown = look === "off" ? "orange" : look;
  const name = petNameFor(look);
  const isAway = useSyncExternalStore(subscribeAway, readAway, () => false);
  const zzz = useRef<HTMLButtonElement>(null);
  const focusAfterMove = useRef(false);
  const wokeAt = useRef(0);
  const orb = useRef<HTMLButtonElement>(null);
  const bubble = useRef<HTMLDialogElement>(null);
  const lastWoof = useRef(0);
  const woofCount = useRef(0);
  const [saysWoof, setSaysWoof] = useState(false);
  const hoverTimer = useRef(0);
  const holdTimer = useRef(0);
  const lastPointer = useRef("mouse");
  const spot = useRef<HTMLElement>(null);
  const offset = useRef<PetOffset>(HOME);
  const drag = useRef<Drag | null>(null);
  const skipClick = useRef(false);
  const pendingOpen = useRef(0);
  // The one motion loop (components/shell/pet-motion.ts): where each part is now, where it is going.
  const pose = useRef<PetPose>({ ...REST_POSE });
  const goal = useRef<PetPose>({ ...REST_POSE });
  const motion = useRef({ frame: 0, last: 0, speedScale: 0, speedX: 0, speedY: 0, tilt: 0, tiltLag: 0, stretch: 1, travel: 0, isPressed: false, placeMode: "spring" as PlaceMode });
  const stillRef = useRef(true);
  const tickRef = useRef<(time: number) => void>(() => {});
  useLayoutEffect(() => {
    stillRef.current = isStill;
  }, [isStill]);

  /** Writes the pose to the page: CSS variables on the pet, the place on its spot. No rounding. */
  const paint = useCallback(() => {
    const dog = orb.current;
    const element = spot.current;
    const now = pose.current;
    const m = motion.current;
    if (dog) {
      dog.style.setProperty("--pet-turn", `${now.turn.toFixed(3)}deg`);
      dog.style.setProperty("--pet-shift-x", `${now.shiftX.toFixed(3)}px`);
      dog.style.setProperty("--pet-shift-y", `${now.shiftY.toFixed(3)}px`);
      dog.style.setProperty("--pet-eye-x", `${now.eyeX.toFixed(3)}px`);
      dog.style.setProperty("--pet-eye-y", `${now.eyeY.toFixed(3)}px`);
      dog.style.setProperty("--pet-pull-x", `${now.pullX.toFixed(3)}px`);
      dog.style.setProperty("--pet-pull-y", `${now.pullY.toFixed(3)}px`);
      dog.style.setProperty("--pet-scale", now.scale.toFixed(4));
    }
    if (element) {
      element.style.transform = `translate3d(${now.dx.toFixed(3)}px, ${now.dy.toFixed(3)}px, 0)`;
      element.style.setProperty("--pet-tilt", `${m.tilt.toFixed(3)}deg`);
      element.style.setProperty("--pet-tilt-lag", `${m.tiltLag.toFixed(3)}deg`);
      element.style.setProperty("--pet-stretch", m.stretch.toFixed(4));
      element.style.setProperty("--pet-travel", `${m.travel.toFixed(4)}rad`);
      element.style.setProperty("--pet-trail-x", `${(-m.speedX * 0.012).toFixed(3)}px`);
      element.style.setProperty("--pet-trail-y", `${(-m.speedY * 0.012).toFixed(3)}px`);
    }
  }, []);

  /** One frame: every value glides (or springs) toward its goal; the loop stops once all are still. */
  const tick = useCallback(
    (time: number) => {
      const m = motion.current;
      const ms = m.last ? Math.min(64, time - m.last) : FRAME_MS;
      m.last = time;
      const now = pose.current;
      const want = goal.current;
      const dog = orb.current;
      want.scale = drag.current?.isMoving || drag.current?.isLifted ? 1.08 : m.isPressed ? 0.92 : dog?.dataset.hover ? 1.05 : 1;
      const share = followShare(ms, FOLLOW_PER_FRAME);
      for (const key of ["turn", "shiftX", "shiftY", "eyeX", "eyeY", "pullX", "pullY"] as const) {
        now[key] += (want[key] - now[key]) * share;
      }
      const squish = springStep(now.scale, m.speedScale, want.scale, ms, 400, 25);
      now.scale = squish.value;
      m.speedScale = squish.velocity;
      const fromX = now.dx;
      const fromY = now.dy;
      if (m.placeMode === "drag") {
        const keep = followShare(ms, DRAG_PER_FRAME);
        now.dx += (want.dx - now.dx) * keep;
        now.dy += (want.dy - now.dy) * keep;
      } else {
        const x = springStep(now.dx, m.speedX, want.dx, ms, 300, 30);
        const y = springStep(now.dy, m.speedY, want.dy, ms, 300, 30);
        now.dx = x.value;
        now.dy = y.value;
      }
      // Speed in px per second, from the move this frame: it tilts and stretches the pet.
      m.speedX = ms > 0 ? ((now.dx - fromX) / ms) * 1000 : 0;
      m.speedY = ms > 0 ? ((now.dy - fromY) / ms) * 1000 : 0;
      const limit = (value: number, max: number) => Math.max(-max, Math.min(max, value));
      const lean = followShare(ms, 0.2);
      m.tilt += (limit(m.speedX * 0.012, 12) - m.tilt) * lean;
      m.tiltLag += (m.tilt - m.tiltLag) * followShare(ms, 0.08);
      const fast = Math.min(1, Math.hypot(m.speedX, m.speedY) / 2000);
      m.stretch += (1 + fast * 0.22 - m.stretch) * lean;
      if (fast > 0.05) m.travel = Math.atan2(m.speedY, m.speedX);
      paint();
      const resting = isSettled(now, want, { scale: m.speedScale, dx: m.speedX, dy: m.speedY }) && Math.abs(m.tilt) < 0.01 && Math.abs(m.stretch - 1) < 0.001;
      if (resting) {
        Object.assign(now, want);
        m.tilt = 0;
        m.tiltLag = 0;
        m.stretch = 1;
        paint();
        m.frame = 0;
        m.last = 0;
        return;
      }
      m.frame = requestAnimationFrame(tickRef.current);
    },
    [paint],
  );
  useLayoutEffect(() => {
    tickRef.current = tick;
  }, [tick]);

  /** Starts the loop if it is not running. Under reduced motion, every part jumps to its goal. */
  const kick = useCallback(() => {
    const m = motion.current;
    if (stillRef.current) {
      Object.assign(pose.current, goal.current, { scale: 1 });
      paint();
      return;
    }
    if (!m.frame) m.frame = requestAnimationFrame(tickRef.current);
  }, [paint]);

  /** Puts the pet at an offset from home: a spring there, a close follow while dragged, or a jump. */
  const place = useCallback(
    (next: PetOffset, mode: PlaceMode) => {
      offset.current = next;
      goal.current.dx = next.dx;
      goal.current.dy = next.dy;
      motion.current.placeMode = mode;
      if (mode === "jump") {
        pose.current.dx = next.dx;
        pose.current.dy = next.dy;
        paint();
      }
      kick();
    },
    [kick, paint],
  );

  const save = useCallback((next: PetOffset) => {
    try {
      window.localStorage.setItem(POSITION_KEY, JSON.stringify(next));
    } catch {
      // Storage can be blocked; the pet then starts at home next time.
    }
    window.dispatchEvent(new Event(PET_POS_EVENT));
  }, []);
  const moodRef = useRef(state.mood);
  useEffect(() => {
    moodRef.current = state.mood;
  }, [state.mood]);

  // The saved place, before the first paint, so the pet never jumps. Kept inside the screen on a resize.
  useLayoutEffect(() => {
    const element = spot.current;
    if (!element) return;
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(POSITION_KEY);
    } catch {
      saved = null;
    }
    const fit = (want: PetOffset) => clampOffset(want, boundsFor(element, pose.current));
    place(fit(readOffset(saved)), "jump");
    const onResize = () => place(fit(offset.current), "jump");
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [place]);

  // "Put Biscuit back in the corner" on My profile: the place is already cleared; go home now.
  useEffect(() => {
    const onHome = () => place(HOME, stillRef.current || spot.current?.dataset.away ? "jump" : "spring");
    window.addEventListener(PET_HOME_EVENT, onHome);
    return () => window.removeEventListener(PET_HOME_EVENT, onHome);
  }, [place]);

  // A touch on the pet: once it is lifted, the finger drags it and the page must not move. Before
  // that, a finger that moves is a swipe meant for the page. The pet is fixed to the screen, so the
  // browser would not scroll the page for it: the swipe is handed to the page's scroller here,
  // with a short glide after a quick flick.
  useEffect(() => {
    const element = spot.current;
    const scroller = document.getElementById("astryx-app-shell-main");
    if (!element || !scroller) return;
    let swipe: { y0: number; lastY: number; lastT: number; speed: number; isOn: boolean } | null = null;
    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      swipe = touch ? { y0: touch.clientY, lastY: touch.clientY, lastT: event.timeStamp, speed: 0, isOn: false } : null;
    };
    const onTouchMove = (event: TouchEvent) => {
      if (drag.current?.isLifted) {
        if (event.cancelable) event.preventDefault();
        return;
      }
      const touch = event.touches[0];
      if (!swipe || !touch) return;
      if (!swipe.isOn && Math.abs(touch.clientY - swipe.y0) < DRAG_PX) return;
      swipe.isOn = true;
      if (event.cancelable) event.preventDefault();
      const step = touch.clientY - swipe.lastY;
      const ms = Math.max(1, event.timeStamp - swipe.lastT);
      scroller.scrollTop -= step;
      swipe.speed = step / ms;
      swipe.lastY = touch.clientY;
      swipe.lastT = event.timeStamp;
    };
    const onTouchEnd = () => {
      if (swipe?.isOn && Math.abs(swipe.speed) > 0.3) {
        scroller.scrollBy({ top: -swipe.speed * 320, behavior: stillRef.current ? "auto" : "smooth" });
      }
      swipe = null;
    };
    element.addEventListener("touchstart", onTouchStart, { passive: true });
    element.addEventListener("touchmove", onTouchMove, { passive: false });
    element.addEventListener("touchend", onTouchEnd, { passive: true });
    element.addEventListener("touchcancel", onTouchEnd, { passive: true });
    return () => {
      element.removeEventListener("touchstart", onTouchStart);
      element.removeEventListener("touchmove", onTouchMove);
      element.removeEventListener("touchend", onTouchEnd);
      element.removeEventListener("touchcancel", onTouchEnd);
    };
  }, []);

  // On a phone the pet tucks half off its edge while the page scrolls, so it never sits on a button
  // the person is reaching for, and comes back once the page is still. A slide of its own; the
  // layout never moves. With motion off it simply tucks and comes back.
  useEffect(() => {
    const scroller = document.getElementById("astryx-app-shell-main");
    const element = spot.current;
    if (!scroller || !element) return;
    let timer = 0;
    const onScroll = () => {
      if (window.innerWidth >= 768 || drag.current || isOpenRef.current) return;
      const isLeft = offset.current.dx < -window.innerWidth / 2;
      element.dataset.tuck = isLeft ? "left" : "right";
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        delete element.dataset.tuck;
      }, TUCK_MS);
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
    };
  }, []);

  // Now and then, while nothing else is going on: a yawn or a sneeze.
  useEffect(() => {
    if (isStill || isHidden || isAway) return;
    let timer = 0;
    const next = () => {
      timer = window.setTimeout(() => {
        const dog = orb.current;
        const calm = dog && !dog.dataset.hover && !spot.current?.dataset.drag && !dog.dataset.open;
        const mood = moodRef.current;
        if (calm && (mood === "idle" || mood === "follow")) {
          const kinds = ["yawn", "sneeze", "look", "swish", "twitch"] as const;
          const kind = kinds[Math.floor(Math.random() * kinds.length)];
          if (kind === "twitch") {
            flash(dog, "twitch", 320);
            next();
            return;
          }
          dog.dataset.idle = kind;
          window.setTimeout(() => {
            if (dog.dataset.idle === kind) delete dog.dataset.idle;
          }, kind === "yawn" ? 1_600 : 1_200);
        }
        next();
      }, IDLE_MIN_MS + Math.random() * (IDLE_MAX_MS - IDLE_MIN_MS));
    };
    next();
    return () => window.clearTimeout(timer);
  }, [isStill, isHidden, isAway]);

  // Hello once a visit: a springy pop-in and a small bubble that fades after 4 seconds.
  useEffect(() => {
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(GREETED_KEY) === "1";
      window.sessionStorage.setItem(GREETED_KEY, "1");
    } catch {
      // Storage can be blocked; then the hello shows on each page load.
    }
    const hour = new Date().getHours();
    if (hour >= EVENING_HOUR) orb.current?.setAttribute("data-evening", "true");
    if (seen) return;
    if (hour < MORNING_HOUR) window.setTimeout(() => flash(orb.current, "stretch", 700), 900);
    const show = window.setTimeout(() => setIsGreeting(true), 0);
    const hide = window.setTimeout(() => setIsGreeting(false), GREETING_MS);
    flash(orb.current, "hello", 900);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, []);

  // Pointer, hover, keys and messages. None of it runs under reduced motion or on a hidden page.
  useEffect(() => {
    if (isStill || isHidden || isAway) return;
    const dog = orb.current;
    if (!dog) return;
    dispatch({ type: "key", now: Date.now() });
    let frame = 0;
    let pointer: { x: number; y: number; t: number } | null = null;
    let last: { x: number; y: number; t: number } | null = null;
    let lastActivity = 0;
    let isOver = false;

    const activity = (type: "pointer" | "key") => {
      const now = Date.now();
      const mood = moodRef.current;
      if (now - lastActivity < ACTIVITY_EVERY_MS && mood !== "nap" && mood !== "idle") return;
      lastActivity = now;
      dispatch({ type, now });
    };

    const follow = () => {
      frame = 0;
      if (!pointer) return;
      // Measured on the spot, which the lean never moves, so the lean cannot feed back into itself.
      const box = (spot.current ?? dog).getBoundingClientRect();
      const dx = pointer.x - (box.left + box.width / 2);
      const dy = pointer.y - (box.top + box.height / 2);
      const look = lookToward(dx, dy);
      const want = goal.current;
      want.turn = look.turn;
      want.shiftX = look.shiftX;
      want.shiftY = look.shiftY;
      if (!drag.current?.isMoving) {
        want.eyeX = look.eyeX;
        want.eyeY = look.eyeY;
      }
      const distance = Math.hypot(dx, dy);
      if (distance < NEAR_PX) dog.dataset.near = "true";
      else delete dog.dataset.near;
      // A small magnetic pull toward a close pointer (none while it is being dragged).
      const pull = distance < PULL_PX && !drag.current?.isMoving ? PULL_MAX / PULL_PX : 0;
      want.pullX = dx * pull;
      want.pullY = dy * pull;
      kick();
      if (last && pointer.t > last.t) {
        const speed = Math.hypot(pointer.x - last.x, pointer.y - last.y) / (pointer.t - last.t);
        if (speed > FAST && !dog.dataset.twitch) flash(dog, "twitch", 320);
      }
      last = pointer;
    };

    const onMove = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY, t: event.timeStamp };
      if (!frame) frame = requestAnimationFrame(follow);
      activity("pointer");
    };
    const onOver = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const over = Boolean(target?.closest("a,button")) && !dog.contains(target);
      if (over === isOver) return;
      isOver = over;
      dispatch({ type: "hover", now: Date.now(), isOver: over });
    };
    const onKey = () => activity("key");

    // Toasts render in the Astryx toast viewport, each row marked data-toast-id. They carry no
    // tone, so a success is told from its words.
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue;
          const toast = node.matches("[data-toast-id]") ? node : node.querySelector("[data-toast-id]");
          if (!toast) continue;
          const text = toast.textContent ?? "";
          dispatch({ type: "message", now: Date.now(), isSuccess: isSuccessMessage(text) });
          if (PROBLEM_WORDS.test(text)) flash(dog, "worry", 2_000);
          // A glance toward the message, at the bottom right.
          goal.current.eyeX = 2;
          goal.current.eyeY = 1.5;
          kick();
          return;
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      window.removeEventListener("keydown", onKey);
    };
  }, [isStill, isHidden, isAway, kick]);

  // One timer for the next change the mood makes by itself (nap, end of a wag or hop).
  useEffect(() => {
    if (isStill || isHidden || isAway) return;
    const now = Date.now();
    const deadline = nextPetDeadline(state, now);
    if (deadline === null) return;
    const timer = window.setTimeout(() => dispatch({ type: "tick", now: Date.now() }), Math.max(0, deadline - now));
    return () => window.clearTimeout(timer);
  }, [state, isStill, isHidden, isAway]);

  // A blink every 2 to 5 seconds, now and then a double blink; the header's face blinks too.
  useEffect(() => {
    if (isStill || isHidden || isAway) return;
    let timer = 0;
    let second = 0;
    const blink = () => {
      flash(orb.current, "blink", 150);
      flash(avatar.current, "blink", 150);
      if (isDoubleBlink(Math.random())) {
        second = window.setTimeout(() => {
          flash(orb.current, "blink", 130);
          flash(avatar.current, "blink", 130);
        }, PET_TIMING.doubleBlinkGapMs);
      }
      timer = window.setTimeout(blink, blinkDelay(Math.random()));
    };
    timer = window.setTimeout(blink, blinkDelay(Math.random()));
    // Small glances at rest, at random times so no pattern shows: the shine darts to one of four
    // places, holds, and comes back (CSS data-glance).
    let glance = 0;
    let back = 0;
    const dog = orb.current;
    const look = () => {
      if (dog) {
        dog.dataset.glance = String(1 + Math.floor(Math.random() * 4));
        back = window.setTimeout(() => delete dog.dataset.glance, 500 + Math.random() * 900);
      }
      glance = window.setTimeout(look, 2_500 + Math.random() * 4_500);
    };
    glance = window.setTimeout(look, 1_500 + Math.random() * 3_000);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(second);
      window.clearTimeout(glance);
      window.clearTimeout(back);
      if (dog) delete dog.dataset.glance;
    };
  }, [isStill, isHidden, isAway]);

  // Sad (out of credits, owner 5 Dec 2026): ears down, a small frown, until the next question or a minute.
  const sadTimer = useRef(0);
  const setSad = useCallback((isSad: boolean) => {
    const show = (sad: boolean) => {
      for (const element of [orb.current, avatar.current]) {
        if (!element) continue;
        if (sad) element.dataset.sad = "true";
        else delete element.dataset.sad;
      }
    };
    window.clearTimeout(sadTimer.current);
    show(isSad);
    if (isSad) sadTimer.current = window.setTimeout(() => show(false), SAD_MS);
  }, []);
  useEffect(() => () => window.clearTimeout(sadTimer.current), []);

  const onBusyChange = useCallback(
    (isBusy: boolean) => {
      if (isBusy) setSad(false);
      dispatch({ type: "busy", now: Date.now(), isBusy });
    },
    [setSad],
  );

  // The look changed on My profile: the new one pops in with a puff of grain.
  // Only a pick plays it: a page that loads with a kept look other than the default just shows it.
  const shownLook = useRef(look);
  const isLookPicked = useRef(false);
  useEffect(() => {
    const onPick = () => {
      isLookPicked.current = true;
    };
    window.addEventListener(PET_LOOK_EVENT, onPick);
    return () => window.removeEventListener(PET_LOOK_EVENT, onPick);
  }, []);
  useEffect(() => {
    if (shownLook.current === look) return;
    shownLook.current = look;
    const isPicked = isLookPicked.current;
    isLookPicked.current = false;
    if (!isStill && isPicked) flash(orb.current, "swap", 700);
  }, [look, isStill]);

  /** An answer: a happy bob (and a dot when the bubble is put away). A problem: a shake, ears down. */
  const onResult = useCallback(
    (status: ChatResult["status"]) => {
      if (status === "out_of_credits") {
        // No shake: just a sad look, and the dot if the bubble is put away.
        setSad(true);
        if (!isOpenRef.current) setHasNews(true);
        return;
      }
      const isAnswer = status === "answer" || status === "fixed";
      if (isAnswer) {
        flash(avatar.current, "bob", 700);
        // A small cheer: a squash, a hop and three stars.
        if (!isStill) flash(orb.current, "cheer", 1_100);
        if (!isOpenRef.current) {
          setHasNews(true);
          if (!isStill) flash(orb.current, "wiggle", 700);
        }
        return;
      }
      flash(orb.current, "sorry", 1_800);
      flash(avatar.current, "sorry", 1_800);
      if (!isStill) flash(bubble.current, "shake", 500);
    },
    [isStill, setSad],
  );

  /** Hover or keyboard focus: a little visual "Woof!" (never a sound), once per 3 seconds. */
  function woof() {
    const now = Date.now();
    if (now - lastWoof.current < WOOF_GAP_MS || isOpen) return;
    lastWoof.current = now;
    // The dogs take turns: "Hi {name}!", then "Woof!"; the other looks always say hi by name.
    const barks = look === "pup" || look === "corgi";
    const saysHi = !barks || !firstName || woofCount.current % 2 === 0;
    setSaysWoof(!saysHi);
    woofCount.current += 1;
    flash(orb.current, "woof", WOOF_MS);
  }

  /** A few hearts float up. */
  function burst() {
    if (isStill) return;
    const id = Date.now();
    setHearts((all) => [...all, id]);
    window.setTimeout(() => setHearts((all) => all.filter((heart) => heart !== id)), 1_000);
  }

  /** The hover set: woof or hi, squint, wag, bounce, hearts; a wave after a long hover. */
  function startHover() {
    const dog = orb.current;
    // Just woken under the pointer: the stretch plays alone first.
    if (Date.now() - wokeAt.current < WAKE_CALM_MS) return;
    woof();
    if (!dog || isStill || isOpen || dog.dataset.hover) return;
    dog.dataset.hover = "true";
    burst();
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => {
      if (dog.dataset.hover) dog.dataset.long = "true";
    }, LONG_HOVER_MS);
  }

  /** A held touch on a phone is a pat: a happy squint, a wiggle and hearts. */
  function pat() {
    const dog = orb.current;
    if (!dog || drag.current?.isMoving) return;
    skipClick.current = true;
    if (isStill) return;
    dog.dataset.pat = "true";
    burst();
  }

  function endHover() {
    const dog = orb.current;
    window.clearTimeout(hoverTimer.current);
    if (!dog) return;
    delete dog.dataset.hover;
    delete dog.dataset.long;
  }

  function onPointerDown(event: React.PointerEvent<HTMLButtonElement>) {
    lastPointer.current = event.pointerType;
    // A new press: a drop or a pat earlier never swallows this one's click. A moved touch fires no
    // click at all, so the flag is cleared here rather than waiting for one.
    skipClick.current = false;
    if (event.button !== 0 || !spot.current) return;
    motion.current.isPressed = true;
    kick();
    drag.current = {
      id: event.pointerId,
      x0: event.clientX,
      y0: event.clientY,
      from: offset.current,
      bounds: boundsFor(spot.current, pose.current),
      isMoving: false,
      isLifted: false,
      isTouch: event.pointerType === "touch",
      lastX: event.clientX,
      lastY: event.clientY,
      lastT: event.timeStamp,
    };
    if (event.pointerType !== "touch") return;
    // A held touch lifts the pet (a pat, and a soft shadow under it); a drag may follow.
    window.clearTimeout(holdTimer.current);
    holdTimer.current = window.setTimeout(() => {
      const now = drag.current;
      if (!now || now.isMoving) return;
      now.isLifted = true;
      if (spot.current) spot.current.dataset.drag = "true";
      pat();
      kick();
    }, HOLD_MS);
  }

  /** A drag: the pet follows the pointer, tilts with its speed, and its ears and tail trail. */
  function onPointerMove(event: React.PointerEvent<HTMLButtonElement>) {
    const now = drag.current;
    const element = spot.current;
    const dog = orb.current;
    if (!now || now.id !== event.pointerId || !element || !dog) return;
    const moveX = event.clientX - now.x0;
    const moveY = event.clientY - now.y0;
    // A finger that moves before the pet is lifted is a swipe: the page scrolls and the pet stays.
    if (now.isTouch && !now.isLifted) {
      if (Math.hypot(moveX, moveY) >= DRAG_PX) {
        window.clearTimeout(holdTimer.current);
        drag.current = null;
        motion.current.isPressed = false;
        kick();
      }
      return;
    }
    if (!now.isMoving) {
      if (Math.hypot(moveX, moveY) < DRAG_PX) return;
      now.isMoving = true;
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // A pointer the browser no longer tracks: the drag still follows its moves.
      }
      window.clearTimeout(holdTimer.current);
      endHover();
      element.dataset.drag = "true";
    }
    place(clampOffset({ dx: now.from.dx + moveX, dy: now.from.dy + moveY }, now.bounds), "drag");
    const ms = Math.max(1, event.timeStamp - now.lastT);
    const vx = (event.clientX - now.lastX) / ms;
    const vy = (event.clientY - now.lastY) / ms;
    now.lastX = event.clientX;
    now.lastY = event.clientY;
    now.lastT = event.timeStamp;
    // The eyes look where it is going; the loop turns its speed into tilt and stretch.
    const limit = (value: number, max: number) => Math.max(-max, Math.min(max, value));
    goal.current.eyeX = limit(vx * 3, 2.5);
    goal.current.eyeY = limit(vy * 3, 2);
  }

  /** A drop: snap to the nearest side or corner with a spring, land, puff and shake. */
  function onPointerEnd(event: React.PointerEvent<HTMLButtonElement>) {
    const now = drag.current;
    drag.current = null;
    motion.current.isPressed = false;
    kick();
    if (event.pointerType === "touch") {
      window.clearTimeout(holdTimer.current);
      const dog = orb.current;
      window.setTimeout(() => {
        if (dog) delete dog.dataset.pat;
      }, 600);
    }
    const element = spot.current;
    if (element && !now?.isMoving) delete element.dataset.drag;
    if (!now?.isMoving || !element) return;
    skipClick.current = true;
    delete element.dataset.drag;
    // A throw: the pet carries on a little in the direction it was moving before it snaps.
    const ms = Math.max(1, event.timeStamp - now.lastT);
    const fling = ms < 80 ? 120 : 0;
    const vx = (event.clientX - now.lastX) / ms;
    const vy = (event.clientY - now.lastY) / ms;
    const thrown = { dx: offset.current.dx + vx * fling, dy: offset.current.dy + vy * fling };
    const snapped = snapOffset(thrown, now.bounds);
    place(snapped, isStill ? "jump" : "spring");
    save(snapped);
    if (!isStill) window.setTimeout(() => flash(orb.current, "land", 700), 380);
  }

  /** Arrow keys nudge the pet 24 px; Home sends it home. */
  function onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (!spot.current) return;
    const next = nudgeOffset(offset.current, event.key, boundsFor(spot.current, offset.current));
    if (!next) return;
    event.preventDefault();
    place(next, isStill ? "jump" : "spring");
    save(next);
  }

  /** A nap off-screen (check 38): eyes close, it sinks below the bottom edge, a "zzz" stays. */
  function hide() {
    endHover();
    window.clearTimeout(pendingOpen.current);
    // Focus on the pet goes with it to the zzz (keyboard, mouse, touch or screen reader alike), so
    // it never drops to the page.
    focusAfterMove.current = document.activeElement === orb.current;
    saveAway(true);
  }

  /** The zzz: it pops back to the same spot with a little stretch. */
  function wake() {
    focusAfterMove.current = document.activeElement === zzz.current;
    wokeAt.current = Date.now();
    saveAway(false);
  }

  /** A click opens the chat; a drag never does; a double click sends the pet to nap off-screen. */
  function onClick(event: React.MouseEvent<HTMLButtonElement>) {
    if (skipClick.current) {
      skipClick.current = false;
      return;
    }
    window.clearTimeout(pendingOpen.current);
    if (event.detail >= 2) {
      hide();
      return;
    }
    if (event.detail === 1) {
      pendingOpen.current = window.setTimeout(open, DOUBLE_MS);
      return;
    }
    open();
  }

  /** The bubble opens toward the middle of the screen, on whichever side has room. */
  function aimBubble() {
    const dialog = bubble.current;
    const dog = orb.current;
    if (!dialog || !dog) return;
    const box = dog.getBoundingClientRect();
    const isLeft = box.left + box.width / 2 < window.innerWidth / 2;
    const isTop = box.top + box.height / 2 < window.innerHeight / 2;
    dialog.dataset.h = isLeft ? "left" : "right";
    dialog.dataset.v = isTop ? "below" : "above";
    dialog.style.left = isLeft ? `${Math.max(16, box.left)}px` : "auto";
    dialog.style.right = isLeft ? "auto" : `${Math.max(16, window.innerWidth - box.right)}px`;
    // 24 px between the pet's box and the bubble: the tail and a perked ear both fit, so no part of
    // the pet tucks under the open bubble (T204).
    dialog.style.top = isTop ? `${box.bottom + 24}px` : "auto";
    dialog.style.bottom = isTop ? "auto" : `${window.innerHeight - box.top + 24}px`;
    const room = isTop ? window.innerHeight - box.bottom - 40 : box.top - 40;
    dialog.style.height = `${Math.max(320, Math.min(BUBBLE_MAX_PX, room))}px`;
  }

  function open() {
    // A tap on a phone: a quick happy bounce.
    if (lastPointer.current === "touch" && !isStill) flash(orb.current, "tap", 500);
    else burst();
    endHover();
    setIsGreeting(false);
    setIsClosing(false);
    setIsOpen(true);
    setHasNews(false);
    isOpenRef.current = true;
    aimBubble();
    bubble.current?.showModal();
    // A tap opens the chat without jumping to its first button; a screen reader hears its name.
    if (lastPointer.current === "touch") bubble.current?.focus({ preventScroll: true });
  }

  /** Close and Minimise both keep the conversation; Minimise folds the bubble into Biscuit. */
  const close = useCallback((mode: "close" | "minimise" = "close") => {
    isOpenRef.current = false;
    setCloseMode(mode);
    const finish = () => {
      bubble.current?.close();
      setIsClosing(false);
      setIsOpen(false);
      // The browser gives focus back to the orb; if it had not focused it, the orb takes it.
      const active = document.activeElement;
      if (!active || active === document.body) orb.current?.focus();
    };
    if (isStill) {
      finish();
      return;
    }
    setIsClosing(true);
    window.setTimeout(finish, mode === "minimise" ? MINIMISE_MS : CLOSE_MS);
  }, [isStill]);

  // Going away or waking (here, or from My profile): the move is marked before the browser styles
  // the change, so the slide plays; on page load, and with motion off, the pet is simply there or not.
  const wasAway = useRef(isAway);
  const isMoveAsked = useRef(false);
  useEffect(() => {
    const onAsk = () => {
      isMoveAsked.current = true;
    };
    window.addEventListener(PET_AWAY_EVENT, onAsk);
    return () => window.removeEventListener(PET_AWAY_EVENT, onAsk);
  }, []);
  useLayoutEffect(() => {
    if (wasAway.current === isAway) return;
    wasAway.current = isAway;
    const isAsked = isMoveAsked.current;
    isMoveAsked.current = false;
    if (stillRef.current || !isAsked) return;
    flash(spot.current, isAway ? "awayMove" : "wakeMove", 900);
    if (!isAway) window.setTimeout(() => flash(orb.current, "stretch", 700), 380);
  }, [isAway]);

  // "Questions? Ask Orange" in the leave policy dialog (006 Story 12 check 40) opens the chat. A
  // napping pet wakes first and the chat opens once it is back, so the bubble sits beside it.
  useEffect(() => {
    const onOpen = () => {
      if (!readAway()) return open();
      wake();
      window.setTimeout(open, stillRef.current ? 0 : 700);
    };
    window.addEventListener(PET_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(PET_OPEN_EVENT, onOpen);
  });

  // Napping off-screen: the zzz sits on the bottom edge under where the pet was. Focus follows the
  // move, so a keyboard user lands on the zzz, and back on the pet when it wakes.
  // It also measures how far the pet sinks: just past the bottom edge from wherever it sits, so the
  // move is all on screen, whether the nap came from a double click, from My profile or from a
  // reload (and so does the wake).
  useLayoutEffect(() => {
    const button = zzz.current;
    const element = spot.current;
    if (!isAway || !button || !element) return;
    const fit = () => {
      // Where the pet sits, without the nap's own slide.
      const kept = element.style.translate;
      element.style.translate = "none";
      const box = element.getBoundingClientRect();
      element.style.translate = kept;
      element.style.setProperty("--pet-drop", `${Math.round(window.innerHeight - box.top + 24)}px`);
      const width = button.offsetWidth || 56;
      const left = Math.max(8, Math.min(window.innerWidth - width - 8, box.left + box.width / 2 - width / 2));
      button.style.left = `${left}px`;
    };
    fit();
    // "Put back in the corner" while napping: the pet's place changes, so the zzz follows.
    const onHome = () => window.requestAnimationFrame(fit);
    window.addEventListener("resize", fit);
    window.addEventListener(PET_HOME_EVENT, onHome);
    return () => {
      window.removeEventListener("resize", fit);
      window.removeEventListener(PET_HOME_EVENT, onHome);
    };
  }, [isAway]);
  useEffect(() => {
    if (!focusAfterMove.current) return;
    focusAfterMove.current = false;
    if (isAway) zzz.current?.focus({ preventScroll: true });
    else orb.current?.focus({ preventScroll: true });
  }, [isAway]);

  // Tired (after the small-talk limit): the chat sends a "ph-pet-tired" event; the pup lies down and
  // the orb's leaf droops until the next real question.
  useEffect(() => {
    const onTired = (event: Event) => {
      const dog = orb.current;
      if (!dog) return;
      const isTired = (event as CustomEvent<{ isTired?: boolean }>).detail?.isTired !== false;
      if (isTired) dog.dataset.tired = "true";
      else delete dog.dataset.tired;
    };
    window.addEventListener(PET_TIRED_EVENT, onTired);
    return () => window.removeEventListener(PET_TIRED_EVENT, onTired);
  }, []);

  // A click outside the bubble (and outside Biscuit) closes it, like a popover; the chat is kept.
  // The modal dialog's backdrop takes those clicks, so they arrive on the dialog itself.
  useEffect(() => {
    const dialog = bubble.current;
    if (!dialog) return;
    const onClickOutside = (event: MouseEvent) => {
      if (event.target !== dialog || !isOpenRef.current) return;
      const inside = (box: DOMRect | undefined) =>
        Boolean(box) && event.clientX >= box!.left && event.clientX <= box!.right && event.clientY >= box!.top && event.clientY <= box!.bottom;
      if (inside(dialog.getBoundingClientRect()) || inside(spot.current?.getBoundingClientRect())) return;
      close("close");
    };
    dialog.addEventListener("click", onClickOutside);
    return () => dialog.removeEventListener("click", onClickOutside);
  }, [close]);

  /** On a phone the sheet's handle swipes down to minimise. */
  function onSheetDown(event: React.PointerEvent<HTMLElement>) {
    if (event.pointerType !== "touch") return;
    sheetDrag.current = { id: event.pointerId, y0: event.clientY };
  }
  function onSheetMove(event: React.PointerEvent<HTMLElement>) {
    const now = sheetDrag.current;
    if (!now || now.id !== event.pointerId) return;
    const down = Math.max(0, event.clientY - now.y0);
    bubble.current?.style.setProperty("--sheet-y", `${down}px`);
    if (down > 80) {
      sheetDrag.current = null;
      bubble.current?.style.removeProperty("--sheet-y");
      close("minimise");
    }
  }
  function onSheetEnd() {
    sheetDrag.current = null;
    bubble.current?.style.removeProperty("--sheet-y");
  }

  // On a phone the chat fills what the person can see. The on-screen keyboard shrinks only the
  // visible area (not 100dvh), so the sheet follows window.visualViewport and its box stays right
  // above the keyboard.
  useEffect(() => {
    const dialog = bubble.current;
    const view = window.visualViewport;
    if (!isOpen || !dialog || !view) return;
    const fit = () => {
      dialog.style.setProperty("--ph-vv-h", `${view.height}px`);
      dialog.style.setProperty("--ph-vv-top", `${view.offsetTop}px`);
    };
    fit();
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", fit);
      view.removeEventListener("scroll", fit);
    };
  }, [isOpen]);

  // Esc asks the dialog to cancel: close with the same spring as the close button.
  useEffect(() => {
    const dialog = bubble.current;
    if (!dialog) return;
    const onCancel = (event: Event) => {
      event.preventDefault();
      close("close");
    };
    dialog.addEventListener("cancel", onCancel);
    return () => dialog.removeEventListener("cancel", onCancel);
  }, [close]);

  return (
    <>
      <aside ref={spot} className="ph-pet-spot" data-variant={variant} data-look={shown} data-away={isAway ? "true" : undefined} aria-label={name}>
        {isGreeting && !isAway ? (
          <p className="ph-pet-hello" role="status">
            {petGreeting(firstName, name)}
          </p>
        ) : null}
        <Button
          ref={orb}
          label={petAskLabel(name)}
          variant="ghost"
          aria-label={petAskLabel(name)}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          onClick={onClick}
          onKeyDown={onKeyDown}
          onDoubleClick={(event) => event.preventDefault()}
          onPointerMove={onPointerMove}
          onPointerEnter={(event) => {
            if (event.pointerType !== "touch") startHover();
          }}
          onPointerLeave={endHover}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onContextMenu={(event) => event.preventDefault()}
          onFocus={(event) => {
            if (event.currentTarget.matches(":focus-visible")) woof();
          }}
          className="ph-pet"
          data-variant={variant}
          data-look={shown}
          data-mood={isStill ? "idle" : state.mood}
          data-perk={!isStill && state.perkUntil > 0 ? "true" : undefined}
          data-stretch={!isStill && state.stretchUntil > 0 ? "true" : undefined}
          data-open={isOpen && !isClosing ? "true" : undefined}
          data-news={hasNews ? "true" : undefined}
        >
          {variant === "orb" ? (
            <>
              <span className="ph-pet-glow" aria-hidden="true" />
              <span className="ph-pet-orb" aria-hidden="true" />
            </>
          ) : null}
          <PetArt look={shown} className="ph-pet-art" />
          <span className="ph-pet-woof" aria-hidden="true">
            {saysWoof ? ASSISTANT_TEXT.petWoof : petHello(firstName)}
          </span>
          <span className="ph-pet-puff" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
          <span className="ph-pet-news" aria-hidden="true" />
          <span className="ph-pet-cheer" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          {hearts.map((id) => (
            <span key={id} className="ph-pet-hearts" aria-hidden="true">
              <span>♥</span>
              <span>♥</span>
              <span>♥</span>
            </span>
          ))}
        </Button>
      </aside>
      {isAway ? (
        <Button
          ref={zzz}
          label={petWakeLabel(name)}
          aria-label={petWakeLabel(name)}
          variant="ghost"
          className="ph-pet-zzz"
          data-variant={variant}
          onClick={wake}
        >
          <svg viewBox="0 0 40 24" aria-hidden="true" focusable="false" className="ph-pet-zzz-art">
            <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
              <path className="ph-pet-zzz-a" d="M8 14 H14 L8 20 H14" strokeWidth="2" />
              <path className="ph-pet-zzz-b" d="M18 8 H23 L18 13 H23" strokeWidth="1.8" />
              <path className="ph-pet-zzz-c" d="M27 3 H31 L27 7 H31" strokeWidth="1.6" />
            </g>
          </svg>
        </Button>
      ) : null}

      <dialog
        ref={bubble}
        aria-label={name}
        className="ph-pet-bubble"
        tabIndex={-1}
        data-closing={isClosing ? closeMode : undefined}
      >
        <header className="ph-pet-bubble-head" onPointerDown={onSheetDown} onPointerMove={onSheetMove} onPointerUp={onSheetEnd} onPointerCancel={onSheetEnd}>
          <span className="ph-pet-handle" aria-hidden="true" />
          <span
            ref={avatar}
            className="ph-pet-avatar"
            data-variant={variant}
            data-look={shown}
            data-mood={isStill ? "idle" : state.mood}
            aria-hidden="true"
          >
            <PetArt look={shown} className="ph-pet-avatar-art" />
          </span>
          <span className="ph-pet-bubble-title">
            <Heading level={2}>{name}</Heading>
            <span className="ph-pet-bubble-about">{ASSISTANT_TEXT.petAbout}</span>
          </span>
          <span className="ph-pet-bubble-tools">
            <IconButton label={ASSISTANT_TEXT.minimiseLabel} variant="ghost" size="sm" icon={<Icon icon={Minus} />} onClick={() => close("minimise")} />
            <IconButton label={ASSISTANT_TEXT.closeLabel} variant="ghost" size="sm" icon={<Icon icon={X} />} onClick={() => close("close")} />
          </span>
        </header>
        <AskPanel
          ask={askAction}
          loadQuestionsLeft={questionsLeftAction}
          isShown={isOpen}
          onBusyChange={onBusyChange}
          onResult={onResult}
          greeting={petChatHello(firstName)}
          name={name}
          look={look}
          isBubble
          onNavigate={() => close("minimise")}
          frameClassName="flex min-h-0 w-full flex-1 flex-col"
        />
      </dialog>
    </>
  );
}
