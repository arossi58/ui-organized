/**
 * The hover readout: the crosshair's list on a line or area, a bar's or a
 * slice's single value.
 *
 * Built as DOM because Unovis' tooltip and crosshair templates take an
 * element, not framework markup, and every adapter then gets the same readout
 * without rendering anything itself.
 *
 * Every label is set as `textContent`, never as HTML. Series and category
 * names come from data, CSV headers and API responses; building this with
 * `innerHTML` would make a series called `<img onerror=…>` a script.
 *
 * Values lead and names follow: the reader already knows the series and is
 * looking for the number, so the value is the strong element. Rows are keyed
 * as the legend keys them, a short line for lines, a square for bars and a dot
 * for points, mirroring the marks.
 */
import type { ChartLegendShape } from "./types.js";

export interface ReadoutRow {
  label: string;
  value: string;
  colorVar: string;
  shape: ChartLegendShape;
}

export function readoutElement(
  doc: Document,
  title: string | null,
  rows: readonly ReadoutRow[],
): HTMLElement {
  const root = doc.createElement("div");
  root.className = "chart-readout";
  if (title) {
    const heading = doc.createElement("div");
    heading.className = "chart-readout__title";
    heading.textContent = title;
    root.appendChild(heading);
  }
  const list = doc.createElement("ul");
  list.className = "chart-readout__rows";
  for (const row of rows) {
    const item = doc.createElement("li");
    item.className = "chart-readout__row";
    const key = doc.createElement("span");
    key.className = `chart-readout__key chart-readout__key--${row.shape}`;
    key.style.setProperty("--chart-key-color", row.colorVar);
    const value = doc.createElement("span");
    value.className = "chart-readout__value";
    value.textContent = row.value;
    const label = doc.createElement("span");
    label.className = "chart-readout__label";
    label.textContent = row.label;
    item.append(key, value, label);
    list.appendChild(item);
  }
  root.appendChild(list);
  return root;
}

/**
 * A readout as one line, for the live region: what a step from the keyboard
 * says. The same title and rows the readout shows, so the two never disagree.
 */
export function readoutText(title: string | null, rows: readonly ReadoutRow[]): string {
  const values = rows.map((row) => `${row.label}: ${row.value}`).join(", ");
  return title ? `${title}. ${values}` : values;
}
