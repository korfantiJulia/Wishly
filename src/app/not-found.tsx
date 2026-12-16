import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <p className="text-6xl" aria-hidden>
        🔍
      </p>
      <h1 className="text-2xl font-bold">Nothing here</h1>
      <p className="text-stone-600">
        This page or wishlist doesn&apos;t exist, or the link is out of date.
      </p>
      <Link
        href="/"
        className="rounded-full bg-rose-600 px-5 py-2 font-medium text-white hover:bg-rose-700"
      >
        Go home
      </Link>
    </div>
  );
}
