// Biscuit's look (006 check 39): "pup" (the default), "orb" or "off" (no pet; the menu gets an HR assistant item). Each person picks one on My profile
// (pet-look-setting.tsx); it is kept on this device in localStorage ("ph-pet"). `?pet=pup` or
// `?pet=orb` on any page picks one for a preview and keeps it. A change fires the "ph-pet-look"
// window event, so the pet on the page swaps at once.

export type PetLook = "pup" | "orb" | "off";

export const PET_LOOK_KEY = "ph-pet";
export const PET_LOOK_EVENT = "ph-pet-look";

/** "dog" is the old name of "pup". */
export function toLook(value: string | null): PetLook | null {
  if (value === "pup" || value === "dog") return "pup";
  if (value === "orb") return "orb";
  if (value === "off") return "off";
  return null;
}

/** The page address whose `?pet=` has been kept already, so a later pick on My profile wins. */
let keptFrom = "";

/** A new `?pet=` wins and is kept; then the kept choice; then "pup". */
export function readLook(): PetLook {
  const address = window.location.pathname + window.location.search;
  const asked = address === keptFrom ? null : toLook(new URLSearchParams(window.location.search).get("pet"));
  try {
    if (asked) {
      window.localStorage.setItem(PET_LOOK_KEY, asked);
      keptFrom = address;
      return asked;
    }
    return toLook(window.localStorage.getItem(PET_LOOK_KEY)) ?? "pup";
  } catch {
    // Storage can be blocked; the address still picks the look for this page.
    return asked ?? "pup";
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
  window.addEventListener("popstate", onChange);
  return () => {
    window.removeEventListener(PET_LOOK_EVENT, onChange);
    window.removeEventListener("storage", onChange);
    window.removeEventListener("popstate", onChange);
  };
}
