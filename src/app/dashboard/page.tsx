import type { Metadata } from "next";
import DashboardApp from "@/components/app/DashboardApp";

export const metadata: Metadata = { title: "Insights dashboard", robots: { index: false }, alternates: { canonical: "/dashboard" } };

export default function DashboardPage() {
  return <DashboardApp />;
}
