import { createNeonAuth } from "@neon/auth/next/server";

type Auth = ReturnType<typeof createNeonAuth>;
let instance: Auth | null = null;

/** True when this deployment has sign-in configured (env vars present). */
export const authEnabled = () => Boolean(process.env.NEON_AUTH_BASE_URL && (process.env.NEON_AUTH_COOKIE_SECRET ?? "").length >= 32);

/** Created on first use so builds without auth env vars still work. */
export function getAuth(): Auth {
  if (!authEnabled()) throw new Error("Sign-in is not configured on this deployment");
  instance ??= createNeonAuth({
    baseUrl: process.env.NEON_AUTH_BASE_URL!,
    cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
  });
  return instance;
}

/** The signed-in user's id, or null. */
export async function currentUserId(): Promise<string | null> {
  if (!authEnabled()) return null;
  const { data } = await getAuth().getSession();
  return data?.user?.id ?? null;
}
