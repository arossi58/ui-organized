/**
 * Inverse tone: a section that takes the opposite colour mode of its page.
 *
 *   <section data-tone="inverse">…</section>
 *
 * On a light page it gets the dark colours, on a dark page the light ones, with
 * no JavaScript: every theme stylesheet appends one block per mode whose
 * selector matches an inverse element on a page of the other mode, and repeats
 * that mode's full colour map there. Everything inside the section inherits it,
 * so the components in it need nothing of their own.
 *
 * The rules are their own blocks, after the mode blocks, never extra selectors
 * on them: tools that read a theme (the code-connect token catalog, the
 * react-vite parity test) find the mode blocks by their exact selector.
 *
 * Tone resolves against `<html>`'s `data-theme`, not the nearest themed
 * wrapper, and does not nest: an inverse section inside an inverse section is
 * still inverse. An element that sets `data-theme` itself, such as the terminal
 * CodeBlock, matches its mode block directly and keeps its own colours inside an
 * inverse section.
 */

/** The attribute selector every inverse rule targets. */
export const INVERSE_TONE = '[data-tone="inverse"]';

export type ColorMode = "light" | "dark";

/** The mode an inverse section takes on a page of `mode`. */
export function oppositeMode(mode: ColorMode): ColorMode {
  return mode === "light" ? "dark" : "light";
}

export interface InverseToneSelectorOptions {
  /**
   * Also match inverse sections on a page whose `<html>` has no `data-theme`.
   * Set it on whichever mode is the opposite of the stylesheet's bare `:root`
   * mode: the shipped tokens default to dark, so their light block takes it.
   */
  unthemedRoot?: boolean;
}

/**
 * The selector for elements that take `mode`'s colours: inverse sections on a
 * page of the other mode.
 *
 * Wrapped in `:where()` so it weighs (0,1,0), the same as a `[data-theme]`
 * block. A theme stylesheet loaded after the shipped tokens therefore overrides
 * their inverse rules by source order, exactly as it overrides their modes.
 *
 *   inverseToneSelector("dark")
 *   // :where(:root[data-theme="light"]) [data-tone="inverse"]
 *   inverseToneSelector("light", { unthemedRoot: true })
 *   // :where(:root[data-theme="dark"], :root:not([data-theme])) [data-tone="inverse"]
 */
export function inverseToneSelector(
  mode: ColorMode,
  options: InverseToneSelectorOptions = {},
): string {
  const page = oppositeMode(mode);
  const roots = [`:root[data-theme="${page}"]`];
  if (options.unthemedRoot) roots.push(":root:not([data-theme])");
  return `:where(${roots.join(", ")}) ${INVERSE_TONE}`;
}

/**
 * The selector for a stylesheet that overrides some colours per mode on top of
 * a theme, such as a site's live brand: the page in `mode`, any island that
 * sets `data-theme` to `mode`, and inverse sections on a page of the other mode.
 *
 * It weighs (0,2,0) to (0,3,0), so it beats every `[data-theme]` and inverse
 * block in the theme stylesheets whatever their order.
 */
export function modeOverrideSelector(mode: ColorMode): string {
  const page = oppositeMode(mode);
  return [
    `:root[data-theme="${mode}"]`,
    `:root [data-theme="${mode}"]`,
    `:root[data-theme="${page}"] ${INVERSE_TONE}`,
  ].join(", ");
}

/**
 * An inverse block: `color-scheme` plus every declaration of `mode`'s colour
 * map, under `inverseToneSelector(mode, options)`. `declarations` are
 * `--name: value;` lines, as each emitter already writes them for its mode
 * block, so the two can never disagree.
 */
export function inverseToneBlock(
  mode: ColorMode,
  declarations: readonly string[],
  options: InverseToneSelectorOptions = {},
  indent = "  ",
): string {
  const body = [`color-scheme: ${mode};`, ...declarations.map((d) => d.trim())]
    .map((d) => `${indent}${d}`)
    .join("\n");
  return `${inverseToneSelector(mode, options)} {\n${body}\n}`;
}

export interface InverseToneBlocksOptions {
  /**
   * The stylesheet follows `prefers-color-scheme` when `<html>` has no
   * `data-theme`. Adds a last block that gives such a page's inverse sections
   * the light colours under a dark OS preference.
   */
  system?: boolean;
}

/**
 * Every inverse block for a theme stylesheet whose bare `:root` holds
 * `rootMode`'s colours, from each mode's resolved `{ --name: value }` map.
 * Append them after the stylesheet's mode blocks.
 *
 * The Theme Builder export and react-vite both call this, which keeps their
 * stylesheets identical, as a react-vite test requires.
 */
export function inverseToneBlocks(
  colors: Record<ColorMode, Record<string, string>>,
  rootMode: ColorMode,
  options: InverseToneBlocksOptions = {},
): string[] {
  const declarations = (mode: ColorMode) =>
    Object.entries(colors[mode]).map(([name, value]) => `${name}: ${value};`);
  const blocks = [
    inverseToneBlock("light", declarations("light"), { unthemedRoot: rootMode === "dark" }),
    inverseToneBlock("dark", declarations("dark"), { unthemedRoot: rootMode === "light" }),
  ];
  if (options.system) {
    // Ties with the dark block's `:root:not([data-theme])` arm at (0,1,0) and
    // wins by coming later.
    const body = ["color-scheme: light;", ...declarations("light")]
      .map((d) => `    ${d}`)
      .join("\n");
    blocks.push(
      `@media (prefers-color-scheme: dark) {\n  :where(:root:not([data-theme])) ${INVERSE_TONE} {\n${body}\n  }\n}`,
    );
  }
  return blocks;
}
