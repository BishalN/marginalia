export type EntryKind = "highlight" | "note";

export type ReviewStatus = "new" | "seen" | "kept" | "dropped";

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

export interface EntryProgress {
  status: ReviewStatus;
  lastSeen: number | null;
  times: number;
}

export type Progress = Record<string, EntryProgress>;

export const STATUS_LABEL: Record<ReviewStatus, string> = {
  new: "Not reviewed yet",
  seen: "Reviewed",
  kept: "Kept",
  dropped: "Let go",
};
