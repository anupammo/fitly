import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import { ogPath } from "@/lib/ogCards";
import ShoppingApp from "@/components/app/ShoppingApp";
import { FeatureGate } from "@/components/app/AppNotice";

const TITLE = "Family shopping list";
const DESCRIPTION = "One shopping list for the whole family, with weekly suggestions that fit everyone's diet and health.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...shareMeta({ title: TITLE, description: DESCRIPTION, image: ogPath("page", "shopping") }),
  robots: { index: false },
};

export default function ShoppingPage() {
  return (
    <FeatureGate feature="shopping">
      <ShoppingApp />
    </FeatureGate>
  );
}
