/**
 * A gauge's rings: Unovis' RadialBar, with our own hooks on what it draws.
 *
 * RadialBar already draws what a gauge is: a ring per value, each filling its
 * track toward its own maximum, over a whole turn or part of one, with text in
 * the middle. Two things are added here.
 *
 * - Every ring and track carries our own class (Unovis' are hashed), and each
 *   ring its series key, so the stylesheet, the legend's isolate and the gates
 *   find them by name.
 * - The rings' width follows the space: Unovis takes one fixed width, so a
 *   single gauge in a large plot drew as a hairline and four rings in a small
 *   one ate the hole. Here the width is worked out from the radius Unovis
 *   will use, before it draws.
 */
import { RadialBar } from "@unovis/ts/components/radial-bar";
import type { RadialBarConfigInterface } from "@unovis/ts/components/radial-bar/config";
import { getArcUnitBoundingBox } from "@unovis/ts/components/radial-bar/utils";

import { boundDatum, SERIES_KEY_ATTR } from "../renderers/mark-state.js";

/** One ring: a value against its own maximum. */
export interface GaugeRing {
  key: string;
  label: string;
  /** The value as given; drawn from 0, and never past the end of the track. */
  value: number | null;
  /** The value the track's end stands for. */
  max: number;
  colorVar: string;
}

export interface GaugeRingsConfigInterface extends RadialBarConfigInterface<GaugeRing> {
  /** The width of a single ring, as a share of the radius, and the least and most in px. */
  singleWidth?: readonly [share: number, min: number, max: number];
  /** The share of the radius that several rings take between them, and each ring's least and most in px. */
  manyWidth?: readonly [share: number, min: number, max: number];
}

/** The stylesheet's hooks (`styles/custom.css`). */
export const GAUGE_CLASS = {
  ring: "chart__gauge-ring",
  track: "chart__gauge-track",
} as const;

export class GaugeRings extends RadialBar<GaugeRing> {
  /** Our own classes beside Unovis' selectors, which the Tooltip's triggers use. */
  static readonly hooks = GAUGE_CLASS;

  override _render(customDuration?: number): void {
    const config = this.config as GaugeRingsConfigInterface;
    const n = Math.max(1, this.datamodel.data?.length ?? 0);
    const [start, end] = config.angleRange ?? [0, 2 * Math.PI];
    // The radius RadialBar will fit to the box, worked out as it does.
    const box = getArcUnitBoundingBox(start, end);
    const outer = Math.max(
      0,
      Math.min(this._width / (box.xMax - box.xMin), this._height / (box.yMax - box.yMin)),
    );
    const padding = config.trackPadding ?? 4;
    const [share, min, most] =
      n === 1 ? (config.singleWidth ?? [0.18, 10, 24]) : (config.manyWidth ?? [0.5, 8, 20]);
    const width = n === 1 ? outer * share : (outer * share - padding * (n - 1)) / n;
    const trackWidth = Math.round(Math.min(most, Math.max(min, width)));
    this.config = {
      ...config,
      trackWidth,
      // Round ends, as the Progress circle draws its range.
      cornerRadius: trackWidth / 2,
    } as never;
    super._render(customDuration);
    // Each path's datum is Unovis' arc, holding the ring as `data`. The
    // paths are reached through the DOM: RadialBar's group is typed as an
    // SVG or an HTML selection, which d3's typings can't select from.
    const root = this.g.node() as Element | null;
    for (const el of root?.querySelectorAll(`.${RadialBar.selectors.bar}`) ?? []) {
      el.classList.add(GAUGE_CLASS.ring);
      el.setAttribute(SERIES_KEY_ATTR, `key:${(boundDatum(el) as { data: GaugeRing }).data.key}`);
    }
    for (const el of root?.querySelectorAll(`.${RadialBar.selectors.background}`) ?? []) {
      el.classList.add(GAUGE_CLASS.track);
    }
  }
}
