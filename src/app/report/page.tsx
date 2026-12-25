import type { Metadata } from "next";
import ReportApp from "@/components/app/ReportApp";

export const metadata: Metadata = { title: "Weekly family report", robots: { index: false }, alternates: { canonical: "/report" } };

export default function ReportPage() {
  return <ReportApp />;
}
