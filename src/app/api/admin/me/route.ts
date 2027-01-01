// Lets the Account page show the owner link to admins only; everyone else gets a 404.
import { currentAdmin, hidden, noStore } from "@/lib/adminServer";

export const dynamic = "force-dynamic";

export async function GET() {
  return (await currentAdmin()) ? Response.json({ admin: true }, { headers: noStore }) : hidden();
}
