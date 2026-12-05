// The pet napping off-screen (006 Story 12 check 38). A double click or double tap on the pet, or
// "Let him nap" on My profile, sends it away; only a small "zzz" button stays at the bottom edge.
// The zzz, or "Wake him", brings it back. Kept on this device in localStorage ("ph-pet-away"), like
// the look; a change fires the "ph-pet-away" window event, so the page follows at once.

export const PET_AWAY_KEY = "ph-pet-away";
export const PET_AWAY_EVENT = "ph-pet-away";

/** Kept for this page when storage is blocked, so a nap still works until the page is left. */
let keptInMemory: boolean | null = null;

/**
 * Mirrors the nap on <html> (data-pet-away), as the early script in the root layout does before
 * the first paint, so a napping pet never shows while the page loads (globals.css).
 */
function markRoot(isAway: boolean) {
  if (typeof document === "undefined") return;
  if (isAway) document.documentElement.dataset.petAway = "1";
  else delete document.documentElement.dataset.petAway;
}

/** True while the pet naps off-screen. Blocked storage reads what this page last kept, else awake. */
export function readAway(): boolean {
  try {
    return window.localStorage.getItem(PET_AWAY_KEY) === "1";
  } catch {
    return keptInMemory ?? false;
  }
}

export function saveAway(isAway: boolean) {
  keptInMemory = isAway;
  try {
    if (isAway) window.localStorage.setItem(PET_AWAY_KEY, "1");
    else window.localStorage.removeItem(PET_AWAY_KEY);
  } catch {
    // Storage can be blocked; the pet still naps on this page (keptInMemory).
  }
  markRoot(isAway);
  window.dispatchEvent(new CustomEvent(PET_AWAY_EVENT, { detail: isAway }));
}

export function subscribeAway(onChange: () => void) {
  // Another tab changed it: follow on this page, <html> flag included.
  const onStorage = () => {
    markRoot(readAway());
    onChange();
  };
  window.addEventListener(PET_AWAY_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(PET_AWAY_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
