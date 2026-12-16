import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";

export type CurrentUser = {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
};

/**
 * Data Access Layer entry point: reads the session cookie and returns the
 * signed-in user, or null. Reading cookies makes the caller request-time,
 * so components that use it must sit inside <Suspense>.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  // Auth.js generates random values (crypto.getRandomValues) while it sets
  // itself up, which Next.js rejects during any kind of prerendering,
  // including runtime prefetches where cookies() is already available.
  // connection() makes rendering wait for a real request first.
  await connection();
  const session = await auth();
  const user = session?.user;
  if (!user?.id) return null;
  return {
    id: user.id,
    name: user.name ?? null,
    email: user.email ?? null,
    image: user.image ?? null,
  };
}

/**
 * Use in pages and Server Actions that need a signed-in user.
 * The proxy already redirects anonymous visitors, but that's only an
 * optimistic check: the real check must happen next to the data.
 */
export async function requireUserId(): Promise<string> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user.id;
}
