import { getVersion } from "@/lib/config";
import { pingDatabase } from "@/lib/data/status";

export const dynamic = "force-dynamic";

// Open to everyone: Render's health check (contracts/status.md). Two fields, never more.
export async function GET() {
  const reachable = await pingDatabase();
  return Response.json(
    { version: getVersion(), status: reachable ? "healthy" : "cant_reach_data" },
    { status: reachable ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
