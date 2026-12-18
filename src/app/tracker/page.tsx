import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import { ogPath } from "@/lib/ogCards";
import Tracker from "@/components/Tracker";

const TITLE = "Daily Health Tracker — Water, Steps, Food, Sleep";
const DESCRIPTION = "Free daily tracker for water, steps, Indian food calories, sleep, weight and mood. Works without sign-up; data stays on your device.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...shareMeta({ title: TITLE, description: DESCRIPTION, image: ogPath("page", "tracker") }),
  alternates: { canonical: "/tracker" },
};

export default function TrackerPage() {
  return (
    <>
      <h1>Daily tracker</h1>
      <p className="lead">Log water, steps, meals, sleep and mood in seconds. Keep your streak going.</p>
      <Tracker />
    </>
  );
}
