import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import { ogPath } from "@/lib/ogCards";
import Link from "next/link";
import { getAllPosts } from "@/lib/blog";
import { T } from "@/components/app/LangToggle";
import { LocalText } from "@/components/app/LocalText";

const TITLE = "Health & Fitness Blog";
const DESCRIPTION = "Practical articles on weight loss, Indian diet, protein, diabetes prevention and fitness.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...shareMeta({ title: TITLE, description: DESCRIPTION, image: ogPath("page", "blog") }),
  alternates: { canonical: "/blog" },
};

const fmt = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default function BlogIndex() {
  const posts = getAllPosts();
  return (
    <>
      <h1><T>Health & fitness blog</T></h1>
      <p className="lead"><T>Practical, evidence-based guides for everyday Indian life.</T></p>
      <div className="grid">
        {posts.map((p) => (
          <Link key={p.slug} href={`/blog/${p.slug}`} className="card">
            <span className="pill"><T>{p.tags[0] ?? "Health"}</T></span>
            <h2 className="card-title"><LocalText en={p.title} local={{ hi: p.local.hi?.title, bn: p.local.bn?.title }} /></h2>
            <p><LocalText en={p.description} local={{ hi: p.local.hi?.description, bn: p.local.bn?.description }} /></p>
            <p className="small" style={{ marginTop: 8 }}>
              {fmt(p.date)} · <T>{`${p.readingMinutes} min read`}</T>
            </p>
          </Link>
        ))}
      </div>
    </>
  );
}
