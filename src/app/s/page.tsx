// Landing page for shared achievements. Its preview image is drawn by /s/og.
import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { readShare } from "./share";
import { shareLang, translator } from "./lang";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const q = await searchParams;
  const t = translator(shareLang(q.l));
  const s = readShare(q, false, t);
  const more = t("Start yours free on Fitly.");
  const stop = shareLang(q.l) === "en" ? "." : "।";
  const params = new URLSearchParams();
  for (const k of ["k", "n", "b", "c", "by"]) if (typeof q[k] === "string") params.set(k, q[k] as string);
  const image = `${SITE.url}/s/og?${params}`;
  return {
    title: s.title,
    description: `${s.sub}${stop} ${more}`,
    robots: { index: false },
    openGraph: { title: s.title, description: `${s.sub}${stop} ${more}`, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: s.title, images: [image] },
  };
}

export default async function SharedPage({ searchParams }: Props) {
  const q = await searchParams;
  const l = shareLang(q.l);
  const t = translator(l);
  const s = readShare(q, false, t);
  return (
    <div className="share-landing" lang={l === "en" ? undefined : l === "hi" ? "hi-IN" : "bn-IN"}>
      <div className="big" aria-hidden>
        {s.emoji}
      </div>
      <h1>{s.title}</h1>
      <p className="lead">{s.sub}</p>
      {q.k === "bmi" ? (
        <Link className="btn btn-lg" href="/tools/bmi-calculator?ref=share">
          {t("Check your BMI, free")}
        </Link>
      ) : (
        <Link className="btn btn-lg" href="/today?ref=share">
          {t("Start your family's plan, free")}
        </Link>
      )}
      <p className="muted small">{t("No sign-up needed. Works in Hindi, Bengali and English.")}</p>
    </div>
  );
}
