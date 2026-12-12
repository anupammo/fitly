import type { Metadata } from "next";
import CheckinApp from "@/components/app/CheckinApp";

export const metadata: Metadata = {
  title: "Daily check-in",
  description: "Quick questions about sleep, water, work and workouts that turn into personal health tips.",
  robots: { index: false },
};

export default function CheckinPage() {
  return <CheckinApp />;
}
