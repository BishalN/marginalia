import type { Book, BookProgress, Library, Stars } from "./types";

export interface ReviewStats {
  books: number;
  started: number;
  finished: number;
  cardsSeen: number;
  cards: number;
  stars: number;
}

export function reviewStats(library: Library | null, positions: BookProgress, stars: Stars): ReviewStats {
  if (!library) {
    return { books: 0, started: 0, finished: 0, cardsSeen: 0, cards: 0, stars: 0 };
  }
  let started = 0;
  let finished = 0;
  let cardsSeen = 0;
  for (const book of library.books) {
    const position = positions[book.id];
    const total = book.highlights + book.notes;
    if (!position) continue;
    started += 1;
    cardsSeen += Math.min(position.cursor, total);
    if (position.cursor >= total - 1 && total > 0) finished += 1;
  }
  return {
    books: library.books.length,
    started,
    finished,
    cardsSeen,
    cards: library.entries.length,
    stars: Object.keys(stars).length,
  };
}

/**
 * The shelf you pick from. Books already in progress come first, most recently
 * opened at the top, so "continue" is always the first tile. Everything else
 * follows by how much is in it.
 */
export function orderForReview(books: Book[], positions: BookProgress): Book[] {
  return [...books].sort((a, b) => {
    const left = positions[a.id];
    const right = positions[b.id];
    const leftActive = left && left.cursor > 0 ? left.lastAt : 0;
    const rightActive = right && right.cursor > 0 ? right.lastAt : 0;
    if (leftActive !== rightActive) return rightActive - leftActive;
    return b.highlights + b.notes - (a.highlights + a.notes);
  });
}

export function bookProgressLabel(book: Book, cursor: number): string {
  const total = book.highlights + book.notes;
  if (cursor <= 0) return `${total.toLocaleString()} to go`;
  if (cursor >= total - 1) return "finished";
  return `${Math.min(cursor + 1, total).toLocaleString()} of ${total.toLocaleString()}`;
}
