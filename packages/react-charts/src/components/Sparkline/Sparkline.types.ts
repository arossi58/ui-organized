import type * as React from "react";
import type {
  ChartDatum,
  ChartSparklineVariant,
  ChartValueFormat,
  SparklineColor,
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
  /**
   * `line` (the default); `area` for a wash under the line; `bar` for a
   * column per value from zero, for counts in separate periods, such as a
   * day's orders, where a line would suggest values between them.
   */
  variant?: ChartSparklineVariant;
  /** A palette slot, or `"brand"` for the theme's brand colour. Default 1. */
  color?: SparklineColor;
  /** Height in px. Default 32. */
  height?: number;
  /** Replaces the described trend ("rising from 1,200 to 1,480 over 12 points") in the accessible name. */
  trendLabel?: string;
  valueFormat?: ChartValueFormat;
  /** Locale for every number and date. Default: the nearest LocaleProvider's, else en-US. */
  locale?: string;
}
