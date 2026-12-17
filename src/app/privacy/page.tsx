import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/PageHeader";
import { DEMO_TTL_HOURS } from "@/lib/demo/rules";

export const metadata: Metadata = { title: "Privacy policy" };

const CONTACT_URL = "https://github.com/korfantiJulia/Wishly/issues";

export default function PrivacyPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8">
      <PageHeader title="Privacy policy">
        <p className="text-sand-600">Last updated: 17 December 2026</p>
      </PageHeader>

      <Section title="What Wishly is">
        <p>
          Wishly lets you create wishlists, share them with a link and run
          Secret Santa games. Friends can reserve gifts secretly: the list owner
          never sees who reserved what.
        </p>
      </Section>

      <Section title="What we store">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Your account.</strong> When you sign in with Google we
            receive your name, email address and profile picture. We use them
            only to show who you are in the app and to let you sign in again. We
            don&apos;t get your password or access to anything else in your
            Google account.
          </li>
          <li>
            <strong>What you create.</strong> Your wishlists and gifts (titles,
            links, photos, prices, notes) and the Secret Santa games you join,
            including the wishlist you pick for a game.
          </li>
          <li>
            <strong>Reservations by guests.</strong> A guest who reserves a gift
            types a name, which other guests can see. The browser gets a random
            identifier in a cookie (<code>wishly_guest</code>, kept for a year)
            so the guest can cancel the reservation later. The name is also
            saved in the browser&apos;s local storage to fill it in next time.
          </li>
          <li>
            <strong>Demo accounts.</strong> &quot;Try the demo&quot; creates a
            temporary account with sample data. It&apos;s deleted automatically
            after {DEMO_TTL_HOURS} hours.
          </li>
        </ul>
      </Section>

      <Section title="Cookies">
        <p>
          We use only the cookies the app needs to work: the sign-in session and
          the guest reservation cookie described above. There are no ads, no
          analytics and no tracking cookies.
        </p>
      </Section>

      <Section title="Links to shops">
        <p>
          When you paste a shop link, our server downloads that page to read the
          product name, photo and price. The &quot;Add to Wishly&quot; button
          reads the same details from the page open in your browser and sends
          them only to Wishly.
        </p>
      </Section>

      <Section title="Who processes the data">
        <p>
          The app runs on Vercel, and the database is hosted by Neon in the
          United States. Sign-in is provided by Google. We don&apos;t sell or
          share your data with anyone else.
        </p>
      </Section>

      <Section title="Your choices">
        <p>
          You can edit or delete your lists and games at any time, and delete
          your whole account on the{" "}
          <Link
            href="/account"
            className="font-medium text-brand-700 underline"
          >
            account page
          </Link>
          . Deleting the account removes your lists, gifts, reservations on them
          and the games you organize. Guests can cancel their reservations on
          the shared list.
        </p>
      </Section>

      <Section title="Contact">
        <p>
          Questions or requests:{" "}
          <a
            href={CONTACT_URL}
            className="font-medium text-brand-700 underline"
            rel="noopener noreferrer"
            target="_blank"
          >
            open an issue on GitHub
          </a>
          .
        </p>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 text-sand-700">
      <h2 className="text-xl font-bold tracking-tight text-sand-900">
        {title}
      </h2>
      {children}
    </section>
  );
}
