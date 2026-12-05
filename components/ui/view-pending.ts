// Loading feedback for a change of view on the same page (006 Story 12 check 35). A control (a
// switch, tabs, a pager, a filter, a month arrow) says which part of the page it drives by a region
// name; while its change is on the way, that region is "pending". The region marks itself busy at
// once, and after PENDING_SHOW_MS it dims under the loading shimmer, so a quick change never
// flashes. No React here, so the rules are plain to test.

/** How long a change may take before its region dims: quicker changes show nothing. */
export const PENDING_SHOW_MS = 120;

/** The region a control drives when it names none: the page's main view. */
export const DEFAULT_REGION = "view";

/** The region page tabs drive when they name none: the panel under them (components/ui/page.tsx). */
export const TABS_REGION = "tabs";

const counts = new Map<string, number>();
const keeps = new Map<string, boolean>();
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

/**
 * Marks `region` pending until the returned function is called. Several changes may overlap (two
 * quick clicks); the region stays pending until each has ended. Calling the end twice ends it once.
 */
export function beginPending(region: string, keepsScroll = true): () => void {
  counts.set(region, (counts.get(region) ?? 0) + 1);
  keeps.set(region, keepsScroll);
  emit();
  let ended = false;
  return () => {
    if (ended) return;
    ended = true;
    const left = (counts.get(region) ?? 1) - 1;
    if (left > 0) counts.set(region, left);
    else counts.delete(region);
    emit();
  };
}

export function isRegionPending(region: string): boolean {
  return (counts.get(region) ?? 0) > 0;
}

/** Whether the latest change of `region` keeps the scroll (a view) or starts at the top (a list page). */
export function regionKeepsScroll(region: string): boolean {
  return keeps.get(region) ?? true;
}

/**
 * How much room a region must hold under its new content so the page keeps its scroll (Story 12
 * check 7): when the new view is shorter, the page would otherwise pull up to its new end and move
 * what is on screen. 0 when the page is long enough.
 */
export function roomToKeepScroll(page: { scrollTop: number; clientHeight: number; scrollHeight: number }): number {
  return Math.max(0, Math.ceil(page.scrollTop + page.clientHeight - page.scrollHeight));
}

export function subscribePending(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

type Timers = { set: (run: () => void, ms: number) => unknown; clear: (handle: unknown) => void };

const WINDOW_TIMERS: Timers = {
  set: (run, ms) => setTimeout(run, ms),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

/**
 * A flag that turns on only after it has been asked for `delay` ms without a break, and turns off at
 * once. `onShow` hears each change. Used so a region dims only when its change is slow.
 */
export function delayedFlag(delay: number, onShow: (shown: boolean) => void, timers: Timers = WINDOW_TIMERS) {
  let wanted = false;
  let shown = false;
  let handle: unknown = null;
  return {
    set(next: boolean) {
      if (next === wanted) return;
      wanted = next;
      if (next) {
        handle = timers.set(() => {
          handle = null;
          if (wanted && !shown) {
            shown = true;
            onShow(true);
          }
        }, delay);
        return;
      }
      if (handle !== null) {
        timers.clear(handle);
        handle = null;
      }
      if (shown) {
        shown = false;
        onShow(false);
      }
    },
    dispose() {
      if (handle !== null) timers.clear(handle);
      handle = null;
    },
  };
}

/**
 * Whether a click on a link should be taken over to change the view in place: a plain left click,
 * with no key held, on a link that opens here. Anything else (a new tab, a download, a click a
 * handler already took) is left to the browser.
 */
export function isPlainClick(
  event: { button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; defaultPrevented: boolean },
  link: { target?: string | null; download?: boolean },
): boolean {
  if (event.defaultPrevented || event.button !== 0) return false;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  if (link.download) return false;
  return !link.target || link.target === "_self";
}

/**
 * The address a plain GET form would open, without its empty fields: `/activity-log?kind=leave.apply`
 * rather than `?actor=&about=&kind=leave.apply`. The page reads a missing and an empty field alike.
 */
export function formAddress(action: string, entries: Iterable<[string, FormDataEntryValue]>): string {
  const query = new URLSearchParams();
  for (const [name, value] of entries) {
    if (typeof value === "string" && value.trim() !== "") query.append(name, value);
  }
  const text = query.toString();
  return text ? `${action}?${text}` : action;
}
