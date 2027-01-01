/**
 * Where each reference (`ChartReference`) sits on its axis, and how the table
 * lists it.
 *
 * Pure: the model reads the footnotes for the table, the renderer the places
 * for the plot, and both read the same references, so the two cannot list
 * different ones.
 */
import { formatIndex, formatValue } from "./format.js";
import { toNumber } from "./series.js";
import { toTime } from "./time.js";
import type {
  ChartDatum,
  ChartIndexFormat,
  ChartIndexType,
  ChartReference,
  ChartReferenceValue,
  ChartValueFormat,
} from "./types.js";

/** A reference placed on its axis, in the axis' own units. */
export type PlacedReference =
  | { key: string; label: string; axis: "value" | "index"; kind: "line"; at: number }
  | { key: string; label: string; axis: "value" | "index"; kind: "band"; from: number; to: number };

/** One line under the table: what a reference marks, and where. */
export interface ChartFootnote {
  key: string;
  /** The reference's label, as the row's header ("Target"). */
  header: string;
  /** Where it sits, written as the axis writes it ("150", "80–120", "Mar"). */
  text: string;
}

export function isBand(
  reference: ChartReference,
): reference is Extract<ChartReference, { from: unknown }> {
  return "from" in reference;
}

/**
 * Each reference's place on its axis: a value as itself; an index value as a
 * category's position, a date's time or a number. A reference the axis has no
 * place for (a category no row holds, text on the value axis) is left off the
 * plot; the table still lists it.
 */
export function placeReferences(
  references: readonly ChartReference[] | undefined,
  data: readonly ChartDatum[],
  index: string,
  type: ChartIndexType,
): PlacedReference[] {
  if (!references?.length) return [];
  const place = (value: ChartReferenceValue, axis: "value" | "index") =>
    axis === "value" ? onValueAxis(value) : onIndexAxis(value, data, index, type);
  const placed: PlacedReference[] = [];
  references.forEach((reference, i) => {
    const axis = reference.axis ?? "value";
    const base = { key: `${i}`, label: reference.label, axis };
    if (isBand(reference)) {
      const a = place(reference.from, axis);
      const b = place(reference.to, axis);
      if (a === null || b === null) return;
      placed.push({ ...base, kind: "band", from: Math.min(a, b), to: Math.max(a, b) });
    } else {
      const at = place(reference.value, axis);
      if (at !== null) placed.push({ ...base, kind: "line", at });
    }
  });
  return placed;
}

/** The values the value axis has to reach so every value-axis reference is on it. */
export function referenceValues(placed: readonly PlacedReference[]): number[] {
  return placed
    .filter((r) => r.axis === "value")
    .flatMap((r) => (r.kind === "line" ? [r.at] : [r.from, r.to]));
}

/** The table's footnotes: one per reference, in the order given. */
export function referenceFootnotes(
  references: readonly ChartReference[] | undefined,
  options: {
    type: ChartIndexType;
    valueFormat?: ChartValueFormat;
    indexFormat?: ChartIndexFormat;
    locale?: string;
  },
): ChartFootnote[] {
  if (!references?.length) return [];
  const write = (value: ChartReferenceValue, axis: "value" | "index") =>
    axis === "value"
      ? formatValue(toNumber(value), options.valueFormat, options.locale)
      : formatIndex(
          asIndexValue(value, options.type),
          options.type,
          options.indexFormat,
          options.locale,
        );
  return references.map((reference, i) => {
    const axis = reference.axis ?? "value";
    return {
      key: `${i}`,
      header: reference.label,
      text: isBand(reference)
        ? `${write(reference.from, axis)}–${write(reference.to, axis)}`
        : write(reference.value, axis),
    };
  });
}

function onValueAxis(value: ChartReferenceValue): number | null {
  return value instanceof Date ? null : toNumber(value);
}

function onIndexAxis(
  value: ChartReferenceValue,
  data: readonly ChartDatum[],
  index: string,
  type: ChartIndexType,
): number | null {
  if (type === "category") {
    const position = data.findIndex((row) => String(row[index]) === String(value));
    return position < 0 ? null : position;
  }
  if (type === "date") return toTime(value);
  return toNumber(value);
}

/**
 * A reference's index value as the rows hold it: a date index's values are
 * `Date`s. A day alone (`"2026-03-10"`) is that day's local midnight, as
 * `toTime` reads it. Text that is no date stays as it is.
 */
function asIndexValue(value: ChartReferenceValue, type: ChartIndexType): unknown {
  if (type !== "date" || value instanceof Date) return value;
  const time = toTime(value);
  return time === null ? value : new Date(time);
}
