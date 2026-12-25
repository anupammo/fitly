import type { Metadata } from "next";
import Link from "next/link";
import DeleteAccount from "@/components/app/DeleteAccount";

export const metadata: Metadata = {
  title: "Delete your Fitly account",
  description: "How to delete your Fitly account and the data stored with it, from the app or from this page.",
  alternates: { canonical: "/delete-account" },
};

export default function DeleteAccountPage() {
  return (
    <div className="prose">
      <h1>Delete your Fitly account</h1>
      <p>
        You can delete your account at any time, from the app (<Link href="/settings#privacy">Settings → Notifications and privacy → Delete my
        account</Link>) or right here. Deletion is immediate and cannot be undone.
      </p>
      <h2>What is deleted</h2>
      <ul>
        <li>Your family&apos;s cloud copy, if you started the family. People you invited keep their own copy.</li>
        <li>If you joined someone else&apos;s family: your access to it, and your Google photo on your profile there.</li>
        <li>Your mobile and WhatsApp numbers, social profiles, language and other settings.</li>
        <li>Your invite links, your family&apos;s backup key and this phone&apos;s notification subscription.</li>
        <li>Your Fitly sign-in (your Google account itself is not touched).</li>
      </ul>
      <p>
        Data on your phone is erased too if you tick &ldquo;Also erase everything on this phone&rdquo;. Database backups roll off within 7 days.
      </p>
      <h2>Delete now</h2>
      <DeleteAccount standalone />
      <p className="muted small">
        Questions? Use <Link href="/help">Help and feedback</Link>. See also <Link href="/privacy">how Fitly handles your data</Link>.
      </p>
    </div>
  );
}
