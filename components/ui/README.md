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
| `ErrorSummary`, `FormActions` | `form.tsx` | The problem list above a form and its submit and way back. A field with an error uses the Astryx field's own `status` prop |
| `DateField` | `date-field.tsx` | Every date input (the app's own calendar) |
| `PersonPicker` | `person-picker.tsx` | Every list of people (type to search); `groups` for named groups, `hasAvatars` for dense one-line options |
| `ConfirmStep` | `confirm-step.tsx` | A one-step confirmation |
| Menu | `components/shell/` + `nav-icons.tsx` | The sidebar: groups, icons, user card, Switch user |
| Formatting | `format.ts` | The only place that writes dates and numbers. `today.ts` gives the company's today on the server |
