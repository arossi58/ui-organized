/** Offsets and lines of one source file, and the comment handling every reader shares. */

/** Replaces a match with spaces, keeping newlines so offsets and line numbers hold. */
const blank = (s: string): string => s.replace(/[^\n]/g, " ");

/**
 * Blanks comments out. Commented-out code isn't shipped, so nothing in it is a
 * finding. `//` only counts at the start of a line or after a space or
 * punctuation, which leaves the one in `https://` alone.
 */
export function stripComments(text: string, ext: string): string {
  let out = text.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/<!--[\s\S]*?-->/g, blank);
  if (ext !== ".css" && ext !== ".html") {
    out = out.replace(/(^|[\s;{}(,])\/\/[^\n]*/g, (m, lead: string) => lead + blank(m.slice(lead.length)));
  }
  return out;
}

/** A lookup from offset to 1-based line number. */
export function lineIndex(text: string): (offset: number) => number {
  const starts = [0];
  for (let i = text.indexOf("\n"); i >= 0; i = text.indexOf("\n", i + 1)) starts.push(i + 1);
  return (offset) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid]! <= offset) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
}

/** The source from an offset on one line, short enough to print beside a finding. */
export function excerpt(text: string, offset: number, max = 88): string {
  const line = text.slice(offset, offset + max * 3).trim().replace(/\s+/g, " ");
  return line.length > max ? `${line.slice(0, max - 1)}…` : line;
}
