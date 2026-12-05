import "server-only";
import { assertGrant, assertPublicGrant, type Grant, type PublicGrant } from "@/lib/auth/guard";
import type { LogEntry } from "@/lib/domain/change-log";
import { checkResetWait, RESET_ACTION, resetActorId, resetLogEntry } from "@/lib/domain/demo-reset";
import type { Company } from "@/lib/seed/generate";
import { sql } from "./db";
import { loadCompany } from "./sample-data";

// The one way to save a change: the change and its activity_log row in one transaction
// (contracts/changes.md section 1; research.md section 3; Principle V). The only code that opens a
// transaction. Phases 3 and 4 reuse it. LogEntry is written in lib/domain/change-log.ts (B5).

/**
 * What `work` tells saveChange. `saved` can't be returned without a log entry. A change that
 * touches several records gives one entry per record, in order (006 Story 10).
 */
export type WorkResult<T> =
  | { outcome: "saved"; result: T; log: LogEntry | readonly [LogEntry, ...LogEntry[]] }
  | { outcome: "no_change"; result: T }
  | { outcome: "refused"; result: T };

// The handle sql.begin() gives its callback, taken from the client in ./db so this file never
// imports postgres. begin() has two forms; the last one, (options, callback), is the one
// Parameters<> reads, so the callback is its second parameter.
type TransactionHandle = Parameters<Parameters<typeof sql.begin>[1]>[0];

// The brand. It is not exported, so no other file can make a WriteTx.
const WRITE_TX: unique symbol = Symbol("write-tx");

/**
 * The write handle: the transaction saveChange opened. Every function that inserts, updates or
 * deletes takes one and runs its query with it, never with the shared `sql` client. Only this file
 * can make one.
 */
export type WriteTx = TransactionHandle & { readonly [WRITE_TX]: true };

/** Whether `work` gave several log entries rather than one. */
function isLogList(log: LogEntry | readonly LogEntry[]): log is readonly LogEntry[] {
  return Array.isArray(log);
}

/** Thrown inside begin() to roll back a change that is not saved, and caught outside it. */
class NotSaved<T> extends Error {
  constructor(readonly result: T) {
    super("Not saved: rolled back on purpose.");
  }
}

/**
 * Runs `work` in one transaction. On `saved` it writes one activity_log row per log entry with the same handle,
 * with the signed-in person from the grant as the actor, and commits. On `no_change` or `refused`
 * it writes no row and rolls back. If anything throws, the log insert included, it rolls back and
 * the error goes on to the caller.
 *
 * Before it opens the transaction it checks the grant with assertGrant (amendment B4): a grant
 * authorize() did not make, forged or copied, throws here, so its user never becomes a log row's
 * actor, and `work` never runs. It never calls can(): the caller already holds a grant, and each
 * change function also checks it for its own action.
 */
export async function saveChange<T>(
  grant: Grant,
  work: (tx: WriteTx) => Promise<WorkResult<T>>,
): Promise<T> {
  assertGrant(grant, grant.action);
  try {
    const saved = await sql.begin(async (transaction) => {
      const tx = transaction as WriteTx;
      const done = await work(tx);
      if (done.outcome !== "saved") throw new NotSaved(done.result);

      const logs: readonly LogEntry[] = isLogList(done.log) ? done.log : [done.log];
      for (const log of logs) {
        // A null value is stored as SQL null, not as the json value null.
        await tx`
          insert into activity_log (actor_id, action, entity_type, entity_id, before, after)
          values (
            ${grant.user.id},
            ${log.action},
            ${log.entityType},
            ${log.entityId},
            ${log.before === null ? null : tx.json(log.before)},
            ${log.after === null ? null : tx.json(log.after)}
          )
        `;
      }
      return { result: done.result };
    });
    return saved.result;
  } catch (error) {
    if (error instanceof NotSaved) return error.result as T;
    throw error;
  }
}

// Any fixed number: the key of the lock that lets one reset run at a time, on every server.
const RESET_LOCK_KEY = 6_006_061;

export type ResetResult = { outcome: "done" } | { outcome: "too_soon"; waitSeconds: number };

/** How long since the last reset, by the database's own clock; null when there has never been one. */
async function secondsSinceLastReset(run: typeof sql | WriteTx): Promise<number | null> {
  // As text, so no precision is lost.
  const [last] = await run<{ seconds: string | number | null }[]>`
    select extract(epoch from clock_timestamp() - max(created_at))::text as seconds
    from activity_log
    where action = ${RESET_ACTION}
  `;
  return last?.seconds === null || last?.seconds === undefined ? null : Number(last.seconds);
}

/**
 * Reset demo data (006 Story 9 check 1, T061): puts back exactly the sample company, removing
 * everything added since, and writes one `demo.reset` log row, all in one transaction. Refused,
 * with nothing changed, within 60 seconds of the last reset.
 *
 * Anyone on the sign-in page may reset (PRD §5 sign-in line added 5 Dec 2026). It takes the
 * public grant authorizePublic() gives for `demo.reset` (006 Story 12 check 14), and checks it first.
 * It is the only write that does not go through saveChange. The wait is decided from the
 * database, not from memory. A quick read without the lock refuses early, before the company is
 * made (`makeCompany`, the expensive part) or a transaction opens. Inside the transaction the lock
 * makes a second reset wait until the first commits, and the wait is checked again.
 */
export async function resetSampleData(grant: PublicGrant, makeCompany: () => Company): Promise<ResetResult> {
  assertPublicGrant(grant, "demo.reset");
  const early = checkResetWait(await secondsSinceLastReset(sql));
  if (!early.ok) return { outcome: "too_soon", waitSeconds: early.waitSeconds };

  // Made and checked only once a reset may go ahead; a throw here changes nothing.
  const company = makeCompany();

  return sql.begin(async (transaction): Promise<ResetResult> => {
    const tx = transaction as WriteTx;
    // Held until this transaction ends.
    await tx`select pg_advisory_xact_lock(${RESET_LOCK_KEY})`;
    const wait = checkResetWait(await secondsSinceLastReset(tx));
    if (!wait.ok) return { outcome: "too_soon", waitSeconds: wait.waitSeconds };

    await loadCompany(tx, company);
    const log = resetLogEntry(company);
    // Its actor is a sample person the load above just put back.
    await tx`
      insert into activity_log (actor_id, action, entity_type, entity_id, before, after)
      values (
        ${resetActorId(company)},
        ${log.action},
        ${log.entityType},
        ${log.entityId},
        ${log.before === null ? null : tx.json(log.before)},
        ${log.after === null ? null : tx.json(log.after)}
      )
    `;
    return { outcome: "done" };
  });
}
