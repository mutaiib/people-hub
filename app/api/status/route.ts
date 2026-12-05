import { authorizePublic } from "@/lib/auth/guard";
import { getVersion } from "@/lib/config";
import { pingDatabase } from "@/lib/data/status";

export const dynamic = "force-dynamic";

// Open to everyone: Render's health check (contracts/status.md). Two fields, never more. It still
// asks can() first, as a visitor (006 Story 12 check 18); the rule always lets it through.
export async function GET() {
  const gate = await authorizePublic("status.read");
  const reachable = gate.ok ? await pingDatabase(gate.grant) : false;
  return Response.json(
    { version: getVersion(), status: reachable ? "healthy" : "cant_reach_data" },
    { status: reachable ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
