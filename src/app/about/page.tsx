import Link from "next/link";
import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import { ogPath } from "@/lib/ogCards";

const TITLE = "About, Privacy & Medical Disclaimer";
const DESCRIPTION = "Who we are, how Fitly handles your data, and our medical disclaimer.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...shareMeta({ title: TITLE, description: DESCRIPTION, image: ogPath("page", "about") }),
  alternates: { canonical: "/about" },
};

export default function About() {
  return (
    <div className="prose">
      <h1>About Fitly</h1>
      <p>
        Fitly helps people in India build healthier daily habits with free tools, an Indian food calorie database and plain-language
        health articles.
      </p>
      <h2>Medical disclaimer</h2>
      <p>
        Content and calculators on Fitly are for general information only. They are not medical advice, diagnosis or treatment. Always
        consult a qualified doctor or registered dietitian about your health, especially if you are pregnant, have a medical condition or
        take medication.
      </p>
      <h2>Editorial standards</h2>
      <p>
        Health articles show a named medical reviewer once reviewed. Articles awaiting review carry a notice and are not submitted to
        search engines. Food values are marked approximate until our dietitian panel verifies them against IFCT 2017 data.
      </p>
      <h2>Your data</h2>
      <p>
        Without signing in, everything stays in your browser on your phone. If you sign in to sync or share a family, we store only what is
        needed for that. Read <Link href="/privacy">how Fitly handles your data</Link>, or <Link href="/delete-account">delete your account</Link>.
      </p>
      <h2>In an emergency</h2>
      <p>
        Fitly is not for emergencies. For chest pain, fainting, trouble breathing, a stroke sign or very high or low blood sugar, call 108
        (ambulance) or 112 (all emergencies) at once.
      </p>
    </div>
  );
}
