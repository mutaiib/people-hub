// Whether a signed-in page draws its phone layout from the server (006 Story 12 check 15, T204).
// Astryx's AppShell draws the phone's top bar only once it reads the window, unless the server says
// to start with it (`mobileNav.defaultIsMobile`). Without that hint, every page on a phone drew
// without the bar, then moved down 48 px when it came. The root layout's early script keeps this
// device's width class in a cookie on every page (the sign-in page first), and the app layout reads
// it; with no cookie yet, a phone's own hints decide. The same cookie tells a tablet's width (768 to
// 1100 px), where the menu starts as its rail of icons (side-rail.tsx), so it never draws wide first
// and folds (check 41, T205). The cookie holds only "phone", "rail" or "wide".

/** The cookie: "phone" below the shell's phone point, "rail" from 768 to 1100 px, else "wide". */
export const PHONE_COOKIE = "ph-width";

/** Astryx's AppShell phone point (its default `md` breakpoint): below 768 px is a phone. */
const PHONE_BELOW_PX = 768;

/** Tablet widths, where the menu is a rail of icons (006 Story 12 check 26). Same test as side-rail.tsx. */
export const RAIL_QUERY = "(min-width: 768px) and (max-width: 1100px)";

/** Runs on every page before the first paint (root layout). Same tests as AppShell's and the rail's. */
export const PHONE_EARLY_SCRIPT = `try{document.cookie="${PHONE_COOKIE}="+(!matchMedia("(min-width: ${PHONE_BELOW_PX}px)").matches?"phone":matchMedia("${RAIL_QUERY}").matches?"rail":"wide")+";path=/;max-age=31536000;samesite=lax"}catch(e){}`;

/**
 * True when the page should start in the phone layout: the cookie's answer when it has one, else
 * the browser's mobile hint (`Sec-CH-UA-Mobile: ?1`) or a phone's user agent.
 */
export function startsAsPhone(cookie: string | undefined, userAgent: string | null, mobileHint: string | null): boolean {
  if (cookie === "phone") return true;
  if (cookie === "rail" || cookie === "wide") return false;
  if (mobileHint === "?1") return true;
  return /iPhone|iPod|Android.+Mobile|Mobi/i.test(userAgent ?? "");
}

/** True when the menu should start as its rail of icons: only when this device's cookie says so. */
export function startsAsRail(cookie: string | undefined): boolean {
  return cookie === "rail";
}
