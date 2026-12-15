/**
 * Stepping through a chart from the keyboard, and pinning a readout.
 *
 * The frame puts a focus surface over the plot (frame.ts). Once it has focus:
 *
 * - the arrow keys step through the plot's readouts in table order, right and
 *   down to the next, left and up to the one before; Home and End jump to the
 *   ends. The first arrow starts at whichever end it points from;
 * - Enter pins the readout shown, or the first one, and Enter again unpins it;
 * - Escape clears whatever is shown.
 * - On a zoomable chart (`ChartInteraction.zoom`), `+` (or `=`) zooms in
 *   around the step shown, `-` zooms out, `0` shows every row, and an arrow
 *   past either end of the range moves the range a row along. A step keeps
 *   its row as the range changes (`offset`), and is let go when the row
 *   leaves the range.
 *
 * Each step is said in the frame's live region. A click on a mark pins its
 * readout too, and moves focus to the surface so the keys carry on from there.
 *
 * A pinned readout holds whatever the pointer does: it stays when the pointer
 * leaves, so its text can be selected, and a click on the plot, Escape or a
 * press anywhere outside the chart lets it go. An unpinned one gives way to
 * the pointer: moving over the plot hands it back to hover. Leaving the
 * surface clears an unpinned readout and keeps a pinned one.
 *
 * A finger dragged along the plot shows the readout under it as it goes, and
 * hides it once lifted; a tap with no drag pins, as a click does. The plot
 * takes horizontal drags (`touch-action: pan-y` in chart.css), so a vertical
 * one still scrolls the page. A drag that starts on the brush strip or on a
 * globe is theirs.
 *
 * Everything is found from the plot box: the stage around it, the surface and
 * the live region inside the stage. Events are delegated to the stage, so a
 * surface an adapter adds or drops later, when `keyboard` changes, needs no
 * wiring. A plot with no stage around it (a sparkline) is left alone.
 */
import { CHART_CLASS } from "../frame.js";
import type { ChartInteraction } from "../renderer.js";

export interface ChartSteps {
  /** Show again what was shown, after the plot redrew for a new spec or theme. */
  refresh(): void;
  destroy(): void;
}

const NEXT = new Set(["ArrowRight", "ArrowDown"]);
const PREVIOUS = new Set(["ArrowLeft", "ArrowUp"]);
/** How far a finger moves, in px, before a touch is a drag rather than a tap. */
const DRAG_SLOP = 6;
const NONE: ChartSteps = { refresh() {}, destroy() {} };

export function bindSteps(
  plot: HTMLElement,
  interaction: () => ChartInteraction | undefined,
): ChartSteps {
  const stage = plot.closest<HTMLElement>(`.${CHART_CLASS.stage}`);
  if (!stage) return NONE;
  const doc = plot.ownerDocument;
  let active: number | undefined;
  /** The row `active` is among all the rows: its step plus the range's `offset`. */
  let row: number | undefined;
  /** Say the step shown once the plot redraws: an arrow moved the range under it. */
  let sayNext = false;
  let pinned = false;

  // Any chart's focus surface, and this chart's own.
  const isSurface = (target: EventTarget | null): target is Element =>
    target instanceof Element && target.classList.contains(CHART_CLASS.focus);
  const isOwnSurface = (target: EventTarget | null) =>
    isSurface(target) && target.closest(`.${CHART_CLASS.stage}`) === stage;

  const announce = (text: string) => {
    const live = stage.querySelector(`.${CHART_CLASS.live}`);
    if (live) live.textContent = text;
  };

  // The plot says what it shows, for the stylesheet: a pinned readout takes
  // the pointer, so its text can be selected.
  const reflect = () => {
    plot.toggleAttribute("data-active", active !== undefined);
    plot.toggleAttribute("data-pinned", pinned);
  };

  const show = (i: number, say: boolean) => {
    const target = interaction();
    if (!target?.count) return release();
    active = Math.max(0, Math.min(i, target.count - 1));
    row = active + (target.offset ?? 0);
    const text = target.show(active);
    if (say) announce(text);
    reflect();
  };

  const pin = (on: boolean) => {
    if (pinned === on) return;
    pinned = on;
    if (on) {
      doc.addEventListener("pointerdown", onOutside, true);
      doc.addEventListener("keydown", onEscape);
    } else {
      doc.removeEventListener("pointerdown", onOutside, true);
      doc.removeEventListener("keydown", onEscape);
    }
    reflect();
  };

  function release() {
    if (active !== undefined) interaction()?.clear();
    active = undefined;
    row = undefined;
    sayNext = false;
    announce("");
    pin(false);
    reflect();
  }

  function onOutside(event: Event) {
    if (!stage!.contains(event.target as Node)) release();
  }

  function onEscape(event: KeyboardEvent) {
    // This one is for a pin made by a click while focus was elsewhere. Each
    // surface's Escape is its own chart's: this chart's surface handles it in
    // `onKeyDown`, and on another chart's, this pin stays.
    if (event.key === "Escape" && !isSurface(event.target)) release();
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (!isOwnSurface(event.target)) return;
    const target = interaction();
    if (!target?.count) return;
    const last = target.count - 1;
    // Past either end of a zoomed range, the range moves a row along, and the
    // step with it once the plot has redrawn.
    const pan = (by: 1 | -1) => {
      if (!target.zoom?.("pan", by)) return false;
      row = row! + by;
      sayNext = true;
      return true;
    };
    if (NEXT.has(event.key)) {
      if (active !== last || !pan(1)) show(active === undefined ? 0 : active + 1, true);
    } else if (PREVIOUS.has(event.key)) {
      if (active !== 0 || !pan(-1)) show(active === undefined ? last : active - 1, true);
    } else if (target.zoom && (event.key === "+" || event.key === "=")) target.zoom("in", active);
    else if (target.zoom && event.key === "-") target.zoom("out", active);
    else if (target.zoom && event.key === "0") target.zoom("reset");
    else if (event.key === "Home") show(0, true);
    else if (event.key === "End") show(last, true);
    else if (event.key === "Enter") {
      if (active === undefined) show(0, true);
      pin(!pinned);
    } else if (event.key === "Escape") {
      // Nothing shown: the key is not ours, and a dialog around the chart may want it.
      if (active === undefined) return;
      release();
      event.stopPropagation();
    } else return;
    event.preventDefault();
  };

  const onFocusOut = (event: FocusEvent) => {
    if (isOwnSurface(event.target) && !pinned) release();
  };

  /** A finger on the plot: its pointer, where it went down, and whether it has moved off it. */
  let touch: { id: number; x: number; y: number; dragging: boolean } | undefined;
  /** A drag ends without a click in most browsers, but not all: one that follows is the drag's. */
  let dragEnded = 0;

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType !== "touch" || !event.isPrimary) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest(`.${CHART_CLASS.brush}, .chart__map--globe, .chart-readout`)) return;
    touch = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false };
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "touch") {
      if (active !== undefined && !pinned) release();
      return;
    }
    if (!touch || event.pointerId !== touch.id) return;
    if (!touch.dragging) {
      if (Math.hypot(event.clientX - touch.x, event.clientY - touch.y) < DRAG_SLOP) return;
      touch.dragging = true;
      if (pinned) release();
      // Keep the finger's moves on the plot, whatever it is over.
      try {
        plot.setPointerCapture(event.pointerId);
      } catch {
        // A pointer the browser already let go.
      }
    }
    const under = doc.elementFromPoint?.(event.clientX, event.clientY) ?? null;
    const step = interaction()?.stepAt(under, event);
    if (step === undefined) {
      if (active !== undefined) release();
    } else if (step !== active) show(step, false);
  };

  const onPointerEnd = (event: PointerEvent) => {
    if (!touch || event.pointerId !== touch.id) return;
    const dragged = touch.dragging;
    touch = undefined;
    if (!dragged) return;
    dragEnded = event.timeStamp;
    if (!pinned) release();
  };

  const onClick = (event: MouseEvent) => {
    if (dragEnded && event.timeStamp - dragEnded < 500) {
      dragEnded = 0;
      return;
    }
    // Inside a pinned readout, a click is selecting its text.
    if (event.target instanceof Element && event.target.closest(".chart-readout")) return;
    if (pinned) return release();
    const step = interaction()?.stepAt(event.target, event);
    if (step === undefined) return;
    show(step, false);
    pin(true);
    stage.querySelector<HTMLElement>(`.${CHART_CLASS.focus}`)?.focus({ preventScroll: true });
  };

  stage.addEventListener("keydown", onKeyDown);
  stage.addEventListener("focusout", onFocusOut);
  plot.addEventListener("pointerdown", onPointerDown);
  plot.addEventListener("pointermove", onPointerMove);
  plot.addEventListener("pointerup", onPointerEnd);
  plot.addEventListener("pointercancel", onPointerEnd);
  plot.addEventListener("click", onClick);

  return {
    refresh() {
      if (active === undefined) return;
      const target = interaction();
      // On a zoomed chart the step follows its row, and goes with it.
      const step = row === undefined ? active : row - (target?.offset ?? 0);
      if (!target || step < 0 || step >= target.count) return release();
      active = step;
      const text = target.show(active);
      if (sayNext) announce(text);
      sayNext = false;
    },
    destroy() {
      pin(false);
      stage.removeEventListener("keydown", onKeyDown);
      stage.removeEventListener("focusout", onFocusOut);
      plot.removeEventListener("pointerdown", onPointerDown);
      plot.removeEventListener("pointermove", onPointerMove);
      plot.removeEventListener("pointerup", onPointerEnd);
      plot.removeEventListener("pointercancel", onPointerEnd);
      plot.removeEventListener("click", onClick);
    },
  };
}
