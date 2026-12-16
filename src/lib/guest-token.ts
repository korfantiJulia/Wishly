import "server-only";
import { cookies } from "next/headers";

const COOKIE_NAME = "wishly_guest";
const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * Guests don't have accounts. A random token in an httpOnly cookie remembers
 * "this browser made these reservations", so the guest can cancel them later.
 * httpOnly: page scripts can't read it, so XSS can't steal it.
 */
export async function getGuestToken(): Promise<string | undefined> {
  return (await cookies()).get(COOKIE_NAME)?.value;
}

/** Cookies can only be set in Server Actions and Route Handlers. */
export async function getOrCreateGuestToken(): Promise<string> {
  const store = await cookies();
  const existing = store.get(COOKIE_NAME)?.value;
  if (existing) return existing;

  const token = crypto.randomUUID();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ONE_YEAR,
  });
  return token;
}
