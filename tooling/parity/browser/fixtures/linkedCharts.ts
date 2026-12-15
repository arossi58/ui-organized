/**
 * Two charts with linked cursors (`syncId`): revenue and costs by month as
 * lines, and revenue as bars from February. Stepping the lines to February
 * marks the bars' first group, matched by value, not by position.
 */
import { MONTHS, SERIES } from "../../src/fixtures/chartFixture.js";

export const LINKED_ID = "parity-linked";
export const LINKED_LINE = {
  label: "Revenue and costs",
  data: MONTHS,
  index: "month",
  series: SERIES.slice(0, 2),
  locale: "en-US",
  syncId: LINKED_ID,
};
export const LINKED_BARS = {
  label: "Revenue from February",
  data: MONTHS.slice(1),
  index: "month",
  series: SERIES.slice(0, 1),
  locale: "en-US",
  syncId: LINKED_ID,
};
