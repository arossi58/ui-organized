import * as React from "react";
import {
  CHART_CLASS,
  SPARKLINE_HEIGHT,
  describeTrend,
  type SparklineSpec,
} from "@ui-organized/charts-core";
import { usePlot } from "../../internal/usePlot.js";
import type { SparklineProps } from "./Sparkline.types.js";

/**
 * A trend at a glance, with no axes, legend or table: made for a Stat's
 * `chart` slot. Its accessible name says what it shows and where it went, since
 * the line itself is not read.
 */
export function Sparkline({
  label,
  data,
  value,
  index,
  variant,
  color,
  height = SPARKLINE_HEIGHT,
  trendLabel,
  valueFormat,
  locale,
  className,
  style,
  ...rest
}: SparklineProps) {
  const spec = React.useMemo<SparklineSpec>(
    () => ({ kind: "sparkline", data, value, index, variant, color, height, valueFormat, locale }),
    [data, value, index, variant, color, height, valueFormat, locale],
  );
  const plotRef = usePlot(spec);
  const name = trendLabel
    ? `${label}, ${trendLabel}`
    : describeTrend(label, data, value, { valueFormat, locale });
  return (
    <div
      {...rest}
      className={[CHART_CLASS.sparkline, className].filter(Boolean).join(" ")}
      role="img"
      aria-label={name}
      style={{ ...style, "--chart-height": `${height}px` } as React.CSSProperties}
    >
      <div className={CHART_CLASS.sparklinePlot} aria-hidden="true" ref={plotRef} />
    </div>
  );
}
