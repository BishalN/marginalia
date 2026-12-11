"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeftIcon, SearchIcon, SparklesIcon } from "lucide-react";

import { plural } from "@/lib/format";
import { useLibrary } from "@/lib/store";
import { EntryRow } from "@/components/entry-row";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const PAGE_SIZE = 120;

export function BookScreen({ bookId }: { bookId: string }) {
  const { ready, library, booksById, entriesByBook } = useLibrary();
  const [query, setQuery] = React.useState("");
  const [limit, setLimit] = React.useState(PAGE_SIZE);
  const [focusId, setFocusId] = React.useState<string | null>(null);

  const book = booksById.get(bookId);
  const entries = React.useMemo(() => entriesByBook.get(bookId) ?? [], [entriesByBook, bookId]);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const focus = params.get("entry");
    if (!focus) return;
    setFocusId(focus);
    const handle = window.setTimeout(() => {
      document.getElementById(focus)?.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 120);
    return () => window.clearTimeout(handle);
  }, [bookId]);

  const filtered = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return entries;
    return entries.filter((entry) => entry.text.toLowerCase().includes(needle));
  }, [entries, query]);

  React.useEffect(() => setLimit(PAGE_SIZE), [query]);

  if (!ready) return <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6" />;

  if (!book) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-20 sm:px-6">
        <h1 className="font-serif text-3xl">That book isn&apos;t here.</h1>
        <p className="mt-3 text-muted-foreground">
          {library ? "The link may be from an older import." : "Import your clippings first."}
        </p>
        <Button className="mt-6" variant="outline" render={<Link href="/library" />}>
          Back to the library
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
      <Link
        href="/library"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeftIcon className="size-3" />
        Library
      </Link>

      <header className="mt-5">
        <h1 className="font-serif text-[1.9rem] leading-tight tracking-tight sm:text-[2.2rem]">
          {book.title}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {book.author ? `${book.author} · ` : ""}
          {plural(book.highlights + book.notes, "clipping")}
          {book.notes > 0 ? ` · ${plural(book.notes, "note")}` : ""}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button size="sm" render={<Link href={`/?book=${book.id}`} />}>
            <SparklesIcon className="size-3.5" />
            Resurface this book
          </Button>
        </div>
      </header>

      <div className="relative mt-6">
        <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={`Search inside ${book.title}`}
          className="h-9 pl-8"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">Nothing in this book matches “{query}”.</p>
      ) : (
        <>
          <ul className="mt-4 divide-y divide-border/60">
            {filtered.slice(0, limit).map((entry) => (
              <EntryRow key={entry.id} entry={entry} highlighted={entry.id === focusId} />
            ))}
          </ul>
          {filtered.length > limit ? (
            <Button
              variant="ghost"
              size="sm"
              className="mt-4 w-full text-muted-foreground"
              onClick={() => setLimit((value) => value + PAGE_SIZE)}
            >
              Show {Math.min(PAGE_SIZE, filtered.length - limit)} more of{" "}
              {filtered.length.toLocaleString()}
            </Button>
          ) : null}
        </>
      )}
    </div>
  );
}
