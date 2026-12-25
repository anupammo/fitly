// What a doctor sees from a private doctor link: the health summary as it was when the family
// shared it, read-only. Not indexed, never cached, and the link is not passed on to other sites.
import type { Metadata } from "next";
import { headers } from "next/headers";
import { isPreviewBot, openLink } from "@/lib/doctorLinks";
import { SharedSummary } from "@/components/app/HealthSummary";

export const dynamic = "force-dynamic";

/** The database hands back dates as Date objects; the summary wants ISO text. */
const iso = (v: string | Date) => new Date(v).toISOString();

// No name in the title: link previews in chats would show it.
export const metadata: Metadata = {
  title: "Health summary shared with you",
  description: "A private, read-only health summary shared through Fitly.",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
  openGraph: null,
  twitter: null,
};

export default async function DoctorLinkPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const ua = (await headers()).get("user-agent") ?? "";
  const link = await openLink(token, !isPreviewBot(ua)).catch(() => null);
  if (!link)
    return (
      <div className="prose">
        <h1>This link has ended</h1>
        <p>The family stopped sharing this health summary, or the link expired. Please ask them for a new link.</p>
      </div>
    );
  return <SharedSummary member={link.data} token={token} created={iso(link.created_at)} expires={iso(link.expires_at)} files={link.files} />;
}
