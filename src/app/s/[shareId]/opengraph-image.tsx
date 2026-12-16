import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getSharedListSummary } from "@/lib/data/shared-lists";
import { formatDate, pluralize } from "@/lib/format";

// The picture shown when the share link is sent in a messenger.
export const alt = "Wishlist on Wishly";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The default OG font has no Cyrillic, and list titles are often in
// Ukrainian, so we ship Inter (latin + cyrillic subsets).
async function loadFonts() {
  const dir = join(process.cwd(), "assets/fonts");
  const file = (name: string) => readFile(join(dir, name));
  const [latin400, cyr400, latin700, cyr700] = await Promise.all([
    file("inter-latin-400-normal.woff"),
    file("inter-cyrillic-400-normal.woff"),
    file("inter-latin-700-normal.woff"),
    file("inter-cyrillic-700-normal.woff"),
  ]);
  return [
    { name: "Inter", data: latin400, weight: 400 as const },
    { name: "Inter", data: cyr400, weight: 400 as const },
    { name: "Inter", data: latin700, weight: 700 as const },
    { name: "Inter", data: cyr700, weight: 700 as const },
  ];
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ shareId: string }>;
}) {
  const { shareId } = await params;
  const [list, fonts] = await Promise.all([
    getSharedListSummary(shareId),
    loadFonts(),
  ]);

  const title = list?.title ?? "Wishlist";
  const owner = list?.owner.name ?? "A friend";
  const details = list
    ? [
        pluralize(list._count.items, "gift idea", "gift ideas"),
        list.eventDate ? formatDate(list.eventDate) : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : "";

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "linear-gradient(135deg, #fff1f2 0%, #fafaf9 60%)",
        fontFamily: "Inter",
        color: "#1c1917",
      }}
    >
      {/* No emoji here: next/og would download emoji images at runtime. */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          fontSize: 40,
          fontWeight: 700,
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            background: "#e11d48",
          }}
        />
        Wishly
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ fontSize: 36, color: "#e11d48" }}>
          {`${owner}'s wishlist`}
        </div>
        <div
          style={{
            fontSize: 84,
            fontWeight: 700,
            lineHeight: 1.05,
            letterSpacing: -2,
          }}
        >
          {title.length > 60 ? `${title.slice(0, 59)}…` : title}
        </div>
        {details && (
          <div style={{ fontSize: 36, color: "#57534e" }}>{details}</div>
        )}
      </div>
      <div style={{ fontSize: 30, color: "#78716c" }}>
        Reserve a gift secretly — the owner won&apos;t see who took what.
      </div>
    </div>,
    { ...size, fonts },
  );
}
