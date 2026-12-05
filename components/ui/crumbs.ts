// Breadcrumbs (006 Story 11, check 34). A page opened from another menu page carries
// `?from=<menu key>`; only the keys below count. Anything else falls back to the page's own parent.

const MENU_PAGES = {
  home: { label: "Home", href: "/" },
  approvals: { label: "Approvals", href: "/approvals" },
  people: { label: "People", href: "/people" },
  my_team: { label: "My team", href: "/my-team" },
  onboarding: { label: "Onboarding", href: "/onboarding" },
  activity_log: { label: "Activity log", href: "/activity-log" },
} as const;

export type MenuKey = keyof typeof MENU_PAGES;
export type Crumb = { label: string; href?: string };

type Raw = string | string[] | undefined;

/** The menu key in the address, or undefined when it is missing or not on the fixed list. */
export function readFrom(value: Raw): MenuKey | undefined {
  const one = Array.isArray(value) ? value[0] : value;
  return one !== undefined && Object.hasOwn(MENU_PAGES, one) ? (one as MenuKey) : undefined;
}

/** Adds `from` to an address, so the next page knows where the person came from. */
export function withFrom(href: string, from: MenuKey | undefined): string {
  if (!from) return href;
  return `${href}${href.includes("?") ? "&" : "?"}from=${from}`;
}

/** The first crumb: the menu page the person came from, or the page's own parent. */
export function rootCrumb(from: MenuKey | undefined, parent: Crumb): Crumb {
  return from ? MENU_PAGES[from] : parent;
}

/** The trail for a page under a person: root › person › ...rest. The last crumb has no link. */
export function trail(root: Crumb, ...rest: Crumb[]): Crumb[] {
  const all = [root, ...rest];
  return all.map((crumb, i) => (i === all.length - 1 ? { label: crumb.label } : crumb));
}

export const PEOPLE_CRUMB: Crumb = MENU_PAGES.people;
