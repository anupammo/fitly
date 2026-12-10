import type { Metadata } from "next";
import { Suspense } from "react";
import FamilyApp from "@/components/app/FamilyApp";

export const metadata: Metadata = {
  title: "Family health profiles and health score",
  description: "Create health profiles for your family. Get a health score, daily targets, an improvement plan and milestones for every member.",
  alternates: { canonical: "/family" },
};

export default function FamilyPage() {
  return (
    <Suspense fallback={<div className="skeleton" aria-busy="true" />}>
      <FamilyApp />
    </Suspense>
  );
}
