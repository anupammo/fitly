import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import { ogPath } from "@/lib/ogCards";
import RewardsApp from "@/components/app/RewardsApp";

export const metadata: Metadata = {
  title: "Rewards, levels and badges",
  robots: { index: false },
  alternates: { canonical: "/rewards" },
  ...shareMeta({ title: "Rewards, levels and badges", description: "XP, levels and badges for healthy habits, for the whole family.", image: ogPath("page", "rewards") }),
};

export default function RewardsPage() {
  return <RewardsApp />;
}
