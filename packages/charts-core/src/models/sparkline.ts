/**
 * The sparkline's model. A sparkline has no frame, legend or table: it is an
 * image, so what it needs besides its spec is its accessible name.
 */
import { describeTrend } from "../a11y.js";
import type { SparklineSpec } from "../renderers/sparkline.js";

export interface SparklineInput extends Omit<SparklineSpec, "kind" | "tooltip"> {
  /** What the line shows ("Revenue"). With the trend, it is all a screen reader hears. */
  label: string;
  /** Replaces the described trend ("rising from 1,200 to 1,480 over 12 points") in the accessible name. */
  trendLabel?: string;
}

export interface SparklineModel {
  spec: SparklineSpec;
  height: number;
  /** The accessible name: the label and where the line went. */
  name: string;
}

export function sparklineModel(input: SparklineInput): SparklineModel {
  const { label, data, value, valueFormat, locale } = input;
  return {
    spec: {
      kind: "sparkline",
      data,
      value,
      index: input.index,
      variant: input.variant,
      color: input.color,
      height: input.height,
      valueFormat,
      locale,
    },
    height: input.height,
    name: input.trendLabel
      ? `${label}, ${input.trendLabel}`
      : describeTrend(label, data, value, { valueFormat, locale }),
  };
}
