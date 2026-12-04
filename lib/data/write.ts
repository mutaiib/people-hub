import "server-only";
import { assertGrant, type Grant } from "@/lib/auth/guard";
import type { LogEntry } from "@/lib/domain/change-log";
import { sql } from "./db";

// The one way to save a change: the change and its activity_log row in one transaction
// (contracts/changes.md section 1; research.md section 3; Principle V). The only code that opens a
// transaction. Phases 3 and 4 reuse it. LogEntry is written in lib/domain/change-log.ts (B5).

/** What `work` tells saveChange. `saved` can't be returned without a log entry. */
export type WorkResult<T> =
  | { outcome: "saved"; result: T; log: LogEntry }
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

/** Thrown inside begin() to roll back a change that is not saved, and caught outside it. */
class NotSaved<T> extends Error {
  constructor(readonly result: T) {
    super("Not saved: rolled back on purpose.");
  }
}

/**
 * Runs `work` in one transaction. On `saved` it writes one activity_log row with the same handle,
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

      const { log } = done;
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
      return { result: done.result };
    });
    return saved.result;
  } catch (error) {
    if (error instanceof NotSaved) return error.result as T;
    throw error;
  }
}
