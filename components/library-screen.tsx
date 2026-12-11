"use client";

import * as React from "react";
import Link from "next/link";
import { SearchIcon } from "lucide-react";

import { plural } from "@/lib/format";
import { useLibrary } from "@/lib/store";
import { BookTile } from "@/components/book-tile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

type Sort = "count" | "recent" | "title";

const SORTS: { value: Sort; label: string }[] = [
  { value: "count", label: "Most clippings" },
  { value: "recent", label: "Recently read" },
  { value: "title", label: "Title" },
];

export function LibraryScreen() {
  const { ready, library, stars, positions } = useLibrary();
  const [query, setQuery] = React.useState("");
  const [sort, setSort] = React.useState<Sort>("count");

  const stats = React.useMemo(() => {
    if (!library) return { books: 0, highlights: 0, notes: 0, kept: 0, started: 0 };
    let highlights = 0;
    let notes = 0;
    for (const entry of library.entries) {
      if (entry.kind === "note") notes += 1;
      else highlights += 1;
    }
    return {
      books: library.books.length,
      highlights,
      notes,
      kept: Object.keys(stars).length,
      started: Object.keys(positions).length,
    };
  }, [library, stars, positions]);

  const books = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = (library?.books ?? []).filter(
      (book) =>
        !needle ||
        book.title.toLowerCase().includes(needle) ||
        book.author.toLowerCase().includes(needle),
    );
    return [...list].sort((a, b) => {
      if (sort === "title") return a.title.localeCompare(b.title);
      if (sort === "recent") return (b.lastAdded ?? 0) - (a.lastAdded ?? 0);
      return b.highlights + b.notes - (a.highlights + a.notes);
    });
  }, [library, query, sort]);

  if (!ready) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6">
        <Skeleton className="h-8 w-40" />
        <div className="mt-8 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }).map((_, index) => (
            <Skeleton key={index} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!library) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-20 sm:px-6">
        <h1 className="font-serif text-3xl">No library yet.</h1>
        <p className="mt-3 text-muted-foreground">
          Import your Kindle clippings and every book you have read shows up here.
        </p>
        <Button className="mt-6" render={<Link href="/import" />}>
          Import clippings
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
      <header>
        <h1 className="font-serif text-3xl tracking-tight">Library</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {plural(stats.books, "book")} · {plural(stats.highlights, "highlight")} ·{" "}
          {plural(stats.notes, "note")}
          {stats.kept > 0 ? ` · ${plural(stats.kept, "starred quote")}` : ""}
        </p>
      </header>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter by title or author"
            className="h-9 pl-8"
            data-testid="library-filter"
          />
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-border/70 p-0.5">
          {SORTS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setSort(option.value)}
              className={
                sort === option.value
                  ? "rounded-md bg-muted px-2.5 py-1 text-xs text-foreground"
                  : "rounded-md px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
              }
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {books.length === 0 ? (
        <p className="mt-10 text-sm text-muted-foreground">No book matches “{query}”.</p>
      ) : (
        <div className="mt-6 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {books.map((book, index) => (
            <BookTile key={book.id} book={book} index={index} position={positions[book.id]} />
          ))}
        </div>
      )}
    </div>
  );
}
