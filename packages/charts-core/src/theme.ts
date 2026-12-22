/**
 * The theme values a plot's layout reads, and the watch that redraws it when
 * they change.
 *
 * The frame, legend, readout and table are CSS on tokens, so a theme change
 * restyles them with no help. The plot is different: Unovis takes its corner
 * radii and paddings as numbers in its config, and measures label text when it
 * draws. So charts-core reads those numbers from the same tokens, at the
 * chart's own element (a theme scoped to one part of the page still reaches
 * it), and redraws when they change.
 *
 * Colours are not here on purpose. Every mark is painted with `var(--color-…)`,
 * so a colour change, light or dark, repaints with no redraw at all.
 */

/** What a theme can change about a plot's geometry and text. */
export interface ChartTheme {
  /** A bar's rounded data end (`--border-radius-02`, 4px by default). */
  barRadius: number;
  /** A donut slice's corners (`--border-radius-01`, 2px by default). */
  donutRadius: number;
  /** Plot padding and margins: `--spacing-space-01`, `-02` and `-04`. */
  space1: number;
  space2: number;
  space4: number;
  /**
   * The plot's text size (`--chart-text-plot`, which the chart's text size sets),
   * for the labels charts-core measures and places; it also scales how wide a
   * category label grows before it wraps.
   */
  textSize: number;
}

/** Each theme value: its token, and the value the plot used before it read tokens. */
const TOKENS: Record<keyof ChartTheme, readonly [string, number]> = {
  barRadius: ["--border-radius-02", 4],
  donutRadius: ["--border-radius-01", 2],
  space1: ["--spacing-space-01", 4],
  space2: ["--spacing-space-02", 8],
  space4: ["--spacing-space-04", 16],
  textSize: ["--chart-text-plot", 12],
};

/**
 * Tokens that change text metrics without changing any number above: the
 * families and weights a plot's labels are drawn in. A change to one of them
 * still redraws, so Unovis re-measures its labels.
 */
const TEXT_TOKENS = [
  "--type-font-body",
  "--type-weight-body-emphasis",
  "--type-weight-heading-strong",
  "--type-size-heading-small",
  "--type-size-body-small",
] as const;

/** A length token in px. Accepts px, rem (against the root font size) and bare numbers. */
function toPx(raw: string, rootFontSize: number): number | null {
  const value = raw.trim();
  if (!value) return null;
  const n = Number.parseFloat(value);
  if (!Number.isFinite(n)) return null;
  if (value.endsWith("rem")) return n * rootFontSize;
  return n;
}

function styleOf(element: Element): CSSStyleDeclaration | null {
  const view = element.ownerDocument.defaultView;
  return view ? view.getComputedStyle(element) : null;
}

/** The theme as the chart's element sees it. A token that is missing or unreadable keeps its default. */
export function readChartTheme(element: Element): ChartTheme {
  const style = styleOf(element);
  const root = element.ownerDocument.documentElement;
  const rootFontSize = (root && Number.parseFloat(styleOf(root)?.fontSize ?? "")) || 16;
  const theme = {} as ChartTheme;
  for (const key of Object.keys(TOKENS) as (keyof ChartTheme)[]) {
    const [token, fallback] = TOKENS[key];
    theme[key] = (style && toPx(style.getPropertyValue(token), rootFontSize)) ?? fallback;
  }
  return theme;
}

let warnedNoColours = false;

/**
 * Warn, once a page, when a chart mounts under a theme with no chart colours
 * (#222). A theme exported before the charts existed defines the components'
 * tokens but no `--color-chart-*`, and the marks read those with no fallback,
 * so every series draws black, or not at all, and nothing says why.
 *
 * Only under a theme: `--color-border-primary`, which every theme defines and
 * the charts read too, has a value. Without one nothing on the page is styled,
 * and that needs no explaining (nor does a unit test that loads no CSS).
 */
export function warnIfNoChartColours(element: Element): void {
  if (warnedNoColours || !isDevelopment()) return;
  const style = styleOf(element);
  if (!style?.getPropertyValue("--color-border-primary").trim()) return;
  if (style.getPropertyValue("--color-chart-1").trim()) return;
  warnedNoColours = true;
  console.warn(
    "@ui-organized/charts: the theme defines no chart colours (--color-chart-1 is unset), so " +
      "every series draws black, or not at all. Export the theme again from the Theme Builder, " +
      "or define the --color-chart-* tokens the charts' token-contract.json lists.",
  );
}

/** Test seam: lets a test see the first warning more than once. */
export function resetChartColourWarning(): void {
  warnedNoColours = false;
}

function isDevelopment(): boolean {
  const g = globalThis as { process?: { env?: Record<string, string | undefined> } };
  return g.process?.env?.NODE_ENV !== "production";
}

/** Everything a redraw depends on, as one comparable string. */
export function chartThemeSignature(element: Element): string {
  const style = styleOf(element);
  const text = TEXT_TOKENS.map((token) => style?.getPropertyValue(token).trim() ?? "");
  return JSON.stringify([readChartTheme(element), text, style?.fontFamily ?? ""]);
}

/**
 * Call `onChange` when the theme a chart sees changes, and only then.
 *
 * Themes arrive three ways: an inline style or class on an ancestor (the
 * Theme Builder's preview, a scoped theme), an attribute on `<html>`
 * (`data-theme`), or a stylesheet added to or edited in `<head>`. All three
 * are watched, plus window resizes, for tokens set inside media queries. Every
 * signal only schedules a check for the next frame; the chart redraws when its
 * signature actually differs, so a dialog toggling `<body>`'s style costs one
 * comparison. Returns the function that stops watching.
 */
export function watchChartTheme(
  element: Element,
  onChange: () => void,
  signature: (element: Element) => string = chartThemeSignature,
): () => void {
  const doc = element.ownerDocument;
  const view = doc.defaultView;
  if (!view || typeof view.MutationObserver !== "function") return () => {};
  let last = signature(element);
  let frame = 0;
  const check = () => {
    frame = 0;
    const next = signature(element);
    if (next === last) return;
    last = next;
    onChange();
  };
  const schedule = () => {
    if (!frame) frame = view.requestAnimationFrame(check);
  };
  const observer = new view.MutationObserver(schedule);
  for (let node = element.parentElement; node; node = node.parentElement) {
    observer.observe(node, { attributes: true, attributeFilter: ["style", "class", "data-theme"] });
  }
  if (doc.head) observer.observe(doc.head, { childList: true, subtree: true, characterData: true });
  view.addEventListener("resize", schedule);
  return () => {
    observer.disconnect();
    view.removeEventListener("resize", schedule);
    if (frame) view.cancelAnimationFrame(frame);
    frame = 0;
  };
}
