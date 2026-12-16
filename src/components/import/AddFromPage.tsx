"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { use, useEffect, useId, useState, useTransition } from "react";
import { browser } from "react-dom";
import { ItemForm } from "@/components/forms/ItemForm";
import type { Preview } from "@/components/forms/LinkImporter";
import {
  Button,
  FormError,
  inputClass,
  linkButtonClass,
} from "@/components/ui/form";
import { previewFromPage } from "@/lib/actions/link-preview";
import { createQuickWishlist } from "@/lib/actions/wishlists";

type ListOption = { id: string; title: string };

const STORAGE_KEY = "wishly:capture";
const MAX_AGE_MS = 30 * 60 * 1000;

type State =
  | { status: "reading" }
  | { status: "empty" }
  | { status: "error"; message: string }
  | { status: "ready"; preview: Preview };

/**
 * Reads what the bookmarklet captured (URL fragment), keeps it in
 * sessionStorage so it survives signing in, and shows the gift form
 * already filled in.
 *
 * The data exists only in the browser, so the component renders only there:
 * use(browser()) suspends it on the server (the page's <Suspense> fallback
 * is shown) instead of rendering HTML that wouldn't match.
 */
export function AddFromPage({
  signedIn,
  lists: initialLists,
}: {
  signedIn: boolean;
  lists: ListOption[];
}) {
  use(browser("The captured product lives in the URL fragment."));

  const [capture] = useState(takeCapture);
  const [state, setState] = useState<State>(
    capture ? { status: "reading" } : { status: "empty" },
  );
  const [lists, setLists] = useState(initialLists);
  const [listId, setListId] = useState(initialLists[0]?.id ?? "");

  useEffect(() => {
    // Signed out: the panel below asks to sign in; the data is saved.
    if (!capture || !signedIn) return;

    let cancelled = false;
    previewFromPage(capture)
      .then((result) => {
        if (cancelled) return;
        setState(
          result.ok
            ? { status: "ready", preview: result.preview }
            : { status: "error", message: result.message },
        );
      })
      .catch(() => {
        if (!cancelled) {
          setState({
            status: "error",
            message: "Something went wrong. Try the button again.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [capture, signedIn]);

  if (state.status === "empty") return <NoCapture />;

  if (!signedIn) {
    return (
      <Panel>
        <p className="text-sand-700">
          Sign in to save this gift. We&apos;ll keep it filled in for you.
        </p>
        <Link
          href={`/login?callbackUrl=${encodeURIComponent("/add")}`}
          className={linkButtonClass.primary}
        >
          Sign in
        </Link>
      </Panel>
    );
  }

  if (state.status === "error") return <FormError message={state.message} />;

  if (state.status === "reading") {
    return (
      <div
        aria-busy
        aria-label="Reading the page"
        className="h-96 animate-pulse rounded-[28px] bg-white shadow-card"
      />
    );
  }

  return (
    <div className="flex animate-rise flex-col gap-5">
      {lists.length === 0 ? (
        <QuickList
          onCreated={(list) => {
            setLists([list]);
            setListId(list.id);
          }}
        />
      ) : (
        <ListPicker lists={lists} value={listId} onChange={setListId} />
      )}
      {listId && (
        <ItemForm
          key={listId}
          mode="create"
          listId={listId}
          initialPreview={state.preview}
        />
      )}
    </div>
  );
}

/** Takes the capture from the URL fragment, or from storage after sign-in. */
function takeCapture(): unknown {
  const hash = window.location.hash.slice(1);
  if (hash) {
    // Remove the data from the address bar (and from the history entry).
    history.replaceState(null, "", window.location.pathname);
    try {
      const capture: unknown = JSON.parse(decodeURIComponent(hash));
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ savedAt: Date.now(), capture }),
      );
      return capture;
    } catch {
      return null;
    }
  }
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null");
    if (saved && Date.now() - saved.savedAt < MAX_AGE_MS) return saved.capture;
  } catch {
    // Broken storage entry: same as nothing saved.
  }
  return null;
}

function ListPicker({
  lists,
  value,
  onChange,
}: {
  lists: ListOption[];
  value: string;
  onChange: (id: string) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-sand-800">
        Add to list
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      >
        {lists.map((list) => (
          <option key={list.id} value={list.id}>
            {list.title}
          </option>
        ))}
      </select>
    </div>
  );
}

function QuickList({ onCreated }: { onCreated: (list: ListOption) => void }) {
  const id = useId();
  const [title, setTitle] = useState("My wishlist");
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function create() {
    setError(undefined);
    startTransition(async () => {
      const result = await createQuickWishlist(title);
      if ("id" in result) onCreated({ id: result.id, title: result.title });
      else if (!result.ok) setError(result.message);
    });
  }

  return (
    <Panel>
      <label htmlFor={id} className="text-sm font-medium text-sand-800">
        You don&apos;t have a list yet. Name your first one:
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={id}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className={inputClass}
          maxLength={100}
        />
        <Button
          type="button"
          onClick={create}
          disabled={isPending || !title.trim()}
          className="shrink-0"
        >
          <Plus aria-hidden className="size-4" />
          Create list
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </Panel>
  );
}

function NoCapture() {
  return (
    <Panel>
      <p className="text-sand-700">
        Open a product in any shop and press the <strong>Add to Wishly</strong>{" "}
        button in your bookmarks bar. The gift will open here, already filled
        in.
      </p>
      <Link href="/bookmarklet" className={linkButtonClass.primary}>
        Get the button
      </Link>
    </Panel>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-[28px] border border-transparent bg-white p-6 shadow-card">
      {children}
    </div>
  );
}
