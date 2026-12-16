import "server-only";
import { io } from "next/cache";
import { prisma } from "@/lib/prisma";

const DEMO_EMAIL = "demo@wishly.local";

/**
 * Temporary: until authentication is added (stage 5), every action is
 * performed as the seeded demo user.
 */
export async function requireUserId(): Promise<string> {
  // Prisma talks to Postgres over a socket and generates ids with crypto,
  // which Next.js can't detect as request-time I/O. `io()` tells it so:
  // during prerendering it suspends, so this part streams in at request time.
  await io();
  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {},
    create: { email: DEMO_EMAIL, name: "Demo User" },
    select: { id: true },
  });
  return user.id;
}
