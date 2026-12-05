// The pet napping off-screen (006 Story 12 check 38). A double click or double tap on the pet, or
// "Let him nap" on My profile, sends it away; only a small "zzz" button stays at the bottom edge.
// The zzz, or "Wake him", brings it back. Kept on this device in localStorage ("ph-pet-away"), like
// the look; a change fires the "ph-pet-away" window event, so the page follows at once.

export const PET_AWAY_KEY = "ph-pet-away";
export const PET_AWAY_EVENT = "ph-pet-away";

/** True while the pet naps off-screen. Blocked storage reads as awake. */
export function readAway(): boolean {
  try {
    return window.localStorage.getItem(PET_AWAY_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveAway(isAway: boolean) {
  try {
    if (isAway) window.localStorage.setItem(PET_AWAY_KEY, "1");
    else window.localStorage.removeItem(PET_AWAY_KEY);
  } catch {
    // Storage can be blocked; the pet still naps on this page.
  }
  window.dispatchEvent(new CustomEvent(PET_AWAY_EVENT, { detail: isAway }));
}

export function subscribeAway(onChange: () => void) {
  window.addEventListener(PET_AWAY_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(PET_AWAY_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
