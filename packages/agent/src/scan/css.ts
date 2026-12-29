/** A small CSS/SCSS reader: declarations with the selectors and at-rules around them. */

export interface Decl {
  prop: string;
  value: string;
  /** Offset of the property in the file. */
  offset: number;
  /** Preludes from the outside in: `["@media (…)", ".card", "&:hover"]`. */
  scope: string[];
  /** Which block it sits in, so `color` and `background` can be read as a pair. */
  block: number;
}

/**
 * Reads declarations from comment-stripped CSS. A chunk that ends in `{` is a
 * prelude and one that ends in `;` or `}` is a declaration, which is all that
 * nesting, SCSS and at-rules need. `base` shifts offsets for CSS embedded in
 * another file.
 */
export function parseCss(css: string, base = 0): Decl[] {
  const decls: Decl[] = [];
  const stack: { prelude: string; id: number }[] = [];
  let blocks = 0;
  let start = 0;
  let parens = 0;
  let quote = "";

  const flush = (end: number): void => {
    const chunk = css.slice(start, end);
    const match = /^\s*(--[\w-]+|\$[\w-]+|[a-z-]+)\s*:\s*([\s\S]+)$/i.exec(chunk);
    if (!match) return;
    decls.push({
      prop: match[1]!.startsWith("--") || match[1]!.startsWith("$") ? match[1]! : match[1]!.toLowerCase(),
      value: match[2]!.trim().replace(/\s+/g, " "),
      offset: base + start + chunk.search(/\S/),
      scope: stack.map((s) => s.prelude),
      block: stack.at(-1)?.id ?? 0,
    });
  };

  for (let i = 0; i < css.length; i++) {
    const c = css[i]!;
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = "";
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    else if (c === "(") parens++;
    else if (c === ")") parens = Math.max(0, parens - 1);
    else if (parens) continue;
    // SCSS interpolation is part of the text, not a block.
    else if (c === "#" && css[i + 1] === "{") i = Math.max(i, css.indexOf("}", i));
    else if (c === "{") {
      stack.push({ prelude: css.slice(start, i).trim().replace(/\s+/g, " "), id: ++blocks });
      start = i + 1;
    } else if (c === "}") {
      flush(i);
      stack.pop();
      start = i + 1;
    } else if (c === ";") {
      flush(i);
      start = i + 1;
    }
  }
  if (stack.length === 0) flush(css.length);
  return decls;
}
