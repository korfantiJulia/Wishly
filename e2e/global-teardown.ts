import "dotenv/config";
import { Client } from "pg";

/**
 * Removes users created by e2e tests; their lists, gifts and reservations
 * are deleted by ON DELETE CASCADE. Uses plain `pg`: the generated Prisma
 * client is an ES module that Playwright's loader can't import here.
 */
export default async function globalTeardown() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query(
      `DELETE FROM "User" WHERE email LIKE '%@e2e.test' OR email LIKE '%@demo.wishly.invalid'`,
    );
  } finally {
    await client.end();
  }
}
