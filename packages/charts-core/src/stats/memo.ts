/**
 * One result per data object. A model runs again on every prop change, but a
 * chart's data rarely changes with its label or its colours, so the binning,
 * the density and the stacking are kept against the data array they came
 * from and dropped with it.
 *
 * The data is treated as immutable, as React and the other three treat props:
 * a row changed in place is not seen. The key must name everything `compute`
 * reads besides `owner` (the field, the options), and a cached result is
 * shared, so it is never mutated.
 */
import { toNumber } from "../series.js";
import type { ChartDatum } from "../types.js";

const results = new WeakMap<object, Map<string, unknown>>();

export function cached<R>(owner: object, key: string, compute: () => R): R {
  let entries = results.get(owner);
  if (!entries) results.set(owner, (entries = new Map()));
  if (entries.has(key)) return entries.get(key) as R;
  const value = compute();
  entries.set(key, value);
  return value;
}

/** A field's finite values, in row order; rows without a number are left out. */
export function column(data: readonly ChartDatum[], field: string): readonly number[] {
  return cached(data, `column:${field}`, () => {
    const values: number[] = [];
    for (const row of data) {
      const n = toNumber(row[field]);
      if (n !== null) values.push(n);
    }
    return Object.freeze(values);
  });
}

/** The same values, ascending. */
export function sortedColumn(data: readonly ChartDatum[], field: string): readonly number[] {
  return cached(data, `sorted:${field}`, () =>
    Object.freeze([...column(data, field)].sort((a, b) => a - b)),
  );
}
