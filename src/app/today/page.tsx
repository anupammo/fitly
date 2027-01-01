import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import { ogPath } from "@/lib/ogCards";
import TodayApp from "@/components/app/TodayApp";

const TITLE = "Today: your family's daily health checklist";
const DESCRIPTION = "A daily health checklist for you and your family, with XP, streaks, badges and reminders for water, walks, sleep and medicines.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...shareMeta({ title: TITLE, description: DESCRIPTION, image: ogPath("page", "today") }),
  alternates: { canonical: "/today" },
};

export default function TodayPage() {
  return <TodayApp />;
}
