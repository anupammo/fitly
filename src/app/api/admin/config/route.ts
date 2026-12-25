// The owner's app settings: announcement, maintenance notice, features off, defaults. Admins only.
import { audit, currentAdmin, hidden, loadConfig, noStore, saveConfig } from "@/lib/adminServer";
import { cleanConfig } from "@/lib/appConfig";
import { limited, tooMany } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await currentAdmin())) return hidden();
  return Response.json(await loadConfig(), { headers: noStore });
}

export async function PUT(req: Request) {
  const a = await currentAdmin();
  if (!a) return hidden();
  if (await limited(req, "admin-config", 30, 60, a.id)) return tooMany();
  const next = cleanConfig(await req.json().catch(() => null));
  const before = await loadConfig();
  await saveConfig(next, a.email);
  const changed = (Object.keys(next) as (keyof typeof next)[]).filter((k) => JSON.stringify(next[k]) !== JSON.stringify(before[k]));
  await audit(a, "save-settings", { changed });
  return Response.json(next, { headers: noStore });
}
