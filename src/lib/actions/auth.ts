"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { safeCallbackUrl } from "@/lib/safe-redirect";

export async function signInWithGoogle(callbackUrl: unknown) {
  await signIn("google", { redirectTo: safeCallbackUrl(callbackUrl) });
}

export async function signInWithDevLogin(formData: FormData) {
  const redirectTo = safeCallbackUrl(formData.get("callbackUrl"));
  try {
    await signIn("dev-login", {
      email: formData.get("email"),
      name: formData.get("name"),
      redirectTo,
    });
  } catch (error) {
    // signIn() redirects by throwing; only handle real auth failures.
    if (error instanceof AuthError) {
      redirect(
        `/login?error=invalid&callbackUrl=${encodeURIComponent(redirectTo)}`,
      );
    }
    throw error;
  }
}

export async function signInAsDemo() {
  try {
    await signIn("demo", { redirectTo: "/lists" });
  } catch (error) {
    if (error instanceof AuthError) redirect("/login?error=demo");
    throw error;
  }
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}
