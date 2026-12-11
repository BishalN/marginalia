"use client";

import Link from "next/link";

import { hueFor, plural } from "@/lib/format";
import type { Book } from "@/lib/types";

export function BookTile({ book, index = 0 }: { book: Book; index?: number }) {
  const hue = hueFor(book.id);
  const total = book.highlights + book.notes;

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
        <span className="mt-1 block text-[0.7rem] tabular-nums text-muted-foreground/80">
          {plural(total, "clipping")}
          {book.notes > 0 ? ` · ${plural(book.notes, "note")}` : ""}
        </span>
      </span>
    </Link>
  );
}
