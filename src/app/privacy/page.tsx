import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How Fitly handles your data",
  description: "What Fitly stores, where, who processes it, how long it is kept, children's data, and how to delete it.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="prose">
      <h1>How Fitly handles your data</h1>
      <p>
        Fitly is built to keep your family&apos;s health data on your phone first. This page explains, in plain words, what we keep and why.
        It is written with India&apos;s Digital Personal Data Protection Act, 2023 in mind.
      </p>

      <h2>Without signing in</h2>
      <p>
        Profiles, daily ticks, meals, weights, reminders and settings stay in your browser on this phone. We do not receive them. Clearing the
        browser&apos;s data, or <Link href="/delete-account">Erase this phone</Link>, removes them.
      </p>

      <h2>When you sign in with Google</h2>
      <ul>
        <li>
          <b>Your sign-in:</b> name, email and Google profile photo, so you can use Fitly on more than one phone and share a family.
        </li>
        <li>
          <b>Your family&apos;s copy:</b> the same profiles and logs as on your phone, so they sync between phones and the people you invite.
        </li>
        <li>
          <b>Your settings:</b> language, and if you add them, your mobile and WhatsApp numbers and social profile names. These are private to you
          and never shared with your family.
        </li>
        <li>
          <b>Notifications:</b> if you allow them, your phone&apos;s push address and the reminder times, so reminders arrive when the app is closed.
        </li>
        <li>
          <b>Backup key:</b> a random key that locks your backup files so only Fitly, signed in to your family, can open them.
        </li>
        <li>
          <b>Help messages and crash reports:</b> what you write to us, and the error text when a screen crashes (no health data).
        </li>
      </ul>

      <h2 id="health-connect">Steps from Health Connect (Android app)</h2>
      <p>
        If you use the Fitly Android app and allow it, Fitly reads one thing from Health Connect: your total steps for each of the last 7
        days. It reads them only while you open the app or tap Sync now, never in the background. It does not read any other health data,
        and it never writes to Health Connect.
      </p>
      <p>
        The totals go from the app to Fitly on the same phone and are saved as your steps for those days, like steps you type. If you sign
        in, they sync with your family like the rest of your day. We use them only to show your steps, distance and goal; they are never
        sold, shared for advertising, or used to train models. Fitly&apos;s use of information from Health Connect follows the Health
        Connect Permissions policy, including its Limited Use requirements. You can stop it at any time in Health Connect, under App
        permissions, Fitly.
      </p>

      <h2 id="extension">Browser extension (Chrome, Edge and Firefox)</h2>
      <p>
        The Fitly extension shows your family&apos;s daily checklist in the browser toolbar. It works only while you are signed in to Fitly in that
        browser, using the same sign-in as the website: it holds no password or token of its own. It reads and updates your family&apos;s checklist
        on Fitly&apos;s servers, and keeps a copy in the browser&apos;s extension storage so it opens fast and works offline. If you switch on its
        reminders, it shows your family&apos;s reminder list as notifications on that computer. It talks to no other website, reads no pages
        you visit and has no analytics. When you sign out of Fitly, it deletes its copy the next time it checks (within 30 minutes); removing the extension deletes it at once.
      </p>

      <h2 id="health-file">Health file and emergency card</h2>
      <p>
        Blood group, allergies, conditions, emergency contacts, doctor, check-ups, diagnoses, test results and home readings you add are kept
        on your phone and, if you sign in, in your family&apos;s private copy like the rest of your data. They are never public. The
        emergency card shows only the fields you choose, and it leaves your phone only when you share, save or print it yourself. Its QR
        code contains the card&apos;s text, not a link.
      </p>
      <p>
        Photos and PDFs of reports you attach are shrunk on your phone and kept there. If you sign in, they are also stored in your
        family&apos;s private file storage (up to 50 MB a family) so the people sharing your family can open them; nobody else can. Deleting
        a report, a record, your family&apos;s cloud copy or your account deletes them from our servers.
      </p>
      <p>
        If you make a private link for a doctor, we keep a copy of that person&apos;s health summary (and the report files you chose)
        until the link ends: after 1, 7 or 30 days, or when you stop it. Anyone with the link can read it, so send it only to the doctor.
        We store only a scrambled form of the link, the number of times it was opened and when.
      </p>

      <h2 id="donation">Blood donation board</h2>
      <p>
        If you register as a blood donor, Fitly stores your first name, blood group, city, phone and the date you last donated. Your phone
        is shown only to a family you choose to help, after you tap &quot;I can donate&quot;. If you ask for blood, the patient&apos;s first
        name, blood group, hospital, city and your phone are shown to signed-in donors in that city whose blood group suits the patient,
        and matching donors may get a notification. Requests close a day after the date needed. You can remove yourself or close a
        request at any time, and deleting your account removes all of it. Organ pledges are made with NOTTO, not with Fitly.
      </p>

      <h2>Why we use it</h2>
      <p>
        Only to run Fitly for you: sync, sharing with your family, reminders and support. We do not sell data, show ads, or use your health data
        to train models. We use no advertising and no cookies for tracking.
      </p>
      <p>
        To decide what to improve, Fitly&apos;s owners see combined totals across all signed-in families, such as how many families were
        active this week or how many log meals. These totals never show a name, food, medicine or any one family, and groups smaller
        than 10 are hidden. Every time an owner opens these totals it is logged.
      </p>

      <h2 id="analytics">Anonymous page counts</h2>
      <p>
        To see which pages help people, Fitly counts page visits with Vercel Web Analytics. It uses no cookies and no ID that follows you between
        days or sites. It records the page address without anything after &quot;?&quot; (so no names or codes from shared links), private doctor
        links are blanked, and it never sees what you log. It also records the country, browser and device type. Fitly also keeps daily totals of how
        health warnings are received (shown, snoozed, acted on, level changed, reminders turned off), with no user, family or health detail,
        so we can make warnings less annoying. You can switch both off on your phone in <Link href="/settings#privacy">Settings → Notifications and privacy</Link>.
      </p>

      <h2>Who processes it for us</h2>
      <ul>
        <li>
          <b>Vercel</b> (hosting, USA company): serves the app worldwide, runs its server code in Singapore next to the database, and counts
          anonymous page visits.
        </li>
        <li>
          <b>Neon</b> (database and sign-in, Singapore region): stores the data listed above.
        </li>
        <li>
          <b>Google</b>: sign-in. Google tells us your name, email and photo; we do not get your password.
        </li>
        <li>
          <b>Your browser&apos;s push service</b> (Google, Apple or Mozilla): delivers notifications. It sees only the notification text.
        </li>
        <li>
          <b>Twilio</b> (only when mobile or WhatsApp verification is switched on): sends the one-time code to your number.
        </li>
        <li>
          <b>India Post PIN code API and BigDataCloud</b> (only when you look up your area): receive the PIN code or rough location you choose to
          share, to fill in your state and district.
        </li>
      </ul>

      <h2>Children</h2>
      <p>
        Children do not sign in. A parent or guardian adds a child&apos;s profile and confirms they are allowed to, and can change or remove it at any
        time. Fitly shows no ads and no tracking to anyone.
      </p>

      <h2>How long we keep it</h2>
      <p>
        As long as you have an account. Meal and activity details are kept for 45 days; daily ticks and weights for as long as the family exists.
        When you delete your account, your data is removed at once and database backups roll off within 7 days.
      </p>

      <h2>Problem reports</h2>
      <p>
        When a screen crashes or a save fails, Fitly records the kind of problem and a short technical note (for example &quot;sync failed:
        timeout&quot;) so it can be fixed. These notes hold no health data or names and are deleted after 30 days.
      </p>

      <h2>Your rights</h2>
      <p>Under the Digital Personal Data Protection Act, 2023 you can:</p>
      <ul>
        <li>
          <b>See</b> what we hold: <Link href="/settings#privacy">Download my data</Link>.
        </li>
        <li>
          <b>Correct</b> it: edit any profile or log in the app; the change syncs to the cloud copy.
        </li>
        <li>
          <b>Erase</b> it: <Link href="/delete-account">delete your account</Link>, or remove single profiles, records and files.
        </li>
        <li>
          <b>Withdraw consent</b> at any time: sign out and delete the cloud copy in <Link href="/account">Account and backup</Link>. Fitly keeps
          working on your phone without an account.
        </li>
        <li>
          <b>Nominate</b> someone to act for you if you die or cannot act: tell us through <Link href="/help">Help and feedback</Link>.
        </li>
        <li>
          <b>Complain</b> to our grievance officer (below), and if you are not satisfied, to the Data Protection Board of India.
        </li>
      </ul>

      <h2>Consent</h2>
      <p>
        You agree to this policy when you sign in. You choose separately to share each optional item: a phone number, a doctor link, the blood
        donation board, Health Connect steps and notifications. Turning one off stops it at once.
      </p>

      <h2>If something goes wrong</h2>
      <p>
        If a data breach could affect you, we will tell you through the app and by email without delay, and report it to the Data Protection
        Board of India as the law requires.
      </p>

      <h2 id="grievance">Grievance officer</h2>
      <p>
        Anupam Mondal, Fitly. Write through <Link href="/help">Help and feedback</Link> and choose &quot;Problem&quot;; we reply within 7 days and
        resolve complaints within 30 days.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li>
          <Link href="/settings#privacy">Download my data</Link>: a readable copy of everything on your phone.
        </li>
        <li>
          <Link href="/settings#privacy">Remove my contact details</Link>: deletes your numbers and social profiles.
        </li>
        <li>
          <Link href="/delete-account">Delete my account</Link>: deletes everything listed above.
        </li>
        <li>
          Questions or a complaint: <Link href="/help">Help and feedback</Link>.
        </li>
      </ul>
      <h2>Changes to this policy</h2>
      <p>If we change what we collect or why, we will show a notice in the app before the change applies.</p>
      <p className="muted small">
        Last updated 31 December 2026. Also read the <Link href="/terms">terms of use</Link>. Health information in Fitly is general guidance, not
        medical advice. See the <Link href="/about">medical disclaimer</Link>.
      </p>
    </div>
  );
}
