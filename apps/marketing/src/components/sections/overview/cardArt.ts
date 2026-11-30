/**
 * The overview cards' art: animated SVGs exported from Figma, kept as-is in
 * `public/card-animations/` so a re-export is a drop-in replacement.
 *
 * They are inlined rather than shown through `<img>` because an image is a
 * separate document: it can't see the page's CSS custom properties, so it could
 * never follow light/dark or the visitor's brand color. Inlining costs two
 * things, both handled by `prepareCardArt`:
 *
 * - **Scope.** An inline SVG's `<style>` is a page-wide stylesheet, and its ids
 *   share the page's id space. Every Figma export reuses the same layer names
 *   (`section`, `Input`, `cursor`, keyframes like `kf_section_transform_0`), and
 *   the root group is named after the file (`code`, `design`), so three of them
 *   on one page would drive each other's animations. Every id and keyframe name
 *   is prefixed, along with every reference to one.
 * - **Looping.** Figma exports loop forever. The cards play their clip once per
 *   selection and hold the finished frame, so CSS animations become a single
 *   iteration that fills both ways and SMIL `<animate>`s run once and freeze.
 *
 * Colors are left untouched: overview-section.css maps the literal values the
 * export bakes in onto the design system's tokens.
 */

/**
 * Namespace an exported SVG's ids and keyframes under `prefix` and make its
 * animations play once and hold. `prefix` must be unique on the page.
 */
export function prepareCardArt(svg: string, prefix: string): string {
  const ids = new Set(Array.from(svg.matchAll(/\sid="([^"]+)"/g), (m) => m[1]!));
  const keyframes = new Set(Array.from(svg.matchAll(/@keyframes\s+([\w-]+)/g), (m) => m[1]!));
  const id = (name: string) => (ids.has(name) ? `${prefix}-${name}` : name);

  return (
    svg
      .replace(/<style>([\s\S]*?)<\/style>/g, (_, css: string) => `<style>${prefixCss(css)}</style>`)
      .replace(/(\sid=")([^"]+)"/g, (_, attr: string, name: string) => `${attr}${id(name)}"`)
      .replace(/url\(\s*(['"]?)#([^)'"\s]+)\1\s*\)/g, (_, q: string, name: string) => `url(${q}#${id(name)}${q})`)
      .replace(/(\s(?:xlink:)?href=")#([^"]+)"/g, (_, attr: string, name: string) => `${attr}#${id(name)}"`)
      // SMIL: one run, frozen on its last value. Figma never sets `fill` on an
      // <animate>, but don't add a duplicate attribute if a later export does.
      .replace(/<(animate|animateTransform|animateMotion|set)\b[^>]*>/g, (tag) => {
        const once = tag.replace(/\srepeatCount="indefinite"/, ' repeatCount="1"');
        return /\sfill="/.test(once) ? once : once.replace(/\s*(\/?)>$/, ' fill="freeze"$1>');
      })
  );

  // The export's stylesheet is flat: `#id { … }` rules and `@keyframes name {
  // pct { … } }`. Selectors are the text before a `{` at the top level;
  // declarations are the text before any `}`. Ids are renamed only in
  // selectors, so a hex color can never be mistaken for one.
  function prefixCss(css: string): string {
    let out = "";
    let depth = 0;
    let chunk = "";
    for (const ch of css) {
      if (ch === "{") {
        out += depth === 0 ? prefixSelector(chunk) : chunk;
        out += ch;
        chunk = "";
        depth++;
      } else if (ch === "}") {
        out += prefixDeclarations(chunk) + ch;
        chunk = "";
        depth--;
      } else {
        chunk += ch;
      }
    }
    return out + chunk;
  }

  function prefixSelector(selector: string): string {
    return selector
      .replace(/(@keyframes\s+)([\w-]+)/, (_, at: string, name: string) => `${at}${prefix}-${name}`)
      .replace(/#([\w-]+)/g, (_, name: string) => `#${id(name)}`);
  }

  function prefixDeclarations(declarations: string): string {
    return declarations.replace(
      /(\banimation(?:-name)?\s*:)([^;]*)/g,
      (_, property: string, value: string) =>
        property +
        value
          .replace(/[\w-]+/g, (word) => (keyframes.has(word) ? `${prefix}-${word}` : word))
          .replace(/(^|[\s,])infinite(?=$|[\s,])/g, (_, before: string) => `${before}1 both`),
    );
  }
}

const cache = new Map<string, Promise<string>>();
const ready = new Map<string, string>();

/** The prepared markup for `file`, if it has already loaded. */
export function loadedCardArt(file: string): string | undefined {
  return ready.get(file);
}

/**
 * Fetch and prepare `public/card-animations/<file>.svg`, once per page load.
 * The ids are prefixed per file, so each file may be mounted only once at a time.
 */
export function loadCardArt(file: string): Promise<string> {
  let pending = cache.get(file);
  if (!pending) {
    pending = fetch(`${import.meta.env.BASE_URL}card-animations/${file}.svg`)
      .then((res) => {
        if (!res.ok) throw new Error(`card art ${file}: HTTP ${res.status}`);
        return res.text();
      })
      .then((svg) => {
        const markup = prepareCardArt(svg, `ov-${file}`);
        ready.set(file, markup);
        return markup;
      });
    // A failed load may be retried by the next mount.
    pending.catch(() => cache.delete(file));
    cache.set(file, pending);
  }
  return pending;
}
