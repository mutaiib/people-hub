import "server-only";
import { sql } from "./db";

const LIMIT_MS = 3000;

/**
 * Can the app reach its data? One `select 1` with a 3-second limit (contracts/status.md).
 * It takes no grant (research.md section 3) and reads no table. The reason for a failure goes to
 * the server log only.
 */
export async function pingDatabase(): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const query = sql`select 1`;
    const timeLimit = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        reject(new Error(`No answer within ${LIMIT_MS} ms.`));
        query.cancel();
      }, LIMIT_MS);
    });
    await Promise.race([query, timeLimit]);
    return true;
  } catch (error) {
    console.error("Database check failed:", error);
    return false;
  } finally {
    clearTimeout(timer);
  }
}
