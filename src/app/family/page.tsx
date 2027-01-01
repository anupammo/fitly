import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import { ogPath } from "@/lib/ogCards";
import { Suspense } from "react";
import FamilyApp from "@/components/app/FamilyApp";

const TITLE = "Family health profiles and health score";
const DESCRIPTION = "Create health profiles for your family. Get a health score, daily targets, an improvement plan and milestones for every member.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...shareMeta({ title: TITLE, description: DESCRIPTION, image: ogPath("page", "family") }),
  alternates: { canonical: "/family" },
};

export default function FamilyPage() {
  return (
    <Suspense fallback={<div className="skeleton" aria-busy="true" />}>
      <FamilyApp />
    </Suspense>
  );
}
