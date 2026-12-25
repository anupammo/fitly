import type { Metadata } from "next";
import Link from "next/link";
import FeedbackForm from "@/components/app/FeedbackForm";
import JsonLd from "@/components/JsonLd";

export const metadata: Metadata = {
  title: "Help and feedback",
  description: "Answers to common questions about Fitly: syncing phones, notifications, language, family sharing, backups and deleting data.",
  alternates: { canonical: "/help" },
};

const FAQ: { q: string; a: React.ReactNode; text: string }[] = [
  {
    q: "How do I use Fitly on two phones, or share it with my family?",
    text: "Sign in with Google on the first phone, then open Family sharing and send the invite link. Each person signs in with their own Google account and sees the same family.",
    a: (
      <>
        Sign in with Google on the first phone (<Link href="/account">Account and backup</Link>), then tap <b>Invite to the family</b> and send the
        link on WhatsApp. Each person signs in with their own Google account and sees the same family. Changes sync within a few seconds when
        online.
      </>
    ),
  },
  {
    q: "Reminders are not arriving. What should I do?",
    text: "Install Fitly to the home screen, allow notifications, and turn off battery saver or background limits for your browser.",
    a: (
      <>
        <Link href="/install">Install Fitly</Link> to the home screen, then allow notifications in <Link href="/reminders">Reminders</Link>. On many
        Android phones (Xiaomi, Oppo, Vivo, Realme, Samsung) battery saver stops notifications: open the phone&apos;s Settings → Apps → Chrome →
        Battery → <b>Unrestricted</b>. On iPhone, notifications work only after adding Fitly to the Home Screen (iOS 16.4 or later).
      </>
    ),
  },
  {
    q: "How do I change the language?",
    text: "Tap EN, हि or বা at the top of any screen, or choose it in Settings.",
    a: (
      <>
        Tap <b>EN</b>, <b>हि</b> or <b>বা</b> at the top of any screen, or choose it in <Link href="/settings#language">Settings → Language</Link>.
        When you are signed in, every phone you use follows it.
      </>
    ),
  },
  {
    q: "Someone else's photo shows on my profile.",
    text: "Open the profile in Family, tap Unlink on the Google account card, then tap This is me on your own profile.",
    a: (
      <>
        Open the profile in <Link href="/family">Family</Link>, tap <b>Unlink</b> on its Google account card, then open your own profile and tap{" "}
        <b>This is me</b>. The family owner can link anyone&apos;s account to the right profile.
      </>
    ),
  },
  {
    q: "How do I back up and restore?",
    text: "Settings, Backup and restore, Save backup file. To restore, choose Restore from a file on any phone signed in to the same family.",
    a: (
      <>
        <Link href="/settings#backup">Settings → Backup and restore</Link> → <b>Save backup file</b>. The file is locked: only Fitly can open it,
        signed in to your family (or with the passphrase you chose). Signing in also keeps a live copy in the cloud.
      </>
    ),
  },
  {
    q: "How are calories and nutrients worked out?",
    text: "From typical home servings of Indian foods, using IFCT 2017 and USDA values; daily needs follow ICMR-NIN 2020. Values are approximate.",
    a: (
      <>
        From typical home servings of Indian foods using IFCT 2017 (NIN) and USDA values, and daily needs from ICMR-NIN 2020 by age, sex and
        pregnancy. Values are approximate and being checked by a dietitian. See <Link href="/calories">Indian food calories</Link>.
      </>
    ),
  },
  {
    q: "How do I delete my data?",
    text: "Settings, Notifications and privacy, Delete my account. Without an account, use Erase this phone on the delete account page.",
    a: (
      <>
        <Link href="/delete-account">Delete my account</Link> removes everything on our servers and, if you choose, on this phone. Without an
        account, nothing is on our servers: use <b>Erase this phone</b> on the same page.
      </>
    ),
  },
  {
    q: "Is Fitly medical advice?",
    text: "No. Fitly gives general guidance. In an emergency call 108 or 112.",
    a: (
      <>
        No. Fitly gives general guidance for healthy habits. Ask your doctor about any condition or medicine. <b>In an emergency call 108
        (ambulance) or 112.</b>
      </>
    ),
  },
];

export default function HelpPage() {
  return (
    <div className="prose">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.text } })),
        }}
      />
      <h1>Help and feedback</h1>
      <h2>Common questions</h2>
      <div className="faq">
        {FAQ.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
      <h2 id="feedback">Write to us</h2>
      <p>Found a problem or have an idea? Tell us here. We read every message.</p>
      <FeedbackForm />
      <p className="muted small">
        <Link href="/privacy">How Fitly handles your data</Link> · <Link href="/delete-account">Delete my account</Link> ·{" "}
        <Link href="/about">Medical disclaimer</Link>
      </p>
    </div>
  );
}
