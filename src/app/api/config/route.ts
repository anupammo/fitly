// Public app settings every phone reads: the owner's announcement, maintenance notice and features
// switched off. No personal or admin-only data.
import { loadConfig } from "@/lib/adminServer";
import { publicConfig } from "@/lib/appConfig";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(publicConfig(await loadConfig()), { headers: { "Cache-Control": "no-store" } });
}
