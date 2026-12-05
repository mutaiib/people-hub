// Biscuit's look (006 check 39, Story 12 check 37): "orange" (the default, owner 6 Dec 2026), "pup",
// "corgi", "orb", "mochi" or "off" (no pet; the menu gets an HR assistant item). Each person picks one on My
// profile (pet-look-setting.tsx); it is kept on this device in localStorage ("ph-pet"). No page
// address picks a look (a shared link cannot change a setting). A change fires the "ph-pet-look"
// window event, so the pet on the page swaps at once. To keep fewer looks, drop them from PET_LOOKS
// and PetLook (and their drawing in pet-art.tsx): a kept value that is no longer offered reads as
// the default. A device that already kept "pup" or "orb" keeps it; the old "dog" is "pup".

import { ASSISTANT_TEXT } from "@/components/assistant/text";
import type { PetVoice } from "@/lib/domain/assistant";

export type PetLook = "pup" | "corgi" | "orb" | "mochi" | "orange" | "off";

/** The look a device gets until someone picks one: Orange (owner, 6 Dec 2026). */
export const DEFAULT_LOOK: PetLook = "orange";

/** The choices on My profile, in order (the default first), with the name each shows. */
export const PET_LOOKS: readonly { value: PetLook; label: string }[] = [
  { value: "orange", label: ASSISTANT_TEXT.petLookOrange },
  { value: "pup", label: ASSISTANT_TEXT.petLookPup },
  { value: "corgi", label: ASSISTANT_TEXT.petLookCorgi },
  { value: "orb", label: ASSISTANT_TEXT.petLookOrb },
  { value: "mochi", label: ASSISTANT_TEXT.petLookMochi },
  { value: "off", label: ASSISTANT_TEXT.petLookOff },
];

/**
 * The assistant's name everywhere on screen (006 Story 12 check 37): Orange for the orange cat (the
 * owner's own cat's name), Biscuit for every other look and with the pet off.
 */
export function petNameFor(look: PetLook): string {
  return look === "orange" ? ASSISTANT_TEXT.petNameOrange : ASSISTANT_TEXT.petName;
}

/**
 * The look a question came with (006 Story 12 check 37). The chat sends it, so anyone can send
 * anything: only a look on the list counts, and anything else, or nothing, is the default. It is a
 * display preference only. It picks the pet's words, never who is asking or what is read.
 */
export function lookFromRequest(value: unknown): PetLook {
  return (typeof value === "string" ? toLook(value) : null) ?? DEFAULT_LOOK;
}

/**
 * How the pet talks in small talk (006 Story 12 check 37), with the name the screen shows. Orange is
 * a ginger cat who says "Mew"; Pup and Corgi are Biscuit the pup, as before; Mochi, Orb and Off are
 * Biscuit, a cheerful helper with no animal sound. The HR assistant page sends the device's look too.
 */
export function petVoiceFor(look: PetLook): PetVoice {
  const name = petNameFor(look);
  if (look === "orange") return { name, kind: "a small, gentle ginger cat", manner: "like a friendly kitten", sound: "Mew" };
  if (look === "pup" || look === "corgi") return { name, kind: "a small, gentle, cheerful pup", manner: "like a friendly pup", sound: "Woof" };
  return { name, kind: "a small, cheerful helper", manner: "like a friendly helper", sound: null };
}

export const PET_LOOK_KEY = "ph-pet";
export const PET_LOOK_EVENT = "ph-pet-look";
/** Opens the pet's chat from elsewhere on the page (pet.tsx listens; 006 Story 12 check 40). */
export const PET_OPEN_EVENT = "ph-pet-open";

export function openPetChat() {
  window.dispatchEvent(new Event(PET_OPEN_EVENT));
}

/** "dog" is the old name of "pup". */
export function toLook(value: string | null): PetLook | null {
  if (value === "dog") return "pup";
  return PET_LOOKS.find((look) => look.value === value)?.value ?? null;
}

/** Kept for this page when storage is blocked, so a pick still works until the page is left. */
let keptInMemory: PetLook | null = null;

/**
 * Mirrors the pick on <html> (data-pet-look), as the early script in the root layout does before
 * the first paint, so the default look never flashes before a kept one (globals.css).
 */
function markRoot(look: PetLook) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.petLook = look;
}

/** The kept choice, else the default. Only My profile changes it; no page address does. */
export function readLook(): PetLook {
  try {
    return toLook(window.localStorage.getItem(PET_LOOK_KEY)) ?? DEFAULT_LOOK;
  } catch {
    // Storage can be blocked: what this page last picked, else the default look.
    return keptInMemory ?? DEFAULT_LOOK;
  }
}

export function saveLook(look: PetLook) {
  keptInMemory = look;
  try {
    window.localStorage.setItem(PET_LOOK_KEY, look);
  } catch {
    // Storage can be blocked; the pet still changes on this page (keptInMemory).
  }
  markRoot(look);
  window.dispatchEvent(new CustomEvent(PET_LOOK_EVENT, { detail: look }));
}

export function subscribeLook(onChange: () => void) {
  // Another tab changed it: follow on this page, <html> flag included.
  const onStorage = () => {
    markRoot(readLook());
    onChange();
  };
  window.addEventListener(PET_LOOK_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(PET_LOOK_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
