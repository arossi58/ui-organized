import * as React from "react";
import { useLocale } from "@ui-organized/react";
import {
  CHART_CLASS,
  SPARKLINE_HEIGHT,
  sparklineModel,
  sparklineRenderer,
} from "@ui-organized/charts-core";
import { usePlot } from "../../internal/usePlot.js";
import { useStable } from "../../internal/useStable.js";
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
  const providerLocale = useLocale();
  const input = useStable({
    label,
    data,
    value,
    index,
    variant,
    color,
    height,
    trendLabel,
    valueFormat,
    locale: locale || providerLocale,
  });
  const model = React.useMemo(() => sparklineModel(input), [input]);
  const plotRef = usePlot(model.spec, sparklineRenderer);
  return (
    <div
      {...rest}
      className={[CHART_CLASS.sparkline, className].filter(Boolean).join(" ")}
      role="img"
      aria-label={model.name}
      style={{ ...style, "--chart-height": `${height}px` } as React.CSSProperties}
    >
      <div className={CHART_CLASS.sparklinePlot} aria-hidden="true" ref={plotRef} />
    </div>
  );
}
