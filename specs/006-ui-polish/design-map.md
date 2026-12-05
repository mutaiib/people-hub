# Design to app map (006 look)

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
| Sidebar | Shell on every signed-in page | `AppShell`, `SideNav` (`SideNavHeading` "PeopleHub" at the top), `SideNavSection`, `SideNavItem` with lucide icons (`components/ui/nav-icons.tsx`); the signed-in person pinned to the `SideNav` footer under a `Divider`: a ghost `DropdownMenu` trigger (`Avatar`, name, role, chevron) opening upward with "My profile" and "Switch user" | No count badge on Approvals (needs a new read) |
| Main, Home-Manager, Home-Employee | `/` | `InlineBanner` (overdue new hires), figure `ClickableCard`s (Waiting, Onboarding, Off this week, Headcount; HR only; shared cached reads in `app/(app)/_home/reads.ts`), `Page` (date line, greeting "Good afternoon, Priya", Apply + Add buttons), 2fr/1fr grid, `SectionCard` with counts, `DataList`, `ListRows`, `ProgressBar` (onboarding gist), `AvatarGroup` (week strip), `Icon` + `Timestamp` (What's changed), split bar (leave), `EmptyState` + `Icon` | Onboarding: overdue first, top 5, "N more". What's changed: icon per kind, same-day repeats folded, relative time, 5 shown. Headcount: departments link to `/people?department=`. Employees with no tasks see no My tasks card |
| Dashboard | none | | No route in the app (see gaps) |
| MyTeam | `/my-team` | `Page`, `SectionCard` ("Team · N"), `DataList`, `PersonCell`, `StatusBadge` | |
| MyLeave, MyLeave-Apply, MyLeave-Cancel | `/my-leave`, `/my-leave/apply`, `/my-leave/requests/[id]/cancel` | `Grid` of compact `Card`s with `ProgressBar`, why-line and `Collapsible` request list; `DataList` (reason under type); `FormLayout`, `Selector`, `DateField`, `TextArea`, `Button` | Apply and cancel stay on their own pages (a drawer would need logic changes) |
| Approvals, Approvals-Reject, Phone-Approvals | `/approvals`, `/approvals/[id]/reject` | `Page` ("6 waiting"), `SegmentedControl` (For you / All waiting, keeps `?show=all`), `DataList` (stacked below 768 px), `PersonCell`, `RequestDates`, `Button` (Reject, Approve) | |
| People, People-Add | `/people`, `/people/new` | `Page` (count line, Download CSV + Add employee), filter bar `TextInput` + `Selector` + Clear, `DataList`, `PersonCell`, `StatusBadge`, `NoResults`; add form `FormLayout` in a two-column `Grid` | No email or Joined column and no `Pagination`: the directory read has neither |
| Profile, Profile-Exit | `/people/[id]`, `/people/[id]/exit` | `Page` with `Avatar` and `StatusBadge` beside the h1, `SectionCard` + `MetadataList` (Details, Contact), Direct reports card | No Leave or Onboarding card: the page has no read for them. Exit stays a calm page (Story 7) |
| Onboarding, Onboarding-Kabir | `/onboarding`, `/onboarding/[id]` | `DataList`, `ProgressBar` + "5/8", `StatusBadge` (Overdue), checklist in "To do · N" / "Done · N" groups | Overdue first (sorted in the page) |
| Assistant | `/assistant` | `ChatLayout`, `ChatMessageList`, `ChatMessage` + `ChatMessageBubble`, `ChatComposer` + `ChatComposerInput`, `ChatSystemMessage` (looking it up), sample questions as small `Button`s in the empty state | Same `askAction` and checks; links chosen by the server sit under each answer |
| LeaveSettings | `/leave-settings` and sub pages | `Page`, `SegmentedControl` (Leave types · N / Holidays · N), `DataList`, `Button` | |
| ActivityLog | `/activity-log` | `Page`, filters in one `Card` (`Selector`, `DateField`), `Table`, `Timestamp` (relative, full date on hover) | |
| SignIn | `/sign-in` | `WelcomePage` split page (`components/ui/page.tsx`): grainy accent picture (`public/sign-in-grain.svg` + `public/grain-tile.svg`) with the name and one line; right: `Heading`, one searchable `PersonPicker` (grouped "Sample people" / "Added by HR", one-line options with a small `Avatar`), primary `Button`, `Collapsible` "What you can try", `AlertDialog` for Reset demo data (same `resetDemoData`) behind a quiet `Link` | Same `signIn` action and `employeeId` field |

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
