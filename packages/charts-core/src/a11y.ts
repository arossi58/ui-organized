import { formatValue } from "./format.js";
import { toNumber } from "./series.js";
import type { ChartDatum, ChartValueFormat } from "./types.js";

/**
 * A sparkline's accessible name: what it shows and where it went.
 *
 * A sparkline has no axes, no legend and no table, so this sentence is the
 * whole of it for a screen reader: "Revenue, rising from 1,200 to 1,480 over
 * 12 points". The direction compares first and last; a flat line says so
 * rather than claiming a trend from noise under a hundredth of the range.
 */
export function describeTrend(
  label: string,
  data: readonly ChartDatum[],
  value: string,
  options: { valueFormat?: ChartValueFormat; locale?: string } = {},
): string {
  const values = data.map((row) => toNumber(row[value])).filter((v): v is number => v !== null);
  if (values.length === 0) return `${label}, no data`;
  const first = values[0]!;
  const last = values[values.length - 1]!;
  const fmt = (v: number) => formatValue(v, options.valueFormat, options.locale);
  if (values.length === 1) return `${label}, ${fmt(first)}`;
  const range = Math.max(...values) - Math.min(...values);
  const flat = range === 0 || Math.abs(last - first) < range * 0.01;
  const direction = flat ? "flat at" : last > first ? "rising from" : "falling from";
  const span = flat ? fmt(last) : `${fmt(first)} to ${fmt(last)}`;
  return `${label}, ${direction} ${span} over ${values.length} points`;
}
