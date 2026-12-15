/**
 * The candlestick chart's model: a table of each period's four values, and a
 * legend of the kinds of candle it draws, each keyed as its body is drawn.
 */
import { formatIndex, formatValue, inferIndexType } from "../format.js";
import { legendItems, showLegend } from "../legend.js";
import { referenceFootnotes } from "../references.js";
import {
  candlestickLayout,
  CANDLESTICK_COLORS,
  CANDLESTICK_LABELS,
  CANDLESTICK_SHAPES,
  type CandlestickChartSpec,
} from "../renderers/candlestick.js";
import { toggleHidden, type ResolvedSeries } from "../series.js";
import type { ChartTableModel } from "../table.js";
import type { ChartCandlestickKind } from "../types.js";
import { zoomSpecOf, zoomStripHeight } from "../zoom/spec.js";
import type { ChartModel } from "./model.js";

export interface CandlestickChartInput extends Omit<
  CandlestickChartSpec,
  "kind" | "hidden" | "labels"
> {
  /** The index column's header in the table view. Default: `index`. */
  indexLabel?: string;
  /** What the table and the readout call a period's first value. Default `"Open"`. */
  openLabel?: string;
  /** What they call its highest. Default `"High"`. */
  highLabel?: string;
  /** What they call its lowest. Default `"Low"`. */
  lowLabel?: string;
  /** What they call its last. Default `"Close"`. */
  closeLabel?: string;
  /** What the legend and the readout call a candle that closed at or above its open. Default `"Up"`. */
  upLabel?: string;
  /** What they call one that closed below. Default `"Down"`. */
  downLabel?: string;
  legend?: boolean | "auto";
}

const KINDS: readonly ChartCandlestickKind[] = ["up", "down"];
const SLOTS = { up: 1, down: 2 } as const;

export function candlestickChartModel(
  input: CandlestickChartInput,
  hidden: readonly string[],
): ChartModel<CandlestickChartSpec> {
  const { data, index, valueFormat, indexFormat, locale } = input;
  const labels = {
    up: input.upLabel ?? CANDLESTICK_LABELS.up,
    down: input.downLabel ?? CANDLESTICK_LABELS.down,
    open: input.openLabel ?? CANDLESTICK_LABELS.open,
    high: input.highLabel ?? CANDLESTICK_LABELS.high,
    low: input.lowLabel ?? CANDLESTICK_LABELS.low,
    close: input.closeLabel ?? CANDLESTICK_LABELS.close,
  };
  const fields = { open: input.open, high: input.high, low: input.low, close: input.close };
  const { rows } = candlestickLayout(data, fields);
  // The legend keys the kinds the data has, up before down.
  const kinds: ResolvedSeries[] = KINDS.filter((k) => rows.some((r) => r?.kind === k)).map(
    (key) => ({
      key,
      label: labels[key],
      color: SLOTS[key],
      colorVar: CANDLESTICK_COLORS[key],
      hidden: hidden.includes(key),
    }),
  );
  const type = inferIndexType(data, index);
  const value = (v: number) => formatValue(v, valueFormat, locale);
  const table: ChartTableModel = {
    indexLabel: input.indexLabel ?? index,
    columns: [
      { key: "open", label: labels.open },
      { key: "high", label: labels.high },
      { key: "low", label: labels.low },
      { key: "close", label: labels.close },
    ],
    // Every period, whatever the legend hides; one missing a value has no candle.
    rows: rows.map((row, i) => ({
      key: `${i}`,
      header: formatIndex(data[i]![index], type, indexFormat, locale),
      cells: row
        ? [value(row.open), value(row.high), value(row.low), value(row.close)]
        : ["–", "–", "–", "–"],
    })),
    footnotes: referenceFootnotes(input.references, {
      type: "category",
      valueFormat,
      indexFormat,
      locale,
    }),
  };
  return {
    spec: {
      kind: "candlestick",
      data,
      index,
      ...fields,
      hidden,
      height: input.height,
      indexFormat,
      valueFormat,
      locale,
      tooltip: input.tooltip,
      syncId: input.syncId,
      yDomain: input.yDomain,
      grid: input.grid,
      references: input.references,
      labels,
      ...zoomSpecOf(input),
    },
    // A zoomable chart's box holds its brush strip under the plot; its table
    // keeps every period, whatever the range.
    height: input.height + zoomStripHeight(input),
    table,
    // Each kind keyed as its candles' bodies are drawn: hollow up, filled down.
    legendItems: showLegend(input.legend ?? "auto", kinds.length)
      ? legendItems(kinds, "candlestick").map((item) => ({
          ...item,
          shape: CANDLESTICK_SHAPES[item.key as ChartCandlestickKind],
        }))
      : null,
    isEmpty: data.length === 0,
    readouts: input.tooltip !== false && rows.some((r) => r !== null),
    nextHidden(key) {
      const next = toggleHidden(kinds, hidden, key);
      return next.length === hidden.length ? null : next;
    },
  };
}
