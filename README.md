# Marginalia

A small app for rereading the highlights and notes you kept from every book.

Import your Kindle `My Clippings.txt` once. Marginalia parses it in the browser and keeps it there: no account, no upload, no server copy of your notes. Then it hands you twenty cards at a time, weighted toward the things you have not seen in a while, so the lines that mattered come back around instead of sitting in a text file.

## What it does

- **Review** — twenty cards per session, drawn across books, never more than a couple from the same one. `space` next, `k` keep, `x` let go, `u` undo.
- **Library** — every book with its counts, filterable and sortable.
- **Book view** — the clippings in reading order, searchable inside that book, notes marked apart from highlights.
- **Kept** — the lines you starred, grouped by book.
- **Search** — full text across every highlight and note, `⌘K` from anywhere.
- **Backup** — library plus review history as one JSON file, so a new device picks up where you left off.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # parser tests, node's built-in runner
npm run build
```

## The parser

Real `My Clippings.txt` files are messier than the documented shape, so `lib/clippings.ts` handles what actually shows up:

- a UTF-8 BOM written at the start of *every* title line, not just the first
- CRLF line endings
- title lines from Kindle, Calibre, and Amazon exports: `Title_-_Author (Author)`, `Title -- Author -- Publisher, 2009 (Author)`, `Title by Author`, and bare `Title` with no author at all
- underscores used for both spaces (`Skin_in_the_Game`) and punctuation (`Networking_ What every web`), told apart by whether the part before the first underscore already has a space
- entries with a page, entries with only a location, and roman-numeral pages from a foreword
- notes and bookmarks mixed in with highlights
- the same passage clipped twice, collapsed to one entry
- truncated titles and half-open brackets

`npm test` covers each of those cases.

## Stack

Next.js App Router, shadcn/ui on Tailwind v4, Motion for the card transitions, IndexedDB for storage. No database, no API routes, no analytics.

## Notes on privacy

Everything lives in the browser's IndexedDB for the origin you opened. Clearing site data removes it. The deployed app is safe to share: it contains no clippings, only the code that reads the file you give it.
