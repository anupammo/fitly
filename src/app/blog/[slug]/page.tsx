import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import { ogPath } from "@/lib/ogCards";
import Link from "next/link";
import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import { getAllPosts, getPost, isReviewed } from "@/lib/blog";
import { getTool } from "@/lib/tools";
import { SITE } from "@/lib/site";
import { T } from "@/components/app/LangToggle";
import { LocalHtml, LocalText } from "@/components/app/LocalText";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getPost((await params).slug);
  if (!p) return {};
  return {
    title: p.title,
    description: p.description,
    alternates: { canonical: `/blog/${p.slug}` },
    ...(() => {
      const m = shareMeta({ title: p.title, description: p.description, image: ogPath("blog", p.slug), type: "article" });
      return { ...m, openGraph: { ...m.openGraph, type: "article" as const, publishedTime: p.date, authors: [p.author] } };
    })(),
    // Unreviewed health content stays out of search results until an expert signs it off.
    robots: isReviewed(p) ? undefined : { index: false, follow: true },
  };
}

const fmt = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default async function PostPage({ params }: Props) {
  const p = getPost((await params).slug);
  if (!p) notFound();
  const tool = p.relatedTool ? getTool(p.relatedTool) : undefined;
  const titles = { hi: p.local.hi?.title, bn: p.local.bn?.title };
  const bodies = { hi: p.local.hi?.html, bn: p.local.bn?.html };

  return (
    <article className="prose">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link href="/"><T>Home</T></Link> / <Link href="/blog"><T>Blog</T></Link>
      </nav>
      <h1><LocalText en={p.title} local={titles} /></h1>
      <p className="muted small">
        <T>{`By ${p.author}`}</T> · {fmt(p.date)} · <T>{`${p.readingMinutes} min read`}</T>
        {isReviewed(p) && <> · <T>{`Medically reviewed by ${p.reviewedBy}`}</T></>}
      </p>
      {!isReviewed(p) && (
        <p className="notice"><T>This article is awaiting review by a qualified dietitian or doctor. Treat it as general information.</T></p>
      )}
      <LocalHtml en={p.html} local={bodies} />
      {tool && (
        <p className="notice" style={{ borderColor: "var(--brand)" }}>
          <T>Try it:</T> <Link href={`/tools/${tool.slug}`}><T>{tool.name}</T></Link> — <T>{tool.short}</T>
        </p>
      )}
      {!tool && p.relatedPage && (
        <p className="notice" style={{ borderColor: "var(--brand)" }}>
          <T>In Fitly:</T> <Link href={p.relatedPage.href}><T>{p.relatedPage.name}</T></Link> — <T>{p.relatedPage.short}</T>
        </p>
      )}
      <p className="muted small"><T>This article is for general information and is not a substitute for medical advice.</T></p>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: p.title,
          description: p.description,
          datePublished: p.date,
          author: { "@type": "Organization", name: p.author },
          ...(isReviewed(p) ? { reviewedBy: { "@type": "Person", name: p.reviewedBy } } : {}),
          mainEntityOfPage: `${SITE.url}/blog/${p.slug}`,
          publisher: { "@type": "Organization", name: SITE.name },
        }}
      />
    </article>
  );
}
