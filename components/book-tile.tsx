"use client";

import Link from "next/link";

import { hueFor, plural } from "@/lib/format";
import { bookProgressLabel } from "@/lib/review";
import type { Book, BookPosition } from "@/lib/types";

export function BookTile({
  book,
  index = 0,
  position,
}: {
  book: Book;
  index?: number;
  position?: BookPosition;
}) {
  const hue = hueFor(book.id);
  const total = book.highlights + book.notes;
  const cursor = position?.cursor ?? 0;
  const percentage = total === 0 ? 0 : Math.round((Math.min(cursor, total) / total) * 100);
  const started = cursor > 0;

  return (
    <Link
      href={`/book/${book.id}`}
      className="group flex gap-3 rounded-lg border border-transparent px-3 py-2.5 transition-colors duration-200 hover:border-border hover:bg-card focus-visible:border-ring focus-visible:outline-none"
      style={{ animationDelay: `${Math.min(index, 16) * 14}ms` }}
    >
      <span
        aria-hidden
        className="mt-1 h-9 w-[3px] shrink-0 rounded-full opacity-80 transition-opacity duration-200 group-hover:opacity-100"
        style={{ backgroundColor: `oklch(0.62 0.1 ${hue})` }}
      />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 block font-serif text-[1.02rem] leading-snug tracking-[0.002em]">
          {book.title}
        </span>
        <span className="mt-0.5 block truncate text-xs text-muted-foreground">
          {book.author || "Author not recorded"}
        </span>
        <span className="mt-1 flex items-center gap-2 text-[0.7rem] tabular-nums text-muted-foreground/80">
          <span>{plural(total, "clipping")}</span>
          {started ? (
            <>
              <span aria-hidden>·</span>
              <span className={percentage >= 100 ? "text-foreground/80" : ""}>
                {bookProgressLabel(book, cursor)}
              </span>
            </>
          ) : null}
        </span>
        {started ? (
          <span className="mt-1.5 block h-[2px] w-full overflow-hidden rounded-full bg-muted">
            <span
              className="block h-full rounded-full bg-foreground/50 transition-[width] duration-300"
              style={{ width: `${percentage}%` }}
            />
          </span>
        ) : null}
      </span>
    </Link>
  );
}
