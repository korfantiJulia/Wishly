import { SearchX } from "lucide-react";
import Link from "next/link";
import { IconTile } from "@/components/ui/IconTile";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <IconTile icon={SearchX} size="lg" />
      <h1 className="text-3xl font-extrabold tracking-tight">Nothing here</h1>
      <p className="text-sand-600">
        This page or wishlist doesn&apos;t exist, or the link is out of date.
      </p>
      <Link
        href="/"
        className="rounded-full bg-brand-600 px-5 py-2 font-medium text-white hover:bg-brand-700"
      >
        Go home
      </Link>
    </div>
  );
}
