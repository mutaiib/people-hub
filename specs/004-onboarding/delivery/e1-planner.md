# Amendment E1 (planner): the task target type gets a name

Docs only. No code changed.

## Ruling

Coordinator, `delivery/log.md`, batch 01 question: `lib/domain/permissions.ts:132` holds the words
`kind: "onboarding_task"` in a type, so T005's text check flags it. Option B is chosen. The check
stays strict.

## What changed

| File | Change |
|---|---|
| `contracts/permissions.md`, "Rules" | New last rule (E1): `lib/types.ts` exports `type OnboardingTaskTarget = Extract<Target, { kind: "onboarding_task" }>`. `canCompleteTask` takes that type. The check still fails on the words anywhere outside `lib/auth/guard.ts` and `lib/types.ts`. |
| `tasks.md`, T005 | Says no other file is skipped, so the check fails on `lib/domain/permissions.ts` until T006 changes that line. |
| `tasks.md`, T006 | Adds the export in `lib/types.ts` and the one-line change to `canCompleteTask`'s `task` parameter. Nothing else in `permissions.ts` changes. |

## For the builder

- Both tasks are `[Rule]`: Opus subagent, same batch.
- T005 first: the check goes red on `lib/domain/permissions.ts`. T006 makes it green.
- `can()` must behave the same. The existing permission tests prove it.

## Not done

- No line added to `delivery/log.md`. The coordinator keeps the log.
- Nothing committed.
