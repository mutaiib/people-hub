VERDICT: IN SCOPE

TEST-FIRST: not applicable. The fix only removes code from a test helper and adds no behaviour.

Batch 02r: fix round 1 of 002 batch 02. Only the fix was checked.

## The finding is fixed

`batch-02-auditor.md` item 1 (the unused "helper call" in `tests/helpers/fake-tx.ts`):

- The non-template call signature on `FakeHandle` and its comment are gone.
- The `FakeHelper` type is gone.
- The helper branch in `makeHandle()` is gone.
- No `FakeHelper`, `helper:` or `tx(<name>` call is left in `lib/`, `tests/` or `app/`.

## Nothing else changed in this round

- Compared with the file as I read it for batch 02, the only other edits are the two the builder declares: `first` is now typed `TemplateStringsArray` (`tests/helpers/fake-tx.ts:52`), and `isTemplate()`, used only by the removed branch, is gone. Both follow from the removal and trace to T009.
- By file time, `tests/helpers/fake-tx.ts` is the only file under `app/`, `components/`, `lib/` or `tests/` changed since my batch 02 verdict.
- `package.json` and the lock file are unchanged.

## Process

- Ticks are as in batch 02: T007 to T019, none added or removed.
- `specs/002-people/tasks.md` and `contracts/changes.md` also changed after my batch 02 verdict (both at 04:58:10, before the fix at 04:59:27). The builder report says these are not from this round. I did not judge them, and file times alone don't show who wrote them.
- No new commit: HEAD is still 59d5ad2.

## Not checked

- `npm test`, `lint` and `build` not re-run. The builder reports 797 passed, 2 skipped, and both others exit 0.
- `specs/002-people/delivery/batch-02r-builder.md` does not exist. I used section 7 of `batch-02-builder.md`, which your message also names.
- `.env*` files and `.delivery/` not opened. One command of mine that would have read the planner report times and the delivery log was denied and did not run.
