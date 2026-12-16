import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import { ogPath } from "@/lib/ogCards";
import GrowthApp from "@/components/app/GrowthApp";
import { FeatureGate } from "@/components/app/AppNotice";

const TITLE = "Child growth";
const DESCRIPTION = "Track your children's height, weight and BMI on the WHO growth charts, with plain-language notes.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...shareMeta({ title: TITLE, description: DESCRIPTION, image: ogPath("page", "growth") }),
  robots: { index: false },
};

export default function GrowthPage() {
  return (
    <FeatureGate feature="growth">
      <GrowthApp />
    </FeatureGate>
  );
}
