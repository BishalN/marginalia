"use client";

import * as React from "react";

import { parseClippings } from "./clippings";
import { clearAll, readKey, writeKey } from "./db";
import { buildLibrary } from "./library";
import type { Book, Entry, Library, Progress, ReviewStatus } from "./types";

const LIBRARY_KEY = "library:v1";
const PROGRESS_KEY = "progress:v1";

export interface ImportSummary {
  books: number;
  entries: number;
  milliseconds: number;
}

interface LibraryStore {
  ready: boolean;
  error: string | null;
  library: Library | null;
  progress: Progress;
  booksById: Map<string, Book>;
  entriesById: Map<string, Entry>;
  entriesByBook: Map<string, Entry[]>;
  importText: (text: string, sourceName: string) => Promise<ImportSummary>;
  importFile: (file: File) => Promise<ImportSummary>;
  setStatus: (entryId: string, status: ReviewStatus) => void;
  reset: () => Promise<void>;
}

const LibraryContext = React.createContext<LibraryStore | null>(null);

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [library, setLibrary] = React.useState<Library | null>(null);
  const [progress, setProgress] = React.useState<Progress>({});

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [storedLibrary, storedProgress] = await Promise.all([
          readKey<Library>(LIBRARY_KEY),
          readKey<Progress>(PROGRESS_KEY),
        ]);
        if (cancelled) return;
        if (storedLibrary) setLibrary(storedLibrary);
        if (storedProgress) setProgress(storedProgress);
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

  // Progress changes on every keystroke-sized action, so writes are batched.
  const pending = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestProgress = React.useRef(progress);
  latestProgress.current = progress;

  React.useEffect(() => {
    if (!ready) return;
    if (pending.current) clearTimeout(pending.current);
    pending.current = setTimeout(() => {
      void writeKey(PROGRESS_KEY, latestProgress.current);
    }, 500);
    return () => {
      if (pending.current) clearTimeout(pending.current);
    };
  }, [progress, ready]);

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

  const setStatus = React.useCallback((entryId: string, status: ReviewStatus) => {
    setProgress((current) => {
      const prior = current[entryId];
      return {
        ...current,
        [entryId]: {
          status,
          lastSeen: Date.now(),
          times: (prior?.times ?? 0) + (status === "seen" || status === "kept" ? 1 : 0),
        },
      };
    });
  }, []);

  const reset = React.useCallback(async () => {
    await clearAll();
    setLibrary(null);
    setProgress({});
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
      progress,
      booksById,
      entriesById,
      entriesByBook,
      importText,
      importFile,
      setStatus,
      reset,
    }),
    [
      ready,
      error,
      library,
      progress,
      booksById,
      entriesById,
      entriesByBook,
      importText,
      importFile,
      setStatus,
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
