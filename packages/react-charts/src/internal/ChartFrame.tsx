import * as React from "react";
import { EmptyState, Skeleton } from "@ui-organized/react";
import {
  CHART_CLASS,
  CHART_TEXT,
  chartKeyClass,
  chartRootClass,
  chartScaleClass,
  type ChartFileFormat,
  focusChartSurface,
  type ChartFrameKind,
  type ChartLegendItem,
  type ChartScaleLegend,
  type ChartTableModel,
  type ChartView,
} from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../types.js";

interface FrameProps extends Omit<
  ChartFrameProps,
  "defaultView" | "onViewChange" | "valueFormat" | "locale" | "tooltip"
> {
  kind: ChartFrameKind;
  view: ChartView;
  onViewChange: (view: ChartView) => void;
  /** Legend entries, or null for no legend. */
  legendItems: ChartLegendItem[] | null;
  onLegendToggle: (key: string) => void;
  /** The graded-colour legend, or null for none. */
  scale?: ChartScaleLegend | null;
  table: ChartTableModel;
  isEmpty: boolean;
  /** The plot has readouts the keyboard can step through. */
  readouts: boolean;
  plotRef: React.Ref<HTMLDivElement>;
  /** A zoomable chart is zoomed: the controls offer Reset zoom. */
  zoomed?: boolean;
  onZoomReset?: () => void;
  zoomResetLabel?: string;
}

/**
 * The markup every chart shares, in the order charts-core's `frame.ts`
 * documents. Svelte, Vue and Angular render the same tree; the parity gate
 * holds them to it.
 */
export function ChartFrame({
  kind,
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
  loading,
  empty,
  legendItems,
  onLegendToggle,
  scale,
  table,
  isEmpty,
  readouts,
  plotRef,
  zoomed = false,
  onZoomReset,
  zoomResetLabel = CHART_TEXT.zoomResetLabel,
  className,
  style,
  legend: _legend,
  ...rest
}: FrameProps) {
  const hintId = `${React.useId()}hint`;
  // The download code loads on the first click, so a page whose charts aren't
  // exportable never ships it.
  const save = (format: ChartFileFormat) => (event: React.MouseEvent<HTMLButtonElement>) => {
    const figure = event.currentTarget.closest("figure");
    if (!figure) return;
    void import("@ui-organized/charts-core/download").then(({ downloadChart }) =>
      downloadChart(figure, format, exportFilename),
    );
  };
  // A reload keeps the chart already drawn, dimmed by the stylesheet; only a
  // first load, with no data yet, shows a skeleton in the plot's place.
  const status =
    loading && isEmpty ? (
      <div className={CHART_CLASS.status}>
        <Skeleton variant="rounded" width="100%" height="100%" />
      </div>
    ) : isEmpty ? (
      <div className={CHART_CLASS.status}>{empty ?? <EmptyState size="sm" title="No data" />}</div>
    ) : null;

  return (
    <figure
      {...rest}
      className={[chartRootClass(kind, textSize, palette), className].filter(Boolean).join(" ")}
      data-view={view}
      aria-busy={loading || undefined}
      style={
        height ? ({ ...style, "--chart-height": `${height}px` } as React.CSSProperties) : style
      }
    >
      <figcaption
        className={
          captionVisible ? CHART_CLASS.caption : `${CHART_CLASS.caption} ${CHART_CLASS.srOnly}`
        }
      >
        <span className={CHART_CLASS.label}>{label}</span>
        {description ? <span className={CHART_CLASS.description}>{description}</span> : null}
      </figcaption>
      {legendItems || scale || zoomed || tableToggle || exportable ? (
        <div className={CHART_CLASS.controls}>
          {legendItems ? (
            <ul className={CHART_CLASS.legend} aria-label={legendLabel}>
              {legendItems.map((item) => (
                <li key={item.key}>
                  <button
                    type="button"
                    className={CHART_CLASS.legendItem}
                    aria-pressed={!item.hidden}
                    aria-disabled={item.locked || undefined}
                    data-series={item.key}
                    onClick={() => {
                      if (!item.locked) onLegendToggle(item.key);
                    }}
                  >
                    <span
                      className={chartKeyClass(item.shape)}
                      aria-hidden="true"
                      style={{ "--chart-key-color": item.colorVar } as React.CSSProperties}
                    />
                    <span className={CHART_CLASS.legendLabel}>{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {scale ? (
            <div className={chartScaleClass(scale.kind)}>
              <span className="chart__scale-label">{scale.label}</span>
              <span className="chart__scale-ramp" aria-hidden="true">
                {scale.colors.map((color) => (
                  <span
                    key={color}
                    className="chart__scale-step"
                    style={{ "--chart-key-color": color } as React.CSSProperties}
                  />
                ))}
              </span>
              <span className="chart__scale-low">{scale.low}</span>
              {scale.middle !== undefined ? (
                <span className="chart__scale-middle">{scale.middle}</span>
              ) : null}
              <span className="chart__scale-high">{scale.high}</span>
            </div>
          ) : null}
          {zoomed ? (
            <button
              type="button"
              className={CHART_CLASS.zoomReset}
              onClick={(event) => {
                // The button goes once the chart is whole again; focus stays on the chart.
                focusChartSurface(event.currentTarget);
                onZoomReset?.();
              }}
            >
              {zoomResetLabel}
            </button>
          ) : null}
          {tableToggle ? (
            <button
              type="button"
              className={CHART_CLASS.viewToggle}
              aria-pressed={view === "table"}
              onClick={() => onViewChange(view === "table" ? "chart" : "table")}
            >
              {tableToggleLabel}
            </button>
          ) : null}
          {exportable ? (
            <div className={CHART_CLASS.export} role="group" aria-label={exportLabel}>
              <button
                type="button"
                className={CHART_CLASS.exportButton}
                data-format="svg"
                onClick={save("svg")}
              >
                {exportSvgLabel}
              </button>
              <button
                type="button"
                className={CHART_CLASS.exportButton}
                data-format="png"
                onClick={save("png")}
              >
                {exportPngLabel}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
      {status}
      <div className={CHART_CLASS.stage}>
        <div className={CHART_CLASS.plot} aria-hidden="true" ref={plotRef} />
        {keyboard && readouts ? (
          <>
            <div
              className={CHART_CLASS.focus}
              // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- an application takes its own keys; charts-core binds them (interaction/steps.ts)
              tabIndex={0}
              role="application"
              aria-label={label}
              aria-describedby={hintId}
            />
            <span id={hintId} hidden>
              {keyboardHint}
            </span>
            <div
              className={`${CHART_CLASS.live} ${CHART_CLASS.srOnly}`}
              aria-live="polite"
              aria-atomic="true"
            />
          </>
        ) : null}
      </div>
      <div className={CHART_CLASS.tableWrap}>
        <table className={CHART_CLASS.table}>
          <caption className={CHART_CLASS.srOnly}>{label}</caption>
          <thead>
            <tr>
              <th scope="col">{table.indexLabel}</th>
              {table.columns.map((column) => (
                <th scope="col" key={column.key}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row.key}>
                <th scope="row">{row.header}</th>
                {row.cells.map((cell, i) => (
                  <td key={table.columns[i]?.key ?? i}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
          {table.footnotes?.length ? (
            <tfoot>
              {table.footnotes.map((note) => (
                <tr key={note.key}>
                  <th scope="row">{note.header}</th>
                  <td colSpan={table.columns.length}>{note.text}</td>
                </tr>
              ))}
            </tfoot>
          ) : null}
        </table>
      </div>
    </figure>
  );
}
