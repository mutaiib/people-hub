# components/ui: the shared parts

Each part is built from Astryx components. Use a part before you build a new one. Screens and parts never write a native `<button>`, `<a>`, `<input>`, `<select>`, `<textarea>`, `<label>` or `<table>` (`tests/ui-consistency.test.ts` fails if they do). `<form>` and `<input type="hidden">` are the only native tags allowed.

| Part | File | Use it for |
|---|---|---|
| `Page`, `BackLink`, `WelcomePage` | `page.tsx` | The frame of every page: back link (arrow + where it goes), notice, date line (`eyebrow`), start slot (`media`, e.g. an avatar), title with `titleAside` (e.g. a status badge), one grey meta line (`help`), the `action` row. `width="form"` puts the body in a card. `WelcomePage` is the split sign-in page |
| `AppIcon` | `app-icon.tsx` | Every lucide icon, by name. Server components pass the name, never the icon (a function can't cross to the browser) |
| `SectionCard`, `SeeAllLink` | `section-card.tsx`, `see-all-link.tsx` | A card with a title, an optional count ("· 6") and a small up-right arrow beside the title that opens the full page: `href` + `linkLabel` ("Open My leave", spoken and a tooltip; `seeAll={{ label, href }}` still works). 24 px target, visible focus ring. There is no "See all" at the bottom |
| `StatusBadge` | `status-badge.tsx` | Every status: Waiting for approval (or Waiting), Approved, Rejected, Active, Onboarding, Exited, Overdue. Always a word |
| `PersonAvatar`, `PersonCell` | `person.tsx` | A grey initials avatar, alone or with the name as a link |
| `DateText` | `date-text.tsx` | The dates of a request or a task with "in 18 days" or "7 days overdue" under them |
| `ListRows` | `list-row.tsx` | A short list inside a card: avatar, middle, end part |
| `DataList` | `data-list.tsx` | A compact table with columns (`align: "end"` for numbers; actions right-aligned); stacked blocks with dividers on a phone |
| `ProgressLine` | `progress-line.tsx` | A thin bar with "5/8" |
| `RejectButton`, `ApproveButton` | `components/leave/approve-button.tsx` | The row actions of a waiting request |
| `EmptyList`, `NoResults`, `PageLoading`, `PageError` | `states.tsx` | Empty (a small icon and one line), no match, page-shaped loading skeletons (`list`, `form`, `detail`, `switch-list`, `cards-list`, `home`) and error states |
| `Notice` | `notice.tsx` | The message after an action: a dark toast with Undo after a save, a banner for a sensitive change |
| `InlineBanner` | `banner.tsx` | A warning or problem inside a screen |
| `FormActions`, `SubmitButton`, `ErrorSummary`, `useRequiredCheck` | `form.tsx` | `FormActions` is the only button row of a form (`isDisabled` + `reason` turn the main button off and show why, in space that is always kept): the main button first, Cancel second as a secondary button, stacked and full width on a phone; the main button keeps its label and width while it sends. `ErrorSummary` lists the problems; a problem with a `fieldId` is a link that moves focus to the field. `useRequiredCheck` checks required fields on Send and shows the same words as the server beside each field (put `onSubmit` on a `noValidate` form). A field with an error uses the Astryx field's own `status` prop |
| `Switch` | `switch.tsx` | The one switch, for views and filters inside a section: each choice writes `?param=value` to the page address (Back and links return to it); an optional count sits in the label ("For you · 0"). Only this file imports the Astryx segmented control. A change of view drops the one-time parameters (`ONE_TIME_PARAMS` in `one-time.ts`) |
| `PageTabs` | `page-tabs.tsx` | Tabs for a page's main sections (Leave settings: Leave types, Allocations, Holidays). Each tab is a link to `?tab=`; build its `href` with `viewHref()` from `one-time.ts`, which drops the one-time parameters. Tabs for main sections, `Switch` for views and filters inside a section |
| `ONE_TIME_PARAMS`, `withNonce`, `withoutOneTime`, `viewHref` | `one-time.ts` | The address parameters that belong to one message (`notice`, `request`, `approved`, `refused`, `why`, `date`, `n`). A dialog's save redirects through `withNonce`, so a second save of the same kind still closes the dialog and shows its toast |
| `TextLink` | `link.tsx` | The one text link (see "Links and targets") |
| `LeaveStrip` | `leave-strip.tsx` | Leave as a picture: a Monday-to-Friday week, the coming weeks, or a year as twelve small month calendars. Approved is filled, waiting is outlined, today is marked, a key and a text alternative say the same. It takes rows and reads nothing |
| `LeaveMeter`, `LeaveMeterKey` | `leave-meter.tsx` | Days left, waiting and used as one bar, with "16 left of 18" beside it (`showNumber`) and a `small` size for one row |
| `DateField` | `date-field.tsx` | Every date input (the app's own calendar). `marks` dims weekends and puts a dot and a spoken label on holidays and booked days |
| `PersonPicker` | `person-picker.tsx` | Every list of people (type to search); `groups` for named groups, `hasAvatars` for dense one-line options |
| `ConfirmStep` | `confirm-step.tsx` | A one-step confirmation |
| Menu | `components/shell/` + `nav-icons.tsx` | The sidebar: groups, icons, user card, Switch user |
| Formatting | `format.ts` | The only place that writes dates and numbers. `today.ts` gives the company's today on the server |

## Links and targets (Story 11, check 13)

- A link inside a sentence is underlined (`<TextLink inSentence>`).
- A link that stands alone ("See all", "Open", a name in a row) shows its underline on hover and focus (`<TextLink>`).
- Every link and button is 24 px or more tall and wide at 390 px. `TextLink` does this; a button keeps Astryx's own size.
- Approve and Reject use the `decision` size: `<SubmitButton size="decision">`, or wrap another button in `<DecisionTarget>`. They are 44 px tall at 390 px.
- A click never moves what is already on screen: counts, help lines, messages and pending buttons keep their space (`Page help=""`, `Notice reserve`, `SubmitButton` keeps its label).

## Text sizes

Body text is 16 px; help, error and count text is 14 px or more. The theme sets `--text-supporting-size` to 14 px, so `type="supporting"` is right. Do not set `text-xs` or a `size` of `sm` or smaller on `Text` or `Link`; `tests/ui-consistency.test.ts` fails if a file does (files that still do are listed in `SMALL_TEXT_NOT_YET`, and each group clears its own).

## Words every group uses

`VOCAB` in `text.ts` holds them: "days left" (never "available"), "Choose …" for an empty picker (never "Select …"), "Joined" for a past date and "Joins" for a coming one, "Working" and "On leave" only for today on My team, "Onboarding", "Active" and "Exited" only as a person's status.

## Small actions in a dialog (Story 11, check 18)

`ActionDialog` (`action-dialog.tsx`) opens a small action over the page the person is on. It has no route of its own: the old page for the action is deleted. Astryx's dialog gives the focus trap, Escape, the visible title and focus back to the button; on a phone it is a full-height sheet with a 44 px close button.

To turn an old action page into a dialog:

1. Keep the form component. Drop the `Page` frame and the Cancel link from it (the dialog has its own close button; `FormActions` without `cancelHref` is the single button).
2. Put the button where the page links to the action today:
   `<ActionDialog title="Reject this request" trigger={{ label: "Reject", variant: "destructive" }}><RejectForm … /></ActionDialog>`
3. The form lives inside the dialog only while it is open, so it starts empty each time. Pass the row's data as props, not from the address.
4. Delete the old page, its `loading.tsx`/`error.tsx`, and every link or redirect that pointed at it.

What the server action must return (a `useActionState` result, as the forms already do):

- **On a problem, return state, never redirect.** `{ values, fieldErrors, formError }` renders inside the dialog with `ErrorSummary` and the field `status`. The dialog stays open and keeps what was typed.
- **On success, return `{ ok: true }` and do not redirect.** The form calls `useCloseWhen(state.ok)`, which closes the dialog. Call `revalidatePath` (and `redirect` only to a different page) so the page underneath shows the result. A message for the person goes through `?notice=` or a toast, as before: a `redirect` back to the same page with `?notice=` is fine because it closes the dialog by leaving the form (the dialog is unmounted with the page state kept by Next; if it stays open, use `useCloseWhen`).
- The server still runs `can()` and the transaction. Showing the button only hides what the server refuses.

Nothing on the page moves when the dialog opens or closes: the button keeps its place and the page keeps its scroll position.
