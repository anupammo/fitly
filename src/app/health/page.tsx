import type { Metadata } from "next";
import HealthApp from "@/components/app/HealthApp";

export const metadata: Metadata = { title: "Health file", robots: { index: false }, alternates: { canonical: "/health" } };

export default function HealthPage() {
  return <HealthApp />;
}
