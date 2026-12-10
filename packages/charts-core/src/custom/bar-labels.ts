/**
 * Bars that name their values: Unovis' GroupedBar and StackedBar, with a label
 * at the end of each bar, or of each stack.
 *
 * Unovis' XYLabels places a label in data units, but a grouped bar sits off
 * its row's centre by a fraction of the group's width in pixels, which data
 * units can't say. So the labels are drawn by the bars themselves, after
 * Unovis draws them, from the same geometry: the group's width, each bar's
 * band in it and the value scale, read from the component as it just drew.
 *
 * A grouped bar's label is its own value; a stack's is its total, at the end
 * of the side the total lies on. Text never sits on a bar: a label sits past
 * its bar's end, in the text colour, with a halo in the surface colour where
 * it crosses a gridline. A label that would overlap one drawn before it is
 * left out; the readout and the table still have every value.
 */
import { GroupedBar } from "@unovis/ts/components/grouped-bar";
import { StackedBar } from "@unovis/ts/components/stacked-bar";
import { smartTransition } from "@unovis/ts/utils/d3";
import { getNumber } from "@unovis/ts/utils/data";
import { measureTextWidth } from "@unovis/ts/utils/text-measure";

import { SERIES_KEY_ATTR } from "../renderers/mark-state.js";
import type { ChartDatum } from "../types.js";

/** What draws the labels, under `valueLabels` in the bar's config. */
export interface BarValueLabels {
  /** A value as its label says it. */
  text: (value: number, series: number) => string;
  /** The label's type, for measuring: `600 10px Inter`. */
  font: string;
  /** Its font size in px. */
  size: number;
  /** The space between a bar's end and its label, in px. */
  gap: number;
  /** Series keys, in the accessors' order, so a picked-out series' labels stay and the rest step back. */
  keys?: readonly string[];
}

/** The class on the labels' group, and on each label. */
export const VALUE_LABELS_CLASS = "chart__value-labels";
export const VALUE_LABEL_CLASS = "chart__value-label";

interface LabelItem {
  key: string;
  seriesKey?: string;
  text: string;
  /** Along the index axis: the bar's centre. */
  along: number;
  /** Along the value axis: the bar's end. */
  end: number;
  negative: boolean;
}

/** What the bars' own drawing leaves on them, private in Unovis' typings. */
interface BarInternals {
  _barData: ChartDatum[];
  dataScale: (v: number) => number;
  valueScale: (v: number) => number;
  isVertical(): boolean;
  config: {
    x: (d: ChartDatum, i: number) => number;
    y: unknown;
    barPadding: number;
    baseline?: (d: ChartDatum, i: number) => number;
    duration: number;
    valueLabels?: BarValueLabels;
  };
}

/** The group a bar component draws in. */
type Layer = GroupedBar<ChartDatum>["g"];

/** An accessor's number for a row; NaN where it has none. */
function numberOf(d: ChartDatum, accessor: unknown, i: number): number {
  const v = getNumber(d, accessor as never, i);
  return v === null || v === undefined ? NaN : v;
}

/**
 * Where each of `n` bars sits in a group `width` wide, centred on 0: d3's
 * `scaleBand` with `padding` inside and out, as GroupedBar lays them out.
 */
function bands(n: number, width: number, padding: number) {
  const step = width / Math.max(1, n - padding + padding * 2);
  const start = -width / 2 + (width - step * (n - padding)) / 2;
  return { start, step, width: step * (1 - padding) };
}

/** Draws `items` as labels in the component's own group, leaving out any that would overlap. */
function draw(self: BarInternals, g: Layer, items: readonly LabelItem[], customDuration?: number) {
  const labels = self.config.valueLabels;
  const duration = typeof customDuration === "number" ? customDuration : self.config.duration;
  const vertical = self.isVertical();
  const layer = g
    .selectAll<SVGGElement, null>(`g.${VALUE_LABELS_CLASS}`)
    .data([null])
    .join("g")
    .attr("class", VALUE_LABELS_CLASS)
    // Over the bars, whatever entered since.
    .raise();

  const kept: LabelItem[] = [];
  const boxes: Array<[number, number, number, number]> = [];
  if (labels) {
    for (const item of items) {
      const width = measureTextWidth(item.text, labels.font);
      // [x0, y0, x1, y1] in the plot's own pixels.
      const box: [number, number, number, number] = vertical
        ? [
            item.along - width / 2,
            item.negative ? item.end + labels.gap : item.end - labels.gap - labels.size,
            item.along + width / 2,
            item.negative ? item.end + labels.gap + labels.size : item.end - labels.gap,
          ]
        : [
            item.negative ? item.end - labels.gap - width : item.end + labels.gap,
            item.along - labels.size / 2,
            item.negative ? item.end - labels.gap : item.end + labels.gap + width,
            item.along + labels.size / 2,
          ];
      if (boxes.some((b) => b[0] < box[2] && box[0] < b[2] && b[1] < box[3] && box[1] < b[3])) {
        continue;
      }
      boxes.push(box);
      kept.push(item);
    }
  }

  const x = (d: LabelItem) =>
    vertical ? d.along : d.end + (d.negative ? -1 : 1) * (labels?.gap ?? 0);
  const y = (d: LabelItem) =>
    vertical ? d.end + (d.negative ? 1 : -1) * (labels?.gap ?? 0) : d.along;
  const texts = layer
    .selectAll<SVGTextElement, LabelItem>(`text.${VALUE_LABEL_CLASS}`)
    .data(kept, (d) => d.key);
  const entered = texts
    .enter()
    .append("text")
    .attr("class", VALUE_LABEL_CLASS)
    .attr("x", x)
    .attr("y", y)
    .style("opacity", 0);
  const merged = entered.merge(texts);
  merged
    .text((d) => d.text)
    .attr("text-anchor", (d) => (vertical ? "middle" : d.negative ? "end" : "start"))
    .attr("dominant-baseline", (d) => (vertical ? (d.negative ? "hanging" : "auto") : "central"))
    .each(function (d) {
      if (d.seriesKey) this.setAttribute(SERIES_KEY_ATTR, `key:${d.seriesKey}`);
      else this.removeAttribute(SERIES_KEY_ATTR);
    });
  smartTransition(merged, duration).attr("x", x).attr("y", y).style("opacity", 1);
  texts.exit().remove();
}

/** Grouped bars, each named by its value at its end. */
export class LabelledGroupedBar extends GroupedBar<ChartDatum> {
  override _render(customDuration?: number): void {
    super._render(customDuration);
    const self = this as unknown as BarInternals;
    const labels = self.config.valueLabels;
    const items: LabelItem[] = [];
    if (labels) {
      const accessors = this.getAccessors();
      const group = this._getGroupWidth();
      const { start, step, width } = bands(accessors.length, group, self.config.barPadding);
      self._barData.forEach((d, i) => {
        const at = self.dataScale(numberOf(d, self.config.x, i));
        accessors.forEach((accessor, j) => {
          const value = numberOf(d, accessor, i);
          if (!Number.isFinite(value)) return;
          items.push({
            key: `${i}:${labels.keys?.[j] ?? j}`,
            seriesKey: labels.keys?.[j],
            text: labels.text(value, j),
            along: at + start + step * j + width / 2,
            end: self.valueScale(value),
            negative: value < 0,
          });
        });
      });
    }
    draw(self, this.g, items, customDuration);
  }
}

/** Stacked bars, each stack named by its total at the end of the side the total lies on. */
export class LabelledStackedBar extends StackedBar<ChartDatum> {
  override _render(customDuration?: number): void {
    super._render(customDuration);
    const self = this as unknown as BarInternals;
    const labels = self.config.valueLabels;
    const items: LabelItem[] = [];
    if (labels) {
      const accessors = this.getAccessors();
      self._barData.forEach((d, i) => {
        let up = 0;
        let down = 0;
        let any = false;
        for (const accessor of accessors) {
          const value = numberOf(d, accessor, i);
          if (!Number.isFinite(value)) continue;
          any = true;
          if (value >= 0) up += value;
          else down += value;
        }
        if (!any) return;
        const total = up + down;
        const base = self.config.baseline ? numberOf(d, self.config.baseline, i) || 0 : 0;
        items.push({
          key: String(i),
          text: labels.text(total, -1),
          along: self.dataScale(numberOf(d, self.config.x, i)),
          end: self.valueScale(base + (total >= 0 ? up : down)),
          negative: total < 0,
        });
      });
    }
    draw(self, this.g, items, customDuration);
  }
}
