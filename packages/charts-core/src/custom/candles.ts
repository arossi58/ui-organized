/**
 * A candlestick chart's marks, drawn as a Unovis XY component of our own: per
 * row, a body from its open to its close and a wick from its low to its high.
 *
 * A candle that closed at or above its open is "up" and its body is hollow, an
 * outline in its colour; one that closed below is "down" and its body is
 * filled. Hollow against filled says which without colour. The wick stops at
 * the body's edges, so a hollow body stays empty.
 *
 * Each candle is one group, which a step from the keyboard picks out and the
 * readout is placed by. The group carries its kind as a series key
 * (`unovis-series-key`), so the legend's highlight sets back the other kind.
 *
 * The container gives the component its scales; the renderer gives the
 * container both domains outright, so nothing here takes part in them.
 */
import { XYComponentCore } from "@unovis/ts/core/xy-component";
import type { XYComponentConfigInterface } from "@unovis/ts/core/xy-component/config";
import { smartTransition } from "@unovis/ts/utils/d3";

import { SERIES_KEY_ATTR } from "../renderers/mark-state.js";
import type { ChartCandlestickKind, ChartDatum } from "../types.js";

/** One row's candle. */
export interface Candle {
  /** Unovis' join key: the row's place in the data, so a candle stays itself across updates. */
  key: string;
  /** Its place along the index axis: candles sit at 0, 1, 2… in the data's order. */
  position: number;
  open: number;
  high: number;
  low: number;
  close: number;
  kind: ChartCandlestickKind;
  colorVar: string;
  row: ChartDatum;
}

export interface CandlesConfigInterface extends Partial<XYComponentConfigInterface<Candle>> {
  /** A body is never wider than this, in px. */
  bodyMaxWidth?: number;
  /** The share of a candle's room along the index its body takes, before the cap. */
  bodyFraction?: number;
  /** A wick's width and a hollow body's outline, in px. */
  strokeWidth?: number;
  /** A body's corners, in px. */
  radius?: number;
}

export const CandlesDefaultConfig: CandlesConfigInterface = {
  duration: 600,
  events: {},
  attributes: {},
  id: (d) => d.key,
  x: (d) => d.position,
  y: (d) => d.close,
  excludeFromDomainCalculation: true,
  bodyMaxWidth: 16,
  bodyFraction: 0.6,
  strokeWidth: 1.5,
  radius: 1,
};

/** The stylesheet's hooks (`styles/custom.css`). Every class is ours, unhashed. */
const S = {
  candle: "chart__candle",
  body: "chart__candle-body",
  wick: "chart__candle-wick",
} as const;

/**
 * Narrower than this, in px, a body has no room inside its outline, so an up
 * candle is filled too. Its colour, the readout and the table still say which.
 */
export const HOLLOW_MIN_WIDTH = 5;

const round = (v: number) => Math.round(v * 100) / 100;

/** Where a candle is drawn, in px. */
interface Geometry {
  body: { x: number; y: number; width: number; height: number };
  hollow: boolean;
  /** The wick, from the high down to the body and from the body down to the low. */
  wick: string;
}

export class Candles extends XYComponentCore<Candle, CandlesConfigInterface> {
  static selectors = S;
  protected override _defaultConfig = CandlesDefaultConfig as never;

  constructor(config?: CandlesConfigInterface) {
    super();
    this.config = this._defaultConfig;
    if (config) this.setConfig(config);
    // A wick at the value axis' end may reach the plot's edge.
    this.clippable = false;
  }

  /** A body's half-width: a share of the room between candles, never past the cap. */
  private half(): number {
    const { bodyMaxWidth = 16, bodyFraction = 0.6 } = this.config;
    const step = Math.abs(this.xScale(1) - this.xScale(0));
    return Math.max(Math.min(step * bodyFraction, bodyMaxWidth), 1) / 2;
  }

  private geometry(d: Candle, half: number): Geometry {
    const { strokeWidth = 1.5 } = this.config;
    const along = this.xScale(d.position);
    // Values run up the page, so a higher value is a smaller px.
    let top = Math.min(this.yScale(d.open), this.yScale(d.close));
    let bottom = Math.max(this.yScale(d.open), this.yScale(d.close));
    // An unchanged candle (a doji) is a line a stroke thick, not nothing.
    if (bottom - top < strokeWidth) {
      const middle = (top + bottom) / 2;
      top = middle - strokeWidth / 2;
      bottom = middle + strokeWidth / 2;
    }
    const high = Math.min(this.yScale(d.high), top);
    const low = Math.max(this.yScale(d.low), bottom);
    const hollow = d.kind === "up" && half * 2 >= HOLLOW_MIN_WIDTH;
    // A hollow body's outline is drawn inside its box, so both kinds take the
    // same room: half the stroke in from every edge.
    const inset = hollow ? strokeWidth / 2 : 0;
    const body = {
      x: round(along - half + inset),
      y: round(top + inset),
      width: round(Math.max(half * 2 - inset * 2, 0)),
      height: round(Math.max(bottom - top - inset * 2, 0.5)),
    };
    const x = round(along);
    const wick = `M${x},${round(high)}V${round(top)}M${x},${round(bottom)}V${round(low)}`;
    return { body, hollow, wick };
  }

  override _render(customDuration?: number): void {
    super._render(customDuration);
    const { strokeWidth = 1.5, radius = 1 } = this.config;
    const duration = customDuration ?? this.config.duration ?? 0;
    const candles: Candle[] = this.datamodel.data ?? [];
    const half = this.half();
    const at = new Map(candles.map((d) => [d.key, this.geometry(d, half)] as const));
    const of = (d: Candle) => at.get(d.key)!;

    const groups = this.g
      .selectAll<SVGGElement, Candle>(`.${S.candle}`)
      .data(candles, (d) => d.key)
      .join(
        (enter) => {
          const g = enter.append("g").attr("class", S.candle).attr("opacity", 0);
          // The wick under the body.
          g.append("path").attr("class", S.wick);
          g.append("rect").attr("class", S.body);
          return g;
        },
        (update) => update,
        (exit) => exit.remove(),
      )
      .attr(SERIES_KEY_ATTR, (d) => `key:${d.kind}`)
      // Candles in the data's order, whatever order they joined in.
      .order();
    smartTransition(groups, duration).attr("opacity", 1);

    const wicks = groups
      .select<SVGPathElement>(`.${S.wick}`)
      .attr("stroke", (d) => d.colorVar)
      .attr("stroke-width", strokeWidth);
    smartTransition(wicks, duration).attr("d", (d) => of(d).wick);

    const bodies = groups
      .select<SVGRectElement>(`.${S.body}`)
      .attr("fill", (d) => (of(d).hollow ? "transparent" : d.colorVar))
      .attr("stroke", (d) => (of(d).hollow ? d.colorVar : "none"))
      .attr("stroke-width", (d) => (of(d).hollow ? strokeWidth : 0))
      .attr("rx", (d) => {
        const { width, height } = of(d).body;
        return round(Math.max(0, Math.min(radius, width / 2, height / 2)));
      });
    smartTransition(bodies, duration)
      .attr("x", (d) => of(d).body.x)
      .attr("y", (d) => of(d).body.y)
      .attr("width", (d) => of(d).body.width)
      .attr("height", (d) => of(d).body.height);
  }

  /** The candle nearest a point on screen, along the index axis. */
  candleAt(clientX: number, clientY: number): number | undefined {
    const ctm = this.g.node()?.getScreenCTM();
    const candles = this.datamodel.data ?? [];
    if (!ctm || !candles.length) return undefined;
    const point = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    // Candles sit at whole positions, so the nearest is the rounded one; past
    // half a step beyond the first or last, there is none.
    const nearest = Math.round(Number(this.xScale.invert(point.x)));
    return candles.find((d) => d.position === nearest)?.position;
  }

  /** A candle's drawn group, by its place along the index. */
  candleElement(position: number): SVGGElement | undefined {
    return (
      this.g
        .selectAll<SVGGElement, Candle>(`.${S.candle}`)
        .filter((d) => d.position === position)
        .node() ?? undefined
    );
  }
}
