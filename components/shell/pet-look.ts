// Biscuit's look (006 check 39, Story 12 check 37): "pup" (the default), "corgi", "orb", "mochi",
// "orange" or "off" (no pet; the menu gets an HR assistant item). Each person picks one on My
// profile (pet-look-setting.tsx); it is kept on this device in localStorage ("ph-pet"). No page
// address picks a look (a shared link cannot change a setting). A change fires the "ph-pet-look"
// window event, so the pet on the page swaps at once. To keep fewer looks, drop them from PET_LOOKS
// and PetLook (and their drawing in pet-art.tsx): a kept value that is no longer offered reads as
// "pup".

import { ASSISTANT_TEXT } from "@/components/assistant/text";

export type PetLook = "pup" | "corgi" | "orb" | "mochi" | "orange" | "off";

/** The choices on My profile, in order, with the name each shows. */
export const PET_LOOKS: readonly { value: PetLook; label: string }[] = [
  { value: "pup", label: ASSISTANT_TEXT.petLookPup },
  { value: "corgi", label: ASSISTANT_TEXT.petLookCorgi },
  { value: "orb", label: ASSISTANT_TEXT.petLookOrb },
  { value: "mochi", label: ASSISTANT_TEXT.petLookMochi },
  { value: "orange", label: ASSISTANT_TEXT.petLookOrange },
  { value: "off", label: ASSISTANT_TEXT.petLookOff },
];

/** The pet's name on screen: Biscuit, or Orange for the orange cat (the owner's own cat's name). */
export function petNameFor(look: PetLook): string {
  return look === "orange" ? ASSISTANT_TEXT.petNameOrange : ASSISTANT_TEXT.petName;
}

export const PET_LOOK_KEY = "ph-pet";
export const PET_LOOK_EVENT = "ph-pet-look";

/** "dog" is the old name of "pup". */
export function toLook(value: string | null): PetLook | null {
  if (value === "dog") return "pup";
  return PET_LOOKS.find((look) => look.value === value)?.value ?? null;
}

/** The kept choice, else "pup". Only My profile changes it; no page address does. */
export function readLook(): PetLook {
  try {
    return toLook(window.localStorage.getItem(PET_LOOK_KEY)) ?? "pup";
  } catch {
    // Storage can be blocked; Biscuit is a pup.
    return "pup";
  }
}

export function saveLook(look: PetLook) {
  try {
    window.localStorage.setItem(PET_LOOK_KEY, look);
  } catch {
    // Storage can be blocked; the pet still changes on this page.
  }
  window.dispatchEvent(new CustomEvent(PET_LOOK_EVENT, { detail: look }));
}

export function subscribeLook(onChange: () => void) {
  window.addEventListener(PET_LOOK_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(PET_LOOK_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
