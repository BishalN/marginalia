"use client";

import * as React from "react";
import Link from "next/link";
import { SearchIcon } from "lucide-react";

import { plural } from "@/lib/format";
import { orderForReview, reviewStats } from "@/lib/review";
import { useLibrary } from "@/lib/store";
import { BookTile } from "@/components/book-tile";
import { ImportDrop } from "@/components/import-drop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

export function ReviewHome() {
  const { ready, library, positions, stars } = useLibrary();
  const [query, setQuery] = React.useState("");

  const stats = React.useMemo(() => reviewStats(library, positions, stars), [library, positions, stars]);

  const books = React.useMemo(() => {
    const ordered = orderForReview(library?.books ?? [], positions);
    const needle = query.trim().toLowerCase();
    if (!needle) return ordered;
    return ordered.filter(
      (book) =>
        book.title.toLowerCase().includes(needle) || book.author.toLowerCase().includes(needle),
    );
  }, [library, positions, query]);

  if (!ready) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6">
        <Skeleton className="h-8 w-52" />
        <div className="mt-8 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }).map((_, index) => (
            <Skeleton key={index} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!library) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-14 sm:px-6 sm:py-20">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Marginalia</p>
        <h1 className="mt-3 font-serif text-[2.6rem] leading-[1.08] tracking-tight sm:text-[3.2rem]">
          The notes you kept,
          <br />
          brought back.
        </h1>
        <p className="mt-5 max-w-md text-[0.95rem] leading-relaxed text-muted-foreground">
          Import your Kindle clippings once. Marginalia reads them, then hands them back a book at a
          time so the lines that mattered don&apos;t stay buried in a text file.
        </p>
        <ImportDrop />
        <dl className="mt-8 grid gap-4 text-sm sm:grid-cols-3">
          {[
            ["Your file stays put", "Parsed in the browser. Nothing is uploaded, no account."],
            ["One book at a time", "Pick a book, read it a quote at a time, and pick up where you left off."],
            ["Find anything", "Full text search across every book you have read."],
          ].map(([title, body]) => (
            <div key={title}>
              <dt className="font-medium">{title}</dt>
              <dd className="mt-1 text-muted-foreground">{body}</dd>
            </div>
          ))}
        </dl>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl tracking-tight">Pick a book to review</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {stats.started > 0
              ? `${plural(stats.started, "book")} in progress · ${stats.cardsSeen.toLocaleString()} of ${stats.cards.toLocaleString()} cards read`
              : `${plural(stats.books, "book")} on the shelf · ${stats.cards.toLocaleString()} cards`}
          </p>
        </div>
        <Button variant="outline" size="sm" render={<Link href="/library" />}>
          Browse the library
        </Button>
      </header>

      <div className="relative mt-6">
        <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Find a book"
          className="h-9 pl-8"
          data-testid="review-filter"
        />
      </div>

      {books.length === 0 ? (
        <p className="mt-10 text-sm text-muted-foreground">No book matches “{query}”.</p>
      ) : (
        <div className="mt-4 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {books.map((book, index) => (
            <BookTile key={book.id} book={book} index={index} position={positions[book.id]} />
          ))}
        </div>
      )}
    </div>
  );
}
