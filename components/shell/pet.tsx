"use client";

import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Minus, X } from "lucide-react";
import { askAction } from "@/app/(app)/assistant/actions";
import { AskPanel } from "@/components/assistant/ask-panel";
import { ASSISTANT_TEXT, petChatHello, petGreeting } from "@/components/assistant/text";
import type { AskResult } from "@/lib/domain/assistant";
import { PetDogArt } from "@/components/shell/pet-art-dog";
import { PetOrbArt } from "@/components/shell/pet-art-orb";
import { type PetLook, readLook, subscribeLook } from "@/components/shell/pet-look";
import { clampOffset, HOME, nudgeOffset, type PetBounds, type PetOffset, readOffset, snapOffset } from "@/components/shell/pet-place";
import { blinkDelay, initialPetState, isSuccessMessage, lookToward, nextPetDeadline, petReducer } from "@/components/shell/pet-mood";

// Biscuit, the pet (006 check 39), at the bottom right of every page. Two versions for the owner to
// keep: "pup" (our yellow pup peeking up from the corner, the default) and "orb" (a grainy navy orb
// with two big eyes). Each person picks one on My profile (pet-look.ts). In the markup the pup's
// variant is "dog". Either follows the pointer, blinks, naps, perks at a message and hops at
// a success. A click opens the assistant in a chat bubble that springs out of the pet. The bubble is a modal <dialog>
// (focus stays inside, Esc closes, focus goes back to the orb) and stays mounted while closed, so
// the chat lasts while the person stays on the page. Its action asks the guard itself, as the
// /assistant page's does.

const REDUCED = "(prefers-reduced-motion: reduce)";
const GREETED_KEY = "ph-pet-greeted";
const GREETING_MS = 4_000;
/** The bubble's closing spring; with reduced motion it closes at once. */
const CLOSE_MS = 180;
/** The pointer counts as near inside this many px of the orb's middle. */
const NEAR_PX = 200;
/** A pointer faster than this (px per ms) twitches the ears. */
const FAST = 2.2;
const POSITION_KEY = "ph-pet-pos";
/** A press that moves this far is a drag, not a click. */
const DRAG_PX = 6;
/** A single click waits this long for a second one (a double click sends the pet home). */
const DOUBLE_MS = 220;
/** An idle yawn or sneeze comes every 8 to 15 seconds. */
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
  lastX: number;
  lastY: number;
  lastT: number;
};

/** The screen the pet may use: below the phone's top bar and inside the edges. */
function boundsFor(spot: HTMLElement, offset: PetOffset): PetBounds {
  const box = spot.getBoundingClientRect();
  const isPhone = window.innerWidth < 768;
  return { homeLeft: box.left - offset.dx, homeTop: box.top - offset.dy, minLeft: 16, minTop: isPhone ? 64 : 16 };
}

/** Inside this many px the pet leans toward the pointer, up to PULL_MAX px. */
const PULL_PX = 120;
const PULL_MAX = 6;
/** A hover this long, and the pup waves. A touch held this long plays the hover set. */
const LONG_HOVER_MS = 1_500;
const HOLD_MS = 350;
/** A "Woof!" on hover or focus shows this long, and not again within the gap. */
const WOOF_MS = 1_200;
const WOOF_GAP_MS = 3_000;
/** Minimise folds the bubble into Biscuit a little slower than Close. */
const MINIMISE_MS = 280;
/** How often a steady pointer or key counts as activity again (the head follows every frame). */
const ACTIVITY_EVERY_MS = 1_000;

function subscribeReduced(onChange: () => void) {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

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
  const isStill = useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCED).matches, () => true);
  const isHidden = useSyncExternalStore(subscribeHidden, () => document.hidden, () => false);
  const look = useSyncExternalStore(subscribeLook, readLook, (): PetLook => "pup");
  const variant = look === "orb" ? "orb" : "dog";
  const orb = useRef<HTMLButtonElement>(null);
  const bubble = useRef<HTMLDialogElement>(null);
  const lastWoof = useRef(0);
  const hoverTimer = useRef(0);
  const holdTimer = useRef(0);
  const lastPointer = useRef("mouse");
  const spot = useRef<HTMLElement>(null);
  const offset = useRef<PetOffset>(HOME);
  const drag = useRef<Drag | null>(null);
  const skipClick = useRef(false);
  const pendingOpen = useRef(0);

  /** Puts the pet at an offset from home. `settle` springs it there; otherwise it jumps. */
  const place = useCallback((next: PetOffset, settle: boolean) => {
    const element = spot.current;
    offset.current = next;
    if (!element) return;
    if (settle) {
      element.dataset.settle = "true";
      window.setTimeout(() => delete element.dataset.settle, 600);
    }
    element.style.transform = next.dx === 0 && next.dy === 0 ? "" : `translate3d(${next.dx}px, ${next.dy}px, 0)`;
  }, []);

  const save = useCallback((next: PetOffset) => {
    try {
      window.localStorage.setItem(POSITION_KEY, JSON.stringify(next));
    } catch {
      // Storage can be blocked; the pet then starts at home next time.
    }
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
    const fit = (want: PetOffset) => clampOffset(want, boundsFor(element, offset.current));
    place(fit(readOffset(saved)), false);
    const onResize = () => place(fit(offset.current), false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [place]);

  // Now and then, while nothing else is going on: a yawn or a sneeze.
  useEffect(() => {
    if (isStill || isHidden) return;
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
  }, [isStill, isHidden]);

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
    if (isStill || isHidden) return;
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
      const box = dog.getBoundingClientRect();
      const dx = pointer.x - (box.left + box.width / 2);
      const dy = pointer.y - (box.top + box.height / 2);
      const look = lookToward(dx, dy);
      dog.style.setProperty("--pet-turn", `${look.turn}deg`);
      dog.style.setProperty("--pet-shift-x", `${look.shiftX}px`);
      dog.style.setProperty("--pet-shift-y", `${look.shiftY}px`);
      dog.style.setProperty("--pet-eye-x", `${look.eyeX}px`);
      dog.style.setProperty("--pet-eye-y", `${look.eyeY}px`);
      const distance = Math.hypot(dx, dy);
      if (distance < NEAR_PX) dog.dataset.near = "true";
      else delete dog.dataset.near;
      // A small magnetic pull toward a close pointer (none while it is being dragged).
      const pull = distance < PULL_PX && !drag.current?.isMoving ? PULL_MAX / PULL_PX : 0;
      dog.style.setProperty("--pet-pull-x", `${Math.round(dx * pull * 10) / 10}px`);
      dog.style.setProperty("--pet-pull-y", `${Math.round(dy * pull * 10) / 10}px`);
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
          dog.style.setProperty("--pet-eye-x", "2px");
          dog.style.setProperty("--pet-eye-y", "1.5px");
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
  }, [isStill, isHidden]);

  // One timer for the next change the mood makes by itself (nap, end of a wag or hop).
  useEffect(() => {
    if (isStill || isHidden) return;
    const now = Date.now();
    const deadline = nextPetDeadline(state, now);
    if (deadline === null) return;
    const timer = window.setTimeout(() => dispatch({ type: "tick", now: Date.now() }), Math.max(0, deadline - now));
    return () => window.clearTimeout(timer);
  }, [state, isStill, isHidden]);

  // A blink every 3 to 6 seconds.
  useEffect(() => {
    if (isStill || isHidden) return;
    let timer = 0;
    const blink = () => {
      flash(orb.current, "blink", 150);
      timer = window.setTimeout(blink, blinkDelay(Math.random()));
    };
    timer = window.setTimeout(blink, blinkDelay(Math.random()));
    return () => window.clearTimeout(timer);
  }, [isStill, isHidden]);

  const onBusyChange = useCallback((isBusy: boolean) => dispatch({ type: "busy", now: Date.now(), isBusy }), []);

  // The look changed on My profile: the new one pops in with a puff of grain.
  const shownLook = useRef(look);
  useEffect(() => {
    if (shownLook.current === look) return;
    shownLook.current = look;
    if (!isStill) flash(orb.current, "swap", 700);
  }, [look, isStill]);

  /** An answer: a happy bob (and a dot when the bubble is put away). A problem: a shake, ears down. */
  const onResult = useCallback(
    (status: AskResult["status"]) => {
      const isAnswer = status === "answer" || status === "fixed";
      if (isAnswer) {
        flash(avatar.current, "bob", 700);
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
    [isStill],
  );

  /** Hover or keyboard focus: a little visual "Woof!" (never a sound), once per 3 seconds. */
  function woof() {
    const now = Date.now();
    if (now - lastWoof.current < WOOF_GAP_MS || isOpen) return;
    lastWoof.current = now;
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
    if (event.button !== 0 || !spot.current) return;
    drag.current = {
      id: event.pointerId,
      x0: event.clientX,
      y0: event.clientY,
      from: offset.current,
      bounds: boundsFor(spot.current, offset.current),
      isMoving: false,
      lastX: event.clientX,
      lastY: event.clientY,
      lastT: event.timeStamp,
    };
    if (event.pointerType !== "touch") return;
    window.clearTimeout(holdTimer.current);
    holdTimer.current = window.setTimeout(pat, HOLD_MS);
  }

  /** A drag: the pet follows the pointer, tilts with its speed, and its ears and tail trail. */
  function onPointerMove(event: React.PointerEvent<HTMLButtonElement>) {
    const now = drag.current;
    const element = spot.current;
    const dog = orb.current;
    if (!now || now.id !== event.pointerId || !element || !dog) return;
    const moveX = event.clientX - now.x0;
    const moveY = event.clientY - now.y0;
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
    place(clampOffset({ dx: now.from.dx + moveX, dy: now.from.dy + moveY }, now.bounds), false);
    const ms = Math.max(1, event.timeStamp - now.lastT);
    const vx = (event.clientX - now.lastX) / ms;
    const vy = (event.clientY - now.lastY) / ms;
    now.lastX = event.clientX;
    now.lastY = event.clientY;
    now.lastT = event.timeStamp;
    const limit = (value: number, max: number) => Math.max(-max, Math.min(max, value));
    const speed = Math.min(1, Math.hypot(vx, vy) / 2);
    element.style.setProperty("--pet-tilt", `${limit(vx * 10, 12).toFixed(1)}deg`);
    element.style.setProperty("--pet-stretch", (1 + speed * 0.22).toFixed(3));
    element.style.setProperty("--pet-travel", `${Math.atan2(vy, vx).toFixed(3)}rad`);
    element.style.setProperty("--pet-trail-x", `${limit(-vx * 14, 18).toFixed(1)}px`);
    element.style.setProperty("--pet-trail-y", `${limit(-vy * 14, 18).toFixed(1)}px`);
    dog.style.setProperty("--pet-eye-x", `${limit(vx * 3, 2.5).toFixed(2)}px`);
    dog.style.setProperty("--pet-eye-y", `${limit(vy * 3, 2).toFixed(2)}px`);
  }

  /** A drop: snap to the nearest side or corner with a spring, land, puff and shake. */
  function onPointerEnd(event: React.PointerEvent<HTMLButtonElement>) {
    const now = drag.current;
    drag.current = null;
    if (event.pointerType === "touch") {
      window.clearTimeout(holdTimer.current);
      const dog = orb.current;
      window.setTimeout(() => {
        if (dog) delete dog.dataset.pat;
      }, 600);
    }
    const element = spot.current;
    if (!now?.isMoving || !element) return;
    skipClick.current = true;
    delete element.dataset.drag;
    for (const name of ["--pet-tilt", "--pet-stretch", "--pet-travel", "--pet-trail-x", "--pet-trail-y"]) element.style.removeProperty(name);
    // A throw: the pet carries on a little in the direction it was moving before it snaps.
    const ms = Math.max(1, event.timeStamp - now.lastT);
    const fling = ms < 80 ? 120 : 0;
    const vx = (event.clientX - now.lastX) / ms;
    const vy = (event.clientY - now.lastY) / ms;
    const thrown = { dx: offset.current.dx + vx * fling, dy: offset.current.dy + vy * fling };
    const snapped = snapOffset(thrown, now.bounds);
    place(snapped, !isStill);
    save(snapped);
    if (!isStill) window.setTimeout(() => flash(orb.current, "land", 700), 380);
  }

  /** Arrow keys nudge the pet 24 px; Home sends it home. */
  function onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (!spot.current) return;
    const next = nudgeOffset(offset.current, event.key, boundsFor(spot.current, offset.current));
    if (!next) return;
    event.preventDefault();
    place(next, !isStill);
    save(next);
  }

  /** Home with a happy hop. */
  function goHome() {
    place(HOME, !isStill);
    save(HOME);
    if (!isStill) window.setTimeout(() => flash(orb.current, "tap", 500), 300);
  }

  /** A click opens the chat; a drag never does; a double click sends the pet home. */
  function onClick(event: React.MouseEvent<HTMLButtonElement>) {
    if (skipClick.current) {
      skipClick.current = false;
      return;
    }
    window.clearTimeout(pendingOpen.current);
    if (event.detail >= 2) {
      goHome();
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
    dialog.style.top = isTop ? `${box.bottom + 16}px` : "auto";
    dialog.style.bottom = isTop ? "auto" : `${window.innerHeight - box.top + 16}px`;
    const room = isTop ? window.innerHeight - box.bottom - 32 : box.top - 32;
    dialog.style.height = `${Math.max(320, Math.min(520, room))}px`;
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
      <aside ref={spot} className="ph-pet-spot" data-variant={variant} aria-label={ASSISTANT_TEXT.petName}>
        {isGreeting ? (
          <p className="ph-pet-hello" role="status">
            {petGreeting(firstName)}
          </p>
        ) : null}
        <Button
          ref={orb}
          label={ASSISTANT_TEXT.petLabel}
          variant="ghost"
          aria-label={ASSISTANT_TEXT.petLabel}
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
              <PetOrbArt className="ph-pet-art" />
            </>
          ) : (
            <PetDogArt className="ph-pet-art" />
          )}
          <span className="ph-pet-woof" aria-hidden="true">
            {variant === "orb" ? ASSISTANT_TEXT.petHi : ASSISTANT_TEXT.petWoof}
          </span>
          <span className="ph-pet-puff" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
          <span className="ph-pet-news" aria-hidden="true" />
          {hearts.map((id) => (
            <span key={id} className="ph-pet-hearts" aria-hidden="true">
              <span>♥</span>
              <span>♥</span>
              <span>♥</span>
            </span>
          ))}
        </Button>
      </aside>

      <dialog
        ref={bubble}
        aria-label={ASSISTANT_TEXT.petName}
        className="ph-pet-bubble"
        data-closing={isClosing ? closeMode : undefined}
      >
        <header className="ph-pet-bubble-head" onPointerDown={onSheetDown} onPointerMove={onSheetMove} onPointerUp={onSheetEnd} onPointerCancel={onSheetEnd}>
          <span className="ph-pet-handle" aria-hidden="true" />
          <span
            ref={avatar}
            className="ph-pet-avatar"
            data-variant={variant}
            data-mood={isStill ? "idle" : state.mood}
            aria-hidden="true"
          >
            {variant === "orb" ? <PetOrbArt className="ph-pet-avatar-art" /> : <PetDogArt className="ph-pet-avatar-art" />}
          </span>
          <span className="ph-pet-bubble-title">
            <Heading level={2}>{ASSISTANT_TEXT.petName}</Heading>
            <span className="ph-pet-bubble-about">{ASSISTANT_TEXT.petAbout}</span>
          </span>
          <span className="ph-pet-bubble-tools">
            <IconButton label={ASSISTANT_TEXT.minimiseLabel} variant="ghost" size="sm" icon={<Icon icon={Minus} />} onClick={() => close("minimise")} />
            <IconButton label={ASSISTANT_TEXT.closeLabel} variant="ghost" size="sm" icon={<Icon icon={X} />} onClick={() => close("close")} />
          </span>
        </header>
        <AskPanel
          ask={askAction}
          onBusyChange={onBusyChange}
          onResult={onResult}
          greeting={petChatHello(firstName)}
          isBubble
          frameClassName="flex min-h-0 w-full flex-1 flex-col"
        />
      </dialog>
    </>
  );
}
