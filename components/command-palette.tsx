"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { BookOpenIcon, HighlighterIcon, StickyNoteIcon } from "lucide-react";

import { useLibrary } from "@/lib/store";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const MAX_ENTRIES = 12;
const MAX_BOOKS = 5;

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const { library, booksById } = useLibrary();
  const router = useRouter();
  const [query, setQuery] = React.useState("");

  const haystack = React.useMemo(
    () => (library?.entries ?? []).map((entry) => ({ entry, hay: entry.text.toLowerCase() })),
    [library],
  );

  const results = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return { books: (library?.books ?? []).slice(0, MAX_BOOKS), entries: [] };
    }
    const books = (library?.books ?? [])
      .filter((book) => book.title.toLowerCase().includes(needle) || book.author.toLowerCase().includes(needle))
      .slice(0, MAX_BOOKS);
    const entries = [];
    for (const row of haystack) {
      if (row.hay.includes(needle)) {
        entries.push(row.entry);
        if (entries.length >= MAX_ENTRIES) break;
      }
    }
    return { books, entries };
  }, [query, haystack, library]);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  const go = (href: string) => {
    onOpenChange(false);
    setQuery("");
    router.push(href);
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search your notes"
      description="Find a highlight, a note, or a book."
      className="sm:max-w-xl"
    >
      <Command shouldFilter={false}>
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder="Search every highlight and note…"
      />
      <CommandList className="max-h-[22rem]">
        <CommandEmpty>Nothing in your notes matches that.</CommandEmpty>

        {results.books.length > 0 ? (
          <CommandGroup heading="Books">
            {results.books.map((book) => (
              <CommandItem key={book.id} value={`book-${book.id}`} onSelect={() => go(`/book/${book.id}`)}>
                <BookOpenIcon className="size-4 text-muted-foreground" />
                <span className="truncate">{book.title}</span>
                <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                  {book.highlights + book.notes}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}

        {results.entries.length > 0 ? (
          <CommandGroup heading="Highlights and notes">
            {results.entries.map((entry) => {
              const book = booksById.get(entry.bookId);
              return (
                <CommandItem
                  key={entry.id}
                  value={`entry-${entry.id}`}
                  onSelect={() => go(`/book/${entry.bookId}?entry=${entry.id}`)}
                  className="items-start"
                >
                  {entry.kind === "note" ? (
                    <StickyNoteIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  ) : (
                    <HighlighterIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 block">{entry.text}</span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                      {book?.title}
                    </span>
                  </span>
                </CommandItem>
              );
            })}
          </CommandGroup>
        ) : null}
      </CommandList>
      </Command>
    </CommandDialog>
  );
}
