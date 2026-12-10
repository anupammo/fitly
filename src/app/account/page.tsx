import type { Metadata } from "next";
import AccountApp from "@/components/app/AccountApp";

export const metadata: Metadata = { title: "Account and backup", robots: { index: false }, alternates: { canonical: "/account" } };

export default function AccountPage() {
  return <AccountApp />;
}
