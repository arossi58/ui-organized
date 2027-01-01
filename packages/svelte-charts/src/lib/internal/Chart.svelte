<!-- Every framed chart: the state it holds (hidden series, chart or table view), its model and its frame. React's internal Chart is the twin. -->
<script lang="ts" generics="I, S">
  import { untrack } from "svelte";
  import { useLocale } from "@ui-organized/svelte";
  import {
    chartKeyboardHint,
    zoomEnabled,
    type ChartView,
    type ChartZoomLoader,
    type ChartZoomRange,
  } from "@ui-organized/charts-core";
  import type { ChartProps } from "./chart-props.js";
  import ChartFrame from "./ChartFrame.svelte";

  let {
    kind,
    build,
    renderer,
    input,
    hiddenSeries = $bindable(),
    defaultHiddenSeries = [],
    onHiddenSeriesChange,
    view = $bindable(),
    defaultView = "chart",
    onViewChange,
    zoom = false,
    zoomRange = $bindable(),
    defaultZoomRange = null,
    onZoomRangeChange,
    zoomResetLabel,
    ...frame
  }: ChartProps<I, S> = $props();

  // Brush and zoom live in a chunk of their own, fetched the first time a
  // chart turns `zoom` on; a page whose charts never zoom never loads it.
  const loadZoom: ChartZoomLoader = () => import("@ui-organized/charts-core/zoom");

  // Held here until a parent binds or passes the value; then the parent's wins.
  // `default*` are initial values by definition: read once, on purpose.
  let ownHidden = $state<readonly string[]>(untrack(() => defaultHiddenSeries));
  let ownView = $state<ChartView>(untrack(() => defaultView));
  // null is a range ("every row"), so only undefined means "not bound".
  let ownRange = $state<ChartZoomRange | null>(untrack(() => defaultZoomRange));
  const range = $derived(zoomRange === undefined ? ownRange : zoomRange);
  const hidden = $derived(hiddenSeries ?? ownHidden);
  const shownView = $derived(view ?? ownView);

  function setHidden(next: string[]) {
    if (hiddenSeries === undefined) ownHidden = next;
    else hiddenSeries = next;
    onHiddenSeriesChange?.(next);
  }
  function setView(next: ChartView) {
    if (view === undefined) ownView = next;
    else view = next;
    onViewChange?.(next);
  }

  function setRange(next: ChartZoomRange | null) {
    if (zoomRange === undefined) ownRange = next;
    else zoomRange = next;
    onZoomRangeChange?.(next);
  }

  // The chart's own `locale`, else the nearest LocaleProvider's (en-US with
  // none), so a server and its readers write the same text.
  const providerLocale = useLocale();
  // The palette is a frame prop, but a chart that folds its categories to the
  // palette's size (a donut, a waffle) reads it in its model too.
  const model = $derived.by(() => {
    const locale = (input as { locale?: string }).locale || providerLocale();
    let next: I = { ...input, locale };
    if (frame.palette) next = { ...next, palette: frame.palette };
    if (zoom) {
      next = { ...next, zoom, zoomRange: range, onZoomRangeChange: setRange, loadZoom };
    }
    return build(next, hidden);
  });
  const zoomable = $derived(
    zoomEnabled({ zoom, orientation: (input as { orientation?: unknown }).orientation }),
  );
</script>

<ChartFrame
  {...frame}
  {kind}
  spec={model.spec}
  {renderer}
  height={model.height}
  view={shownView}
  onViewChange={setView}
  legendItems={model.legendItems}
  onLegendToggle={(key) => {
    const next = model.nextHidden(key);
    if (next) setHidden(next);
  }}
  scale={model.scale}
  table={model.table}
  isEmpty={model.isEmpty}
  readouts={model.readouts}
  keyboardHint={chartKeyboardHint(frame.keyboardHint, zoomable)}
  zoomed={zoomable && range !== null}
  onZoomReset={() => setRange(null)}
  {zoomResetLabel}
/>
