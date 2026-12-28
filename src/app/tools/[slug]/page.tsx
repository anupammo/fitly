import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import { ogPath } from "@/lib/ogCards";
import Link from "next/link";
import { notFound } from "next/navigation";
import ToolRunner from "@/components/ToolRunner";
import JsonLd from "@/components/JsonLd";
import { TOOLS, getTool } from "@/lib/tools";
import { SITE } from "@/lib/site";
import { T } from "@/components/app/LangToggle";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return TOOLS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tool = getTool((await params).slug);
  if (!tool) return {};
  return {
    title: `${tool.name} — Free & Accurate`,
    description: tool.description,
    alternates: { canonical: `/tools/${tool.slug}` },
    ...shareMeta({ title: `${tool.name}: free, no sign-up`, description: tool.description, image: ogPath("tool", tool.slug), alt: tool.name }),
  };
}

export default async function ToolPage({ params }: Props) {
  const tool = getTool((await params).slug);
  if (!tool) notFound();
  const related = TOOLS.filter((t) => t.category === tool.category && t.slug !== tool.slug).slice(0, 3);

  return (
    <>
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link href="/"><T>Home</T></Link> / <Link href="/tools"><T>Tools</T></Link> / <T>{tool.name}</T>
      </nav>
      <h1><T>{tool.name}</T></h1>
      <p className="lead"><T>{tool.description}</T></p>

      <ToolRunner slug={tool.slug} />

      <div className="prose">
        <h2><T>How it works</T></h2>
        <p><T>{tool.howItWorks}</T></p>

        <h2><T>Frequently asked questions</T></h2>
        <div className="faq">
          {tool.faqs.map((f) => (
            <details key={f.q}>
              <summary><T>{f.q}</T></summary>
              <p><T>{f.a}</T></p>
            </details>
          ))}
        </div>
        <p className="muted small"><T>This tool gives estimates for healthy adults and is not a substitute for medical advice.</T></p>
      </div>

      {related.length > 0 && (
        <section className="section">
          <h2><T>Related tools</T></h2>
          <div className="grid">
            {related.map((t) => (
              <Link key={t.slug} href={`/tools/${t.slug}`} className="card">
                <h3><T>{t.name}</T></h3>
                <p><T>{t.short}</T></p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebApplication",
              name: tool.name,
              url: `${SITE.url}/tools/${tool.slug}`,
              applicationCategory: "HealthApplication",
              operatingSystem: "Any",
              offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
            },
            {
              "@type": "FAQPage",
              mainEntity: tool.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
            },
          ],
        }}
      />
    </>
  );
}
