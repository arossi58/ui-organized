<!-- Values across places: a choropleth, bubbles, great-circle routes or arrows, on a flat map or a globe the reader turns. React's MapChart renders the same markup. -->
<script lang="ts">
  import { CHART_HEIGHT, mapChartModel, mapRenderer } from "@ui-organized/charts-core";
  import Chart from "../../internal/Chart.svelte";
  import type { MapChartProps } from "../../types.js";

  let {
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
    view = $bindable(),
    defaultView = "chart",
    legend = "auto",
    valueFormat,
    locale,
    tooltip,
    height = CHART_HEIGHT,
    ...rest
  }: MapChartProps = $props();

  const input = $derived({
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
  });
</script>

<Chart
  {...rest}
  bind:view
  {defaultView}
  kind="map"
  build={mapChartModel}
  renderer={mapRenderer}
  {input}
/>
