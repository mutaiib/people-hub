# Design v2 to app map (006 look)

Presentation only (R-1). Every element is drawn with Astryx. Shared parts live in `components/ui/` (see its README).

## Tokens (UIKit.dc.html)

| Design | Astryx |
|---|---|
| Theme | Local theme `peoplehub` (`themes/peoplehub/`, app copy `src/themes/peoplehub/`, wired by `src/astryx-themes.ts`, used in `app/providers.tsx`). Made with `astryx experimental theme editor`; light only |
| Figtree | The theme's `font = figtree`, which loads the self-hosted `@astryxdesign/theme-neutral/fonts.css` (no CDN) |
| Greys: page `#F4F4F4`, card `#FFF`, sidebar `#EAEAEA`, border `#D6D6D6`, input border `#8F8F8F`, secondary text `#3D3D3D`, text and primary button `#111` | `--color-background-body/surface/card`, `app-shell` and `app-shell-sidenav` backgrounds, `--color-border`, `--color-border-emphasized`, `--color-text-secondary`, `--color-text-primary`, `accent` |
| Status colours | Badge variants set per variant in the theme: warning (Pending), success (Approved, Active), error (Rejected, Overdue), neutral (Onboarding, Exited, Cancelled). Info is grey so only status carries colour |
| Destructive `#B3261E` | `--color-error` |
| Radius 12 cards, 8 buttons and inputs | `corners large`, then `corners small` on `button` |
| Type 28/700, 17/600, 15, 14, 13/500 | Astryx `Heading` and `Text` scale from the theme (not set by hand) |
| Tabular numbers | `Text hasTabularNumbers` |
| Dates "Wed 23 – Thu 24 Dec", year only when not this year | `components/ui/format.ts`: `formatShortDate`, `formatShortRange`, `formatRelativeDay`, `formatDue`, `formatDateLine` |
| Grey initials avatar | `Avatar` (`PersonAvatar`, `PersonCell`) |
| Dark toast with Undo | Astryx `useToast` inside `Notice` (after a save); sensitive changes stay a calm `Banner` |

## Screens

| Design file | App route | Astryx parts | Notes |
|---|---|---|---|
| Sidebar | Shell on every signed-in page | `AppShell`, `SideNav`, `SideNavSection` (You, Team or Company, Admin), `SideNavItem` with an inline SVG icon, `Avatar`, `Link`, `Button` (Switch user) | The user card also keeps "My profile" (Story 10). No count badge on Approvals: the app has no cheap count for the menu |
| Main, Home-Manager, Home-Employee | `/` | `Page` (date line, action), `Grid`, `SectionCard` (`Card`), `DataList` / `ListRows`, `Avatar`, `StatusBadge`, `Button` | Same parts and guards as before; two columns from 840 px |
| Dashboard | none | | No route in the app (see gaps) |
| MyTeam | `/my-team` | `Page`, `SectionCard`, `PersonCell`, `StatusBadge` | |
| MyLeave, MyLeave-Apply, MyLeave-Cancel | `/my-leave`, `/my-leave/apply`, `/my-leave/requests/[id]/cancel` | `Card`, `DataList`, `Selector`, `DateInput` (via `DateField`), `CheckboxInput`, `TextArea`, `Button`, `InlineBanner` | Apply and cancel stay on their own pages, in a `Card` (a drawer would need logic changes) |
| Approvals, Approvals-Reject, Phone-Approvals | `/approvals`, `/approvals/[id]/reject` | `DataList` (table from 768 px, stacked blocks below), `PersonCell`, `DateText`, `Button` (Reject, Approve) | |
| People, People-Add | `/people`, `/people/new` | `Page`, `TextInput`, `Selector`, `DataList`, `PersonCell`, `StatusBadge`, `EmptyState` | |
| Profile, Profile-Exit | `/people/[id]`, `/people/[id]/exit` | see the fork notes in the delivery log | Exit stays a calm page (Story 7) |
| Onboarding, Onboarding-Kabir | `/onboarding`, `/onboarding/[id]` | `Table`, `ProgressLine`, `StatusBadge`, `CheckboxInput` | |
| Assistant | `/assistant` | `Page`, `Card`, `TextArea`, `Button` | |
| LeaveSettings | `/leave-settings` and sub pages | `Page`, `DataList`, `Button` | Types and holidays are two stacked sections, not tabs |
| ActivityLog | `/activity-log` | `Page`, `Selector`, `DateField`, `Table` | |
| SignIn | `/sign-in` | `Page` (form width card), `Button`, `Avatar` | |

## In the design, not in the app (not built)

- **Dashboard** (company numbers, KPI tiles, Pending leave chart, "Coming up"): no route, no data read. Needs a PRD change.
- **Approvals leave-type filter chips** and **Leave settings tabs**, **Apply, Reject and Exit as a drawer or dialog**: the app does each on its own page. A drawer needs logic changes, so the page is kept and styled like the design.
- **Approvals count in the menu**: needs a new read in the layout.
- **People page as a paged list of everyone** with "Rows" and a department list on the side: the app opens on department numbers and lists people only after a search or filter (B12). No paging in the data layer.
- **Home for an employee**: the "HR assistant" card with sample questions, the "Add contact details" prompt: not in the app's Home.
- **Assistant** "Clear answers" button and sample question buttons: check `components/assistant`; not added.
- **Headcount "N active · M onboarding"** split and **Home Off this week "Your team"** wording: the app's own words are kept.

## Native elements

None in `app/` or `components/` except the allowlist in `tests/ui-consistency.test.ts`: `<form>` (Astryx says `FormLayout` is a layout only and `<form>` "has no Astryx replacement") and `<input type="hidden">` (carries a value a form posts). `<div>` and `<svg>` are not covered by the test; the menu icons are inline SVG because Astryx has only a few semantic icons and no home, people or inbox icons. `[...rest]/page.tsx` shows no screen (it only calls `notFound()`), so it stays outside the page-part check.
