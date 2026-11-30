import type * as React from "react";
import type {
  ChartColor,
  ChartDatum,
  ChartSparklineVariant,
  ChartValueFormat,
} from "@ui-organized/charts-core";

export interface SparklineProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "children" | "color"
> {
  /** What the line shows ("Revenue"). With the trend, it is the whole of what a screen reader hears. */
  label: string;
  data: readonly ChartDatum[];
  /** The field holding each point's value. */
  value: string;
  /** A numeric or `Date` field to space points by. Without it they are evenly spaced. */
  index?: string;
  /** `line` (the default), or `area` for a wash under the line. */
  variant?: ChartSparklineVariant;
  /** The colour slot. Default 1. */
  color?: ChartColor;
  /** Height in px. Default 32. */
  height?: number;
  /** Replaces the described trend ("rising from 1,200 to 1,480 over 12 points") in the accessible name. */
  trendLabel?: string;
  valueFormat?: ChartValueFormat;
  locale?: string;
}
