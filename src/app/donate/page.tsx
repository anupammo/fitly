import type { Metadata } from "next";
import DonateApp from "@/components/app/DonateApp";

export const metadata: Metadata = { title: "Blood and organ donation", robots: { index: false }, alternates: { canonical: "/donate" } };

export default function DonatePage() {
  return <DonateApp />;
}
