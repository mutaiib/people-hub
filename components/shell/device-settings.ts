// "This device" settings on My profile (006 Story 12): kept in this browser only (localStorage).
// "Play animations" (default on) sets data-motion="off" on <html>; an inline script in the root
// layout sets it before the first paint. Biscuit's place is "ph-pet-pos" (pet.tsx).

export const MOTION_KEY = "ph-motion";
export const MOTION_EVENT = "ph-motion";
export const PET_POS_KEY = "ph-pet-pos";
/** Fired after the pet's place is saved or cleared. */
export const PET_POS_EVENT = "ph-pet-pos-change";
/** Asks the pet to go back to the corner now. */
export const PET_HOME_EVENT = "ph-pet-home";

/** Runs before the first paint (root layout): the same test as `isMotionOff`, reading storage. */
export const MOTION_EARLY_SCRIPT = `try{if(localStorage.getItem("${MOTION_KEY}")==="off")document.documentElement.dataset.motion="off"}catch(e){}`;

/**
 * Runs before the first paint (root layout): marks <html> with the pet's kept nap and look
 * (data-pet-away, data-pet-look), so a napping pet, or the default look before a kept one, never
 * shows while the page loads (globals.css). Same keys and reading as pet-away.ts and pet-look.ts
 * ("dog" is the pup); pet-early.test.ts runs it.
 */
export const PET_EARLY_SCRIPT = `try{var d=document.documentElement,a=localStorage.getItem("ph-pet-away"),l=localStorage.getItem("ph-pet");if(a==="1")d.dataset.petAway="1";if(l==="dog")l="pup";if(l)d.dataset.petLook=l}catch(e){}`;

const REDUCED = "(prefers-reduced-motion: reduce)";

/** True under reduced motion, or when "Play animations" is off on this device. */
export function isMotionOff(): boolean {
  return window.matchMedia(REDUCED).matches || document.documentElement.dataset.motion === "off";
}

export function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", onChange);
  window.addEventListener(MOTION_EVENT, onChange);
  return () => {
    query.removeEventListener("change", onChange);
    window.removeEventListener(MOTION_EVENT, onChange);
  };
}

/** "Play animations" as the person set it (reduced motion is separate). */
export function readPlay(): boolean {
  return document.documentElement.dataset.motion !== "off";
}

export function savePlay(isOn: boolean) {
  if (isOn) delete document.documentElement.dataset.motion;
  else document.documentElement.dataset.motion = "off";
  try {
    if (isOn) window.localStorage.removeItem(MOTION_KEY);
    else window.localStorage.setItem(MOTION_KEY, "off");
  } catch {
    // Storage can be blocked; the page still changes now.
  }
  window.dispatchEvent(new Event(MOTION_EVENT));
}

/** The saved place of the pet as text, or null when it is in the corner. */
export function readPetPlace(): string | null {
  try {
    const saved = window.localStorage.getItem(PET_POS_KEY);
    if (!saved) return null;
    const { dx, dy } = JSON.parse(saved) as { dx?: number; dy?: number };
    return dx || dy ? saved : null;
  } catch {
    return null;
  }
}

export function subscribePetPlace(onChange: () => void) {
  window.addEventListener(PET_POS_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(PET_POS_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function putPetHome() {
  try {
    window.localStorage.removeItem(PET_POS_KEY);
  } catch {
    // Storage can be blocked; the pet still goes home now.
  }
  window.dispatchEvent(new Event(PET_HOME_EVENT));
  window.dispatchEvent(new Event(PET_POS_EVENT));
}
