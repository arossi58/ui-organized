/**
 * What a step or the legend has picked out among the drawn marks, as classes
 * on them, which the stylesheet reads (vis.css). Unovis owns the marks; these
 * only toggle a class, so a redraw keeps what Unovis drew and the driver marks
 * it again (`steps.refresh`, the legend's `refresh`).
 */
import { CHART_CLASS } from "../frame.js";

/**
 * The attribute Unovis writes on each series' mark (a line, an area's wash,
 * each bar) when the component is given `colorKeys`: `key:<series key>`.
 */
export const SERIES_KEY_ATTR = "unovis-series-key";

/**
 * Mark the bar group or slice a step picked out, and only that one, so the
 * stylesheet can set the others back. `null` clears the mark.
 */
export function markActive(plot: HTMLElement, mark: Element | null): void {
  for (const el of plot.querySelectorAll(`.${CHART_CLASS.activeMark}`)) {
    if (el !== mark) el.classList.remove(CHART_CLASS.activeMark);
  }
  mark?.classList.add(CHART_CLASS.activeMark);
}

/**
 * Set back every series' marks but `key`'s, for the legend entry the pointer
 * or focus is on. `null` sets none back.
 */
export function muteAllBut(plot: HTMLElement, key: string | null): void {
  const keep = `key:${key}`;
  for (const el of plot.querySelectorAll(`[${SERIES_KEY_ATTR}]`)) {
    el.classList.toggle(
      CHART_CLASS.mutedMark,
      key !== null && el.getAttribute(SERIES_KEY_ATTR) !== keep,
    );
  }
}

/** Set back every element of `marks` but `keep`; `null` sets none back. */
export function muteOthers(marks: Iterable<Element>, keep: Element | null): void {
  for (const el of marks) {
    el.classList.toggle(CHART_CLASS.mutedMark, keep !== null && el !== keep);
  }
}

/**
 * The datum d3 bound to a drawn element. d3-selection keeps it on the
 * element's `__data__` property, as its documentation describes; reading it
 * here finds a step's mark by its row, whatever order Unovis drew them in.
 */
export function boundDatum(el: Element): unknown {
  return (el as Element & { __data__?: unknown }).__data__;
}
