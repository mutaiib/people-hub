// The page-address parameters that belong to one moment only: the message after a save and what it
// names (006 Story 11 checks 12 and 27). A switch, tab or other change of view drops them, so an old
// message never shows again and never ends up in an address someone copies. Used by the server
// actions (withNonce) and by the client controls that change the view (withoutOneTime), so this file
// has no "use client" and no server-only import.

/** One-time parameters: the notice, what it names, why it was refused, and the nonce `n`. */
export const ONE_TIME_PARAMS = ["notice", "request", "approved", "refused", "undone", "kept", "why", "date", "task", "moved", "moved_to", "n"] as const;

/**
 * The address with a one-time nonce (`n`) on the end, for the redirect after a save from a dialog.
 * Two saves with the same message would otherwise land on the identical address: the page would not
 * change, the dialog would stay open and the message would not show again. The nonce makes each
 * landing new. `now` is for tests.
 */
export function withNonce(address: string, now: number = Date.now()): string {
  return `${address}${address.includes("?") ? "&" : "?"}n=${now.toString(36)}`;
}

/** A copy of the query without the one-time parameters. */
export function withoutOneTime(query: URLSearchParams | { toString(): string }): URLSearchParams {
  const next = new URLSearchParams(query.toString());
  for (const name of ONE_TIME_PARAMS) next.delete(name);
  return next;
}

/** A page's query as the server gives it to a page. */
type PageQuery = Record<string, string | string[] | undefined>;

/**
 * The address of another view of the same page, for a tab or a switch link (006 Story 11 check 12):
 * `param` set to `value` (left out when it is `defaultValue`), the other parameters kept, and the
 * one-time parameters dropped.
 */
export function viewHref(path: string, query: PageQuery, param: string, value: string, defaultValue: string): string {
  const next = new URLSearchParams();
  for (const [name, entry] of Object.entries(query)) {
    for (const one of Array.isArray(entry) ? entry : entry === undefined ? [] : [entry]) next.append(name, one);
  }
  const kept = withoutOneTime(next);
  kept.delete(param);
  if (value !== defaultValue) kept.set(param, value);
  const text = kept.toString();
  return text ? `${path}?${text}` : path;
}
