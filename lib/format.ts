const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const DAY = 86_400_000;

export function formatDate(value: number | null | undefined): string {
  if (!value) return "";
  return DATE.format(new Date(value));
}

export function relativeDate(value: number | null | undefined, now = Date.now()): string {
  if (!value) return "no date";
  const days = Math.round((now - value) / DAY);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  const months = Math.round(days / 30);
  if (months < 12) return months === 1 ? "a month ago" : `${months} months ago`;
  const years = Math.round(days / 365);
  return years === 1 ? "a year ago" : `${years} years ago`;
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count.toLocaleString()} ${count === 1 ? singular : pluralForm}`;
}

/** A stable hue per book, used for the spine colour so a book looks the same every visit. */
export function hueFor(seed: string): number {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 360;
  }
  return hash;
}

export function initialsFor(title: string): string {
  const words = title
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1 || /[A-Z0-9]/.test(word));
  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

export function placeLabel(entry: { page: string | null; location: number | null }): string {
  if (entry.page) return `page ${entry.page}`;
  if (entry.location !== null) return `location ${entry.location}`;
  return "";
}
