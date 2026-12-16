import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { mockWishlists } from "../src/data/mock";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const DEMO_EMAIL = "demo@wishly.local";

async function main() {
  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {},
    create: { email: DEMO_EMAIL, name: "Demo User" },
  });

  // Re-running the seed should give the same result, so start from scratch.
  await prisma.wishlist.deleteMany({ where: { ownerId: user.id } });

  for (const list of mockWishlists) {
    await prisma.wishlist.create({
      data: {
        title: list.title,
        description: list.description,
        eventDate: list.eventDate,
        ownerId: user.id,
        items: {
          create: list.items.map((item) => ({
            title: item.title,
            url: item.url,
            imageUrl: item.imageUrl,
            price: item.price,
            currency: item.currency,
            priority: item.priority,
            note: item.note,
          })),
        },
      },
    });
  }

  console.log(`Seeded ${mockWishlists.length} wishlists for ${DEMO_EMAIL}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
