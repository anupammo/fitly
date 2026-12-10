import type { Metadata } from "next";
import JoinApp from "@/components/app/JoinApp";

export const metadata: Metadata = { title: "Join your family", robots: { index: false } };

export default function JoinPage() {
  return <JoinApp />;
}
