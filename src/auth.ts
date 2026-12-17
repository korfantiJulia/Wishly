import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";
import type { Provider } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { z } from "zod";
import { createDemoAccount } from "@/lib/demo/demo-account";
import { isDemoLoginEnabled } from "@/lib/demo/rules";
import { prisma } from "@/lib/prisma";

export const isGoogleEnabled = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
);

/**
 * Passwordless login by e-mail, for local development and e2e tests only.
 * Anyone could sign in as anyone with it, so it must stay off in production.
 */
export const isDevLoginEnabled =
  process.env.AUTH_DEV_LOGIN === "true" &&
  process.env.VERCEL_ENV !== "production";

const devLoginSchema = z.object({
  email: z.email().max(200),
  name: z.string().trim().min(1).max(100),
});

const providers: Provider[] = [];

if (isGoogleEnabled) providers.push(Google);

if (isDemoLoginEnabled) {
  providers.push(
    Credentials({
      id: "demo",
      name: "Demo",
      credentials: {},
      // No input: every press creates a fresh demo account with sample data.
      authorize: () => createDemoAccount(),
    }),
  );
}

if (isDevLoginEnabled) {
  providers.push(
    Credentials({
      id: "dev-login",
      name: "Dev login",
      credentials: { email: {}, name: {} },
      async authorize(credentials) {
        const parsed = devLoginSchema.safeParse(credentials);
        if (!parsed.success) return null;
        const { email, name } = parsed.data;
        return prisma.user.upsert({
          where: { email },
          update: {},
          create: { email, name },
        });
      },
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Stores users and their linked Google accounts in our database.
  adapter: PrismaAdapter(prisma),
  // JWT sessions live in an encrypted cookie (no DB lookup per request).
  // Credentials providers only work with JWT sessions.
  session: { strategy: "jwt" },
  providers,
  pages: { signIn: "/login" },
  callbacks: {
    async jwt({ token, trigger }) {
      // A JWT stays valid until it expires, even if the account is gone.
      // Checking that the user still exists makes a deleted account's
      // session useless at once, on every device (one primary-key lookup).
      if (trigger || !token.sub) return token; // Just signed in.
      const user = await prisma.user.findUnique({
        where: { id: token.sub },
        select: { id: true },
      });
      return user ? token : null;
    },
    session({ session, token }) {
      // Expose the user id to the app; `sub` holds it in the JWT.
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});
