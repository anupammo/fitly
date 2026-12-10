import type { NextRequest } from "next/server";
import { authEnabled, getAuth } from "@/lib/auth/server";

type Ctx = { params: Promise<{ path: string[] }> };
type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

function route(method: Method) {
  return (req: NextRequest, ctx: Ctx) => {
    if (!authEnabled()) return Response.json({ error: "Sign-in is not set up yet" }, { status: 503 });
    return getAuth().handler()[method](req, ctx);
  };
}

export const GET = route("GET");
export const POST = route("POST");
export const PUT = route("PUT");
export const PATCH = route("PATCH");
export const DELETE = route("DELETE");
