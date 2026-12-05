# components/ui: the shared parts

Each part is built from Astryx components. Use a part before you build a new one. Screens and parts never write a native `<button>`, `<a>`, `<input>`, `<select>`, `<textarea>`, `<label>` or `<table>` (`tests/ui-consistency.test.ts` fails if they do). `<form>` and `<input type="hidden">` are the only native tags allowed.

| Part | File | Use it for |
|---|---|---|
| `Page`, `BackLink` | `page.tsx` | The frame of every page: breadcrumbs (`breadcrumbs`, built with `crumbs.ts`; a phone shows only the step back) or a back link (arrow + where it goes), notice, date line (`eyebrow`), start slot (`media`, e.g. an avatar), title with `titleAside` (e.g. a status badge), one grey meta line (`help`), the `action` row. `width="form"` puts the body in a card. The sign-in page has its own split layout (`components/sign-in/sign-in-layout.tsx`) |
| `AppIcon` | `app-icon.tsx` | Every lucide icon, by name. Server components pass the name, never the icon (a function can't cross to the browser) |
| `SectionCard` | `section-card.tsx` | A card with a title and an optional count ("· 6"). With `href` + `linkLabel` the title itself is the link to the full page (underlined on hover and focus, `linkLabel` as its tooltip); no arrow icons (check 39). There is no "See all" at the bottom |
| `StatusBadge` | `status-badge.tsx` | Every status: Waiting for approval (or Waiting), Approved, Rejected, Active, Onboarding, Exited, Overdue. Always a word |
| `PersonAvatar`, `PersonCell` | `person.tsx` | An initials avatar on a soft colour that stays the same for the same name (`person-colour.ts`), alone or with the name as a link |
| `DateText` | `date-text.tsx` | The dates of a request or a task with "in 18 days" or "7 days overdue" under them |
| `DataList` | `data-list.tsx` | A compact table with columns (`align: "end"` for numbers; actions right-aligned); stacked blocks with dividers on a phone. `lead` adds a narrow first column with its own header (tick boxes); `actionHeader` heads the action column. On a phone both headers sit over the list. A column's `width` or `actionWidth` fixes the layout, so rows leaving or another list never move a column |
| `ApproveButton` | `components/leave/approve-button.tsx` | Approve on a waiting request, beside Reject: `request={requestFacts(row)} from="approvals" \| "approvals_all" \| "home" \| "person"`, Reject as its child. It opens a short confirm: the request, "Not enough days" when `leftAfter` is below zero, an optional note, then Approve and Cancel |
| `SelectAll`, `TickBox`, `ApproveSelectedButton` | `components/leave/approval-batch.tsx` | Approve selected, inside an `ApprovalBatch`: the tick column's header selects all (a dash when some are ticked); the action column's header holds "Approve selected (n)", off until a box is ticked, with the reason for a screen reader |
| `EmptyList`, `NoResults`, `PageLoading`, `PageError` | `states.tsx` | Empty (a small drawing from `empty-art.tsx` and one line), no match, page-shaped loading skeletons (`list`, `form`, `detail`, `switch-list`, `cards-list`, `home`) and error states |
| `Notice` | `notice.tsx` | The message after an action, as a toast in the `LayerProvider` viewport (`app/providers.tsx`): one with Undo stays until closed, the others close after about 6 seconds. It takes no room in the page |
| `InlineBanner` | `banner.tsx` | A warning or problem inside a screen |
| `FormActions`, `SubmitButton`, `ErrorSummary`, `useRequiredCheck` | `form.tsx` | `FormActions` is the only button row of a form: the main button first, Cancel second as a secondary button (`cancelLabel` + `cancelHref`; none in a dialog), stacked and full width on a phone; the main button keeps its label and width while it sends. Under the buttons is a line whose space is always kept: why the main button is off (`isDisabled` + `reason`), and after Send the `problems` ("3 fields need attention: Manager, Role, Department"), each field name a link to its field. Focus moves to the first field with a problem and a screen reader hears the line, so nothing above the buttons moves (check 15). Pass `answer` (the action's state) so this happens again on each answer. `ErrorSummary` is for a refusal where only the message is left (the form is gone, or holds one button). `useRequiredCheck` checks required fields on Send and shows the same words as the server beside each field (put `onSubmit` on a `noValidate` form). A field with an error uses the Astryx field's own `status` prop, which the summary line finds by `aria-invalid` |
| `Switch` | `switch.tsx` | The one switch, for views and filters inside a section: each choice writes `?param=value` to the page address (Back and links return to it); an optional count sits in the label ("For you · 0"). Only this file imports the Astryx segmented control. A change of view drops the one-time parameters (`ONE_TIME_PARAMS` in `one-time.ts`) |
| `MoreMenu` | `more-menu.tsx` | The "More" menu in a page header: rarer actions as links (Record exit…) beside the main buttons |
| `PersonPage` | `components/people/person-page.tsx` | The one frame of a person's pages: avatar, name, status and job line are the same on Profile and Leave; only the right-hand buttons and the body change. A profile has no tabs: a "Leave and days left" button opens the leave page, whose breadcrumbs lead back |
| `PageTabs` | `page-tabs.tsx` | Tabs for a page's main sections (Leave settings: Leave types, Allocations, Holidays; My leave: Waiting, Coming, Past, Calendar, with counts). Each tab is a link to `?tab=`; build its `href` with `viewHref()` from `one-time.ts`, which drops the one-time parameters. Tabs for main sections, `Switch` for views and filters inside a section |
| `ONE_TIME_PARAMS`, `withNonce`, `withoutOneTime`, `viewHref` | `one-time.ts` | The address parameters that belong to one message (`notice`, `request`, `approved`, `refused`, `why`, `date`, `n`). A dialog's save redirects through `withNonce`, so a second save of the same kind still closes the dialog and shows its toast |
| `TextLink` | `link.tsx` | The one text link (see "Links and targets") |
| `AppLink` | `app-link.tsx` + `view-scroll.ts` | The link every Astryx link renders (`app/providers.tsx`). A link that stays on the same page and changes only the view (a tab, a switch, a month, a filter, a notice) keeps the scroll; turning a list's page starts at its top. A new page opens at its top (`components/shell/scroll-reset.tsx`) |
| `ViewSwitch` | `view-switch.tsx` | The one switch between a screen's default view of leave and its Calendar view, kept in the address as `?view=calendar` |
| `ListPager` | `list-pager.tsx` | The one pager under every list: "1–10 of 147" with Previous and Next, and a size picker on People. Page and size live in the address |
| `LeaveCalendar`, `CalendarShell` | `leave-calendar.tsx`, `calendar-shell.tsx`, `calendar-nav.ts` | A month of leave, always six weeks tall, with holidays named; the month line (‹ Month ›, the count, Today) and the `?month=` addresses |
| `DayTip`, `RovingGrid` | `day-tip.tsx`, `roving-grid.tsx`, `day-lines.ts` | A day's tip (the date, then the holiday and each person's leave) on hover, focus and tap; a calendar's days as one tab stop, moved with the arrow keys |
| `LeaveDonut`, `DonutLegend` | `leave-donut.tsx` | Days left as a ring (left, waiting striped, used grey), with a spoken text and its key |
| `AnimatedCount` | `animated-count.tsx` | A number that fades in its new value, in a fixed width, so nothing beside it moves |
| `StopPage` | `stop-page.tsx` | The one layout of a page that stops the person: no access and not found |
| `LeaveStrip` | `leave-strip.tsx` | Leave as a picture: a Monday-to-Friday week or the coming weeks. Approved is filled, waiting is outlined, today is marked, a key and a text alternative say the same. It takes rows and reads nothing |
| `LeaveMeter`, `LeaveMeterKey` | `leave-meter.tsx` | Days left, waiting and used as one bar, with "16 left of 18" beside it (`showNumber`) and a `small` size for one row. The bar has a spoken text ("Casual: 4 left, 2 waiting, 0 used, of 6"); a card whose words say it needs no key |
| `DateField` | `date-field.tsx` | Every date input (the app's own calendar). `marks` dims weekends and puts a dot and a spoken label on holidays and booked days |
| `PersonPicker` | `person-picker.tsx` | Every list of people (type to search); `groups` for named groups, `hasAvatars` for dense one-line options |
| Menu | `components/shell/` + `nav-icons.tsx` | The sidebar: groups, icons, user card, Switch user |
| Formatting | `format.ts` | The only place that writes dates and numbers. `today.ts` gives the company's today on the server |

## Links and targets (Story 11, check 13)

- A link inside a sentence is underlined (`<TextLink inSentence>`).
- A link that stands alone ("See all", "Open", a name in a row) shows its underline on hover and focus (`<TextLink>`).
- Every link and button is 24 px or more tall and wide at 390 px. `TextLink` does this; a button keeps Astryx's own size.
- Approve and Reject use the `decision` size: `<SubmitButton size="decision">`, or wrap another button in `<DecisionTarget>`. They are 44 px tall at 390 px.
- A click never moves what is already on screen: counts, help lines, messages and pending buttons keep their space (`Page help=""`, a `Notice` is a toast, `FormActions` shows problems under the buttons, `SubmitButton` keeps its label).

## Text sizes

Body text is 16 px; help, error and count text is 14 px or more. The theme sets `--text-supporting-size` to 14 px, so `type="supporting"` is right. Do not set `text-xs` or a `size` of `sm` or smaller on `Text` or `Link`; `tests/ui-consistency.test.ts` fails if a file does (files that still do are listed in `SMALL_TEXT_NOT_YET`, and each group clears its own).

## Words every group uses

`VOCAB` in `text.ts` holds them: "days left" (never "available"), "Choose …" for an empty picker (never "Select …"), "Joined" for a past date and "Joins" for a coming one, and "Waiting for approval" (or "Waiting"), never "Pending". "Working" and "On leave" are used only for today on My team, and "Onboarding", "Active" and "Exited" only as a person's status (`STATUS_LABELS`).

## Small actions in a dialog (Story 11, check 18)

`ActionDialog` (`action-dialog.tsx`) opens a small action over the page the person is on. It has no route of its own: the old page for the action is deleted. Astryx's dialog gives the focus trap, Escape, the visible title and focus back to the button; on a phone it is a bottom sheet as tall as its content, kept above the on-screen keyboard, with a 44 px close button (`app/globals.css`). The confirms (Reset demo data, Exit, Move all) are phone sheets too, with Cancel and the main button side by side.

To turn an old action page into a dialog:

1. Keep the form component. Drop the `Page` frame and the Cancel link from it (the dialog has its own close button; `FormActions` without `cancelLabel` and `cancelHref` is the single button).
2. Put the button where the page links to the action today:
   `<ActionDialog title="Reject this request" trigger={{ label: "Reject", variant: "destructive" }}><RejectForm … /></ActionDialog>`
3. The form lives inside the dialog only while it is open, so it starts empty each time. Pass the row's data as props, not from the address.
4. Delete the old page, its `loading.tsx`/`error.tsx`, and every link or redirect that pointed at it.

What the server action must return (a `useActionState` result, as the forms already do):

- **On a problem, return state, never redirect.** `{ values, fieldErrors, formError }` renders inside the dialog: the field `status`, and the line under the buttons from `FormActions`. A `formError` that leaves nothing to fix replaces the form with `ErrorSummary`. The dialog stays open and keeps what was typed.
- **On success, redirect to the page the dialog opened on (`from`, checked against the action's fixed list) with `?notice=`.** The dialog closes itself when the page address changes, and the notice shows as a toast.
- The server still runs `can()` and the transaction. Showing the button only hides what the server refuses.

Nothing on the page moves when the dialog opens or closes: the button keeps its place and the page keeps its scroll position.
