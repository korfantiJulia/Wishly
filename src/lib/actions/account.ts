"use server";

import { signOut } from "@/auth";
import { requireUserId } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";

/**
 * Deletes the signed-in user. Lists, gifts, their reservations, games the
 * user organizes and their game memberships go with it (ON DELETE CASCADE).
 */
export async function deleteAccount() {
  const userId = await requireUserId();
  await prisma.user.delete({ where: { id: userId } });
  await signOut({ redirectTo: "/" });
}
