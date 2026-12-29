/** Tags in JSX, Vue, Svelte, Angular and HTML, read the same way. */

export interface Tag {
  name: string;
  /** Everything between the name and the closing `>`. */
  attrs: string;
  offset: number;
  /** Raw children, up to the matching close tag. Empty when self-closing. */
  inner: string;
  selfClosing: boolean;
  /** Written inside another tag's attribute (`render={<Button />}`), which may supply its children. */
  inAttribute: boolean;
  /** Names of the tags it sits inside, outermost first. */
  ancestors: string[];
}

const VOID = new Set(["img", "input", "br", "hr", "meta", "link", "source", "area", "col", "wbr", "embed", "track"]);

/** The offset just past a tag's `>`, skipping quoted values and `{…}` expressions. */
function tagEnd(text: string, from: number): number {
  let depth = 0;
  let quote = "";
  for (let i = from; i < text.length; i++) {
    const c = text[i]!;
    if (quote) {
      if (c === quote) quote = "";
    } else if (c === '"' || c === "'" || c === "`") quote = c;
    else if (c === "{") depth++;
    else if (c === "}") depth--;
    else if (c === ">" && depth <= 0) return i + 1;
    // A tag doesn't run this long. It was a comparison or a type argument.
    if (i - from > 8000) return -1;
  }
  return -1;
}

export function readTags(text: string): Tag[] {
  const tags: Tag[] = [];
  const open: { tag: Tag; contentStart: number }[] = [];
  // `useState<string>` and `a <b` aren't tags: one follows a word, and the other's
  // `<` never finds a sensible close.
  const re = /(?:(?<![\w$)\]])<|<(?=\/))(\/?)([A-Za-z][\w.:-]*)/g;
  let attrsUntil = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const name = m[2]!;
    const end = tagEnd(text, m.index + m[0].length);
    if (end < 0) continue;
    if (m[1]) {
      const at = open.map((o) => o.tag.name).lastIndexOf(name);
      if (at >= 0) {
        for (const o of open.splice(at)) o.tag.inner = text.slice(o.contentStart, m.index);
      }
      re.lastIndex = end;
      continue;
    }
    const raw = text.slice(m.index + m[0].length, end - 1);
    const selfClosing = raw.trimEnd().endsWith("/") || VOID.has(name);
    const tag: Tag = {
      name,
      attrs: raw.replace(/\/\s*$/, ""),
      offset: m.index,
      inner: "",
      selfClosing,
      inAttribute: m.index < attrsUntil,
      ancestors: open.map((o) => o.tag.name),
    };
    tags.push(tag);
    // Attributes can hold markup of their own (`icon={<X />}`), so carry on from
    // just after the name when they do.
    if (!/[{(]\s*<[A-Z]/.test(raw)) re.lastIndex = end;
    else attrsUntil = Math.max(attrsUntil, end);
    if (!selfClosing) open.push({ tag, contentStart: end });
  }
  return tags;
}

/** The value of a plain string attribute, or undefined when absent or dynamic. */
export function attr(tag: Tag, name: string): string | undefined {
  const m = new RegExp(`(?:^|\\s)${name}=(?:"([^"]*)"|'([^']*)'|\\{["'\`]([^"'\`$]*)["'\`]\\})`).exec(tag.attrs);
  return m ? (m[1] ?? m[2] ?? m[3]) : undefined;
}

/** Whether the tag sets an attribute in any framework's syntax, dynamic or not. */
export function hasAttr(tag: Tag, name: string): boolean {
  return new RegExp(`(?:^|[\\s:.\\[])${name}(?=[\\s=\\]/]|$)`).test(tag.attrs);
}

/** `{...props}` or `v-bind="…"`: what the element ends up with can't be read here. */
export const hasSpread = (tag: Tag): boolean => /\{\s*\.\.\.|v-bind=|\$\$(rest)?Props/.test(tag.attrs);

export const isClickable = (tag: Tag): boolean =>
  /(?:^|\s)(?:onClick|onclick|on:click|@click|v-on:click|\(click\)|onPress)(?:[.|][\w.|]+)?(?=[\s=])/.test(tag.attrs);

/** Text a reader would see. `dynamic` when an expression might add some. */
export function visibleText(inner: string): { text: string; dynamic: boolean } {
  const noTags = inner.replace(/<\/?[A-Za-z][^<>]*>/g, " ");
  const dynamic = /\{[^}]*[\w)][^}]*\}/.test(noTags) || /<slot|@render|ng-content/.test(inner);
  return { text: noTags.replace(/\{[^}]*\}/g, " ").replace(/&\w+;/g, "").replace(/\s+/g, " ").trim(), dynamic };
}
