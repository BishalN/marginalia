import { bookKey, type ParsedBook } from "./clippings";
import type { Book, Entry, Library } from "./types";

/** FNV-1a, base36. Stable across runs so ids survive a re-import. */
export function hashId(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

/**
 * Turns parsed clippings into the shape the app reads. Bookmarks are dropped:
 * they carry a position but no words, so there is nothing to reread.
 */
export function buildLibrary(parsed: ParsedBook[], sourceName: string): Library {
  const books: Book[] = [];
  const entries: Entry[] = [];
  const seen = new Set<string>();

  for (const parsedBook of parsed) {
    const bookId = `b${hashId(bookKey(parsedBook.title))}`;
    let highlights = 0;
    let notes = 0;
    let firstAdded: number | null = null;
    let lastAdded: number | null = null;

    for (const clipping of parsedBook.clippings) {
      if (clipping.kind === "bookmark") continue;
      if (!clipping.text.trim()) continue;

      const base = `${bookId}|${clipping.kind}|${clipping.location ?? ""}|${clipping.text}`;
      let id = `e${hashId(base)}`;
      let suffix = 2;
      while (seen.has(id)) {
        id = `e${hashId(base)}-${suffix}`;
        suffix += 1;
      }
      seen.add(id);

      entries.push({
        id,
        bookId,
        kind: clipping.kind,
        text: clipping.text,
        page: clipping.page,
        location: clipping.location,
        addedAt: clipping.addedAt,
      });

      if (clipping.kind === "highlight") highlights += 1;
      else notes += 1;

      if (clipping.addedAt !== null) {
        firstAdded = firstAdded === null ? clipping.addedAt : Math.min(firstAdded, clipping.addedAt);
        lastAdded = lastAdded === null ? clipping.addedAt : Math.max(lastAdded, clipping.addedAt);
      }
    }

    if (highlights + notes === 0) continue;

    books.push({
      id: bookId,
      title: parsedBook.title,
      author: parsedBook.author,
      highlights,
      notes,
      firstAdded,
      lastAdded,
    });
  }

  // Reading order inside a book is location order; that is how the notes read.
  entries.sort((a, b) => {
    if (a.bookId !== b.bookId) return a.bookId < b.bookId ? -1 : 1;
    const left = a.location ?? Number.MAX_SAFE_INTEGER;
    const right = b.location ?? Number.MAX_SAFE_INTEGER;
    if (left !== right) return left - right;
    return (a.addedAt ?? 0) - (b.addedAt ?? 0);
  });

  books.sort((a, b) => b.highlights + b.notes - (a.highlights + a.notes));

  return {
    version: 1,
    importedAt: Date.now(),
    sourceName,
    books,
    entries,
  };
}

export function groupByBook(entries: Entry[]): Map<string, Entry[]> {
  const map = new Map<string, Entry[]>();
  for (const entry of entries) {
    const list = map.get(entry.bookId);
    if (list) list.push(entry);
    else map.set(entry.bookId, [entry]);
  }
  return map;
}
