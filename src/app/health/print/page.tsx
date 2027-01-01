import type { Metadata } from "next";
import HealthSummary from "@/components/app/HealthSummary";

export const metadata: Metadata = { title: "Health summary", robots: { index: false } };

export default function HealthPrintPage() {
  return <HealthSummary />;
}
