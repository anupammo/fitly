import type { Metadata } from "next";
import TodayApp from "@/components/app/TodayApp";

export const metadata: Metadata = {
  title: "Today: your family's daily health checklist",
  description: "A daily health checklist for you and your family, with XP, streaks, badges and reminders for water, walks, sleep and medicines.",
  alternates: { canonical: "/today" },
};

export default function TodayPage() {
  return <TodayApp />;
}
