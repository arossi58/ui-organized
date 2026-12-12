// The stylesheet, in cascade order. esbuild strips these imports from the JS
// bundle and concatenates them into `dist/index.css`, which is what makes
// `@ui-organized/charts-core/styles` a single import, as in table-core.
import "./styles/chart.css";
import "./styles/legend.css";
import "./styles/table.css";
import "./styles/readout.css";
import "./styles/sparkline.css";
import "./styles/vis.css";
import "./styles/custom.css";

export type {
  ChartAreaLayout,
  ChartBarLayout,
  ChartColor,
  ChartCurve,
  ChartDatum,
  ChartDonutAngle,
  ChartDonutShape,
  ChartDotVariant,
  ChartWaterfallKind,
  ChartFrameKind,
  ChartIndexFormat,
  ChartIndexType,
  ChartKind,
  ChartLegendShape,
  ChartOrientation,
  ChartReference,
  ChartReferenceBand,
  ChartReferenceLine,
  ChartReferenceValue,
  ChartSeries,
  ChartSeriesBand,
  ChartSparklineVariant,
  ChartTopology,
  ChartValueFormat,
  ChartView,
  SparklineColor,
} from "./types.js";

export {
  CHART_SLOTS,
  DONUT_SLOTS,
  OTHER_LABEL,
  chartColorVar,
  donutCategories,
  resolveSeries,
  toggleHidden,
  toNumber,
  visibleSeries,
  type DonutCategory,
  type ResolvedSeries,
} from "./series.js";
export {
  axisValueFormatter,
  formatIndex,
  formatValue,
  inferIndexType,
  maxAbsValue,
  niceValueDomain,
} from "./format.js";
export { chartTable, donutTable, type ChartTableModel, type ChartTableOptions } from "./table.js";
export {
  placeReferences,
  referenceFootnotes,
  type ChartFootnote,
  type PlacedReference,
} from "./references.js";
export { legendItems, showLegend, type ChartLegendItem } from "./legend.js";
export { describeTrend } from "./a11y.js";
export { readoutElement, readoutText, type ReadoutRow } from "./readout.js";
export { CHART_HEIGHT, CHART_MARKS, SPARKLINE_HEIGHT } from "./marks.js";
export { prefersReducedMotion } from "./motion.js";
export {
  CHART_CLASS,
  CHART_TEXT,
  chartKeyClass,
  chartRootClass,
  type ChartFrameView,
} from "./frame.js";
export {
  mountChart,
  type ChartSpec,
  type DonutChartSpec,
  type MountedChart,
  type SparklineSpec,
  type XYChartSpec,
} from "./mount.js";
export { type ChartInstance, type ChartInteraction, type ChartRenderer } from "./renderer.js";
export { donutRenderer } from "./renderers/donut.js";
export { dotRenderer, type DotChartSpec } from "./renderers/dot.js";
export { sparklineRenderer } from "./renderers/sparkline.js";
export { radarRenderer, type RadarChartSpec } from "./renderers/radar.js";
export { mapRenderer, type MapChartSpec } from "./renderers/map.js";
export type { GeoProjectionName as ChartMapProjection } from "./custom/geo.js";
export {
  composedRenderer,
  type ChartComposedMark,
  type ChartComposedSeries,
  type ComposedChartSpec,
} from "./renderers/composed.js";
export { scatterRenderer, type ScatterChartSpec } from "./renderers/scatter.js";
export { xyRenderer } from "./renderers/xy.js";
export { waterfallRenderer, type WaterfallChartSpec } from "./renderers/waterfall.js";
export { funnelRenderer, type FunnelChartSpec } from "./renderers/funnel.js";
export { treemapRenderer, type TreemapChartSpec } from "./renderers/treemap.js";
export { sunburstRenderer, type SunburstChartSpec } from "./renderers/sunburst.js";
export { marimekkoRenderer, type MarimekkoChartSpec } from "./renderers/marimekko.js";
export { type ChartModel, type ChartModelBuilder } from "./models/model.js";
export { xyChartModel, type XYChartInput } from "./models/xy.js";
export { donutChartModel, type DonutChartInput } from "./models/donut.js";
export { dotChartModel, type DotChartInput } from "./models/dot.js";
export { composedChartModel, type ComposedChartInput } from "./models/composed.js";
export { scatterChartModel, type ScatterChartInput } from "./models/scatter.js";
export { waterfallChartModel, type WaterfallChartInput } from "./models/waterfall.js";
export { funnelChartModel, type FunnelChartInput } from "./models/funnel.js";
export { treemapChartModel, type TreemapChartInput } from "./models/treemap.js";
export { sunburstChartModel, type SunburstChartInput } from "./models/sunburst.js";
export { marimekkoChartModel, type MarimekkoChartInput } from "./models/marimekko.js";
export { sparklineModel, type SparklineInput, type SparklineModel } from "./models/sparkline.js";
export { serializeChartSvg, type SerializeChartSvgOptions } from "./interaction/export.js";
export {
  HIERARCHY_PARENT,
  hierarchyOf,
  type ChartHierarchy,
  type HierarchyFields,
  type HierarchyNode,
  type HierarchyProblem,
} from "./hierarchy.js";
