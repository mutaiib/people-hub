# components/ui: the shared parts

Each part is built from Astryx components. Use a part before you build a new one. Screens and parts never write a native `<button>`, `<a>`, `<input>`, `<select>`, `<textarea>`, `<label>` or `<table>` (`tests/ui-consistency.test.ts` fails if they do). `<form>` and `<input type="hidden">` are the only native tags allowed.

| Part | File | Use it for |
|---|---|---|
| `Page`, `BackLink`, `WelcomePage` | `page.tsx` | The frame of every page: back link (arrow + where it goes), notice, date line (`eyebrow`), start slot (`media`, e.g. an avatar), title with `titleAside` (e.g. a status badge), one grey meta line (`help`), the `action` row. `width="form"` puts the body in a card. `WelcomePage` is the split sign-in page |
| `AppIcon` | `app-icon.tsx` | Every lucide icon, by name. Server components pass the name, never the icon (a function can't cross to the browser) |
| `SectionCard` | `section-card.tsx` | A card with a title, an optional count ("· 6") and a "See all" link |
| `StatusBadge` | `status-badge.tsx` | Every status: Pending, Approved, Rejected, Active, Onboarding, Exited, Overdue. Always a word |
| `PersonAvatar`, `PersonCell` | `person.tsx` | A grey initials avatar, alone or with the name as a link |
| `DateText` | `date-text.tsx` | The dates of a request or a task with "in 18 days" or "7 days overdue" under them |
| `ListRows` | `list-row.tsx` | A short list inside a card: avatar, middle, end part |
| `DataList` | `data-list.tsx` | A compact table with columns (`align: "end"` for numbers; actions right-aligned); stacked blocks with dividers on a phone |
| `ProgressLine` | `progress-line.tsx` | A thin bar with "5/8" |
| `RejectButton`, `ApproveButton` | `components/leave/approve-button.tsx` | The row actions of a waiting request |
| `EmptyList`, `NoResults`, `PageLoading`, `PageError` | `states.tsx` | Empty (a small icon and one line), no match, page-shaped loading skeletons (`list`, `form`, `detail`, `switch-list`, `cards-list`, `home`) and error states |
| `Notice` | `notice.tsx` | The message after an action: a dark toast with Undo after a save, a banner for a sensitive change |
| `InlineBanner` | `banner.tsx` | A warning or problem inside a screen |
| `FormActions`, `SubmitButton`, `ErrorSummary`, `useRequiredCheck` | `form.tsx` | `FormActions` is the only button row of a form: the main button first, Cancel second as a secondary button, stacked and full width on a phone; the main button keeps its label and width while it sends. `ErrorSummary` lists the problems; a problem with a `fieldId` is a link that moves focus to the field. `useRequiredCheck` checks required fields on Send and shows the same words as the server beside each field (put `onSubmit` on a `noValidate` form). A field with an error uses the Astryx field's own `status` prop |
| `Switch` | `switch.tsx` | The one switch or tab strip: each choice writes `?param=value` to the page address (Back and links return to it); an optional count sits in the label ("For you · 0"). Only this file imports the Astryx segmented control |
| `TextLink` | `link.tsx` | The one text link (see "Links and targets") |
| `LeaveStrip` | `leave-strip.tsx` | Leave as a picture: a Monday-to-Friday week, the coming weeks, or a year by month. Approved is filled, waiting is outlined, today is marked, a key and a text alternative say the same. It takes rows and reads nothing |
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

Help, error and count text is 13 px or more. The theme sets `--text-supporting-size` to 13 px, so `type="supporting"` is right. Do not set `text-xs` or a `size` of `sm` or smaller on `Text` or `Link`; `tests/ui-consistency.test.ts` fails if a file does (files that still do are listed in `SMALL_TEXT_NOT_YET`, and each group clears its own).

## Words every group uses

`VOCAB` in `text.ts` holds them: "days left" (never "available"), "Choose …" for an empty picker (never "Select …"), "Joined" for a past date and "Joins" for a coming one, "Working" and "On leave" only for today on My team, "Onboarding", "Active" and "Exited" only as a person's status.
