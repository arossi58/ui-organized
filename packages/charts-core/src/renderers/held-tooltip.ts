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
