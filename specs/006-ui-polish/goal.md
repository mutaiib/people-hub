# Goal: PeopleHub look, done by 3:00 PM IST (5 Dec 2026)

Design reference for this run (not kept in the repo): `/tmp/claude-1000/s/666022565014/scratchpad/design-reference/` (the `*.dc.html` names below).

Owner's target: every screen looks like the design in the design reference, is built from Astryx's own
components and templates, says little, shows data at a glance, and passes WCAG 2.2 AA at 1440 and
390 px. Only the look changes: no edits to `lib/`, `app/**/actions.ts`, `supabase/`, `scripts/`,
`evals/`; every read, action, permission and form field stays.

## The owner's asks today (each must be true on screen)

- O1. Simple, breathable, minimal and value-driven; little text, data shown as small visuals.
- O2. Astryx only, no native browser controls; Astryx's own helpers used (chat, shell, tables, templates).
- O3. Dates use the app's calendar (Astryx `DateInput`), never the browser's.
- O4. Person pickers are searchable (assign a manager, filters, move reports).
- O5. Half day appears only when start = end, bound to the dates; end can't be before start.
- O6. Managers see My team.
- O7. Sign in is the welcoming entry: minimal and modern.
- O8. Empty states: small icon + one line, not paragraphs.
- O9. Onboarding on Home: a gist, not a long list with tiny bars.
- O10. What's changed says something useful and links to it.
- O11. Headcount: departments are links; no extra text.
- O12. Leave cards compact, with a visual; leave on Home at a glance.
- O13. Approvals: a way back from "All waiting" (two-way switch).
- O14. No verbose section descriptions anywhere.
- O15. The design's small details copied (counts in titles, greeting + date line, header buttons, row anatomy).
- O16. Signed-in user row (initials, name, role) with My profile and Switch user in one standard menu, at the bottom of the left nav.
- O17. Loaders, pending buttons, toasts and the other small details (N1–N12).
- O18. Edge cases and undo work everywhere (covered by the QA pass in the main checkout).

## Timeline

| By (IST) | Who | Done means |
|---|---|---|
| 2:15 | Look builder | Tiers 1 and 2 below done and screenshotted; Tier 3 as far as it gets |
| 2:40 | Coordinator | Look merged with the rule work and QA fixes; newest pages restyled; all checks pass |
| 2:55 | Coordinator | Reset demo data; one walk-through per role; owner sees it on localhost |

## Rules for every screen (check each one against these)

**Build**
- G1. Astryx components and templates first (`npx astryx template`, `npx astryx component <Name> --dense`). A wrapper in `components/ui/` only when the same pattern repeats and Astryx lacks it.
- G2. No raw `button a input select textarea label table` (test enforces). Forms post the same server actions.

**Look** (tokens from UIKit.dc.html)
- G3. Theme from Astryx's stock neutral theme: white pages, light grey menu, the theme's radii. One calm PeopleHub accent only on links, the primary button and the active menu item. Status by Badge variant: Active/Approved green, Pending amber, Rejected/Overdue red, Onboarding/Exited grey. Destructive red only on destructive buttons. (Replaces the grey-only rule.)
- G4. Figtree, self-hosted. Page title 28–32/700 with tight tracking; card title 17–18/600 with a grey count ("Waiting for your approval · 6"); big figures 32–36/600 tabular; body 15; grey notes 13; badges 13/500. Numbers tabular, right-aligned in columns.
- G5. Spacing 8 / 12 / 16 / 24 / 32. Card padding 24 (16 on phone). Page padding 32 (16 on phone). Rows 12 px vertical with a 1px #E2E2E2 rule.

**Words**
- G6. A page has a title and at most one short line under it, only if it helps the user act. Sections have no description; use `InfoTip` if a rule must be explained.
- G7. Empty state = `EmptyState` with a small icon + one line (≤ 8 words) + at most one link.
- G8. Dates: "Wed 23 – Thu 24 Dec", year only when not this year; relative under it in grey ("in 18 days", "7 days overdue" in red). Times as `Timestamp` relative ("12 min ago").
- G9. Plain HR words; buttons say what they do ("Approve", "Send request", "Add employee").

**Behaviour**
- G10. Every action gives feedback: `Toast` (dark) with Undo where an undo exists; refusals as a field error or a short `Banner`.
- G11. Every list and page has loading (`Skeleton`), empty (G7) and error states.
- G12. Navigation is two-way: every switch, filter or drill-down has a visible way back (tabs, segmented control, breadcrumb or back link).

**Access** (WCAG 2.2 AA)
- G13. Text contrast ≥ 4.5:1 (3:1 for 24 px+). Status never by colour alone (badge has a word).
- G14. Keyboard: every control reachable in order, visible focus ring (2 px #111 with offset). `aria-label` on icon-only buttons. One `h1` per page, sections `h2`.
- G15. Phone (390): nothing scrolls sideways; tables become stacked rows; touch targets ≥ 44 px; menu in `MobileNav`.

## Visual direction (inspired, PeopleHub's own)

- V1. Icons: the theme's Lucide registry through `Icon` everywhere (menu, empty states, figure labels, step cards, back links); `lucide-react` declared in package.json; no hand-drawn SVG paths.
- V2. One shared page header: optional start slot (Avatar 56 on profiles), h1 + status Badge on one line, one grey meta line ("Engineer · Engineering · Joined 1 May 2024"), actions at the end of the row (secondary, then primary).
- V3. One shared back link (standalone Link + arrow icon) above the title on every drill-down page.
- V4. People's names are accent-coloured Links to their profile everywhere.
- V5. Figure cards: label (+ InfoTip if needed), big number, one grey note. HR Home: Waiting, Onboarding, Off this week, Headcount. My leave: one per type ("12 days left", "of 18 · 2 pending").
- V6. Tables may carry small inline bars (`ProgressBar` + value): headcount share, onboarding progress.
- V7. One filter row: search with icon, Selectors, SegmentedControl, then Table, then Pagination (page size left, pages right).
- V8. Profile: header V2; a figure card (leave left with used/pending/left bar) beside a "Details" MetadataList; below, full-width Requests and Reports cards with an entry count top right.
- V9. Sign in is a split page (Astryx login-split template). Left half (hidden on phone, a short band on top instead): a grainy image — a soft gradient in PeopleHub's accent with a fine film-grain texture, made locally as a static file in `public/` (an SVG with a gradient + `feTurbulence` noise, or a pre-rendered WebP), no external photo; the PeopleHub name and one line over it. Right half: "Sign in to PeopleHub", one searchable person `Selector` (avatar, name, role in each option) grouped "Sample people" and "Added by HR" (the second group only when there are any), a primary "Sign in" button, a short "What you can try" (collapsed), and "Reset demo data" as a quiet link at the bottom with its confirm step. Same server action and form fields as today.
- V10. Warnings: amber Banner, icon, bold one-line title, one grey line, link on the right.

## Density: dense and compact everywhere (owner, 5 Dec)

Follow `npx astryx docs layout/layout-spacing density`: pair density with one control size per region.
- D1. Make the theme denser with the Astryx theme editor (`npx astryx experimental theme editor` … "denser"), then look at it with its `--png` preview.
- D2. Every `Table`: `density="compact"` and `hasHover`; controls inside rows `size="sm"`; row height about 36–40 px.
- D3. Lists and card rows: 8 px vertical padding; avatars 24; one line per row where it fits (secondary text inline in grey, not stacked) — dates may keep the relative date under them only in tables that have room.
- D4. Filter bars, header actions and toolbars: `size="sm"` controls in one row. Forms: `size="md"`, 12 px between fields.
- D5. Type: body 14, notes 12–13, card titles 15–16/600, page title 22–24/700, big figures 24–28/600.
- D6. Figure cards compact: label, figure and note in about 80 px height.
- D7. Menu items 32 px tall, groups 8 px apart.
- D9. Sign-in person dropdown is dense too: one-line options (avatar 20, name, role in grey on the same line), about 32 px per option, group headings small, the list scrolls after about 8 people.
- D8. No empty space for its own sake: a card is as tall as its content; columns of cards end together where they can.

## Consistency (check every component and screen)

- C1. One spacing scale only (the theme's 4-px steps). Dense: card padding 16 desktop / 12 phone; gap between cards 16 / 12; header to first card 16; page padding 24 / 12.
- C2. Every card has the same anatomy: title row (title + count left, one link or action right), then content; no card without a title except figure cards.
- C3. Every list row has the same height and padding (12 px vertical) and the same divider; avatar size is the same in the same kind of row (28 in tables, 24 in compact lists).
- C4. Columns: the same column means the same width, alignment and format on every table (Employee = avatar + name link, left; Dates = short date + relative under; Days / counts = right-aligned tabular; Status = Badge; Actions = right-aligned, last). Headers in sentence case, same weight. No column wraps a short value; long text truncates with a Tooltip.
- C5. Buttons: one size per context (default in headers and forms, small in table rows); primary is always the last button in a group; at most one primary per view.
- C6. Forms: same label position, field width rules, gap between fields (16), and button row at the end (primary right on desktop, full width on phone).
- C7. The same thing is named and formatted the same way on every screen (dates, day counts "2 days", leave types, statuses, people).
- C8. Before stopping, walk every screen at 1440 and 390 and fix any spacing, alignment or column that differs from C1–C7.

## Small details (every screen, Tier 1 first)

- N1. **Page loaders:** every route has a `loading.tsx` whose `Skeleton` blocks match that page's real layout (header, cards, table rows), so nothing jumps when data arrives. No blank screen, no full-page spinner.
- N2. **Button pending:** every submit button shows a pending state while its action runs (`useFormStatus` → Astryx Button loading/`Spinner`, label "Approving…", "Sending…", "Saving…"), is disabled meanwhile (no double submit), and the row or card being acted on dims.
- N3. **Toasts for every action:** success in one line naming what happened ("Approved. Sara is off Wed 23 – Thu 24 Dec."), with Undo where the app has an undo (approval, task, holiday); errors as a red toast or field error; toasts auto-hide after about 5 s, pause on hover, are announced (`aria-live`), and sit bottom-centre on phone. Replace page-top notice banners with toasts except for warnings the user must read before acting.
- N4. **Inline loading:** the assistant shows a typing indicator; person pickers and search show a small `Spinner` in the field while they search; CSV download shows "Preparing…".
- N5. **Hover, focus, pressed:** table rows and clickable cards get a hover tint (#F4F4F4) and a focus ring; links underline on hover; buttons darken on hover (#3A3A3A for primary). Cursor pointer only on things that act.
- N6. **Tooltips:** every icon-only button has a `Tooltip` with its name; truncated names show the full name on hover (`Tooltip`), and full date on hover over relative dates.
- N7. **Motion:** short (150–200 ms) fades for toasts, dialogs, collapsibles and skeleton-to-content; none under `prefers-reduced-motion`.
- N8. **Page titles:** each page sets a browser tab title ("Approvals · PeopleHub").
- N9. **Error pages:** every route's `error.tsx` is a calm `EmptyState` with an icon, one line and "Try again"; 404 the same with "Go to Home".
- N10. **Counts stay true:** after an action, counts in section titles, the menu badge and the page line update with the list.
- N11. **Forms:** labels above fields, required marked once, help text only where needed, errors under the field in red with the field outlined, focus moves to the first error on submit, Enter submits, Esc closes dialogs.
- N12. **Scroll and focus after navigation:** new page starts at top with focus on its h1; after closing a dialog, focus returns to the button that opened it.

## Screens, element by element

### Tier 1

**Shell (all pages)** — `AppShell` + `SideNav` + `MobileNav` (templates shell-side-nav). Sidebar.dc.html.
1. Logo "PeopleHub", 16/700, top left.
2. User row pinned to the bottom of the nav (SideNav end content, divider above): `Avatar` sm initials, name, role in grey, chevron; a `DropdownMenu` opening upward with My profile and Switch user.
3. Groups: (none) Home, Dashboard is NOT built; "You": My leave, HR assistant; "Team" (or "Company" for employees): Approvals (count badge if the page already has it), My team (managers), People, Onboarding; "Admin" (HR): Leave settings, Activity log. `NavIcon` per item, active item filled grey #DADADA and bold.
4. Phone: top bar with logo + menu button; `MobileNav` sheet with the same groups.

**Sign in** — see V9 (split page). SignIn.dc.html for wording only.
1. Left/top: "PeopleHub" + one welcome line ("Pick someone to try the app as.").
2. People as `SelectableCard`s in a grid (2 columns desktop, 1 phone): avatar, name, role, one line of what they can try ("Approves his team's leave").
3. People added by HR: a smaller second group, same cards, collapsed after 4 (`Collapsible`).
4. "What you can try": 3–4 numbered steps, one line each, collapsed by default.
5. Reset demo data: quiet `Link`-style button at the very bottom; confirm in `AlertDialog` posting the same action.

**HR Home** — the HR Home design; dashboard-scorecard / dashboard-progress patterns.
1. Header: date line 14 grey ("Saturday, 5 December"), h1 "Good morning, Priya"; right: Apply for leave (secondary), Add employee (primary).
2. Two columns (2fr / 1fr), stacking on phone.
3. Left: "Waiting for your approval · N" card: rows = avatar+name (link to profile), type, dates + days · relative, Reject (link-button) + Approve (outline button); "See all" top right. Empty: G7 ("Nothing waiting for you").
4. Left: "My tasks · N": grouped Overdue / Next week / Later this month; row = round check button (`aria-label` "Mark as done: task for name"), task title link, person avatar + name, due + relative; first 6 shown, "Show N more".
5. Right: "Onboarding · N": overdue first, top 5; row = avatar, name, Overdue badge, `ProgressBar` (full width of row) + "5/8"; "See all".
6. Right: "Off this week" + date range: a 5-day week strip (Mon–Fri columns, avatars on their days, `AvatarGroup` when many), names listed under on phone. Empty: "Nobody's off this week".
7. Right: "Headcount": total 28/700 + "people"; one bar per department with count; each department links to People filtered by it. No explanatory text.
8. Right: "My leave · 2026": compact – one row per type: name, `ProgressBar` showing used / pending / left, "12 left" right-aligned; "Open" link.
9. "What's changed": grouped by kind with icon (person added, leave decided, checklist done…), repeats collapsed ("3 people added today"), `Timestamp`, each a link; max 5, "See all" to the Activity log (HR).

**Approvals** — Approvals.dc.html; Phone-Approvals.dc.html for 390.
1. h1 "Approvals" + grey count line ("6 waiting").
2. `SegmentedControl`: "For you" / "All waiting" (HR only), same page, keeps `?show=all`.
3. `Table`: Employee (avatar+name), Type, Dates (+ days · relative), Available (right), Also off (`AvatarGroup`), actions Reject + Approve (+ "Add a note" in a `DropdownMenu` or `MoreMenu`).
4. Phone: each request a card: name row, label/value pairs, Reject + Approve full-width pair.
5. After Approve: `Toast` "Approved. Sara is off Wed 23 – Thu 24 Dec." with Undo. Empty: G7.
6. Reject page: request summary card + required comment `TextArea` + Reject (destructive) + Cancel link back.

**My leave** — MyLeave.dc.html (+ Apply, Cancel).
1. Header: h1 "My leave", primary "Apply for leave".
2. Balances: one compact card per type in a row (3 on desktop, 1–2 on phone): type 15/600, big "12" + "days left", `ProgressBar` used/pending, one grey line why ("Company days for the year" / "Joined this year: …"), `Collapsible` "N requests use days".
3. Requests `Table`: Type, Dates + days, Status badge, Decision (who + note), action (Cancel / End early) as a link-button. Phone: stacked rows.
4. Apply page: one card, `FormLayout`: Type `Selector`, Start/End `DateInput`, Half day `Switch` (only when start = end), Reason `TextArea`; live summary line ("2 working days · 16 left after"), warnings as a small `Banner` before Send; primary "Send request", secondary Cancel back.
5. Cancel / End early: `AlertDialog`-style card: what happens in one line ("2 days go back to your balance"), destructive confirm, back link.

**HR assistant** — templates ai-chat / ai-chat-landing; Assistant.dc.html.
1. `ChatLayout` full height of content area; empty start: one line ("Ask about your leave, team or policies") + 3 sample questions as `Token`/chips that fill the composer.
2. `ChatMessageList` with `ChatMessage` user/assistant bubbles; links under answers as `Citation`s or small links, outside the text.
3. `ChatComposer` with `ChatComposerInput` + `ChatSendButton`; same server action and form fields.
4. Loading: typing indicator / `Skeleton` line. Error: `ChatSystemMessage`.

### Tier 2

**Manager Home** — Home-Manager.dc.html: header + Apply; "Waiting for your approval" (as HR Home 3); "My team" gist (avatars, who's off, next leave); "Off this week" strip; "My leave" compact; "What's changed" (team only).

**Employee / new-hire Home** — Home-Employee.dc.html: header + Apply; "My leave" compact with bars; "My requests" (last 3 with status); new hire: "Your onboarding" `ProgressBar` + next 3 tasks with links (contact task → My profile); "What's changed" (own only).

**My team** — MyTeam.dc.html: `Table` Name (avatar), Job title, Status badge, Next leave (date + relative), Off now marker; phone stacked; empty G7.

**People** — People.dc.html; template table-filter.
1. Header h1 "People" + count; HR: "Add employee" primary, "Download CSV" secondary.
2. Filter bar: search `TextInput` with icon, Department `Selector`, Status `SegmentedControl` or `Selector`; filters keep URL params; "Clear" link.
3. `Table`: Name (avatar + email under), Job title, Department, Manager, Status badge, Joined; `Pagination` if > page size. Phone stacked.
4. Add employee page: `FormLayout` two columns desktop (form-two-column template), person picker for manager with "will also become a Manager" note, new hire / already working `RadioList` when shown.

**Profile** — Profile.dc.html.
1. Header: `Avatar` 56 + name h1 + job title · department + Status badge; HR actions right: Edit, Exit (destructive, secondary), "See history".
2. `MetadataList` card: Email, Manager (link), Department, Join date, Phone, Emergency contact.
3. Cards: Leave (compact bars), Reports (avatars list), Onboarding (progress, if onboarding).
4. Exit page: what happens list (short), reports with "Move all to…" picker, destructive confirm.
5. Person's leave page (HR/manager): balances compact + requests table + Record leave / Approve / Reject.

**My profile** — same layout as Profile for oneself + inline "Your contact details" form (phone, emergency contact, Save) with `Toast`.

**Onboarding list** — Onboarding.dc.html: `Table` New hire (avatar), Joins / Joined, Manager, `ProgressBar` + "5/8", Overdue badge, Waiting for (avatars or names); overdue first.

**Checklist** — Onboarding-Kabir.dc.html: header with person + `ProgressBar`; tasks grouped by owner or due; row = check button, title (link where it has one), owner, due + relative, done by + when; Undo `Toast` after marking.

### Tier 3

**Leave settings** — LeaveSettings.dc.html: `TabList` "Leave types" / "Holidays"; types `Table` with days per year and year switch; holidays `Table` with add row (date + name) and remove with Undo.

**Activity log** — ActivityLog.dc.html: filters (who, about this person, kind, date range) in one bar; `Table` When (`Timestamp` + full date on hover), Who, What (sentence with links); `Pagination`.

## Done means

- Every Tier 1 and 2 element above is on screen as listed, in screenshots at 1440 and 390 in
  `specs/006-ui-polish/delivery/shots/look/`, and MAP.md names the Astryx parts per screen.
- G1–G15 hold on every screen shown. `npx vitest run`, `npm run lint`, `npx tsc --noEmit`,
  `npm run build` and `npx astryx doctor --built .` pass after the merge.
- Anything not done is listed with its screen and element.
