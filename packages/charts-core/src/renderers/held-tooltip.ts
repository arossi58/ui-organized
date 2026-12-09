/**
 * Unovis' Tooltip, with a readout that can be held against the pointer.
 *
 * Bars and slices read out through tooltip triggers: Unovis renders and
 * places the tooltip as the pointer moves over a mark and hides it when the
 * pointer leaves. A step from the keyboard, or a pin, has to outlast that, so
 * while a readout is held this one ignores hover's render, place and hide
 * calls. Only `hold` and `release` move it.
 *
 * Its own module so that only the renderers that use it import it: a page
 * with sparklines alone never ships it.
 */
import { Tooltip } from "@unovis/ts/components/tooltip";

import { CHART_CLASS } from "../frame.js";

type Content = string | HTMLElement | null | void;

export class HeldTooltip extends Tooltip {
  private held = false;

  /** Show `content` by `anchor`, and keep it there until `release`. */
  hold(content: HTMLElement, anchor: Element): void {
    this.held = false;
    super.render(content);
    super.placeByElement(anchor as SVGElement);
    this.held = true;
  }

  /** Hide the held readout and give the tooltip back to hover. */
  release(): void {
    this.held = false;
    super.hide();
  }

  override render(html: Content): void {
    if (!this.held) super.render(html);
  }

  override place(pos: { x: number; y: number }): void {
    if (!this.held) super.place(pos);
  }

  override placeByElement(element: SVGElement | HTMLElement): void {
    if (!this.held) super.placeByElement(element);
  }

  override hide(): void {
    if (!this.held) super.hide();
  }
}

/**
 * Mark the bar group or slice a step picked out, and only that one, so the
 * stylesheet can set the others back (vis.css). `null` clears the mark.
 */
export function markActive(plot: HTMLElement, mark: Element | null): void {
  for (const el of plot.querySelectorAll(`.${CHART_CLASS.activeMark}`)) {
    if (el !== mark) el.classList.remove(CHART_CLASS.activeMark);
  }
  mark?.classList.add(CHART_CLASS.activeMark);
}

/**
 * The datum d3 bound to a drawn element. d3-selection keeps it on the
 * element's `__data__` property, as its documentation describes; reading it
 * here finds a step's mark by its row, whatever order Unovis drew them in.
 */
export function boundDatum(el: Element): unknown {
  return (el as Element & { __data__?: unknown }).__data__;
}
