import type { Metadata } from "next";
import { Suspense } from "react";
import { isDevLoginEnabled, isGoogleEnabled } from "@/auth";
import { DemoButton } from "@/components/DemoButton";
import { Button, inputClass } from "@/components/ui/form";
import { signInWithDevLogin, signInWithGoogle } from "@/lib/actions/auth";
import { isDemoLoginEnabled } from "@/lib/demo/rules";
import { safeCallbackUrl } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="mx-auto flex max-w-sm flex-col gap-6 py-10">
      <div className="text-center">
        <h1 className="text-4xl font-extrabold tracking-[-0.03em]">Sign in</h1>
        <p className="mt-2 text-sand-600">
          Sign in to create wishlists. Your friends don&apos;t need an account
          to reserve gifts.
        </p>
      </div>
      {/* searchParams are only known at request time. */}
      <Suspense fallback={<div className="h-40" />}>
        <LoginOptions searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function LoginOptions({
  searchParams,
}: {
  searchParams: PageProps<"/login">["searchParams"];
}) {
  const params = await searchParams;
  const callbackUrl = safeCallbackUrl(params.callbackUrl);
  const error = params.error;

  return (
    <div className="flex flex-col gap-6 rounded-[28px] border border-transparent bg-white p-6 shadow-card">
      {error !== undefined && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error === "demo"
            ? "The demo is busy right now. Please try again in a few minutes."
            : "Sign in failed. Please try again."}
        </p>
      )}

      {isDemoLoginEnabled && (
        <div className="flex flex-col gap-3">
          <DemoButton />
          <p className="text-center text-sm text-sand-600">
            Just looking? Explore a ready-made account with sample lists and a
            Secret Santa game. It&apos;s deleted after a day.
          </p>
        </div>
      )}

      {isGoogleEnabled ? (
        <form action={signInWithGoogle.bind(null, callbackUrl)}>
          <Button type="submit" variant="secondary" className="w-full">
            <GoogleIcon /> Continue with Google
          </Button>
        </form>
      ) : (
        !isDemoLoginEnabled && (
          <p className="text-sm text-sand-500">
            Google sign-in is not configured. Set <code>AUTH_GOOGLE_ID</code>{" "}
            and <code>AUTH_GOOGLE_SECRET</code> to enable it.
          </p>
        )
      )}

      {isDevLoginEnabled && (
        <form
          action={signInWithDevLogin}
          className="flex flex-col gap-3 border-t border-sand-200 pt-5"
        >
          <p className="text-sm font-medium text-sand-800">
            Dev login{" "}
            <span className="font-normal text-sand-500">
              (local development only)
            </span>
          </p>
          <input type="hidden" name="callbackUrl" value={callbackUrl} />
          <label className="sr-only" htmlFor="dev-name">
            Name
          </label>
          <input
            id="dev-name"
            name="name"
            required
            defaultValue="Demo User"
            className={inputClass}
            placeholder="Name"
          />
          <label className="sr-only" htmlFor="dev-email">
            Email
          </label>
          <input
            id="dev-email"
            name="email"
            type="email"
            required
            defaultValue="demo@wishly.local"
            className={inputClass}
            placeholder="Email"
          />
          <Button type="submit">Sign in</Button>
        </form>
      )}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.8 3.6-4.9 6.7-4.9Z"
      />
    </svg>
  );
}
