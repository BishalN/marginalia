import assert from "node:assert/strict";
import { test } from "node:test";

import { parseClippings, parseClippingDate, parseTitleLine } from "../lib/clippings.ts";

const entry = (title: string, meta: string, text: string) =>
  `${title}\r\n${meta}\r\n\r\n${text}\r\n==========\r\n`;

test("strips the BOM Kindle writes on every title line", () => {
  const books = parseClippings(entry("\uFEFFSkin_in_the_Game_-_Taleb (Taleb)", "- Your Highlight on page 4 | Location 10-12 | Added on Wednesday, August 6, 2025 4:06:02 PM", "one"));
  assert.equal(books[0].title, "Skin in the Game");
});

test("reads a highlight with page, location and date", () => {
  const [book] = parseClippings(
    entry(
      "Clear_Thinking_-_Shane_Parrish (Shane Parrish)",
      "- Your Highlight on page 83 | Location 1014-1020 | Added on Wednesday, August 6, 2025 4:06:02 PM",
      "Thinking clearly is a skill.",
    ),
  );
  assert.equal(book.title, "Clear Thinking");
  assert.equal(book.author, "Shane Parrish");
  const [clipping] = book.clippings;
  assert.equal(clipping.kind, "highlight");
  assert.equal(clipping.page, "83");
  assert.equal(clipping.location, 1014);
  assert.equal(clipping.locationEnd, 1020);
  assert.equal(clipping.text, "Thinking clearly is a skill.");
  assert.equal(new Date(clipping.addedAt!).getFullYear(), 2025);
});

test("reads an entry with no page and a roman-numeral page", () => {
  const books = parseClippings(
    entry("A_Book (An Author)", "- Your Highlight on Location 200-201 | Added on Monday, January 6, 2025 9:00:00 AM", "no page") +
      entry("A_Book (An Author)", "- Your Highlight on page xiv | Location 300-301 | Added on Monday, January 6, 2025 9:05:00 AM", "roman page"),
  );
  assert.equal(books[0].clippings.length, 2);
  assert.equal(books[0].clippings[0].page, null);
  assert.equal(books[0].clippings[1].page, "xiv");
});

test("keeps notes separate from highlights", () => {
  const [book] = parseClippings(
    entry("A_Book (An Author)", "- Your Note on page 12 | Location 140-140 | Added on Monday, January 6, 2025 9:00:00 AM", "my own thought"),
  );
  assert.equal(book.clippings[0].kind, "note");
});

test("keeps multi-line highlights intact", () => {
  const [book] = parseClippings(
    entry("A_Book (An Author)", "- Your Highlight on page 9 | Location 90-99 | Added on Monday, January 6, 2025 9:00:00 AM", "first line\r\nsecond line\r\n\r\nfourth line"),
  );
  assert.equal(book.clippings[0].text, "first line\nsecond line\n\nfourth line");
});

test("collapses the same passage clipped twice", () => {
  const meta = "- Your Highlight on page 3 | Location 33-34 | Added on Monday, January 6, 2025 9:00:00 AM";
  const books = parseClippings(entry("A_Book (An Author)", meta, "the same words") + entry("A_Book (An Author)", meta, "the same words"));
  assert.equal(books.length, 1);
  assert.equal(books[0].clippings.length, 1);
});

test("parses the title line shapes real exports contain", () => {
  const cases: [string, string, string][] = [
    ["Atmamun-_Kapil_Gupta (Kapil Gupta)", "Atmamun", "Kapil Gupta"],
    ["Designing Data-Intensive Applications_2Ed (Martin Kleppmann and Chris Riccomini)", "Designing Data-Intensive Applications", "Martin Kleppmann and Chris Riccomini"],
    ["High Performance Browser Networking_ What every web -- Ilya Grigorik (Ilya Grigorik)", "High Performance Browser Networking: What every web", "Ilya Grigorik"],
    ["Grokking Algorithms (Aditya Y. Bhargava)", "Grokking Algorithms", "Aditya Y. Bhargava"],
    ["Poor Charlie's Almanack by Charles T. Munger", "Poor Charlie's Almanack", "Charles T. Munger"],
    ["Donella H. Meadows - Thinking in Systems_ A Primer (2008)-Chelsea Green Publishing (2008) (Donella H. Meadows)", "Thinking in Systems: A Primer", "Donella H. Meadows"],
    ["Tribe_of_Mentors_-_Timothy_Ferriss (1) (Timothy Ferriss)", "Tribe of Mentors", "Timothy Ferriss"],
    ["Make Something Wonderful - Steve Jobs-JPwGLMXERzQnb9bjkciA3dXITgbHXC (Steve Jobs)", "Make Something Wonderful", "Steve Jobs"],
    ["Structure and Interpretation of Computer Programs", "Structure and Interpretation of Computer Programs", ""],
    ["Fragile by Design_ The Political Origins of Banking Crises -- Charles W_ Calomiris -- Princeton (Calomiris, Charles W.)", "Fragile by Design: The Political Origins of Banking Crises", "Calomiris, Charles W."],
  ];
  for (const [raw, title, author] of cases) {
    const parsed = parseTitleLine(raw);
    assert.equal(parsed.title, title, raw);
    assert.equal(parsed.author, author, raw);
  }
});

test("ignores the bare number Kindle appends to a second copy", () => {
  assert.equal(parseTitleLine("Tools_of_Titans (1) (Timothy Ferriss)").title, "Tools of Titans");
});

test("reads the timestamp as written, not as the machine's locale guesses", () => {
  const value = parseClippingDate("Wednesday, August 6, 2025 4:06:02 PM");
  const date = new Date(value!);
  assert.equal(date.getFullYear(), 2025);
  assert.equal(date.getMonth(), 7);
  assert.equal(date.getDate(), 6);
  assert.equal(date.getHours(), 16);
  assert.equal(date.getMinutes(), 6);
});

test("ignores junk blocks and keeps the rest", () => {
  const books = parseClippings("not a clipping at all\r\n==========\r\n" + entry("A_Book (An Author)", "- Your Highlight on page 1 | Location 1-1 | Added on Monday, January 6, 2025 9:00:00 AM", "kept"));
  assert.equal(books.length, 1);
  assert.equal(books[0].clippings.length, 1);
});
