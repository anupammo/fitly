import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { audit, currentAdmin, loadConfig } from "@/lib/adminServer";
import { loadAdmins, loadStats } from "@/lib/adminData";
import AdminApp from "@/components/app/AdminApp";

export const metadata: Metadata = { title: "Owner dashboard", robots: { index: false, follow: false } };

// Only admins listed in the admins table see this page; everyone else gets the normal 404.
export default async function AdminPage() {
  await connection();
  const a = await currentAdmin();
  if (!a) notFound();
  const config = await loadConfig();
  const [stats, people] = await Promise.all([loadStats(config.minGroup), loadAdmins()]);
  await audit(a, "open-dashboard");
  return <AdminApp me={a.email} initial={{ stats, config, ...people }} />;
}
