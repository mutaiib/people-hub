/**
 * Whether following a link should keep the scroll where it is (Story 12 check 7, owner 5 Dec).
 * A link that stays on the same page and changes only the view (a tab, a switch, a month, a
 * filter, a notice) keeps the person where they are, so nothing they were looking at jumps away.
 * Turning a list's page is the one exception: the next page starts from its top.
 */
export function keepsScroll(href: string, here: { pathname: string; search: string }): boolean {
  let next: URL;
  try {
    next = new URL(href, `http://x${here.pathname}${here.search}`);
  } catch {
    return false;
  }
  if (next.origin !== "http://x" || next.pathname !== here.pathname) return false;
  const now = new URLSearchParams(here.search);
  return (next.searchParams.get("page") ?? "1") === (now.get("page") ?? "1");
}
