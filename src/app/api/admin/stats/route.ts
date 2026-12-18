// Owner dashboard numbers. Admins only; everyone else gets a 404. ?format=csv downloads a summary.
import { audit, currentAdmin, hidden, loadConfig, noStore } from "@/lib/adminServer";
import { loadStats } from "@/lib/adminData";
import { statsCsv } from "@/lib/adminStats";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const a = await currentAdmin();
  if (!a) return hidden();
  const stats = await loadStats((await loadConfig()).minGroup);
  if (new URL(req.url).searchParams.get("format") === "csv") {
    await audit(a, "export-csv");
    return new Response(statsCsv(stats), {
      headers: { ...noStore, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="fitly-summary-${stats.today}.csv"` },
    });
  }
  await audit(a, "refresh-stats");
  return Response.json(stats, { headers: noStore });
}
