import { CHART_HEIGHT } from "@ui-organized/charts-core";

/**
 * Defaults every chart component declares.
 *
 * Vue casts an absent boolean prop to `false`, not `undefined`: declared
 * without a default, `tooltip`, `grid` and `captionVisible` would switch the
 * hover readout, the gridlines and the caption off whenever they were left
 * out. An explicit `undefined` default stops the cast and leaves the decision
 * to charts-core, which treats an absent option as "on".
 */
export const FRAME_DEFAULTS = {
  description: undefined,
  captionVisible: true,
  legend: "auto",
  view: undefined,
  defaultView: "chart",
  tableToggle: true,
  exportable: false,
  keyboard: true,
  loading: false,
  tooltip: undefined,
  height: CHART_HEIGHT,
} as const;

export const XY_DEFAULTS = {
  ...FRAME_DEFAULTS,
  hiddenSeries: undefined,
  defaultHiddenSeries: () => [],
  grid: undefined,
} as const;

/** Brush and zoom: off, and with no range bound (null is a range, "every row"). */
export const ZOOM_DEFAULTS = {
  zoom: false,
  zoomRange: undefined,
  defaultZoomRange: null,
  zoomResetLabel: undefined,
} as const;
