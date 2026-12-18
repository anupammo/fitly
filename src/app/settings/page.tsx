import type { Metadata } from "next";
import SettingsApp from "@/components/app/SettingsApp";

export const metadata: Metadata = { title: "Settings", robots: { index: false }, alternates: { canonical: "/settings" } };

export default function SettingsPage() {
  return <SettingsApp />;
}
