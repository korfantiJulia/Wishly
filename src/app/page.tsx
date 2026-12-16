import { WishlistCard } from "@/components/WishlistCard";
import { mockWishlists } from "@/data/mock";

export default function HomePage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold tracking-tight">My wishlists</h1>
      <ul className="grid gap-4 sm:grid-cols-2">
        {mockWishlists.map((list) => (
          <li key={list.id}>
            <WishlistCard
              href={`/lists/${list.id}`}
              title={list.title}
              description={list.description}
              eventDate={list.eventDate}
              itemCount={list.items.length}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
