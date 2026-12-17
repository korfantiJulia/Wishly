import "server-only";
import { randomBytes } from "node:crypto";
import { Priority } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { DEMO_EMAIL_DOMAIN, DEMO_TTL_HOURS } from "./rules";

/** Guards the free sign-up: at most this many demo accounts per hour. */
const MAX_DEMO_ACCOUNTS_PER_HOUR = 300;

const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=800&q=80`;

/**
 * Creates a fresh demo account with realistic data: two wishlists (one gift
 * already reserved by a friend), two friends with their own lists and a
 * Secret Santa game that's already drawn. Every visitor gets their own copy,
 * so nobody can spoil the demo for others. Old copies are deleted here too.
 *
 * Returns null when too many demo accounts were created in the last hour.
 */
export async function createDemoAccount() {
  await deleteExpiredDemoAccounts();

  const recent = await prisma.user.count({
    where: {
      email: { endsWith: `@${DEMO_EMAIL_DOMAIN}` },
      createdAt: { gt: new Date(Date.now() - 60 * 60 * 1000) },
    },
  });
  // Each demo creates 3 users (you + 2 friends).
  if (recent >= MAX_DEMO_ACCOUNTS_PER_HOUR * 3) return null;

  const tag = randomBytes(6).toString("hex");
  const email = (who: string) => `${who}-${tag}@${DEMO_EMAIL_DOMAIN}`;

  return prisma.$transaction(async (tx) => {
    const me = await tx.user.create({
      data: { name: "Alex", email: email("alex") },
      select: { id: true, name: true, email: true },
    });
    const olena = await tx.user.create({
      data: { name: "Olena", email: email("olena") },
    });
    const taras = await tx.user.create({
      data: { name: "Taras", email: email("taras") },
    });

    // ── Your lists ────────────────────────────────────────────────────
    const birthday = await tx.wishlist.create({
      data: {
        ownerId: me.id,
        title: "Birthday in March",
        description: "Turning 30! Anything from here would make me happy.",
        eventDate: nextDate(2, 14),
        items: {
          create: [
            {
              title: "Instant film camera",
              imageUrl: photo("1526170375885-4d8ecf77b99f"),
              price: 4500,
              priority: Priority.HIGH,
              note: "The white one, please. Film packs are welcome too!",
            },
            {
              title: "Wireless headphones",
              imageUrl: photo("1505740420928-5e560c06d30e"),
              price: 6200,
              priority: Priority.MEDIUM,
            },
            {
              title: "Portable speaker",
              imageUrl: photo("1608043152269-423dbba4e7e1"),
              price: 3200,
              priority: Priority.LOW,
            },
            {
              title: "Poetry book",
              imageUrl: photo("1544947950-fa07a98d237f"),
              price: 450,
              priority: Priority.LOW,
            },
            {
              title: "Pottery class for two",
              price: 1800,
              priority: Priority.MEDIUM,
              note: "Any studio in Kyiv, weekends are best.",
            },
          ],
        },
      },
      include: { items: { select: { id: true, title: true } } },
    });

    // A friend already reserved one gift. The owner's pages never show it:
    // that's the point of the app.
    const speaker = birthday.items.find((i) => i.title === "Portable speaker");
    if (speaker) {
      await tx.reservation.create({
        data: {
          itemId: speaker.id,
          guestName: "Taras",
          guestToken: randomBytes(16).toString("hex"),
        },
      });
    }

    const newYear = await tx.wishlist.create({
      data: {
        ownerId: me.id,
        title: "New Year wishes",
        eventDate: nextDate(11, 31),
        items: {
          create: [
            {
              title: "Ceramic mug",
              imageUrl: photo("1514228742587-6b1558fcca3d"),
              price: 350,
              priority: Priority.LOW,
            },
            {
              title: "Frames for a gallery wall",
              imageUrl: photo("1513519245088-0e12902e5a38"),
              price: 1200,
              priority: Priority.MEDIUM,
            },
          ],
        },
      },
    });

    // ── Friends' lists ────────────────────────────────────────────────
    const olenaList = await tx.wishlist.create({
      data: {
        ownerId: olena.id,
        title: "Olena's Christmas wishes",
        eventDate: nextDate(11, 25),
        items: {
          create: [
            {
              title: "Perfume",
              imageUrl: photo("1585386959984-a4155224a1ad"),
              price: 3800,
              priority: Priority.HIGH,
            },
            {
              title: "Sunglasses",
              imageUrl: photo("1572635196237-14b3f281503f"),
              price: 2600,
              priority: Priority.MEDIUM,
            },
            {
              title: "Insulated water bottle",
              imageUrl: photo("1602143407151-7111542de6e8"),
              price: 900,
              priority: Priority.LOW,
            },
          ],
        },
      },
    });
    const tarasList = await tx.wishlist.create({
      data: {
        ownerId: taras.id,
        title: "Taras's wishlist",
        items: {
          create: [
            {
              title: "Running shoes",
              imageUrl: photo("1542291026-7eec264c27ff"),
              price: 4200,
              priority: Priority.HIGH,
            },
            {
              title: "Smartwatch",
              imageUrl: photo("1523275335684-37898b6baf30"),
              price: 7000,
              priority: Priority.MEDIUM,
            },
          ],
        },
      },
    });

    // ── Secret Santa, already drawn: you give to Olena ────────────────
    const game = await tx.santaGame.create({
      data: {
        title: "Family New Year",
        organizerId: me.id,
        budget: 1000,
        exchangeDate: nextDate(11, 31),
        status: "DRAWN",
        drawnAt: new Date(),
      },
    });
    const [pMe, pOlena, pTaras] = await Promise.all(
      [
        { userId: me.id, wishlistId: newYear.id },
        { userId: olena.id, wishlistId: olenaList.id },
        { userId: taras.id, wishlistId: tarasList.id },
      ].map((data) =>
        tx.santaParticipant.create({ data: { ...data, gameId: game.id } }),
      ),
    );
    // A cycle: Alex → Olena → Taras → Alex.
    await tx.santaParticipant.update({
      where: { id: pMe.id },
      data: { recipientId: pOlena.id },
    });
    await tx.santaParticipant.update({
      where: { id: pOlena.id },
      data: { recipientId: pTaras.id },
    });
    await tx.santaParticipant.update({
      where: { id: pTaras.id },
      data: { recipientId: pMe.id },
    });

    return me;
  });
}

/** Demo data lives for a day; lists, gifts and games go with the users. */
async function deleteExpiredDemoAccounts() {
  await prisma.user.deleteMany({
    where: {
      email: { endsWith: `@${DEMO_EMAIL_DOMAIN}` },
      createdAt: { lt: new Date(Date.now() - DEMO_TTL_HOURS * 60 * 60 * 1000) },
    },
  });
}

/** The next occurrence of a month/day (month is 0-based), at UTC midnight. */
function nextDate(month: number, day: number): Date {
  const now = new Date();
  let date = new Date(Date.UTC(now.getUTCFullYear(), month, day));
  if (date < now)
    date = new Date(Date.UTC(now.getUTCFullYear() + 1, month, day));
  return date;
}
