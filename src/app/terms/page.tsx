import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The rules for using Fitly: medical disclaimer, your account, family profiles, acceptable use and liability.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <div className="prose">
      <h1>Terms of use</h1>
      <p>These terms apply when you use Fitly, on the web or as the Android app. By using Fitly you agree to them. Please read them with our <Link href="/privacy">privacy policy</Link>.</p>

      <h2>1. Not medical advice</h2>
      <p>
        Fitly gives general health and fitness information, reminders and estimates (for example calories, BMI and risk hints). It does not
        diagnose, treat or replace a doctor. Always ask a qualified doctor before you change medicines, diet or exercise, especially in pregnancy,
        for children, older people or anyone with an illness. In an emergency call 112 or go to the nearest hospital.
      </p>
      <p>Food values and targets are approximate. Medicine reminders help you remember; they do not check doses or interactions.</p>

      <h2>2. Who can use Fitly</h2>
      <p>
        You must be 18 or older to create an account. A parent or guardian may add a child&apos;s profile and is responsible for it. You may add
        other adults only with their permission; each adult can link their own Google account to control their profile.
      </p>

      <h2>3. Your account and data</h2>
      <p>
        Keep your phone and Google account secure; anyone who can open them can see your family&apos;s data. Without an account, data lives only
        on your phone: clearing the browser or losing the phone loses it unless you saved a backup file. You can download or delete your data at
        any time.
      </p>
      <p>Your data stays yours. You let us store and process it only to run Fitly for you, as the privacy policy explains.</p>

      <h2>4. Sharing</h2>
      <p>
        When you share a doctor link, an emergency card, a share card or a blood donation request, the people who receive it can read what you
        chose to share. Share only with people you trust, and stop doctor links when they are no longer needed.
      </p>

      <h2>5. Acceptable use</h2>
      <ul>
        <li>Do not post false blood or organ donation requests, or ask for or offer money for blood or organs.</li>
        <li>Do not add someone&apos;s health data without their permission.</li>
        <li>Do not try to break, overload or get around the security of Fitly, or read other families&apos; data.</li>
        <li>Do not copy Fitly&apos;s content or design to make a competing product.</li>
      </ul>
      <p>We may remove content or close an account that breaks these rules.</p>

      <h2>6. The service</h2>
      <p>
        Fitly is free today and offered as it is. We work to keep it running and your data safe, but we cannot promise it will always be
        available or error-free. We may change or stop features, and will give notice in the app before removing anything that holds your data.
      </p>

      <h2>7. Liability</h2>
      <p>
        To the extent the law allows, Fitly and its makers are not liable for any loss or harm from using or relying on the app, including health
        decisions, missed reminders or lost data. Nothing in these terms limits rights you have under Indian consumer law.
      </p>

      <h2>8. Law and complaints</h2>
      <p>
        These terms are governed by the laws of India. For a complaint, write to our grievance officer through <Link href="/help">Help and
        feedback</Link> (see the <Link href="/privacy#grievance">privacy policy</Link>).
      </p>

      <h2>9. Changes</h2>
      <p>If we change these terms in a way that matters, we will show a notice in the app first. Using Fitly after that means you accept the new terms.</p>

      <p className="muted small">Last updated 27 December 2026.</p>
    </div>
  );
}
