/** Sparklines: a line, or a line over a wash, with no axes and no readout. */
import { XYContainer } from "@unovis/ts/containers/xy-container";
import { Line } from "@unovis/ts/components/line";
import { Area } from "@unovis/ts/components/area";

import { inferIndexType } from "../format.js";
import { CHART_MARKS } from "../marks.js";
import { chartColorVar, toNumber } from "../series.js";
import type { ChartInstance, ChartRenderer } from "../renderer.js";
import type { ChartDatum, ChartSparklineVariant, SparklineColor } from "../types.js";
import {
  build_,
  duration,
  FIRST_FRAME,
  holder,
  indexAccessor,
  part,
  type ChartSpecBase,
  type UnovisPart,
} from "./shared.js";

export interface SparklineSpec extends ChartSpecBase {
  kind: "sparkline";
  value: string;
  /** Optional: a numeric or date field to space points by. Without it they are evenly spaced. */
  index?: string;
  variant?: ChartSparklineVariant;
  color?: SparklineColor;
}

function sparklineStructure(spec: SparklineSpec): string {
  return `sparkline:${spec.variant ?? "line"}:${spec.index ? "x" : "i"}`;
}

/** Draws `sparkline` specs. */
export const sparklineRenderer: ChartRenderer<SparklineSpec> = {
  structureOf: sparklineStructure,
  create: createSparkline,
};

function buildSparkline(spec: SparklineSpec) {
  const data = [...spec.data];
  const type = spec.index ? inferIndexType(data, spec.index) : "category";
  const x =
    spec.index && type !== "category"
      ? indexAccessor(type, spec.index, data)
      : indexAccessor("category", "", data);
  const y = (d: ChartDatum) => toNumber(d[spec.value]) ?? undefined;
  // The brand colour goes through a custom property sparkline.css declares, so
  // the token contract names it.
  const colorVar =
    spec.color === "brand" ? "var(--chart-brand-color)" : chartColorVar(spec.color ?? 1);
  const marks: Array<{ make: (c: never) => UnovisPart; config: Record<string, unknown> }> = [];
  if ((spec.variant ?? "line") === "area") {
    marks.push({
      make: (c) => part(new Area(c)),
      config: {
        x,
        y,
        color: () => colorVar,
        opacity: CHART_MARKS.areaOpacity,
        curveType: "monotoneX",
      },
    });
  }
  marks.push({
    make: (c) => part(new Line(c)),
    config: {
      x,
      y,
      color: () => colorVar,
      lineWidth: CHART_MARKS.lineWidth,
      curveType: "monotoneX",
    },
  });
  return {
    data,
    marks,
    // Room for half a stroke on every side, so the line's peaks are not clipped.
    container: {
      height: spec.height,
      duration: duration(),
      margin: { top: 2, right: 2, bottom: 2, left: 2 },
    },
  };
}

function createSparkline(element: HTMLElement, first: SparklineSpec): ChartInstance<SparklineSpec> {
  let built = buildSparkline(first);
  const marks = built.marks.map((m) => m.make(build_(m.config)));
  const container = holder(
    new XYContainer<ChartDatum>(
      element,
      { ...built.container, ...FIRST_FRAME, components: marks } as never,
      built.data,
    ),
  );
  return {
    structure: sparklineStructure(first),
    update(spec) {
      built = buildSparkline(spec);
      built.marks.forEach((m, i) => marks[i]!.setConfig(build_(m.config)));
      container.updateContainer({ ...built.container, components: marks } as never, true);
      container.setData(built.data as never);
    },
    destroy() {
      container.destroy();
    },
  };
}
