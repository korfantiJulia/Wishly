import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { signOutAction } from "@/lib/actions/auth";
import { getCurrentUser } from "@/lib/current-user";
import { DEMO_TTL_HOURS, isDemoEmail } from "@/lib/demo/rules";
import { LogoMark } from "./Logo";

export function SiteHeader() {
  return (
    <header className="border-b border-sand-200 bg-sand-50/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-sand-900"
        >
          <LogoMark className="size-7" />
          Wishly
        </Link>
        {/* The logo is static; the user menu reads the session cookie,
            so it streams in without blocking the rest of the page. */}
        <Suspense fallback={<div className="h-9 w-24" aria-hidden />}>
          <UserMenu />
        </Suspense>
      </div>
    </header>
  );
}

async function UserMenu() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <Link
        href="/login"
        className="press rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-sand-50 hover:bg-brand-700"
      >
        Sign in
      </Link>
    );
  }

  return (
    <nav
      aria-label="Account"
      className="flex items-center gap-3 text-sm font-medium text-sand-600 sm:gap-4"
    >
      <Link href="/lists" className="hover:text-sand-900">
        My lists
      </Link>
      <Link href="/santa" className="hover:text-sand-900">
        Secret Santa
      </Link>
      <Link
        href="/account"
        title="Account"
        className="hidden items-center gap-2 text-sand-800 hover:text-sand-900 sm:flex"
      >
        {user.image ? (
          <Image
            src={user.image}
            alt=""
            width={28}
            height={28}
            className="rounded-full"
          />
        ) : (
          <span
            aria-hidden
            className="flex size-7 items-center justify-center rounded-full bg-coral-50 text-coral-700"
          >
            {(user.name ?? user.email ?? "?").charAt(0).toUpperCase()}
          </span>
        )}
        {user.name}
      </Link>
      {isDemoEmail(user.email) && (
        <span
          title={`Demo data is deleted after ${DEMO_TTL_HOURS} hours`}
          className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900"
        >
          Demo
        </span>
      )}
      <form action={signOutAction}>
        <button type="submit" className="hover:text-sand-900">
          Sign out
        </button>
      </form>
    </nav>
  );
}
