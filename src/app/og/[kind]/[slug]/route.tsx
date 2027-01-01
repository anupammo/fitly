// Link-preview image for one page: /og/tool/bmi-calculator, /og/food/roti, /og/blog/..., /og/page/tools.
import { ogImage } from "@/lib/og";
import { ogCard, ogParams } from "@/lib/ogCards";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return ogParams();
}

export async function GET(_req: Request, { params }: { params: Promise<{ kind: string; slug: string }> }) {
  const { kind, slug } = await params;
  const card = ogCard(kind, slug);
  if (!card) return new Response("Not found", { status: 404 });
  return ogImage(card, { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800", "Content-Type": "image/png" });
}
