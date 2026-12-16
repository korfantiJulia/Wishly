import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { signOutAction } from "@/lib/actions/auth";
import { getCurrentUser } from "@/lib/current-user";
import { LogoMark } from "./Logo";

export function SiteHeader() {
  return (
    <header className="border-b border-stone-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4">
        <Link
          href="/"
          className="flex items-center gap-2 text-xl font-bold tracking-tight text-stone-900"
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
        className="rounded-full bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700"
      >
        Sign in
      </Link>
    );
  }

  return (
    <nav
      aria-label="Account"
      className="flex items-center gap-3 text-sm font-medium text-stone-600 sm:gap-4"
    >
      <Link href="/lists" className="hover:text-stone-900">
        My lists
      </Link>
      <Link href="/santa" className="hover:text-stone-900">
        Secret Santa
      </Link>
      <span className="hidden items-center gap-2 text-stone-800 sm:flex">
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
            className="flex size-7 items-center justify-center rounded-full bg-rose-100 text-rose-700"
          >
            {(user.name ?? user.email ?? "?").charAt(0).toUpperCase()}
          </span>
        )}
        {user.name}
      </span>
      <form action={signOutAction}>
        <button type="submit" className="hover:text-stone-900">
          Sign out
        </button>
      </form>
    </nav>
  );
}
