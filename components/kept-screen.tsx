"use client";

import * as React from "react";
import Link from "next/link";
import { StarIcon } from "lucide-react";

import { plural } from "@/lib/format";
import { useLibrary } from "@/lib/store";
import { EntryRow } from "@/components/entry-row";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function KeptScreen() {
  const { ready, library, progress, booksById } = useLibrary();

  const grouped = React.useMemo(() => {
    const kept = (library?.entries ?? []).filter((entry) => progress[entry.id]?.status === "kept");
    const map = new Map<string, typeof kept>();
    for (const entry of kept) {
      const list = map.get(entry.bookId);
      if (list) list.push(entry);
      else map.set(entry.bookId, [entry]);
    }
    return [...map.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [library, progress]);

  const total = grouped.reduce((sum, [, entries]) => sum + entries.length, 0);

  if (!ready) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
        <Skeleton className="h-8 w-32" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
      <header>
        <h1 className="font-serif text-3xl tracking-tight">Kept</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {total > 0
            ? `${plural(total, "clipping")} you starred for later, from ${plural(grouped.length, "book")}`
            : "Star anything while you review and it lands here."}
        </p>
      </header>

      {total === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-border px-6 py-10 text-center">
          <StarIcon className="mx-auto size-5 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">
            Nothing kept yet. In a review session, press <span className="text-foreground">k</span> on
            the lines you want to keep close.
          </p>
          <Button className="mt-5" size="sm" render={<Link href="/" />}>
            Start a review
          </Button>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {grouped.map(([bookId, entries]) => {
            const book = booksById.get(bookId);
            return (
              <section key={bookId}>
                <div className="flex items-baseline justify-between gap-3 border-b border-border/70 pb-2">
                  <Link
                    href={`/book/${bookId}`}
                    className="font-serif text-[1.05rem] transition-colors hover:text-foreground/80"
                  >
                    {book?.title ?? "Unknown book"}
                  </Link>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    {entries.length}
                  </span>
                </div>
                <ul className="mt-1">
                  {entries.map((entry) => (
                    <EntryRow key={entry.id} entry={entry} />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
