/**
 * The chart components to build in Figma, and the stories each variant is
 * drawn from. A component's `props` are its Figma variant properties, named
 * after the code prop where one prop makes the difference; `stories` maps a
 * story's name to that variant's values. extract.mjs adds `textSize` to every
 * component's props and draws each story at sm, md and lg, so every chart is a
 * set, even one drawn from a single story.
 *
 * `description` is the story's one-sentence docs intro, which is also the
 * docs page's lede; `slug` is the docs page, `https://uiorganized.com/docs/<slug>`.
 */
export const COMPONENTS = [
  {
    name: "ScatterChart",
    title: "Components/Charts/Scatter Chart",
    slug: "scatter-chart",
    description: "How two measures relate, a point for each row.",
    props: ["variant"],
    stories: {
      Default: { variant: "points" },
      Bubble: { variant: "bubble" },
      Hexbin: { variant: "hexbin" },
    },
  },
  {
    name: "DotChart",
    title: "Components/Charts/Dot Chart",
    slug: "dot-chart",
    description: "Values compared across categories, a dot for each.",
    props: ["variant"],
    stories: {
      Default: { variant: "dot" },
      Lollipop: { variant: "lollipop" },
      Dumbbell: { variant: "dumbbell" },
    },
  },
  {
    name: "ComposedChart",
    title: "Components/Charts/Composed Chart",
    slug: "composed-chart",
    description: "Bars, lines and areas over one index, with a second axis for other units.",
    props: ["secondaryAxis"],
    stories: { Default: { secondaryAxis: "true" }, "One axis": { secondaryAxis: "false" } },
  },
  {
    name: "WaterfallChart",
    title: "Components/Charts/Waterfall Chart",
    slug: "waterfall-chart",
    description: "How a starting value becomes a final one, one change at a time.",
    props: ["orientation"],
    stories: { Default: { orientation: "vertical" }, Horizontal: { orientation: "horizontal" } },
  },
  {
    name: "FunnelChart",
    title: "Components/Charts/Funnel Chart",
    slug: "funnel-chart",
    description: "How many reach each stage of a process, and the share that moves on.",
    props: ["orientation"],
    stories: { Default: { orientation: "horizontal" }, Vertical: { orientation: "vertical" } },
  },
  {
    name: "CandlestickChart",
    title: "Components/Charts/Candlestick Chart",
    slug: "candlestick-chart",
    description: "How a price moved in each period: where it opened, closed, and ranged between.",
    stories: { Default: {} },
  },
  {
    name: "HistogramChart",
    title: "Components/Charts/Histogram Chart",
    slug: "histogram-chart",
    description: "How one measure's values are spread, as bins, a curve or a climb to 100%.",
    props: ["variant"],
    stories: {
      Histogram: { variant: "histogram" },
      Density: { variant: "density" },
      ECDF: { variant: "ecdf" },
    },
  },
  {
    name: "DistributionChart",
    title: "Components/Charts/Distribution Chart",
    slug: "distribution-chart",
    description: "How one measure's values spread within each group.",
    props: ["variant"],
    stories: {
      "Box plot": { variant: "box" },
      Violin: { variant: "violin" },
      Ridgeline: { variant: "ridgeline" },
      Beeswarm: { variant: "beeswarm" },
    },
  },
  {
    name: "HeatmapChart",
    title: "Components/Charts/Heatmap Chart",
    slug: "heatmap-chart",
    description: "A value for each pair of two categories, as a grid of shaded cells.",
    props: ["colorScale"],
    stories: { Default: { colorScale: "sequential" }, Diverging: { colorScale: "diverging" } },
  },
  {
    name: "WaffleChart",
    title: "Components/Charts/Waffle Chart",
    slug: "waffle-chart",
    description: "Parts of one whole as a grid of 100 squares, each a hundredth of it.",
    props: ["total"],
    stories: { Default: { total: "false" }, "Share Of Total": { total: "true" } },
  },
  {
    name: "GanttChart",
    title: "Components/Charts/Gantt Chart",
    slug: "gantt-chart",
    description: "Tasks as bars across time, each from when it starts to when it ends.",
    props: ["group"],
    stories: { Default: { group: "false" }, Grouped: { group: "true" } },
  },
  {
    name: "GaugeChart",
    title: "Components/Charts/Gauge Chart",
    slug: "gauge-chart",
    description: "A value against its maximum, as a ring filling its track.",
    props: ["shape"],
    stories: { Gauge: { shape: "arc" }, Ring: { shape: "ring" } },
  },
  {
    name: "RadarChart",
    title: "Components/Charts/Radar Chart",
    slug: "radar-chart",
    description: "Several series scored on the same measures, each a polygon over shared spokes.",
    stories: { Radar: {} },
  },
  {
    name: "RadialChart",
    title: "Components/Charts/Radial Chart",
    slug: "radial-chart",
    description: "Values round a clock face, a spoke per row, clockwise from the top.",
    props: ["variant"],
    stories: { Radial: { variant: "bar" }, Lines: { variant: "line" } },
  },
  {
    name: "SankeyChart",
    title: "Components/Charts/Sankey Chart",
    slug: "sankey-chart",
    description: "How much flows from each thing to the next.",
    stories: { Sankey: {} },
  },
  {
    name: "TreemapChart",
    title: "Components/Charts/Treemap Chart",
    slug: "treemap-chart",
    description: "Parts of a whole, and the parts of those, as tiles sized by value.",
    props: ["nested"],
    stories: { Treemap: { nested: "false" }, Nested: { nested: "true" } },
  },
  {
    name: "SunburstChart",
    title: "Components/Charts/Sunburst Chart",
    slug: "sunburst-chart",
    description: "Parts of a whole, and the parts of those, as rings of arcs sized by value.",
    stories: { Sunburst: {} },
  },
  {
    name: "MarimekkoChart",
    title: "Components/Charts/Marimekko Chart",
    slug: "marimekko-chart",
    description: "Shares of a whole two ways at once, as columns whose widths vary.",
    stories: { Marimekko: {} },
  },
  {
    name: "TreeChart",
    title: "Components/Charts/Tree Chart",
    slug: "tree-chart",
    description: "How things nest: each node joined to the one it belongs to.",
    props: ["orientation"],
    stories: { Tree: { orientation: "horizontal" }, "Org Chart": { orientation: "vertical" } },
  },
  {
    name: "NetworkChart",
    title: "Components/Charts/Network Chart",
    slug: "network-chart",
    description: "Who or what links to whom, coloured by group.",
    stories: { Network: {} },
  },
  {
    name: "MapChart",
    title: "Components/Charts/Map Chart",
    slug: "map-chart",
    description: "Values across places, as filled areas, bubbles, routes or arrows on a map.",
    props: ["variant", "projection"],
    stories: {
      Choropleth: { variant: "choropleth", projection: "equalEarth" },
      "Bubble Map": { variant: "bubble", projection: "equalEarth" },
      "Route Map": { variant: "routes", projection: "equalEarth" },
      "Vector Field": { variant: "vectors", projection: "equalEarth" },
      Globe: { variant: "choropleth", projection: "globe" },
    },
  },
];
