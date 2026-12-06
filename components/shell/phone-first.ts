// Whether a signed-in page draws its phone layout from the server (006 Story 12 check 15, T204).
// Astryx's AppShell draws the phone's top bar only once it reads the window, unless the server says
// to start with it (`mobileNav.defaultIsMobile`). Without that hint, every page on a phone drew
// without the bar, then moved down 48 px when it came. The root layout's early script keeps this
// device's width class in a cookie on every page (the sign-in page first), and the app layout reads
// it; with no cookie yet, a phone's own hints decide. The cookie holds only "1" or "0".

/** The cookie: "1" below the shell's phone point, "0" at or above it. */
export const PHONE_COOKIE = "ph-phone";

/** Astryx's AppShell phone point (its default `md` breakpoint): below 768 px is a phone. */
const PHONE_BELOW_PX = 768;

/** Runs on every page before the first paint (root layout). Same test as AppShell's: width below 768 px. */
export const PHONE_EARLY_SCRIPT = `try{document.cookie="${PHONE_COOKIE}="+(matchMedia("(min-width: ${PHONE_BELOW_PX}px)").matches?"0":"1")+";path=/;max-age=31536000;samesite=lax"}catch(e){}`;

/**
 * True when the page should start in the phone layout: the cookie's answer when it has one, else
 * the browser's mobile hint (`Sec-CH-UA-Mobile: ?1`) or a phone's user agent.
 */
export function startsAsPhone(cookie: string | undefined, userAgent: string | null, mobileHint: string | null): boolean {
  if (cookie === "1") return true;
  if (cookie === "0") return false;
  if (mobileHint === "?1") return true;
  return /iPhone|iPod|Android.+Mobile|Mobi/i.test(userAgent ?? "");
}
