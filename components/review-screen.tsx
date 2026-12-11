"use client";

import * as React from "react";

import { ReviewDeck } from "@/components/review-deck";

export function ReviewScreen() {
  const [bookId, setBookId] = React.useState<string | undefined>(undefined);
  const [resolved, setResolved] = React.useState(false);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setBookId(params.get("book") ?? undefined);
    setResolved(true);
  }, []);

  if (!resolved) return <ReviewDeck />;
  return <ReviewDeck bookId={bookId} />;
}
