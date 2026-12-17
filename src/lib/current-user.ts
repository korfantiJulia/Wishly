import "server-only";
import { redirect } from "next/navigation";
import { cacheLife } from "next/cache";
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
  // A private cache runs per request and may read cookies, and it lets
  // Next.js prefetch the signed-in UI ahead of a navigation (keeping it
  // instant). The result lives only in this user's browser, never on the
  // server. Inside a cache scope Auth.js may also use crypto.getRandomValues,
  // which plain prerendering forbids.
  "use cache: private";
  cacheLife("minutes");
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

/** Like requireUserId, for pages that show the user's details. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
