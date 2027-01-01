import type { Metadata } from "next";
import RemindersApp from "@/components/app/RemindersApp";

export const metadata: Metadata = { title: "Daily reminders", robots: { index: false }, alternates: { canonical: "/reminders" } };

export default function RemindersPage() {
  return <RemindersApp />;
}
