import * as React from "react";
import { useLocale } from "@ui-organized/react";
import {
  chartKeyboardHint,
  zoomEnabled,
  type ChartFrameKind,
  type ChartModelBuilder,
  type ChartRenderer,
  type ChartView,
  type ChartZoomLoader,
  type ChartZoomRange,
} from "@ui-organized/charts-core";
import type { ChartFrameProps, ChartZoomProps } from "../types.js";
import { ChartFrame } from "./ChartFrame.js";
import { useControlled } from "./useControlled.js";
import { usePlot } from "./usePlot.js";
import { useStable } from "./useStable.js";

const NO_KEYS: readonly string[] = [];

/**
 * Brush and zoom live in a chunk of their own, fetched the first time a chart
 * turns `zoom` on; a page whose charts never zoom never loads it.
 */
const LOAD_ZOOM: ChartZoomLoader = () => import("@ui-organized/charts-core/zoom");

/** What the frame takes as it is; the rest of a chart's props feed its model. */
type FramePassThrough = Omit<
  ChartFrameProps,
  | "height"
  | "legend"
  | "valueFormat"
  | "locale"
  | "tooltip"
  | "view"
  | "defaultView"
  | "onViewChange"
>;

export interface ChartProps<I, S> extends FramePassThrough, ChartZoomProps {
  kind: ChartFrameKind;
  /** charts-core's model for this kind. */
  build: ChartModelBuilder<I, S>;
  /** charts-core's renderer for this kind, which draws the model's spec. */
  renderer: ChartRenderer<S>;
  /** The props the model reads, named as the component names them. */
  input: I;
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  view?: ChartView;
  defaultView?: ChartView;
  onViewChange?: (view: ChartView) => void;
}

/**
 * Every framed chart: the state it holds (hidden series, chart or table view),
 * its model, its plot and its frame. A component names its kind, model and
 * renderer and passes its props; charts-core works out what to show and draws it.
 */
export function Chart<I extends object, S>({
  kind,
  build,
  renderer,
  input,
  hiddenSeries,
  defaultHiddenSeries = NO_KEYS,
  onHiddenSeriesChange,
  view: viewProp,
  defaultView = "chart",
  onViewChange,
  zoom = false,
  zoomRange,
  defaultZoomRange = null,
  onZoomRangeChange,
  zoomResetLabel,
  ...frame
}: ChartProps<I, S>) {
  const [hidden, setHidden] = useControlled<readonly string[]>(
    hiddenSeries,
    defaultHiddenSeries,
    onHiddenSeriesChange as ((value: readonly string[]) => void) | undefined,
  );
  const [view, setView] = useControlled<ChartView>(viewProp, defaultView, onViewChange);
  const [range, setRange] = useControlled<ChartZoomRange | null>(
    zoomRange,
    defaultZoomRange,
    onZoomRangeChange,
  );
  // One function for the chart's life: the spec holds it, and a new one would
  // redraw the plot on every render.
  const setRangeRef = React.useRef(setRange);
  setRangeRef.current = setRange;
  const askRange = React.useCallback(
    (next: ChartZoomRange | null) => setRangeRef.current(next),
    [],
  );
  const stableInput = useStable(input);
  // The chart's own `locale`, else the nearest LocaleProvider's (en-US with
  // none), so a server and its readers write the same text.
  const providerLocale = useLocale();
  const locale = (input as { locale?: string }).locale || providerLocale;
  // The palette is a frame prop, but a chart that folds its categories to the
  // palette's size (a donut, a waffle) reads it in its model too.
  const { palette } = frame;
  const model = React.useMemo(() => {
    let next: I = { ...stableInput, locale };
    if (palette) next = { ...next, palette };
    if (zoom) {
      next = { ...next, zoom, zoomRange: range, onZoomRangeChange: askRange, loadZoom: LOAD_ZOOM };
    }
    return build(next, hidden);
  }, [build, stableInput, locale, hidden, palette, zoom, range, askRange]);
  const zoomable = zoomEnabled({
    zoom,
    orientation: (input as { orientation?: unknown }).orientation,
  });
  const plotRef = usePlot(model.spec, renderer);

  return (
    <ChartFrame
      {...frame}
      kind={kind}
      height={model.height}
      view={view}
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
      plotRef={plotRef}
      keyboardHint={chartKeyboardHint(frame.keyboardHint, zoomable)}
      zoomed={zoomable && range !== null}
      onZoomReset={() => setRange(null)}
      zoomResetLabel={zoomResetLabel}
    />
  );
}
