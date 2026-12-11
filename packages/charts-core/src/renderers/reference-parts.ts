/**
 * References drawn on a chart with an index axis and a value axis: a dashed
 * line at a value, or a band from one to another, each with its label.
 *
 * Shared by every renderer that takes `references` (line, area, bar, dot), so
 * a reference looks and reads the same on each. The places come from
 * `placeReferences` (references.ts); this turns them into Unovis Plotlines and
 * Plotbands, and says how much room their labels need outside the plot.
 */
import { Plotband } from "@unovis/ts/components/plotband";
import { Plotline } from "@unovis/ts/components/plotline";
import { measureTextWidth } from "@unovis/ts/utils/text-measure";

import { CHART_CLASS } from "../frame.js";
import type { PlacedReference } from "../references.js";
import type { ChartTheme } from "../theme.js";
import { part, type UnovisPart } from "./shared.js";

/** A component inside the plot: how to make it, and its config. */
export interface PlotPart {
  make: (config: never) => UnovisPart;
  config: Record<string, unknown>;
}

export interface ReferenceLayout {
  /** Bands, drawn over the marks as a faint tint. */
  bands: PlotPart[];
  /** Lines, drawn over the bands and the zero line. */
  lines: PlotPart[];
  /** Room right of the plot for the label of a reference across it. */
  gutter: number;
  /** Room above the plot for the label of a reference up it. */
  labelRow: number;
}

export interface ReferenceOptions {
  /** Any accessor the plot's marks place rows by; Plotline and Plotband need one, and read none. */
  x: (d: never) => number;
  /** True when the value axis runs across, as on horizontal bars. */
  horizontal: boolean;
  theme: ChartTheme;
  /** The plot's font family, for measuring labels. */
  family: string;
  /** How far a band on the index widens past its first and last row: half a step where rows are bands. */
  widen: number;
  /** Room taken right of the plot before the labels' gutter, by a line's end labels. */
  endRoom?: number;
}

/**
 * References sit in the plot, but their labels never sit on the data: a level
 * line's or band's label goes in a gutter on the right, an upright one's in a
 * row above the plot, both padding Unovis' scales leave empty. Each is there
 * only when a reference needs it.
 */
export function referenceParts(
  placed: readonly PlacedReference[],
  { x, horizontal, theme, family, widen, endRoom = 0 }: ReferenceOptions,
): ReferenceLayout {
  const valueAxisName = horizontal ? "x" : "y";
  const indexAxisName = horizontal ? "y" : "x";
  const axisOf = (r: PlacedReference) => (r.axis === "value" ? valueAxisName : indexAxisName);
  const widest = Math.max(
    0,
    ...placed
      .filter((r) => axisOf(r) === "y")
      .map((r) => measureTextWidth(r.label, `${theme.captionSize}px ${family}`)),
  );
  const gutter = widest ? Math.ceil(widest) + theme.space2 : 0;
  const labelRow = placed.some((r) => axisOf(r) === "x")
    ? Math.ceil(theme.captionSize * 1.25) + theme.space1 + theme.space2
    : 0;
  const reference = {
    x,
    excludeFromDomainCalculation: true,
    labelSize: theme.captionSize,
    labelColor: "var(--color-content-secondary)",
    labelOffsetX: theme.space1,
    labelOffsetY: theme.space1,
  };
  /** A reference's component, marked so the stylesheet can style it (vis.css). */
  const referencePart = (Kind: typeof Plotline | typeof Plotband) => (config: never) => {
    const component = new Kind(config) as unknown as { element: Element };
    component.element.classList.add(CHART_CLASS.reference);
    return part(component);
  };
  // Drawn over the marks as a faint tint of the text colour, not under them in
  // a grey: the 2px surface-coloured gap between bars would otherwise outline
  // every bar inside the band. Over the marks, the gaps take the same tint.
  const bands = placed.flatMap((r) =>
    r.kind === "band"
      ? [
          {
            make: referencePart(Plotband),
            config: {
              ...reference,
              axis: axisOf(r),
              from: r.axis === "index" ? r.from - widen : r.from,
              to: r.axis === "index" ? r.to + widen : r.to,
              color: "var(--chart-band)",
              labelText: r.label,
              labelPosition: axisOf(r) === "y" ? "right-inside" : "top-left-inside",
            },
          },
        ]
      : [],
  );
  const lines = placed.flatMap((r) =>
    r.kind === "line"
      ? [
          {
            make: referencePart(Plotline),
            config: {
              ...reference,
              axis: axisOf(r),
              value: r.at,
              color: "var(--color-chart-axis)",
              lineWidth: 1,
              lineStyle: [4, 4],
              labelText: r.label,
              // At a level line's end, in the gutter, over the line itself: the
              // label's halo (vis.css) breaks the dashes behind it, and it ends
              // where the line does. Beside an upright line's top, in the row
              // above the plot.
              labelPosition: axisOf(r) === "y" ? "right" : "top-right",
              ...(axisOf(r) === "y" ? { labelOffsetX: endRoom } : {}),
            },
          },
        ]
      : [],
  );
  return { bands, lines, gutter, labelRow };
}

/**
 * The zero line: where the value axis runs from negative to positive, zero is
 * a solid line in the axis colour, a step stronger than the gridlines, so what
 * is above it and what is below read apart. Always a component, null when the
 * domain does not cross zero, so data that starts or stops going negative
 * moves it without a new structure.
 */
export function zeroLinePart(
  x: (d: never) => number,
  axis: "x" | "y",
  domain: readonly [number, number] | null,
  /** Draw it where the domain starts at 0 too: the plot left room past 0, so its edge is not 0. */
  atStart = false,
): PlotPart {
  return {
    make: (c: never) => part(new Plotline(c)),
    config: {
      x,
      excludeFromDomainCalculation: true,
      axis,
      value:
        domain && (domain[0] < 0 || (atStart && domain[0] === 0)) && domain[1] >= 0 ? 0 : null,
      color: "var(--color-chart-axis)",
      lineWidth: 1,
      lineStyle: "solid",
    },
  };
}
