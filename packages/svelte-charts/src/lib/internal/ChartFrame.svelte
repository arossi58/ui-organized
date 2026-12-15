<!-- The frame every chart shares, the same tree React's ChartFrame renders (charts-core's frame.ts documents it). The parity gate holds the two to it. -->
<script lang="ts">
  import { clsx } from "clsx";
  import type { Snippet } from "svelte";
  import { EmptyState, Skeleton } from "@ui-organized/svelte";
  import {
    CHART_CLASS,
    CHART_TEXT,
    chartKeyClass,
    chartRootClass,
    chartScaleClass,
    type ChartFileFormat,
    focusChartSurface,
    type ChartFrameKind,
    type ChartTextSize,
    type ChartPalette,
    type ChartLegendItem,
    type ChartRenderer,
    type ChartScaleLegend,
    type ChartTableModel,
    type ChartView,
  } from "@ui-organized/charts-core";
  import { plot } from "./plot.js";

  interface Props {
    kind: ChartFrameKind;
    spec: unknown;
    renderer: ChartRenderer<unknown>;
    label: string;
    description?: string | Snippet;
    captionVisible?: boolean;
    height: number;
    textSize?: ChartTextSize;
    palette?: ChartPalette;
    legendLabel?: string;
    view: ChartView;
    onViewChange: (view: ChartView) => void;
    tableToggle?: boolean;
    tableToggleLabel?: string;
    exportable?: boolean;
    exportFilename?: string;
    exportLabel?: string;
    exportSvgLabel?: string;
    exportPngLabel?: string;
    keyboard?: boolean;
    keyboardHint?: string;
    loading?: boolean;
    empty?: Snippet;
    legendItems: ChartLegendItem[] | null;
    onLegendToggle: (key: string) => void;
    scale?: ChartScaleLegend | null;
    table: ChartTableModel;
    isEmpty: boolean;
    readouts: boolean;
    /** A zoomable chart is zoomed: the controls offer Reset zoom. */
    zoomed?: boolean;
    onZoomReset?: () => void;
    zoomResetLabel?: string;
    class?: string;
    [key: string]: unknown;
  }

  let {
    kind,
    spec,
    renderer,
    label,
    description,
    captionVisible = true,
    height,
    textSize,
    palette,
    legendLabel = CHART_TEXT.legendLabel,
    view,
    onViewChange,
    tableToggle = true,
    tableToggleLabel = CHART_TEXT.tableToggleLabel,
    exportable = false,
    exportFilename,
    exportLabel = CHART_TEXT.exportLabel,
    exportSvgLabel = CHART_TEXT.exportSvgLabel,
    exportPngLabel = CHART_TEXT.exportPngLabel,
    keyboard = true,
    keyboardHint = CHART_TEXT.keyboardHint,
    loading = false,
    empty,
    legendItems,
    onLegendToggle,
    scale,
    table,
    isEmpty,
    readouts,
    zoomed = false,
    onZoomReset,
    zoomResetLabel = CHART_TEXT.zoomResetLabel,
    class: className,
    ...rest
  }: Props = $props();

  // React uses useId() here; this is Svelte's equivalent.
  const uid = $props.id();
  const hintId = `${uid}hint`;

  // The download code loads on the first click, so a page whose charts aren't
  // exportable never ships it.
  function save(format: ChartFileFormat, event: MouseEvent) {
    const figure = (event.currentTarget as HTMLElement).closest("figure");
    if (!figure) return;
    void import("@ui-organized/charts-core/download").then(({ downloadChart }) =>
      downloadChart(figure, format, exportFilename),
    );
  }
</script>

<figure
  {...rest}
  class={clsx(chartRootClass(kind, textSize, palette), className)}
  data-view={view}
  aria-busy={loading ? "true" : undefined}
  style="--chart-height: {height}px"
>
  <figcaption class={captionVisible ? CHART_CLASS.caption : `${CHART_CLASS.caption} ${CHART_CLASS.srOnly}`}>
    <span class={CHART_CLASS.label}>{label}</span>
    {#if description}
      <span class={CHART_CLASS.description}>
        {#if typeof description === "string"}{description}{:else}{@render description()}{/if}
      </span>
    {/if}
  </figcaption>
  {#if legendItems || scale || zoomed || tableToggle || exportable}
    <div class={CHART_CLASS.controls}>
      {#if legendItems}
        <ul class={CHART_CLASS.legend} aria-label={legendLabel}>
          {#each legendItems as item (item.key)}
            <li>
              <button
                type="button"
                class={CHART_CLASS.legendItem}
                aria-pressed={!item.hidden}
                aria-disabled={item.locked ? "true" : undefined}
                data-series={item.key}
                onclick={() => {
                  if (!item.locked) onLegendToggle(item.key);
                }}
              >
                <span class={chartKeyClass(item.shape)} aria-hidden="true" style="--chart-key-color: {item.colorVar}"></span>
                <span class={CHART_CLASS.legendLabel}>{item.label}</span>
              </button>
            </li>
          {/each}
        </ul>
      {/if}
      {#if scale}
        <div class={chartScaleClass(scale.kind)}>
          <span class="chart__scale-label">{scale.label}</span>
          <span class="chart__scale-ramp" aria-hidden="true">
            {#each scale.colors as color}
              <span class="chart__scale-step" style="--chart-key-color: {color}"></span>
            {/each}
          </span>
          <span class="chart__scale-low">{scale.low}</span>
          {#if scale.middle !== undefined}
            <span class="chart__scale-middle">{scale.middle}</span>
          {/if}
          <span class="chart__scale-high">{scale.high}</span>
        </div>
      {/if}
      {#if zoomed}
        <button
          type="button"
          class={CHART_CLASS.zoomReset}
          onclick={(event) => {
            // The button goes once the chart is whole again; focus stays on the chart.
            focusChartSurface(event.currentTarget);
            onZoomReset?.();
          }}>{zoomResetLabel}</button
        >
      {/if}
      {#if tableToggle}
        <button
          type="button"
          class={CHART_CLASS.viewToggle}
          aria-pressed={view === "table"}
          onclick={() => onViewChange(view === "table" ? "chart" : "table")}
        >{tableToggleLabel}</button>
      {/if}
      {#if exportable}
        <div class={CHART_CLASS.export} role="group" aria-label={exportLabel}>
          <button type="button" class={CHART_CLASS.exportButton} data-format="svg" onclick={(event) => save("svg", event)}>{exportSvgLabel}</button>
          <button type="button" class={CHART_CLASS.exportButton} data-format="png" onclick={(event) => save("png", event)}>{exportPngLabel}</button>
        </div>
      {/if}
    </div>
  {/if}
  {#if loading && isEmpty}
    <div class={CHART_CLASS.status}>
      <Skeleton variant="rounded" width="100%" height="100%" />
    </div>
  {:else if isEmpty}
    <div class={CHART_CLASS.status}>
      {#if empty}{@render empty()}{:else}<EmptyState size="sm" title="No data" />{/if}
    </div>
  {/if}
  <div class={CHART_CLASS.stage}>
    <div class={CHART_CLASS.plot} aria-hidden="true" use:plot={{ spec, renderer }}></div>
    {#if keyboard && readouts}
      <!-- The surface takes the arrow keys itself (interaction/steps.ts), so it is an application with a tab stop. -->
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div
        class={CHART_CLASS.focus}
        tabindex="0"
        role="application"
        aria-label={label}
        aria-describedby={hintId}
      ></div>
      <span id={hintId} hidden>{keyboardHint}</span>
      <div class="{CHART_CLASS.live} {CHART_CLASS.srOnly}" aria-live="polite" aria-atomic="true"></div>
    {/if}
  </div>
  <div class={CHART_CLASS.tableWrap}>
    <table class={CHART_CLASS.table}>
      <caption class={CHART_CLASS.srOnly}>{label}</caption>
      <thead>
        <tr>
          <th scope="col">{table.indexLabel}</th>
          {#each table.columns as column (column.key)}
            <th scope="col">{column.label}</th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each table.rows as row (row.key)}
          <tr>
            <th scope="row">{row.header}</th>
            {#each row.cells as cell, i (table.columns[i]?.key ?? i)}
              <td>{cell}</td>
            {/each}
          </tr>
        {/each}
      </tbody>
      {#if table.footnotes?.length}
        <tfoot>
          {#each table.footnotes as note (note.key)}
            <tr>
              <th scope="row">{note.header}</th>
              <td colspan={table.columns.length}>{note.text}</td>
            </tr>
          {/each}
        </tfoot>
      {/if}
    </table>
  </div>
</figure>
