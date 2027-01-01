import type { Metadata } from "next";
import DashboardApp from "@/components/app/DashboardApp";
import { FeatureGate } from "@/components/app/AppNotice";

export const metadata: Metadata = { title: "Insights dashboard", robots: { index: false }, alternates: { canonical: "/dashboard" } };

export default function DashboardPage() {
  return (
    <FeatureGate feature="dashboard">
      <DashboardApp />
    </FeatureGate>
  );
}
