/**
 * Responsive mode selection.
 *
 * The mode is *state*, not a media query, because the two trees are mutually
 * exclusive: rendering both and hiding one with a container query would double
 * the DOM and defeat virtualization on exactly the devices that can least afford
 * it. So the width is measured and one tree is rendered.
 */
import { observeResizeInFrames } from "./frame.js";
import { CARD_BREAKPOINT } from "./styles.js";

export type TableMode = "table" | "cards";

export interface ResponsiveConfig {
  /** `auto` measures; `table` and `cards` pin the mode. Defaults to `auto`. */
  mode?: "auto" | TableMode;
  /** Width below which `auto` chooses cards. Defaults to `CARD_BREAKPOINT`. */
  breakpoint?: number;
}

export function resolveMode(config: ResponsiveConfig | undefined, width: number | null): TableMode {
  const mode = config?.mode ?? "auto";
  if (mode !== "auto") return mode;
  // Before the first measurement, assume the table: it is the correct answer on
  // every desktop and it means SSR output does not have to be thrown away on
  // hydration for the common case.
  if (width === null) return "table";
  return width < (config?.breakpoint ?? CARD_BREAKPOINT) ? "cards" : "table";
}

/**
 * The element's content-box width right now, as the observer would report it:
 * the border box less its borders, padding and a classic scrollbar. Null while
 * it has no layout (detached, or `display: none`), where the reading would be 0:
 * a real width as far as `resolveMode` is concerned, which would pick cards.
 */
function contentWidth(element: Element): number | null {
  const box = element as HTMLElement;
  if (typeof getComputedStyle !== "function" || typeof box.offsetWidth !== "number") return null;
  const rect = box.getBoundingClientRect().width;
  if (!(rect > 0) || !(box.offsetWidth > 0)) return null;
  const style = getComputedStyle(box);
  const px = (value: string) => Number.parseFloat(value) || 0;
  const border = px(style.borderLeftWidth) + px(style.borderRightWidth);
  const padding = px(style.paddingLeft) + px(style.paddingRight);
  // Layout pixels, not screen pixels. A transformed ancestor (the home page's
  // hero scales its whole mockup) scales the rect but not the layout, and there
  // the whole-pixel width is the truer reading.
  const outer = Math.abs(rect - box.offsetWidth) > 1 ? box.offsetWidth : rect;
  // A classic scrollbar sits inside the border and comes out of the content
  // box, as the observer counts it. An overlay scrollbar takes nothing.
  const scrollbar = Math.max(0, box.offsetWidth - border - box.clientWidth);
  return Math.max(0, outer - border - padding - scrollbar);
}

/**
 * Watches an element's width and reports it: once at setup, read directly, and
 * after that in the animation frame after the observer sees a change (see
 * ./frame for why not in its callback). The reading at setup is what keeps a
 * narrow table from painting a frame as a table before it turns into cards; the
 * observer's own first report follows a frame later with the same width.
 *
 * SSR-guarded — `ResizeObserver` exists in neither Node nor jsdom by default, so
 * this returns a no-op unsubscribe rather than throwing, and `resolveMode`'s
 * null-width branch keeps the table rendering. An element with no layout yet
 * reports nothing at setup, so its width stays null until the observer sees it.
 */
export function watchWidth(element: Element | null, onWidth: (width: number) => void): () => void {
  if (!element) return () => {};
  const observer = observeResizeInFrames((entries) => {
    for (const entry of entries) {
      // `borderBoxSize` is not populated in every engine; `contentRect` is.
      onWidth(entry.contentRect.width);
    }
  });
  if (!observer) return () => {};
  const width = contentWidth(element);
  if (width !== null) onWidth(width);
  observer.observe(element);
  return () => observer.disconnect();
}
