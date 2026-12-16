import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import { ogPath } from "@/lib/ogCards";
import KitchenApp from "@/components/app/KitchenApp";
import { FeatureGate } from "@/components/app/AppNotice";

const TITLE = "Family kitchen";
const DESCRIPTION = "What your family usually eats and drinks, what's in season near you, and the vitamins and minerals your kitchen gives.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...shareMeta({ title: TITLE, description: DESCRIPTION, image: ogPath("page", "shopping") }),
  robots: { index: false },
};

export default function KitchenPage() {
  return (
    <FeatureGate feature="kitchen">
      <KitchenApp />
    </FeatureGate>
  );
}
