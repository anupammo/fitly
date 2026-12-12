import type { Metadata } from "next";
import RewardsApp from "@/components/app/RewardsApp";

export const metadata: Metadata = { title: "Rewards, levels and badges", robots: { index: false }, alternates: { canonical: "/rewards" } };

export default function RewardsPage() {
  return <RewardsApp />;
}
