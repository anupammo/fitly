// System health for the admin dashboard: heartbeat of the 15-minute tick, database speed, and
// the problems logged in ops_events (lib/ops.ts). Admins only; everyone else gets a 404.
import { currentAdmin, hidden, noStore } from "@/lib/adminServer";
import { opsHealth } from "@/lib/ops";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await currentAdmin())) return hidden();
  return Response.json(await opsHealth(), { headers: noStore });
}
