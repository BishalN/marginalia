import type { Entry, Library, Progress } from "./types";

export interface SessionOptions {
  size: number;
  bookId?: string;
  now?: number;
}

const DAY = 86_400_000;
/** Never show more than this many cards from one book in a mixed session. */
const PER_BOOK_CAP = 2;

/**
 * Picks what to reread.
 *
 * Weighting, in plain terms: something you have never seen beats something you
 * saw last week; a note you wrote yourself beats a highlight; a book you have
 * not opened in a while beats one you touched yesterday. Notes and highlights
 * both stay in the mix, and a mixed session draws from many books so review
 * does not turn into one long book.
 */
export function drawSession(library: Library, progress: Progress, options: SessionOptions): Entry[] {
  const now = options.now ?? Date.now();
  const pool = options.bookId
    ? library.entries.filter((entry) => entry.bookId === options.bookId)
    : library.entries;

  const weighted = pool
    .filter((entry) => progress[entry.id]?.status !== "dropped")
    .map((entry) => {
      const state = progress[entry.id];
      const lastSeen = state?.lastSeen ?? null;
      const age = lastSeen === null ? 365 : Math.min((now - lastSeen) / DAY, 365);
      const freshness = Math.min(age / 30, 3);
      const unseen = lastSeen === null ? 1.6 : 1;
      const kindWeight = entry.kind === "note" ? 1.25 : 1;
      return { entry, weight: Math.max(freshness, 0.05) * unseen * kindWeight };
    });

  const picked: Entry[] = [];
  const perBook = new Map<string, number>();
  const cap = options.bookId ? Number.POSITIVE_INFINITY : PER_BOOK_CAP;

  while (picked.length < options.size && weighted.length > 0) {
    const eligible = weighted.filter(
      (candidate) => (perBook.get(candidate.entry.bookId) ?? 0) < cap,
    );
    if (eligible.length === 0) break;

    const total = eligible.reduce((sum, candidate) => sum + candidate.weight, 0);
    let ticket = Math.random() * total;
    let chosen = eligible[eligible.length - 1];
    for (const candidate of eligible) {
      ticket -= candidate.weight;
      if (ticket <= 0) {
        chosen = candidate;
        break;
      }
    }

    picked.push(chosen.entry);
    perBook.set(chosen.entry.bookId, (perBook.get(chosen.entry.bookId) ?? 0) + 1);
    weighted.splice(weighted.indexOf(chosen), 1);
  }

  return picked;
}

export interface LibraryStats {
  books: number;
  highlights: number;
  notes: number;
  kept: number;
  reviewed: number;
  remaining: number;
}

export function libraryStats(library: Library | null, progress: Progress): LibraryStats {
  if (!library) return { books: 0, highlights: 0, notes: 0, kept: 0, reviewed: 0, remaining: 0 };
  let highlights = 0;
  let notes = 0;
  for (const entry of library.entries) {
    if (entry.kind === "note") notes += 1;
    else highlights += 1;
  }
  let kept = 0;
  let reviewed = 0;
  for (const entry of library.entries) {
    const state = progress[entry.id];
    if (state?.status === "kept") kept += 1;
    if (state && state.status !== "new") reviewed += 1;
  }
  return {
    books: library.books.length,
    highlights,
    notes,
    kept,
    reviewed,
    remaining: library.entries.length - reviewed,
  };
}
