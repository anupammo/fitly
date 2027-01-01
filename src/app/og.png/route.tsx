// The default link-preview picture (home and any page without its own).
import { ogImage } from "@/lib/og";
import { ogCard } from "@/lib/ogCards";

export const dynamic = "force-static";

export function GET() {
  return ogImage(ogCard("page", "home")!);
}
