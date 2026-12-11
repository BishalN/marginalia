"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon, ChevronLeftIcon, RotateCcwIcon, StarIcon } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { formatDate, placeLabel, plural } from "@/lib/format";
import { useLibrary } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

const SWIPE_DISTANCE = 64;
const SWIPE_VELOCITY = 520;

export function ReaderScreen({ bookId }: { bookId: string }) {
  const { ready, library, booksById, entriesByBook, positions, stars, toggleStar, savePosition, resetBook } =
    useLibrary();
  const reduceMotion = useReducedMotion();

  const book = booksById.get(bookId);
  const entries = React.useMemo(() => entriesByBook.get(bookId) ?? [], [entriesByBook, bookId]);
  const [cursor, setCursor] = React.useState(0);
  const [direction, setDirection] = React.useState(1);
  const [restored, setRestored] = React.useState(false);
  const positionsRef = React.useRef(positions);
  positionsRef.current = positions;

  // Where to open: an explicit ?entry= wins, otherwise the saved place in this book.
  React.useEffect(() => {
    if (restored || entries.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const focus = params.get("entry");
    const focusIndex = focus ? entries.findIndex((entry) => entry.id === focus) : -1;
    const saved = positionsRef.current[bookId]?.cursor ?? 0;
    const start = focusIndex >= 0 ? focusIndex : saved;
    setCursor(Math.max(0, Math.min(start, entries.length)));
    setRestored(true);
  }, [bookId, entries, restored]);

  const total = entries.length;
  const atEnd = restored && cursor >= total;
  const entry = atEnd ? undefined : entries[cursor];

  const go = React.useCallback(
    (delta: number) => {
      const next = Math.max(0, Math.min(cursor + delta, total));
      if (next === cursor) return;
      setDirection(delta);
      setCursor(next);
      savePosition(bookId, next);
    },
    [bookId, cursor, savePosition, total],
  );

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      if (event.key === "ArrowRight" || event.key === " ") {
        event.preventDefault();
        go(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        go(-1);
      } else if (event.key.toLowerCase() === "s" && entry) {
        event.preventDefault();
        toggleStar(entry.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [entry, go, toggleStar]);

  if (!ready) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-16 sm:px-6">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="mt-6 h-40 w-full rounded-xl" />
      </div>
    );
  }

  if (!book) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-20 sm:px-6">
        <h1 className="font-serif text-3xl">That book isn&apos;t here.</h1>
        <p className="mt-3 text-muted-foreground">
          {library ? "The link may be from an older import." : "Import your clippings first."}
        </p>
        <Button className="mt-6" variant="outline" render={<Link href="/" />}>
          Back to the shelf
        </Button>
      </div>
    );
  }

  const starred = entry ? Boolean(stars[entry.id]) : false;
  const percentage = total === 0 ? 0 : Math.round((Math.min(cursor, total) / total) * 100);
  const starredInBook = entries.filter((item) => stars[item.id]).length;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col px-4 pb-10 pt-6 sm:px-6 sm:pt-10">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Link href="/" className="inline-flex items-center gap-1 transition-colors hover:text-foreground">
          <ChevronLeftIcon className="size-3.5" />
          Shelf
        </Link>
      </div>

      <div className="mt-4 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="truncate font-serif text-[1.6rem] leading-tight tracking-tight sm:text-[1.9rem]">
            {book.title}
          </h1>
          <p className="mt-1 truncate text-sm text-muted-foreground">
            {book.author ? `${book.author} · ` : ""}
            {plural(total, "clipping")}
            {starredInBook > 0 ? ` · ${starredInBook} starred` : ""}
          </p>
        </div>
        <span className="shrink-0 pb-1 text-sm tabular-nums text-muted-foreground">
          {atEnd ? `${total} / ${total}` : `${cursor + 1} / ${total}`}
        </span>
      </div>

      <Progress value={percentage} className="mt-3" />

      <div className="relative mt-8 min-h-[16rem] flex-1">
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          {atEnd ? (
            <motion.div
              key="end"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: direction * 20 }}
              animate={reduceMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: direction * -16 }}
              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
              data-testid="reader-end"
            >
              <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">End of the book</p>
              <h2 className="mt-3 font-serif text-3xl leading-tight">
                That&apos;s every clipping in {book.title}.
              </h2>
              <p className="mt-3 text-sm text-muted-foreground">
                {plural(total, "card")} read
                {starredInBook > 0 ? ` · ${plural(starredInBook, "quote")} starred` : ""}
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => go(-1)}>
                  <ArrowLeftIcon className="size-4" />
                  Back to the last one
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    resetBook(bookId);
                    setDirection(-1);
                    setCursor(0);
                  }}
                >
                  <RotateCcwIcon className="size-3.5" />
                  Start over
                </Button>
                {starredInBook > 0 ? (
                  <Button variant="ghost" render={<Link href="/kept" />}>
                    See what you starred
                  </Button>
                ) : null}
              </div>
            </motion.div>
          ) : entry ? (
            <motion.div
              key={entry.id}
              custom={direction}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: direction * 24 }}
              animate={reduceMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: direction * -18 }}
              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
              drag="x"
              dragDirectionLock
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.16}
              onDragEnd={(_, info) => {
                if (info.offset.x < -SWIPE_DISTANCE || info.velocity.x < -SWIPE_VELOCITY) go(1);
                else if (info.offset.x > SWIPE_DISTANCE || info.velocity.x > SWIPE_VELOCITY) go(-1);
              }}
              className="cursor-grab active:cursor-grabbing"
              data-testid="reader-card"
            >
              <div className="flex items-baseline justify-between gap-4 text-[0.68rem] uppercase tracking-[0.16em] text-muted-foreground">
                <span>{entry.kind === "note" ? "your note" : "highlight"}</span>
                <button
                  type="button"
                  onClick={() => toggleStar(entry.id)}
                  aria-label={starred ? "Remove star" : "Star this quote"}
                  aria-pressed={starred}
                  className={cn(
                    "-mr-1 -mt-1 inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[0.68rem] uppercase tracking-[0.14em] transition-[color,transform] duration-150 active:scale-95",
                    starred ? "text-ember" : "text-muted-foreground hover:text-foreground",
                  )}
                  data-testid="reader-star"
                >
                  <StarIcon className={cn("size-4", starred && "fill-current")} />
                  {starred ? "starred" : "star"}
                </button>
              </div>

              <div className="mt-5 max-h-[48vh] overflow-y-auto pr-1">
                <blockquote
                  className={cn(
                    "select-none font-serif text-[1.35rem] leading-[1.6] tracking-[0.002em] sm:text-[1.55rem]",
                    entry.kind === "note" && "italic text-foreground/90",
                  )}
                >
                  {entry.text}
                </blockquote>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                {placeLabel(entry) ? <span>{placeLabel(entry)}</span> : null}
                {placeLabel(entry) && entry.addedAt ? <span aria-hidden>·</span> : null}
                {entry.addedAt ? <span>{formatDate(entry.addedAt)}</span> : null}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <div className="mt-8 flex items-center justify-between gap-3 border-t border-border/60 pt-4">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => go(-1)}
          disabled={cursor === 0}
          aria-label="Previous clipping"
          data-testid="reader-prev"
          className="text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4" />
        </Button>

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1 text-[0.7rem] text-muted-foreground sm:flex">
            <kbd className="rounded border border-border/80 bg-muted/60 px-1 py-0.5 font-sans text-[0.65rem]">
              ← →
            </kbd>
            move
          </span>
          <span className="hidden items-center gap-1 text-[0.7rem] text-muted-foreground sm:flex">
            <kbd className="rounded border border-border/80 bg-muted/60 px-1 py-0.5 font-sans text-[0.65rem]">
              s
            </kbd>
            star
          </span>
          <span className="text-[0.7rem] text-muted-foreground sm:hidden">swipe to move</span>
        </div>

        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => go(1)}
          disabled={atEnd}
          aria-label="Next clipping"
          data-testid="reader-next"
        >
          <ArrowRightIcon className="size-4" />
        </Button>
      </div>
    </div>
  );
}
