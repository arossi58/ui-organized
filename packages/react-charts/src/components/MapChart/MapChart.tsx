import { CHART_HEIGHT, mapChartModel, mapRenderer } from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { MapChartProps } from "./MapChart.types.js";

/**
 * Values across places: each area filled by its value (a choropleth), a
 * bubble sized by it at each place, a great-circle route between two places,
 * or an arrow at each place. `projection="globe"` draws a globe the reader
 * turns. Hovering reads the area, bubble, route or arrow; the table lists
 * every row.
 */
export function MapChart({
  topology,
  object,
  data,
  variant,
  projection,
  center,
  graticule,
  index,
  match,
  value,
  indexLabel,
  valueLabel,
  lon,
  lat,
  lonLabel,
  latLabel,
  direction,
  directionLabel,
  from,
  to,
  fromLabel,
  toLabel,
  places,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...rest
}: MapChartProps) {
  return (
    <Chart
      {...rest}
      kind="map"
      build={mapChartModel}
      renderer={mapRenderer}
      input={{
        topology,
        object,
        data,
        variant,
        projection,
        center,
        graticule,
        index,
        match,
        value,
        indexLabel,
        valueLabel,
        lon,
        lat,
        lonLabel,
        latLabel,
        direction,
        directionLabel,
        from,
        to,
        fromLabel,
        toLabel,
        places,
        legend,
        valueFormat,
        locale,
        tooltip,
        height,
      }}
    />
  );
}
