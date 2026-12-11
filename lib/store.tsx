"use client";

import * as React from "react";

import { parseClippings } from "./clippings";
import { clearAll, readKey, writeKey } from "./db";
import { buildLibrary } from "./library";
import type { Book, BookProgress, Entry, Library, Stars } from "./types";

const LIBRARY_KEY = "library:v1";
const STARS_KEY = "stars:v1";
const POSITIONS_KEY = "book-progress:v1";
/** The first version tracked seen/kept/dropped per clipping. Kept is migrated to a star. */
const LEGACY_KEY = "progress:v1";

interface LegacyState {
  status?: string;
}

export interface ImportSummary {
  books: number;
  entries: number;
  milliseconds: number;
}

interface LibraryStore {
  ready: boolean;
  error: string | null;
  library: Library | null;
  stars: Stars;
  positions: BookProgress;
  booksById: Map<string, Book>;
  entriesById: Map<string, Entry>;
  entriesByBook: Map<string, Entry[]>;
  importText: (text: string, sourceName: string) => Promise<ImportSummary>;
  importFile: (file: File) => Promise<ImportSummary>;
  toggleStar: (entryId: string) => void;
  savePosition: (bookId: string, cursor: number) => void;
  resetBook: (bookId: string) => void;
  reset: () => Promise<void>;
}

const LibraryContext = React.createContext<LibraryStore | null>(null);

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [library, setLibrary] = React.useState<Library | null>(null);
  const [stars, setStars] = React.useState<Stars>({});
  const [positions, setPositions] = React.useState<BookProgress>({});

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [storedLibrary, storedStars, storedPositions, legacy] = await Promise.all([
          readKey<Library>(LIBRARY_KEY),
          readKey<Stars>(STARS_KEY),
          readKey<BookProgress>(POSITIONS_KEY),
          readKey<Record<string, LegacyState>>(LEGACY_KEY),
        ]);
        if (cancelled) return;
        if (storedLibrary) setLibrary(storedLibrary);

        const nextStars: Stars = storedStars ?? {};
        if (!storedStars && legacy) {
          // Carry the old "kept" clippings over as stars so nothing is lost.
          for (const [entryId, state] of Object.entries(legacy)) {
            if (state?.status === "kept") nextStars[entryId] = Date.now();
          }
        }
        setStars(nextStars);
        if (storedPositions) setPositions(storedPositions);
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Could not read local storage.");
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Both stores change on every tap, so writes are batched.
  const starsRef = React.useRef(stars);
  starsRef.current = stars;
  const positionsRef = React.useRef(positions);
  positionsRef.current = positions;

  React.useEffect(() => {
    if (!ready) return;
    const handle = setTimeout(() => void writeKey(STARS_KEY, starsRef.current), 400);
    return () => clearTimeout(handle);
  }, [stars, ready]);

  React.useEffect(() => {
    if (!ready) return;
    const handle = setTimeout(() => void writeKey(POSITIONS_KEY, positionsRef.current), 400);
    return () => clearTimeout(handle);
  }, [positions, ready]);

  const importText = React.useCallback(async (text: string, sourceName: string) => {
    const started = performance.now();
    const parsed = parseClippings(text);
    const next = buildLibrary(parsed, sourceName);
    if (next.entries.length === 0) {
      throw new Error("No clippings found in that file.");
    }
    await writeKey(LIBRARY_KEY, next);
    setLibrary(next);
    return {
      books: next.books.length,
      entries: next.entries.length,
      milliseconds: Math.round(performance.now() - started),
    };
  }, []);

  const importFile = React.useCallback(
    async (file: File) => importText(await file.text(), file.name),
    [importText],
  );

  const toggleStar = React.useCallback((entryId: string) => {
    setStars((current) => {
      const next = { ...current };
      if (next[entryId]) delete next[entryId];
      else next[entryId] = Date.now();
      return next;
    });
  }, []);

  const savePosition = React.useCallback((bookId: string, cursor: number) => {
    setPositions((current) => {
      const prior = current[bookId];
      if (prior && prior.cursor === cursor) return current;
      return {
        ...current,
        [bookId]: {
          cursor,
          seen: Math.max(prior?.seen ?? 0, cursor),
          lastAt: Date.now(),
        },
      };
    });
  }, []);

  const resetBook = React.useCallback((bookId: string) => {
    setPositions((current) => {
      const next = { ...current };
      delete next[bookId];
      return next;
    });
  }, []);

  const reset = React.useCallback(async () => {
    await clearAll();
    setLibrary(null);
    setStars({});
    setPositions({});
  }, []);

  const booksById = React.useMemo(
    () => new Map((library?.books ?? []).map((book) => [book.id, book])),
    [library],
  );

  const entriesById = React.useMemo(
    () => new Map((library?.entries ?? []).map((entry) => [entry.id, entry])),
    [library],
  );

  const entriesByBook = React.useMemo(() => {
    const map = new Map<string, Entry[]>();
    for (const entry of library?.entries ?? []) {
      const list = map.get(entry.bookId);
      if (list) list.push(entry);
      else map.set(entry.bookId, [entry]);
    }
    return map;
  }, [library]);

  const value = React.useMemo<LibraryStore>(
    () => ({
      ready,
      error,
      library,
      stars,
      positions,
      booksById,
      entriesById,
      entriesByBook,
      importText,
      importFile,
      toggleStar,
      savePosition,
      resetBook,
      reset,
    }),
    [
      ready,
      error,
      library,
      stars,
      positions,
      booksById,
      entriesById,
      entriesByBook,
      importText,
      importFile,
      toggleStar,
      savePosition,
      resetBook,
      reset,
    ],
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary(): LibraryStore {
  const store = React.useContext(LibraryContext);
  if (!store) throw new Error("useLibrary must be used inside LibraryProvider.");
  return store;
}
