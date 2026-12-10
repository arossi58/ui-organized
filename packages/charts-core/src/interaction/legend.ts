/**
 * The legend picks a series out. While the pointer is on a legend entry, or
 * keyboard focus is, every other series steps back, so one line among several
 * can be followed. A click still toggles the entry; this only watches where
 * the pointer and focus are.
 *
 * Focus counts only when it shows (`:focus-visible`): a click focuses the
 * button in most browsers, and a highlight that stayed after the pointer left,
 * until something else took focus, would read as a stuck hover.
 *
 * Delegated to the figure, found from the plot box as the keyboard is
 * (steps.ts). The legend is the adapter's markup, and comes and goes with the
 * series count, so nothing is bound to its buttons; each carries its series'
 * key in `data-series`. A plot outside a frame (a sparkline) is left alone.
 */
import { CHART_CLASS } from "../frame.js";

export interface ChartLegendBinding {
  /** Pick the series out again, after the plot redrew for a new spec or theme. */
  refresh(): void;
  destroy(): void;
}

const NONE: ChartLegendBinding = { refresh() {}, destroy() {} };

export function bindLegend(
  plot: HTMLElement,
  highlight: (key: string | null) => void,
): ChartLegendBinding {
  const figure = plot.closest(`.${CHART_CLASS.stage}`)?.parentElement;
  if (!figure) return NONE;
  let hovered: string | null = null;
  let focused: string | null = null;
  let applied: string | null = null;

  const keyOf = (target: EventTarget | null) =>
    target instanceof Element
      ? (target.closest(`.${CHART_CLASS.legendItem}`)?.getAttribute("data-series") ?? null)
      : null;

  const apply = () => {
    const key = hovered ?? focused;
    if (key === applied) return;
    applied = key;
    highlight(key);
  };

  const onOver = (event: Event) => {
    hovered = keyOf(event.target);
    apply();
  };
  const onLeave = () => {
    hovered = null;
    apply();
  };
  const onFocusIn = (event: Event) => {
    focused = showsFocus(event.target) ? keyOf(event.target) : null;
    apply();
  };
  const onFocusOut = () => {
    focused = null;
    apply();
  };

  figure.addEventListener("pointerover", onOver);
  figure.addEventListener("pointerleave", onLeave);
  figure.addEventListener("focusin", onFocusIn);
  figure.addEventListener("focusout", onFocusOut);
  return {
    refresh() {
      if (applied !== null) highlight(applied);
    },
    destroy() {
      figure.removeEventListener("pointerover", onOver);
      figure.removeEventListener("pointerleave", onLeave);
      figure.removeEventListener("focusin", onFocusIn);
      figure.removeEventListener("focusout", onFocusOut);
    },
  };
}

/** Whether focus on `target` shows. An engine without `:focus-visible` shows it always. */
function showsFocus(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  try {
    return target.matches(":focus-visible");
  } catch {
    return true;
  }
}
