import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-stone-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
        <Link
          href="/"
          className="text-xl font-bold tracking-tight text-stone-900"
        >
          🎁 Wishly
        </Link>
        <nav className="flex items-center gap-4 text-sm font-medium text-stone-600">
          <Link href="/lists" className="hover:text-stone-900">
            My lists
          </Link>
        </nav>
      </div>
    </header>
  );
}
