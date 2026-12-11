"use client";

import * as React from "react";
import { StarIcon } from "lucide-react";

import { formatDate, placeLabel } from "@/lib/format";
import { useLibrary } from "@/lib/store";
import type { Entry } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export function EntryRow({
  entry,
  highlighted = false,
  showBook = false,
}: {
  entry: Entry;
  highlighted?: boolean;
  showBook?: boolean;
}) {
  const { progress, setStatus, booksById } = useLibrary();
  const kept = progress[entry.id]?.status === "kept";
  const book = booksById.get(entry.bookId);

  const toggle = () => setStatus(entry.id, kept ? "seen" : "kept");

  return (
    <li
      id={entry.id}
      className={cn(
        "group scroll-mt-24 rounded-lg px-3 py-3 transition-colors duration-300",
        highlighted ? "bg-accent/70" : "hover:bg-card",
      )}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "font-serif text-[1.05rem] leading-[1.65]",
              entry.kind === "note" && "italic text-foreground/90",
            )}
          >
            {entry.text}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.7rem] text-muted-foreground">
            {entry.kind === "note" ? (
              <Badge variant="outline" className="h-4 px-1.5 text-[0.6rem] uppercase tracking-[0.08em]">
                note
              </Badge>
            ) : null}
            {showBook && book ? <span className="truncate">{book.title}</span> : null}
            {placeLabel(entry) ? <span>{placeLabel(entry)}</span> : null}
            {entry.addedAt ? <span aria-hidden>·</span> : null}
            {entry.addedAt ? <span>{formatDate(entry.addedAt)}</span> : null}
          </div>
        </div>

        <button
          type="button"
          onClick={toggle}
          aria-label={kept ? "Remove from kept" : "Keep this clipping"}
          aria-pressed={kept}
          className={cn(
            "-mr-1 -mt-1 shrink-0 rounded-md p-2 transition-[color,opacity,transform] duration-150 active:scale-95",
            "text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
            kept
              ? "text-ember opacity-100"
              : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100",
          )}
        >
          <StarIcon className={cn("size-4", kept && "fill-current")} />
        </button>
      </div>
    </li>
  );
}
