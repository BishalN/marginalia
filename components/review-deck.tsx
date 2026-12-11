"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRightIcon, RotateCcwIcon, StarIcon, XIcon } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { formatDate, placeLabel, plural } from "@/lib/format";
import { drawSession, libraryStats } from "@/lib/review";
import { useLibrary } from "@/lib/store";
import type { Entry, ReviewStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { ImportDrop } from "@/components/import-drop";

const SESSION_SIZE = 20;

export function ReviewDeck({ bookId }: { bookId?: string }) {
  const { ready, library, progress, setStatus, booksById } = useLibrary();
  const reduceMotion = useReducedMotion();
  const progressRef = React.useRef(progress);
  progressRef.current = progress;

  const [round, setRound] = React.useState(0);
  const [session, setSession] = React.useState<Entry[]>([]);
  const [index, setIndex] = React.useState(0);
  const [history, setHistory] = React.useState<{ entry: Entry; prior: ReviewStatus }[]>([]);
  const [tally, setTally] = React.useState({ kept: 0, letGo: 0 });

  React.useEffect(() => {
    if (!ready || !library) return;
    setSession(drawSession(library, progressRef.current, { size: SESSION_SIZE, bookId }));
    setIndex(0);
    setHistory([]);
    setTally({ kept: 0, letGo: 0 });
  }, [ready, library, bookId, round]);

  const current = session[index];
  const book = current ? booksById.get(current.bookId) : undefined;
  const stats = React.useMemo(() => libraryStats(library, progress), [library, progress]);

  const advance = React.useCallback(
    (status: ReviewStatus) => {
      if (!current) return;
      const prior = progress[current.id]?.status ?? "new";
      setStatus(current.id, status);
      setHistory((stack) => [...stack, { entry: current, prior }]);
      setTally((counts) => ({
        kept: counts.kept + (status === "kept" ? 1 : 0),
        letGo: counts.letGo + (status === "dropped" ? 1 : 0),
      }));
      setIndex((value) => value + 1);
    },
    [current, progress, setStatus],
  );

  const undo = React.useCallback(() => {
    setHistory((stack) => {
      const last = stack[stack.length - 1];
      if (!last) return stack;
      setStatus(last.entry.id, last.prior);
      setIndex((value) => Math.max(0, value - 1));
      setTally((counts) => ({
        kept: Math.max(0, counts.kept - (progress[last.entry.id]?.status === "kept" ? 1 : 0)),
        letGo: counts.letGo,
      }));
      return stack.slice(0, -1);
    });
  }, [progress, setStatus]);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      if (!current) return;
      if (event.key === "ArrowRight" || event.key === " ") {
        event.preventDefault();
        advance("seen");
      } else if (event.key.toLowerCase() === "k") {
        event.preventDefault();
        advance("kept");
      } else if (event.key.toLowerCase() === "x") {
        event.preventDefault();
        advance("dropped");
      } else if (event.key.toLowerCase() === "u") {
        event.preventDefault();
        undo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [advance, current, undo]);

  if (!ready) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-16 sm:px-6">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="mt-6 h-40 w-full rounded-xl" />
      </div>
    );
  }

  if (!library) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-14 sm:px-6 sm:py-20">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Marginalia</p>
        <h1 className="mt-3 font-serif text-[2.6rem] leading-[1.08] tracking-tight sm:text-[3.2rem]">
          The notes you kept,
          <br />
          brought back.
        </h1>
        <p className="mt-5 max-w-md text-[0.95rem] leading-relaxed text-muted-foreground">
          Import your Kindle clippings once. Marginalia reads them, then hands you a few each day so
          the lines that mattered don&apos;t stay buried in a text file.
        </p>
        <ImportDrop />
        <dl className="mt-8 grid gap-4 text-sm sm:grid-cols-3">
          {[
            ["Your file stays put", "Parsed in the browser. Nothing is uploaded, no account."],
            ["Built for rereading", "A short deck of cards, not a wall of text."],
            ["Find anything", "Full text search across every book you have read."],
          ].map(([title, body]) => (
            <div key={title}>
              <dt className="font-medium">{title}</dt>
              <dd className="mt-1 text-muted-foreground">{body}</dd>
            </div>
          ))}
        </dl>
      </div>
    );
  }

  if (session.length === 0) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-20 sm:px-6">
        <h1 className="font-serif text-3xl">Nothing left to resurface.</h1>
        <p className="mt-3 text-muted-foreground">
          Every clipping in this library has been through review, or been let go.
        </p>
        <div className="mt-6 flex gap-2">
          <Button render={<Link href="/library" />}>Browse the library</Button>
          <Button variant="outline" onClick={() => setRound((value) => value + 1)}>
            Start over
          </Button>
        </div>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-20 sm:px-6">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Session complete</p>
        <h1 className="mt-3 font-serif text-3xl">
          {plural(session.length, "card")} read.
        </h1>
        <p className="mt-3 text-muted-foreground">
          {tally.kept} kept for later, {tally.letGo} let go,{" "}
          {session.length - tally.kept - tally.letGo} left as they were.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Button onClick={() => setRound((value) => value + 1)}>
            Another {SESSION_SIZE}
            <ArrowRightIcon className="size-4" />
          </Button>
          {tally.kept > 0 ? (
            <Button variant="outline" render={<Link href="/kept" />}>
              See what you kept
            </Button>
          ) : null}
          <Button variant="ghost" render={<Link href="/library" />}>
            Library
          </Button>
        </div>
      </div>
    );
  }

  const percentage = Math.round((index / session.length) * 100);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col px-4 pb-12 pt-8 sm:px-6 sm:pt-12">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl tracking-tight">
            {bookId && book ? book.title : "Today's review"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {bookId && book
              ? `${plural(book.highlights + book.notes, "clipping")} in this book`
              : `${plural(stats.remaining, "clipping")} still unseen · ${plural(stats.books, "book")} on the shelf`}
          </p>
        </div>
        <span className="shrink-0 pb-1 text-sm tabular-nums text-muted-foreground">
          {index + 1} / {session.length}
        </span>
      </div>

      <Progress value={percentage} className="mt-4" />

      <div className="flex flex-1 flex-col justify-center">
      <div className="relative mt-8 min-h-[9rem]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current.id}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            data-testid="review-card"
          >
            <div className="flex items-baseline justify-between gap-4 text-[0.68rem] uppercase tracking-[0.16em] text-muted-foreground">
              <span className="truncate">{book?.title}</span>
              <span className="shrink-0">{current.kind === "note" ? "your note" : "highlight"}</span>
            </div>

            <div className="mt-5 max-h-[46vh] overflow-y-auto pr-1">
              <blockquote
                className={cn(
                  "font-serif text-[1.4rem] leading-[1.55] tracking-[0.002em] sm:text-[1.55rem]",
                  current.kind === "note" && "italic text-foreground/90",
                )}
              >
                {current.text}
              </blockquote>
            </div>

            <div className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
              {book?.author ? <span className="truncate">{book.author}</span> : null}
              {book?.author && placeLabel(current) ? <span aria-hidden>·</span> : null}
              <span>{placeLabel(current)}</span>
              {current.addedAt ? <span aria-hidden>·</span> : null}
              <span>{formatDate(current.addedAt)}</span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-10 flex items-center justify-end gap-2 border-t border-border/60 pt-5">
        <Button
          variant="ghost"
          onClick={() => advance("dropped")}
          className="mr-auto text-muted-foreground hover:text-foreground"
          data-testid="review-drop"
        >
          <XIcon className="size-4" />
          Let go
        </Button>
        <Button variant="outline" onClick={() => advance("kept")} data-testid="review-keep">
          <StarIcon className="size-4" />
          Keep
        </Button>
        <Button onClick={() => advance("seen")} data-testid="review-next">
          Next
          <ArrowRightIcon className="size-4" />
        </Button>
      </div>

      <div className="mb-2 mt-6 flex items-center justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1 sm:flex">
            <Kbd>space</Kbd> next
          </span>
          <span className="hidden items-center gap-1 sm:flex">
            <Kbd>k</Kbd> keep
          </span>
          <span className="hidden items-center gap-1 sm:flex">
            <Kbd>x</Kbd> let go
          </span>
        </div>
        <Button variant="ghost" size="xs" onClick={undo} disabled={history.length === 0}>
          <RotateCcwIcon className="size-3" />
          Undo
        </Button>
      </div>
      </div>
    </div>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border border-border/80 bg-muted/60 px-1 py-0.5 font-sans text-[0.65rem] text-muted-foreground">
      {children}
    </kbd>
  );
}
