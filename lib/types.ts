export type EntryKind = "highlight" | "note";

export interface Entry {
  id: string;
  bookId: string;
  kind: EntryKind;
  text: string;
  page: string | null;
  location: number | null;
  addedAt: number | null;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  highlights: number;
  notes: number;
  firstAdded: number | null;
  lastAdded: number | null;
}

export interface Library {
  version: 1;
  importedAt: number;
  sourceName: string;
  books: Book[];
  entries: Entry[];
}

/** entryId -> when it was starred. A quote is saved or it is not. */
export type Stars = Record<string, number>;

/** bookId -> how far through that book the reader has got. */
export interface BookPosition {
  cursor: number;
  seen: number;
  lastAt: number;
}

export type BookProgress = Record<string, BookPosition>;
