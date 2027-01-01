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
  ChartDistributionVariant,
  ChartDonutAngle,
  ChartDonutShape,
  ChartDotVariant,
  ChartGaugeShape,
  ChartWaterfallKind,
  ChartCandlestickKind,
  ChartFrameKind,
  ChartTextSize,
  ChartPalette,
  ChartHistogramBins,
  ChartHistogramVariant,
  ChartScatterVariant,
  ChartIndexFormat,
  ChartIndexType,
  ChartIndexValue,
  ChartKind,
  ChartLegendShape,
  ChartMapProjection,
  ChartMapVariant,
  ChartOrientation,
  ChartRadialVariant,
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
  ChartZoomRange,
  SparklineColor,
} from "./types.js";

export {
  BRAND_SLOTS,
  CHART_SLOTS,
  DONUT_SLOTS,
  OTHER_LABEL,
  chartColorVar,
  donutCategories,
  paletteSlots,
  resolveSeries,
  toggleHidden,
  toNumber,
  visibleSeries,
  type DonutCategory,
  type ResolvedSeries,
} from "./series.js";
export {
  axisValueFormatter,
  CHART_LOCALE,
  chartLocale,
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
export {
  scaleColorVar,
  scaleDomain,
  scaleLegend,
  scaleStep,
  type ChartScaleKind,
  type ChartScaleLegend,
} from "./scales.js";
export { describeTrend } from "./a11y.js";
export { readoutElement, readoutText, type ReadoutRow } from "./readout.js";
export { CHART_HEIGHT, CHART_MARKS, SPARKLINE_HEIGHT } from "./marks.js";
export { prefersReducedMotion } from "./motion.js";
export {
  CHART_CLASS,
  CHART_TEXT,
  chartKeyboardHint,
  chartKeyClass,
  focusChartSurface,
  chartRootClass,
  chartScaleClass,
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
export {
  ZOOM_STRIP_HEIGHT,
  zoomEnabled,
  type ChartZoomHost,
  type ChartZoomLoader,
  type ChartZoomModule,
  type ChartZoomSpec,
} from "./zoom/spec.js";
export { donutRenderer } from "./renderers/donut.js";
export { dotRenderer, type DotChartSpec } from "./renderers/dot.js";
export { sparklineRenderer } from "./renderers/sparkline.js";
export { radarRenderer, type RadarChartSpec } from "./renderers/radar.js";
export { radialRenderer, type RadialChartSpec } from "./renderers/radial.js";
export { gaugeRenderer, type GaugeChartSpec } from "./renderers/gauge.js";
export { mapRenderer, type MapChartSpec } from "./renderers/map.js";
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
export { candlestickRenderer, type CandlestickChartSpec } from "./renderers/candlestick.js";
export { distributionRenderer, type DistributionChartSpec } from "./renderers/distribution.js";
export { type DistributionLabels } from "./tables/distribution.js";
export { histogramRenderer, type HistogramChartSpec } from "./renderers/histogram.js";
export { sankeyRenderer, type SankeyChartSpec } from "./renderers/sankey.js";
export { treeRenderer, type TreeChartSpec } from "./renderers/tree.js";
export type { TreeOrientation } from "./custom/tree.js";
export { networkRenderer, type NetworkChartSpec } from "./renderers/network.js";
export { ganttRenderer, type GanttChartSpec, type GanttDateFormat } from "./renderers/gantt.js";
export { heatmapRenderer, type HeatmapChartSpec } from "./renderers/heatmap.js";
export { waffleRenderer, type WaffleChartSpec } from "./renderers/waffle.js";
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
export { candlestickChartModel, type CandlestickChartInput } from "./models/candlestick.js";
export { distributionChartModel, type DistributionChartInput } from "./models/distribution.js";
export { mapChartModel, type MapChartInput } from "./models/map.js";
export { radarChartModel, type RadarChartInput } from "./models/radar.js";
export { radialChartModel, type RadialChartInput } from "./models/radial.js";
export { gaugeChartModel, type GaugeChartInput } from "./models/gauge.js";
export { histogramChartModel, type HistogramChartInput } from "./models/histogram.js";
export { sankeyChartModel, type SankeyChartInput } from "./models/sankey.js";
export { treeChartModel, type TreeChartInput } from "./models/tree.js";
export { networkChartModel, type NetworkChartInput } from "./models/network.js";
export { ganttChartModel, type GanttChartInput } from "./models/gantt.js";
export { heatmapChartModel, type HeatmapChartInput } from "./models/heatmap.js";
export { waffleChartModel, type WaffleChartInput } from "./models/waffle.js";
export { treemapChartModel, type TreemapChartInput } from "./models/treemap.js";
export { sunburstChartModel, type SunburstChartInput } from "./models/sunburst.js";
export { marimekkoChartModel, type MarimekkoChartInput } from "./models/marimekko.js";
export { sparklineModel, type SparklineInput, type SparklineModel } from "./models/sparkline.js";
export { serializeChartSvg, type SerializeChartSvgOptions } from "./interaction/export.js";
export {
  chartFileName,
  chartToPng,
  chartToSvg,
  downloadChart,
  type ChartFileFormat,
  type ChartToPngOptions,
} from "./interaction/download.js";
export {
  HIERARCHY_PARENT,
  hierarchyOf,
  type ChartHierarchy,
  type HierarchyFields,
  type HierarchyNode,
  type HierarchyProblem,
} from "./hierarchy.js";
