import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import { ogPath } from "@/lib/ogCards";
import CheckinApp from "@/components/app/CheckinApp";

const TITLE = "Daily check-in";
const DESCRIPTION = "Quick questions about sleep, water, work and workouts that turn into personal health tips.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...shareMeta({ title: TITLE, description: DESCRIPTION, image: ogPath("page", "checkin") }),
  robots: { index: false },
};

export default function CheckinPage() {
  return <CheckinApp />;
}
