// Each 3D icon as a plain SVG file (/i3d/flame), so canvases and other apps can draw it.
import Icon3D, { ICON_NAMES } from "@/components/Icon3D";
import { svgMarkup } from "@/lib/og";
import type { IconName } from "@/lib/family";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return ICON_NAMES.map((name) => ({ name }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!ICON_NAMES.includes(name as IconName)) return new Response("Not found", { status: 404 });
  const svg = svgMarkup(<Icon3D name={name as IconName} size={512} />).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=31536000, immutable" } });
}
