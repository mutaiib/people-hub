VERDICT: PASS

TEST-FIRST: FAILS FOR THE RIGHT REASON (T066 B5 scanner self-tests; I re-ran them myself)

# Batch 04r: reviewer report (002-people), fix round 1

Scope: T068 and the B5 code changes (T008, T010, T019, T031, T066), plus my two batch 04 findings.
Reviewer: Opus 5.5.

**Where the builder report is.** `batch-04r-builder.md` doesn't exist. The fix is written up in
`specs/002-people/delivery/batch-04-builder.md` section 8, and that's the only part of that folder
I opened. This round's changes sit in the same working tree as batch 04's, which isn't committed
yet. I looked at the files section 8 names, against the B5 lines in tasks.md.

## 1. What I checked

- `npm test`: **27 files, 868 passed, exit 0.** That's 866 plus the 2 new scanner self-tests.
  `npm run lint`: **exit 0.** I didn't run the build; the builder reports it passed.
- [Rule] on Opus: the builder report says one fresh Opus subagent did all the B5 code. T068 isn't
  a [Rule] task, and the builder (Sonnet) did it.

## 2. Results

| Item | What the task says | What I found | Result |
|---|---|---|---|
| T068 | Four `"use client"` `error.tsx` files (`new`, `[id]/edit`, `[id]/exit`, `[id]/contact`). Each takes the same props as `app/(app)/error.tsx` and renders its default export, with no text or layout of its own. | All four are identical. Each imports `SectionError` from `@/app/(app)/error` and renders `<SectionError {...props} />` with `Parameters<typeof SectionError>[0]`. They have no text, so "Something went wrong" and "Try again" stay in one file. The three `[id]` folders hold only `error.tsx`, which is allowed. The builder's browser proof shows "Something went wrong", not "We can't load the directory.", and the temporary `throw` is gone (`new/page.tsx` starts with `authorize`). plan.md now lists the four files. | OK. **This closes my batch 04 finding 5.1.** |
| T066 (B5) | `({ employeeId: id })` and `({ managerId: m })` fail; self-tests first | `boundNames` now returns each element's property name (a name or a quoted string) as well as its bound name, at any depth. There are two new self-tests. `listDirectory(grant, { q, departmentId, status })` still passes, because none of its names is an id name. | OK |
| T008/T010 (B5) | `LogEntry` moved unchanged to `lib/domain/change-log.ts`; `write.ts` and `write.test.ts` import it from there | The type moved word for word. `write.ts` imports it, and the test's import line changed. | OK |
| T010 (B5, comment) | The `saveChange` comment says it checks the grant | It now says so (`write.ts:42–48`). The code is unchanged, apart from B4's one line. | OK |
| T019 (B5) | Export the `none` reading | `NO_MANAGER` and `readManagerId` are exported (`employee-input.ts:72–80`). `checkEmployeeInput` uses `readManagerId`. | OK |
| T031 (B5) | Import `LogEntry` from `change-log` and the `none` reading from `employee-input`; nothing from `lib/data/`; tests unchanged | Its imports are now only from `lib/domain/*` and `lib/types`. A search for `@/lib/data` in non-test files under `lib/domain/` finds nothing. `people-decisions.test.ts` has no changes, and it passes. | OK |
| My batch 04 finding 5.2 (the form imports `FormState` from `actions.ts`) | — | research.md §7 now allows it (B5: "a form may import the `FormState` type from `app/(app)/people/actions.ts` (task T036)"). | Closed by the doc. No code change needed. |

## 3. Test-first, re-run by me

In a scratch copy (HEAD plus this round's code), I put back the scanner's `boundNames` exactly as
it was before B5, which reads bound names only, and ran the current `target-source.test.ts`.
Result: **2 failed, 9 passed.** The failures were the two B5 self-tests, with `expected [] to
deeply equal [ 'a({ employeeId: id })' ]` and `[ 'b({ managerId: m })' ]`. That matches the
builder's output. Right reason: the old scanner ignores property names. I made no change to the
working tree, and I deleted the copy afterwards.

The `LogEntry` move and the `none` reading change no behaviour, and the tests that already existed
pass without any change to their checks. That's the proof the task asks for.

## 4. Findings

None.

## 5. Notes

- Builder deviation: the scanner also counts a quoted property name (`{ "employeeId": id }`). No
  test covers that. It's a stricter reading of the same rule, so I accept it.
- The B5 scanner is now stricter than the parameter's bound name. A future function that
  destructures form input such as `{ managerId: chosen }` in `people-changes.ts` would be flagged.
  The contract's signatures take `input` whole (`editEmployee(grant, input)`), so this shouldn't
  happen. If it does, the fix is to take `input` whole, not to loosen the check.
