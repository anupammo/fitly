import type { Metadata } from "next";
import MoveIn from "@/components/app/MoveIn";

export const metadata: Metadata = { title: "Moving your data", robots: { index: false }, alternates: { canonical: "/move" } };

export default function Page() {
  return <MoveIn />;
}
