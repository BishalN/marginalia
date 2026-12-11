/**
 * Parser for Kindle's "My Clippings.txt".
 *
 * The file is an append-only log. Every clipping is separated by a line of
 * equals signs and has the shape:
 *
 *   Title Line (Author)
 *   - Your Highlight on page 83 | Location 1014-1014 | Added on Wednesday, August 6, 2025 4:06:02 PM
 *   <blank>
 *   the highlighted text, which can span several lines
 *   ==========
 *
 * Real exports are messier than the shape above:
 * - a UTF-8 BOM is written at the start of every title line, not just the first
 * - line endings are CRLF
 * - the title line is whatever the ebook's metadata said, so it can be
 *   "Title_-_Author (Author)", "Title -- Author -- Publisher, 2009 (Author)",
 *   "Title by Author", or just "Title" with no author at all
 * - the location block can be missing a page, and page numbers can be roman
 *   numerals from a foreword
 * - notes and bookmarks are mixed in with highlights
 * - the same passage is often clipped twice, so duplicates are expected
 *
 * This module is pure and runs in both the browser and Node.
 */

export type EntryKind = "highlight" | "note" | "bookmark";

export interface RawClipping {
  kind: EntryKind;
  text: string;
  page: string | null;
  location: number | null;
  locationEnd: number | null;
  addedAt: number | null;
}

export interface ParsedBook {
  title: string;
  author: string;
  rawTitle: string;
  clippings: RawClipping[];
}

const SEPARATOR = /^\s*={5,}\s*$/;
const META = /^-\s*Your\s+(Highlight|Note|Bookmark)\b/i;
const PAGE = /\bon page\s+([0-9]+|[ivxlcdm]+)\b/i;
const LOCATION = /\bLocation\s+(\d+)(?:\s*-\s*(\d+))?/i;
const ADDED = /\bAdded on\s+(.+)$/i;

const MONTHS: Record<string, number> = {
  january: 0,
  february: 1,
  march: 2,
  april: 3,
  may: 4,
  june: 5,
  july: 6,
  august: 7,
  september: 8,
  october: 9,
  november: 10,
  december: 11,
};

/**
 * "Wednesday, August 6, 2025 4:06:02 PM" -> epoch ms.
 * Parsed by hand instead of `new Date(string)` so the result does not depend
 * on the runtime's locale or on which strings a given engine happens to accept.
 */
export function parseClippingDate(value: string): number | null {
  const match = value
    .trim()
    .match(
      /(?:[A-Za-z]+,\s*)?([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})\s*([AP]M)?/i,
    );
  if (!match) return null;
  const month = MONTHS[match[1].toLowerCase()];
  if (month === undefined) return null;
  const day = Number(match[2]);
  const year = Number(match[3]);
  let hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  const meridiem = match[7]?.toUpperCase();
  if (meridiem === "PM" && hour < 12) hour += 12;
  if (meridiem === "AM" && hour === 12) hour = 0;
  return new Date(year, month, day, hour, minute, second).getTime();
}

function cleanAuthor(raw: string): string {
  const cleaned = raw
    .replace(/\[[^\]]*\]/g, " ") // "[Simon, Herbert A.]"
    .replace(/\([^()]*\)/g, " ") // a second locale, "(欧内斯特·海明威)"
    .replace(/^by\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
  return /^unknown$/i.test(cleaned) ? "" : cleaned;
}

const key = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "");

const wordCount = (value: string) => value.trim().split(/\s+/).length;

/**
 * Turns underscores back into what they replaced. Kindle writes "Skin_in_the_Game"
 * (underscores for spaces) and "High Performance Browser Networking_ What every web"
 * (an underscore for a colon) with no way to tell them apart except context, so the
 * rule is: if the part before the first underscore already contains a space, that
 * underscore was punctuation, otherwise it was a space.
 */
function restoreUnderscores(value: string): string {
  // "Designing Data-Intensive Applications_2Ed"
  const trimmed = value.replace(/_(\d{0,2}(?:st|nd|rd|th)?\s*(?:ed|edition))\b\.?/gi, "");
  if (!trimmed.includes("_")) return trimmed;

  const match = trimmed.match(/^([\s\S]*?)_+/);
  if (!match) return trimmed;
  const head = match[1];
  const rest = trimmed.slice(match[0].length);

  if (head.includes(" ")) {
    return `${head}: ${rest.replace(/_+/g, " ")}`;
  }
  return trimmed.replace(/_+/g, " ");
}

/**
 * "Title_-_Author", "Title -- Author", "Title - Author" and "Title-_Author" all
 * mean the same thing. Normalising them first is what keeps a hyphenated title
 * like "Data-Intensive" intact.
 */
function canonicalSeparators(value: string): string {
  return value
    .replace(/\s*_\s*-\s*_?\s*/g, " -- ") // "Title_-_Author"
    .replace(/\s*[-–—]\s*_\s*/g, " -- ") // "Atmamun-_Kapil_Gupta"
    .replace(/\s+-+\s+/g, " -- ")
    .replace(/\s*--\s*/g, " -- ");
}

/**
 * Splits the title line into a title and an author. Exported because this is the
 * part that real exports disagree about most.
 */
export function parseTitleLine(raw: string): { title: string; author: string } {
  let line = raw.replace(/\uFEFF/g, "").replace(/\s+/g, " ").trim();

  // The trailing parenthetical is the author, unless it is a bare number such as
  // the "(1)" Kindle appends to a second copy of the same book.
  let author = "";
  const authorMatch = line.match(/\(([^()]*)\)\s*$/);
  if (authorMatch && /[A-Za-z]/.test(authorMatch[1])) {
    author = cleanAuthor(authorMatch[1]);
    line = line.slice(0, authorMatch.index).trim();
  }
  line = line.replace(/\s*\(\d+\)\s*$/, "").trim();

  // Calibre-style metadata: "Title -- Author -- Publisher, 2009". The title is the
  // first segment, unless that segment is just the author's name repeated
  // ("Donella H. Meadows - Thinking in Systems"), in which case it is dropped.
  const segments = canonicalSeparators(line)
    .split(" -- ")
    .map((segment) => segment.trim())
    .filter(Boolean);
  if (segments.length > 1) {
    const [first, second] = segments;
    const repeatedAuthor =
      author.length > 0 &&
      (key(first) === key(author) ||
        key(author).includes(key(first)) ||
        key(first).includes(key(author).split(" ").pop() ?? "\u0000"));
    const nameOnlyPrefix = !author && wordCount(first) <= 3 && second.length > first.length;

    if ((repeatedAuthor || nameOnlyPrefix) && second.length > 2) {
      if (!author) author = cleanAuthor(first);
      line = second;
    } else {
      line = first;
      if (!author) author = cleanAuthor(second);
    }
  }

  // A year followed by a publisher, "Thinking in Systems (2008)-Chelsea Green".
  line = line.replace(/\s*\(\d{4}\)\s*-\s*[^-]+$/, "");
  // Kindle cuts the line mid-bracket: "Test Driven Development (The Addison-Wesley".
  line = line.replace(/\s*\([^)]*$/, "");
  line = line.replace(/\s*[-–—]\s*[A-Z0-9]{8,}$/, ""); // trailing hash, "Steve Jobs-JPwGLMXERzQn"

  // "Poor Charlie's Almanack by Charles T. Munger", but not "Fragile by Design".
  const byline = line.match(/^(.*\S)\s+by\s+([\p{Lu}][\p{L}.'\- ]*)$/u);
  if (byline && wordCount(byline[2]) <= 5) {
    line = byline[1];
    if (!author) author = cleanAuthor(byline[2]);
  } else {
    // "… Architecture by By Martin Fowler David Rice Matthew Foemmel"
    line = line.replace(/\s+by\s+(?:By\s+)?[\p{Lu}][\p{L}.'\- ]{4,}$/u, "");
  }

  line = line.replace(/[-_–—\s]+$/, "").trim();
  line = restoreUnderscores(line).replace(/\s+/g, " ").trim();
  // Kindle truncates long titles at a fixed width, leaving a dangling initial.
  line = line.replace(/\s+[\p{Lu}]$/u, "").trim();
  line = line.replace(/[\s,;:.]+$/, "").replace(/\s+:/g, ":").trim();

  return { title: line || raw.replace(/\uFEFF/g, "").trim(), author };
}

export function bookKey(title: string): string {
  return key(title);
}

/**
 * Parses the whole file into books. Clippings of the same passage inside one
 * book are collapsed, keeping the earliest timestamp.
 */
export function parseClippings(input: string): ParsedBook[] {
  const text = input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const lines = text.split("\n");

  const blocks: string[][] = [];
  let current: string[] = [];
  for (const line of lines) {
    if (SEPARATOR.test(line)) {
      blocks.push(current);
      current = [];
    } else {
      current.push(line);
    }
  }
  if (current.length) blocks.push(current);

  const byKey = new Map<string, ParsedBook>();

  for (const block of blocks) {
    const body = block.map((line) => line.replace(/\uFEFF/g, ""));
    while (body.length && !body[0].trim()) body.shift();
    while (body.length && !body[body.length - 1].trim()) body.pop();
    if (body.length < 2) continue;

    const rawTitle = body[0].trim();
    const metaIndex = body.findIndex((line, index) => index > 0 && META.test(line));
    if (metaIndex === -1) continue;

    const meta = body[metaIndex];
    const kindMatch = meta.match(META);
    if (!kindMatch) continue;
    const kind = kindMatch[1].toLowerCase() as EntryKind;

    const pageMatch = meta.match(PAGE);
    const locationMatch = meta.match(LOCATION);
    const addedMatch = meta.match(ADDED);

    const clipping: RawClipping = {
      kind,
      text: body
        .slice(metaIndex + 1)
        .join("\n")
        .trim(),
      page: pageMatch ? pageMatch[1].toLowerCase() : null,
      location: locationMatch ? Number(locationMatch[1]) : null,
      locationEnd: locationMatch?.[2] ? Number(locationMatch[2]) : null,
      addedAt: addedMatch ? parseClippingDate(addedMatch[1]) : null,
    };

    // A highlight with no text and no page is not worth keeping; a bookmark is.
    if (kind !== "bookmark" && !clipping.text) continue;

    const { title, author } = parseTitleLine(rawTitle);
    const key = bookKey(title) || bookKey(rawTitle);
    if (!key) continue;

    const existing = byKey.get(key);
    if (existing) {
      if (author && !existing.author) existing.author = author;
      existing.clippings.push(clipping);
    } else {
      byKey.set(key, { title, author, rawTitle, clippings: [clipping] });
    }
  }

  const books: ParsedBook[] = [];
  for (const book of byKey.values()) {
    const seen = new Map<string, RawClipping>();
    for (const clipping of book.clippings) {
      const key = `${clipping.kind}:${clipping.text.toLowerCase().replace(/\s+/g, " ").trim()}`;
      const prior = seen.get(key);
      if (!prior) {
        seen.set(key, clipping);
        continue;
      }
      // Keep the earlier clip, but not at the cost of losing a timestamp.
      if (prior.addedAt === null && clipping.addedAt !== null) {
        prior.addedAt = clipping.addedAt;
      }
      if (clipping.text.length > prior.text.length) prior.text = clipping.text;
    }
    books.push({ ...book, clippings: [...seen.values()] });
  }

  return books.sort((a, b) => b.clippings.length - a.clippings.length);
}
