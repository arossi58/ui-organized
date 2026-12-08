/**
 * One of the dashboard's charts, drawn to fill its card. Loaded lazily by
 * `ChartPart` (parts.tsx), so the charts package isn't in the page's first
 * download.
 */

import { useLayoutEffect, useRef, useState } from "react";
import { AreaChart, BarChart, DonutChart } from "@ui-organized/react-charts";
import { INSTALLS, INSTALL_SERIES, TOKENS, TOKEN_TOTAL, USAGE, USAGE_SERIES } from "./chartData";
import type { ChartPartId } from "./parts";

/** The plot's height before the card has been measured, and its floor. */
const MIN_PLOT = 120;

function ChartFor({ id, height }: { id: ChartPartId; height: number }) {
  switch (id) {
    case "chart-tokens":
      return (
        <DonutChart
          label="Tokens by type"
          description="Acme Design System"
          data={TOKENS}
          index="type"
          value="count"
          centerLabel="Tokens"
          centerValue={TOKEN_TOTAL}
          height={height}
        />
      );
    case "chart-installs":
      return (
        <AreaChart
          label="Installs"
          description="By framework, last 12 months"
          data={INSTALLS}
          index="month"
          series={INSTALL_SERIES}
          height={height}
        />
      );
    case "chart-usage":
      return (
        <BarChart
          label="Most used components"
          description="Across every app on the system"
          data={USAGE}
          index="component"
          series={USAGE_SERIES}
          height={height}
        />
      );
  }
}

/**
 * A chart takes its plot height as a number, so it can't stretch to a box on
 * its own. This measures the room its card leaves (the card is sized by the
 * dashboard's grid, never by its content) less the frame around the plot —
 * caption, legend, toggle — and hands that over as the height.
 */
export default function ShowcaseChart({ id }: { id: ChartPartId }) {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(MIN_PLOT);

  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const fit = () => {
      const figure = box.firstElementChild as HTMLElement | null;
      const plot = figure?.querySelector<HTMLElement>(".chart__plot");
      // The table view hides the plot, so the frame can't be told apart from
      // it: keep the height measured last.
      if (!figure || !plot || figure.dataset.view !== "chart") return;
      const frame = figure.offsetHeight - plot.offsetHeight;
      const next = Math.max(MIN_PLOT, Math.floor(box.clientHeight - frame));
      setHeight((current) => (current === next ? current : next));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="showcase-chart__fill" ref={ref}>
      <ChartFor id={id} height={height} />
    </div>
  );
}
