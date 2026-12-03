# Doc amendment A7: planner report

Date: 2026-12-04. Decision: `delivery/log.md`, coordinator at 01:48 (T049 open points).
Sources: `delivery/batch-15-builder.md`, section 5 table (rows 1, 2, 3, 9) and
`delivery/batch-15-reviewer.md`, finding 2.

**Done:** `contracts/routes.md` has the new text, `spec.md` has one added sentence (FR-006), and
`tasks.md` has one new task, T049a (not `[Rule]`). I ticked nothing and committed nothing. There
are now 58 tasks.

**Analyze:** no critical finding. One choice of mine needs a yes or no (W1).

Paths are inside `specs/001-foundation/`.

## 1. Changes to `contracts/routes.md`

### #1 Refusal text (Actions table, `contracts/routes.md:85`)

```diff
-… back to `/sign-in` with "That person can't sign in." |
+… back to `/sign-in` with "That person can't sign in. Choose someone else." |
```

### #3 Narrow windows (under "Every signed-in page shows", `contracts/routes.md:41-42`)

```diff
+On a narrow window, all four sit behind the design system's menu button. One press or Enter
+opens it.
```

"All four" are the app name, the name and role, the menu, and "Switch user". I include the app
name on purpose: in `components/shell/shell.tsx:23` it is the header of the side menu, so it most
likely hides with the rest. The builder's row 3 does not say either way. See W2.

### #2 Tab titles (new section, `contracts/routes.md:44-56`, with the two rules at `:55-56`)

| Page | Tab title |
|---|---|
| `/sign-in` | "Sign in · PeopleHub" |
| A section page | The section's title, for example "People · PeopleHub" or "Home · PeopleHub" |
| Unknown address | "Page not found · PeopleHub" |

Two rules follow the table:

- A page that shows "You don't have access to this" or "Something went wrong" keeps the title of
  its address.
- The screen that replaces the whole app after a crash is titled "PeopleHub".

### #9 and reviewer finding 2 (new section, `contracts/routes.md:58-64`)

- While a page loads, the loading screen carries the text "Loading" for screen readers only.
- Text that Astryx supplies itself is allowed and is not listed word for word: "Skip to content",
  the labels of the navigation and its menu button, and the "Loading" a busy button speaks.

This is the line the reviewer asked for. It also settles, for later batches, that Astryx's own
text does not break the rule "screen text comes from `contracts/routes.md`" (`tasks.md:30`).

## 2. Change to `spec.md`

Only #3 changes what the spec promises. FR-006 (`spec.md:172-174`):

```diff
 - **FR-006**: Every signed-in page MUST show the app name, the signed-in person's name and their
-  role.
+  role. On a narrow window, these MAY sit behind one menu button, together with the menu and
+  "Switch user".
```

The spec does not quote the refusal text, and it says nothing about tab titles or loading
screens. So #1, #2 and #9 need no spec change. They serve Principle VIII (plain words, WCAG 2.2
AA), which the spec already carries.

## 3. New task T049a (`tasks.md:174`, right after T049)

In short (the file has the full text):

1. `app/sign-in/page.tsx`: the refusal reads "That person can't sign in. Choose someone else."
   This replaces the text in ticked T028.
2. Tab titles: a title template in `app/layout.tsx` (`'%s · PeopleHub'`, default "PeopleHub"); a
   `metadata` export on the sign-in page, on `app/not-found.tsx`, and on each of the eight section
   pages, which take their title from `SECTIONS` and do not type it again.
3. Both `loading.tsx` files: "Loading" inside Astryx's `VisuallyHidden`, as a block element with
   `role="status"`. Astryx has this component; I looked it up.

Done-checks:

- `npm test`, `npm run lint` and `npm run build` pass.
- `grep -rn "can't sign in" app components` prints one line, ending "Choose someone else."
- On a production build the tab shows "Sign in · PeopleHub", the eight section titles as Priya,
  and "Page not found · PeopleHub" on `/nothing-here`.
- Both loading files show "Loading" in the accessibility tree, or in the code where the loading
  screen cannot be caught in a browser.

Two guard rails in the task:

- On the section pages, add only the `metadata` export. Do not touch the `authorize` call.
- Do not edit `app/(app)/[...rest]/page.tsx`. It is a `[Rule]` file (T034). If the unknown address
  does not take its title from `app/not-found.tsx`, stop and report.

Why not `[Rule]`: it changes text, titles and a loading label. It touches no permission, no
sign-in logic and no data access. That matches the coordinator's instruction.

Other edits in `tasks.md`: the count line says 58 tasks and "Polish 10" (`tasks.md:316`), and
FR-006's coverage row now lists T049a.

## 4. `/speckit-analyze` result

Run on the changed files. It reads only. I skipped its optional commit hooks.

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| W1 | Underspecification, a choice | MEDIUM | `contracts/routes.md:55-56` | The decision said "each page's title is its heading". A refused page's heading is "You don't have access to this", but I kept the address's title there (for example "Activity log · PeopleHub"). The other way needs each page to work out its title after the permission check, which means new code beside every guard call | Keep as written. Say so if the tab should read "You don't have access to this · PeopleHub"; that would be `[Rule]`-adjacent work |
| W2 | Not verified | MEDIUM | `contracts/routes.md:41-42`, `spec.md:172-174` | Nobody has recorded whether the app name stays visible at 320px. I wrote the docs so that either answer passes | T049a's browser check can note it. No doc change needed either way |
| W3 | Inconsistency | LOW | `tasks.md:110` (T028), `app/sign-in/page.tsx:21` | Until T049a runs, the code and ticked T028 carry the old refusal text | Closed by T049a, which names T028 |
| W4 | Underspecification | LOW | `quickstart.md`, section 4 | The walkthrough does not say which window width to use, and has no line for tab titles or the narrow menu. SC-002 ("see their own name, role and menu") is met at desktop width, and behind the menu button on a narrow one | No change. T049a checks the titles once; T048's rule keeps the text matched |
| W5 | Process | LOW | `spec.md:172-174` | FR-006 changed by a coordinator decision, not through `/speckit-clarify`. It loosens a MUST for narrow windows | For the owner to see in the phase summary. It is a spec change before the code relied on it, which Principle I asks for |
| W6 | Deferred | LOW | `delivery/batch-15-builder.md`, row 10 | After "Try again" fails again, focus drops to the top and nothing visibly changes. The coordinator deferred it to the design pass | No doc change. It belongs in `parking-lot.md` if it is not there |

No finding on duplication, ambiguity or placeholders.

| Check | Result |
|---|---|
| Requirements (FR and SC) | 30, all with at least one task (100%) |
| Tasks | 58, each ID used once (T049a is new). 50 ticked, none by me |
| `[Rule]` tags | T049a untagged, and it fits none of the `AGENTS.md` list. It is told not to touch the one `[Rule]` file near it |
| Constitution | Principle VIII: three accessibility gaps closed (a next step in the error text, page titles, a spoken loading state). No principle weakened |
| Screen text | Every new string is now in `contracts/routes.md`: the refusal, three kinds of tab title, "Loading" |
| New dependency, file, route, table, column | None |
| Critical / High / Medium / Low | 0 / 0 / 2 / 4 |

## 5. Next steps

1. Coordinator: yes or no on W1.
2. Batch 16: T049a on Sonnet.
3. `batch-plan.md` (the coordinator's file) needs T049a.
