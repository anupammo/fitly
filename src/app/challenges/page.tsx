import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import { ogPath } from "@/lib/ogCards";
import ChallengeApp from "@/components/app/ChallengeApp";
import { FeatureGate } from "@/components/app/AppNotice";

const TITLE = "Family challenges";
const DESCRIPTION = "7-day health challenges for the whole family: water, walking, fruit and veg, no sugar, sleep.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...shareMeta({ title: TITLE, description: DESCRIPTION, image: ogPath("page", "challenges") }),
  robots: { index: false },
};

export default function ChallengesPage() {
  return (
    <FeatureGate feature="challenges">
      <ChallengeApp />
    </FeatureGate>
  );
}
