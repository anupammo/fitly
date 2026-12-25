import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import { ogPath } from "@/lib/ogCards";
import InstallHelp from "@/components/InstallHelp";

const TITLE = "Install the Fitly App";
const DESCRIPTION = "Install Fitly on your Android phone, iPhone or computer. Free, works offline, no app store needed.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...shareMeta({ title: TITLE, description: DESCRIPTION, image: ogPath("page", "install") }),
  alternates: { canonical: "/install" },
};

export default function InstallPage() {
  return (
    <div className="prose">
      <h1>Install the Fitly app</h1>
      <p className="lead">Free, about 1 MB, works offline. No app store or sign-up needed.</p>
      <InstallHelp />
    </div>
  );
}
