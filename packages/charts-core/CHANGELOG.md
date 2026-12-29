# @ui-organized/charts-core

## 6.5.0

### Minor Changes

- eca40e7: Every stylesheet the library ships now sits in one cascade layer, `ui-organized`, so your own CSS always beats it (#225). That covers the components, the table, charts and blocks, and `@ui-organized/tokens/variables.css`. CSS outside any layer outranks every layer, so your theme and your own rules win over the library's whatever their specificity and wherever they load. This includes a component stylesheet that Vue or Svelte loads later in a lazy route's CSS chunk, which used to override your styles. A theme now also beats `variables.css` if it's imported before it. Inside the layer the library's own rules cascade as before, so nothing renders differently.

  **Check your page-wide resets.** A reset outside any layer now beats the components' own styles too: `a { color: inherit }` would take the colour off every link-styled component, and Tailwind 3's preflight would take off their borders and button styles. Put the reset in a layer ordered before the library's, and declare that order before any stylesheet loads:

  ```css
  @layer reset, ui-organized;

  @layer reset {
    *,
    *::before,
    *::after {
      box-sizing: border-box;
    }
  }
  ```

  With Tailwind 4, declare `@layer theme, base, ui-organized, components, utilities;` first, so its preflight sits below the library and its utilities above it.

  Two internal `box-sizing: content-box` rules are now `!important`, because a layered `!important` still outranks an unlayered rule. The first is blocks' Container, whose column keeps its gutter outside its width. The second is Switch's track in forced-colors mode. A bare `* { box-sizing: border-box }` therefore changes nothing even outside a layer. Three chart rules are `!important` for the same reason, because Unovis injects its own CSS outside any layer: the Sankey's stepped-back and picked-out flows, and the outline of a series set back from its legend. Angular's `overlay.css` stays outside the layer, because its rule has to beat the CDK's own; keep it after `overlay-prebuilt.css`.

- 85b7d59: Every package that renders against a token contract now ships it, as `@ui-organized/react` already did: `@ui-organized/<library>/token-contract.json` for the components, and `@ui-organized/<library>-charts`, `-blocks` and `-table` for the charts, blocks and data table. Each is the list of CSS custom properties a theme must define, generated from the stylesheets, so an app's own theme audit can check against the version it installed.

  The charts' contract also lists, under `optional`, the 16 scale steps a theme may define (`--color-chart-seq-1…7`, `--color-chart-div-1…9`), each with the chart colour a chart mixes in its place.

  A chart that mounts under a theme with no chart colours, such as one exported before the charts existed, now warns once: without `--color-chart-*` every series draws black, or not at all.

  `@ui-organized/core/contract` exports `LIBRARIES` and `mirrorPaths`, which its generators use to write each copy.

### Patch Changes

- 85b7d59: Charts with thousands of categories draw in a fraction of the time. Every category was handed to Unovis as an axis tick, and its search for the labels that fit grows with the square of the tick count: a line chart of 5,000 text categories spent over a second fitting its labels, in all four libraries. A category axis is now given at most 200 ticks, an even set from the first, which Unovis thins further to the labels that fit. This applies to line, bar, area, composed, waterfall, funnel, dot, heatmap, Gantt and distribution charts. Charts with 200 categories or fewer are unchanged, as are stacked row names that all have room. Past 200 categories, a dot plot's row guides follow the thinned ticks.
- 85b7d59: Charts keep their labels inside the plot on a right-to-left page. The plot inherited the page's direction, which swaps the sides an SVG label anchors to, so a reference line's label ran some 55px off the right edge, axis numbers ran into the plot and treemap labels left their tiles, in all four libraries. The plot is now laid out left to right in every direction, as its axes already were; text in a right-to-left script still reads right to left inside its label.
- Updated dependencies [eca40e7]
- Updated dependencies [85b7d59]
  - @ui-organized/tokens@3.8.0

## 6.4.0

### Minor Changes

- 48f2f9b: Bar charts gain two layouts and value labels. Area charts gain three layouts. Both are in React, Svelte, Vue and Angular.
  - **Bar `layout`:** `expanded` stacks each row to 100%, on a percent axis. `diverging` puts the first half of the series below 0 and the rest above. With an odd count, the middle series straddles 0. Diverging bars are coloured from the diverging scale, for answers on a scale.
  - **`valueLabels` on bar charts:** names each bar's value at its end, or each stack's total. Labels that would overlap are left out.
  - **AreaChart `layout`:** the default `overlap` is the light wash under each line, as before. `stacked` and `expanded` draw solid bands with a 2px surface gap between them, keyed with squares in the legend. `stream` stacks the bands around a moving centre line, with no value axis.
  - **Readouts:** an expanded chart's readout gives each value with its share of the row.
  - **Axis precision:** the value axis now writes every tick to the same precision.

  charts-core exports `ChartAreaLayout`, and `ChartBarLayout` gains `"expanded"` and `"diverging"`.

  Also fixed: a stacked bar's hover readout showed "–" and no title.

- 637fda5: Line, area, vertical bar, composed and candlestick charts take a `zoom` prop: a brush strip under the plot, Ctrl or Cmd with the wheel, and `+`, `-` and `0` on the focused plot pick the stretch of the index drawn.
  - The range is `zoomRange` (React `onZoomRangeChange`, Svelte `bind:zoomRange`, Vue `v-model:zoom-range`, Angular `[(zoomRange)]`) or `defaultZoomRange`, both ends included, in index values, or `null` for every row.
  - While zoomed, a Reset zoom button (`zoomResetLabel`) joins the controls. Each new range is announced, and the arrow keys past either end move the range by a row.
  - The axes, readouts and keyboard steps follow the range; the table keeps every row. With `window`, the window is where a zoomable chart starts.
  - Brush and the range code are a separate entry, `@ui-organized/charts-core/zoom`, loaded only when a chart turns `zoom` on, so charts that never zoom do not pay for it.

- 44919a3: `CandlestickChart` is new, in React, Svelte, Vue and Angular (`figure[uioCandlestickChart]`). It shows how a price moved in each period: a share, a currency or a commodity, by day, week or month.
  - **Candles:** each row of `data` is a period, in order, with its `open`, `high`, `low` and `close` (rename the fields with the props of those names). A body runs from the open to the close and a wick from the low to the high. Candles sit evenly in the data's order, so closed days leave no gaps, and a row missing a value has no candle.
  - **Rises and falls:** a candle that closed at or above its open is hollow, in palette slot 1; one that closed below is filled, in slot 2. The legend keys them `Up` and `Down` (`upLabel`, `downLabel`) with an outlined and a filled key, and hides either.
  - **The value axis** starts where the prices do, not at 0, and whole ticks drop a currency's cents. `yDomain` fixes either end, and `references` draws targets and ranges as on the other XY charts.
  - **Readouts:** the pointer reads the candle in its column, with its change and its four prices (`openLabel`, `highLabel`, `lowLabel`, `closeLabel` rename them). A click pins the readout, and the keyboard steps through the candles.
  - **The table** lists every period's four prices.

  charts-core exports `candlestickChartModel`, `candlestickRenderer`, and the `CandlestickChartInput`, `CandlestickChartSpec` and `ChartCandlestickKind` types. Legend and readout keys gain a `hollow` shape.

- 2c6b7af: New `composedRenderer` and `ComposedChartSpec`, for `mountChart(element, spec, composedRenderer)`: bars, lines and areas over one index, each series read against the left value axis or a second one on the right (`axis: "secondary"`), with the second axis' ticks on the first axis' gridlines. `ChartKind` gains `"composed"`. A page that doesn't use it ships none of it. No framework component uses it yet; ComposedChart follows.
- 6c93554: `ComposedChart` is new, in React, Svelte, Vue and Angular (`figure[uioComposedChart]`). It draws bars, lines and areas over one index, for measures read together, such as sessions with the share of them that converted.
  - **`series`:** each series says how it is drawn (`type`: `bar`, `line` or `area`). With `axis: "secondary"` it is read against a second value axis on the right, whose ticks fall on the left axis' gridlines.
  - **Zeros:** an axis with a bar or an area on it starts from zero, and when both axes do, their zeros share a gridline. Bars below zero on the right axis widen the left one below zero so that they still meet.
  - **`secondaryValueFormat`** writes the right axis' labels, and its series in the readout and the table. **`secondaryAxisLabel`** changes how the legend names a series on the right: "Conversion rate (right axis)" by default.
  - **The XY charts' props:** `data`, `index`, `yDomain`, `grid`, `references`, `curve` and the formats work as they do on a bar or line chart. A reference's label sits between the plot and the right axis.
  - **Readouts:** the pointer and the keyboard read every series at an index value, each in its own units. A click pins the readout.
  - **The legend:** a bar's key is a square and a line's or an area's is a line, and their labels share one baseline.

  charts-core exports `composedChartModel` and the `ComposedChartInput` type. `composedRenderer` now draws references and the zero line, and takes `yDomain`.

- 0cea0a1: `DistributionChart` is new, in React, Svelte, Vue and Angular (`figure[uioDistributionChart]`). It shows how the values of one measure spread within each group, such as reply times by day, as box plots, violins, ridgelines or a beeswarm.
  - **Groups:** each row of `data` is one value. `index` names its group and `value` holds the number. Groups come in the order they first appear.
  - **`variant`:**
    - `box` (the default) draws a box from the first quartile to the third, the median across it, whiskers to the furthest value within 1.5 × IQR, and a dot for each value past them.
    - `violin` draws each group's mirrored density, with its quartiles and median inside.
    - `ridgeline` gives each group a row of its own, its ridge rising into the row above, and grows the plot with the groups.
    - `beeswarm` draws a dot per value, moved aside only as far as it must be to clear the others.
  - **One colour:** every group takes palette slot 1, and the legend is left out unless `legend` asks for it.
  - **Readouts:** the pointer reads the group under it, with its count, least value, quartiles, median, most and how many outliers it has. On a beeswarm it reads the dot nearest it. A click pins the readout, and the keyboard steps through the groups.
  - **The table** lists each group's count, min, Q1, median, Q3, max and outliers. `summaryLabels` renames those columns, in the table and the readout.

  charts-core exports `distributionChartModel`, `distributionRenderer`, and the `DistributionChartInput`, `DistributionChartSpec`, `DistributionLabels` and `ChartDistributionVariant` types.

- ec5e7cd: Donut charts can draw a pie or a half donut, and a sparkline can draw columns. All three are in React, Svelte, Vue and Angular.
  - **DonutChart `shape="pie"`:** wedges that meet at the centre. A pie has no hole, so it shows no `centerValue` or `centerLabel`.
  - **DonutChart `angle="half"`:** the top half of the ring, or of the pie, with its flat side on the plot's foot. It takes the plot's whole height as its radius, so it is twice the size of a full ring of the same height. The readout, keyboard and table work as on a full donut.
  - **Sparkline `variant="bar"`:** a column per value, grown from 0, for counts in separate periods such as orders a day.

  charts-core exports `ChartDonutShape` and `ChartDonutAngle`, and `ChartSparklineVariant` gains `"bar"`.

  A chart no longer draws into a plot that has left the document. In React, a page's charts are destroyed only after its DOM is removed, and a draw Unovis had scheduled could land in between, logging `<tspan> attribute dy: Expected length, "NaNem"` errors on navigating away from a page of charts.

- a849d54: `DotChart` is new, in React, Svelte, Vue and Angular (`figure[uioDotChart]`). It compares values across categories with a dot for each, in a row per category.
  - **`variant`:** `dot` (the default) draws the dots alone, and its axis starts where the values do. `lollipop` puts each dot on a stem from 0, with two or more series side by side in a row. `dumbbell` joins each row's dots with a bar from its least value to its most, for a before and after.
  - **`orientation`:** `horizontal` (the default) lists the rows down the plot in the data's order, so long category names read on one line. `vertical` puts them across.
  - **The XY charts' props:** `data`, `index`, `series`, `yDomain`, `grid`, `references` and the formats work as they do on a bar chart. A value outside a fixed `yDomain` is not drawn.
  - **Readouts:** pointing anywhere along a row reads all of its values and sets back the other rows. A click pins the readout, and the keyboard steps through the rows in the table's order.
  - **The legend:** an entry hides its series, and pointing at it sets back the other series' dots and stems.

  charts-core exports `dotRenderer`, `dotChartModel` and the `ChartDotVariant` type.

- dbd5832: Charts can be saved as SVG or PNG. Set `exportable` on any framed chart (every chart but the Sparkline) and its controls end in a Download group, an SVG and a PNG button after the table toggle.
  - The file is the chart as a reader sees it: the label as a title, the legend entries shown (or the scale legend), and the plot, on the chart's surface. Hidden series stay out, and in table view the chart is still what is saved.
  - The file is named after the label (`revenue-by-month.svg`), or `exportFilename`. `exportLabel`, `exportSvgLabel` and `exportPngLabel` translate the group's name and the buttons.
  - A PNG is drawn at the screen's pixel ratio, at least 2x. It can't load webfonts, so its text is in the first installed font of the page's stack.
  - The download code loads on the first click, from the new `@ui-organized/charts-core/download` entry (about 6.5 KB gzip). charts-core also exports `chartToSvg`, `chartToPng`, `downloadChart` and `chartFileName`.

- 17a0713: New types `ChartFrameKind`, the kinds drawn inside a chart frame, and `ChartLegendShape`, which adds a `"point"` key (a dot, in the legend and the hover readout) beside `"line"` and `"rect"`. Every chart in React, Svelte, Vue and Angular now passes its own renderer to `mountChart`; nothing a chart draws or takes changes.
- 240559e: `FunnelChart` is new, in React, Svelte, Vue and Angular (`figure[uioFunnelChart]`). It shows how many reach each stage of a process, such as visits to sign-ups to paid plans, or a hiring pipeline.
  - **Stages:** each row of `data` is a stage, in order, and `value` holds how many reached it. Each stage is a bar centred on one line, so the whole narrows like a funnel, with a band joining it to the next.
  - **Shares:** each stage's conversion is its share of the stage before, written in the band between them (`conversionLabels`, on by default). Its overall share is of the first stage. `conversionLabel` and `overallLabel` rename them.
  - **Value labels** (`valueLabels`, on by default) sit past each bar's end. A label or share that doesn't fit is left out, and the readout and the table still give it.
  - **One colour:** every stage takes palette slot 1, and the legend is left out unless `legend` asks for it.
  - **Orientation:** horizontal by default, with each stage's name on its own row. `orientation="vertical"` runs the stages across.
  - **Readouts:** the pointer reads the stage in its row, anywhere along it, with its value, conversion and overall share. A click pins the readout, and the keyboard steps through the stages.
  - **The table** lists each stage's value, conversion and overall share.

  charts-core exports `funnelChartModel`, `funnelRenderer`, and the `FunnelChartInput` and `FunnelChartSpec` types.

- 83c781f: `GanttChart` is new, in React, Svelte, Vue and Angular (`figure[uioGanttChart]`). It shows tasks as bars across time, a row each, from when each starts to when it ends.
  - **Tasks:** each row of `data` is a task, named by `index`, with `start` and `end` fields holding a `Date`, ms since the epoch, or a date string (a date alone is local midnight). Tasks read down in the data's order. A task that ends as it starts is a milestone, drawn as a square; one missing either end keeps its row with no bar.
  - **Groups:** `group` colours tasks by palette slot, with a legend that hides a group's bars while its rows stay put.
  - **The time axis** is ticked on whole hours, days, Mondays, months or years in the reader's time zone, each tick written to its interval.
  - **References** mark times across the plot: a "Today" line, a code-freeze band.
  - **The plot grows with the tasks:** `height` is the least it takes, and past 32px a task it grows to fit.
  - **Readouts:** the pointer reads the task in its row, with its group, start, end and duration, and the other bars step back. A click pins the readout, and the keyboard steps through the tasks.
  - **The table** lists each task's group, start, end and duration (`indexLabel`, `groupLabel`, `startLabel`, `endLabel`, `durationLabel`); `dateFormat` writes the times.

  charts-core exports `ganttChartModel`, `ganttRenderer`, and the `GanttChartInput`, `GanttChartSpec` and `GanttDateFormat` types. The React, Svelte and Vue packages re-export `GanttDateFormat`.

- 8fbc7f7: `GaugeChart` is new, in React, Svelte, Vue and Angular (`figure[uioGaugeChart]`). It reads a value against its maximum, as a ring filling its track.
  - **`shape`:** `arc` (the default) sweeps three quarters of a turn, open at the foot, for one value on a dial with the value and its name in the middle (`centerValue` and `centerLabel` replace them). `ring` sweeps a whole turn, for up to four concentric rings, each filling toward its own goal.
  - **Rows are rings**, the first outermost: `value` names each ring's value, and `max` its maximum, as a number for every ring or the field holding each ring's own (100 by default). Ring widths follow the plot's size, with round ends.
  - **Readouts:** the pointer reads the ring under it, or its bare track, with its value, maximum and share, and the others step back. A click pins the readout, and the keyboard steps through the rings.
  - **The legend** shows for two rings or more; it hides a ring and, under the pointer, sets back the others.
  - **The table** lists a row per ring, with its value, maximum and share (`valueLabel`, `maxLabel`, `shareLabel`).

  charts-core exports `gaugeChartModel`, `gaugeRenderer`, and the `GaugeChartInput`, `GaugeChartSpec` and `ChartGaugeShape` types. React, Svelte and Vue export `ChartGaugeShape` too.

- 64e514d: `HeatmapChart` is new, in React, Svelte, Vue and Angular (`figure[uioHeatmapChart]`). It shows a value for each pair of two categories as a grid of shaded cells, such as sessions by weekday and hour, or change by region and month.
  - **Cells:** each row of `data` is one cell, naming its column (`x`), its row (`y`) and its `value`. Columns and rows take the order their names first appear in. A missing cell is drawn as an empty outline, never as a low value, and reads "–" in the readout and the table.
  - **Colour:** the sequential scale's 7 steps from the least value to the most. `colorScale="diverging"` takes the diverging scale's 9 steps instead, either side of 0, for signed values.
  - **A scale legend** keys the shades: the value's name, the steps, and the lowest and highest values (and a diverging scale's middle) as text. `legend={false}` leaves it out. Every chart frame can now show one, from a model's new `scale`.
  - **Value labels** (`valueLabels`, off by default) write each value in its cell where it fits, in the inverse text colour on the strongest steps.
  - **Readouts:** the pointer reads the cell under it, with its row, column and value (`valueLabel` names it). A click pins the readout, and the keyboard steps through every cell, row by row.
  - **The table** is the matrix: a row per row and a column per column, its first column headed `yLabel`.

  charts-core exports `heatmapChartModel`, `heatmapRenderer`, the `HeatmapChartInput` and `HeatmapChartSpec` types, and for any chart that colours by value, `scaleLegend`, `scaleDomain`, `scaleStep`, `scaleColorVar`, `chartScaleClass` and the `ChartScaleLegend` and `ChartScaleKind` types. The adapters export `ChartScaleKind` too.

- c74d493: `HistogramChart` is new, in React, Svelte, Vue and Angular (`figure[uioHistogramChart]`). It shows how one measure's values are spread, such as what each order came to.
  - **Values:** each row of `data` is one value, read from its `value` field. An optional `group` field splits them into a few groups, coloured in the order they first appear and named in a legend that hides them.
  - **Three variants:** `variant="histogram"` (the default) counts the values in each bin as touching bars, with groups stacked. `"density"` draws each group's smoothed curve, overlapping, with a light fill under a 2px line. `"ecdf"` draws each group's share at or below each value as steps rising to 100%.
  - **Bins** come from the data by default. `bins` asks for about a number of them, or sets their width with `{ width }`. Every group shares the same bins, and hiding a group moves none of them. `bandwidth` sets the density's smoothing.
  - **Labels:** `valueLabel` names the value axis. `measureLabel` names the other one, which defaults to Count, Density or Share at or below.
  - **Readouts:** the pointer reads the bin under it, or over a curve the nearest bin, marked on each curve. A click pins the readout, and the keyboard steps through the bins.
  - **The table** lists every bin: its span and counts, the density at its middle, or the share at or below its upper edge.

  charts-core exports `histogramChartModel`, `histogramRenderer`, and the `HistogramChartInput`, `HistogramChartSpec`, `ChartHistogramVariant` and `ChartHistogramBins` types.

- a3eb620: Line, area, bar and donut charts can be read from the keyboard, and their readouts can be pinned. The plot is now one tab stop. The arrow keys step through its readouts in table order, and Home and End jump to the ends. Each step is announced in a polite live region. Enter pins the readout shown, and Escape clears it. A click on a mark pins its readout too. A pinned readout stays when the pointer leaves, and its text can be selected.

  The frame gains a `.chart__stage` around the plot. Inside it, next to the plot, sit a focus surface (`.chart__focus`), its hint and a live region (`.chart__live`). New props in all four libraries: `keyboard` (default true) and `keyboardHint`, which translates the hint. A chart with `tooltip` off has no readouts, so it takes no focus. charts-core exports `ChartInteraction`, which a renderer implements to support the keyboard, and `readoutText`.

- 67e45e2: Line charts gain five props, for slope, bump, live and uncertainty charts. All five are in React, Svelte, Vue and Angular.
  - **`points`:** a dot at every value, ringed in the surface colour.
  - **`endLabels`:** names each series, with its last value, beside its line's last point. Labels that would overlap move apart, and the plot makes room for them.
  - **`yReverse`:** runs the value axis downwards, so a rank's first place is at the top.
  - **`window`:** draws only the last `window` rows, so a live chart keeps a fixed span as rows arrive. The table holds the same rows.
  - **`bands`:** a range around a series' line, such as a forecast's interval, read from two fields of each row. Each band is drawn as a tint of its series' colour, and is listed in the readout and as a table column. A row missing a bound has a gap.

  charts-core exports `ChartSeriesBand`, the shape of a band.

- 7b771ef: New `mapRenderer` and `MapChartSpec`, for `mountChart(element, spec, mapRenderer)`: a choropleth over TopoJSON shapes (`topology`), each area filled by its value from the sequential scale, in the `equalEarth`, `mercator`, `albersUsa` or `globe` projection (`ChartMapProjection`), with `center` to turn the map. `ChartTopology` types the shapes it takes, and `ChartKind` gains `"map"`. charts-core now depends on `d3-geo` and `topojson-client`. A page that doesn't use maps ships none of it. No framework component uses it yet; MapChart follows.
- fc00bd9: `MapChart` is new, in React, Svelte, Vue and Angular (`figure[uioMapChart]`). It shows values across places: filled areas, bubbles, routes or arrows on a map.
  - **Shapes:** `topology` takes any TopoJSON and is required. The new `@ui-organized/charts-core/maps` entry has `worldCountries` (world-atlas, Natural Earth) and `usStates` (us-atlas, US Census Bureau), both ISC with public-domain data; a bundle carries only the shapes it imports. `object` picks which of the topology's objects to draw.
  - **Variants:** a `choropleth` (the default) fills each area by its value; its rows name their areas by the shape's `id`, or by a property with `match: "name"`. `variant="bubble"` sizes a circle at each place's `lon` and `lat` by area; `"routes"` draws a great-circle arc between two of `places`, wider for more; `"vectors"` points an arrow at each place along `direction`, longer for more.
  - **Colour:** a choropleth runs on the sequential scale, or on the diverging scale about 0 when its values are both sides of it, and is keyed by a graded scale legend; `legend={false}` hides it. An area with no data stays grey.
  - **Projections:** `equalEarth` (the default), `mercator`, `albersUsa` and `globe`, with `center` to centre on a longitude and latitude and `graticule` to hide the lines of latitude and longitude.
  - **A globe turns:** drag it, press Shift and an arrow key to turn it 15°, or click a spot to face it. Stepping with the arrow keys turns it to face each value, so none is hidden on its far side.
  - **Readouts:** the pointer reads the area under it, or the nearest bubble, arrow or route; a click pins the readout, and the keyboard steps through the rows in the table's order.
  - **The table** lists each area and its value; each place with its longitude, latitude (and direction) and value; or each route's two ends and its value.

  charts-core exports `mapChartModel` and the `MapChartInput` and `ChartMapVariant` types, and `mapRenderer` draws every variant.

- c662214: `MarimekkoChart` is new, in React, Svelte, Vue and Angular (`figure[uioMarimekkoChart]`). It is a 100% stacked bar whose columns vary in width, showing a whole split two ways at once, such as revenue by channel and by product line within each.
  - **A stacked bar chart's props:** each row of `data` is a column, named by `index`, as wide as its share of the whole, and each of `series` is a cell in it, as tall as its share of the column. A missing or negative value counts as 0.
  - **Shares in the readout and the table:** each cell's value, its share of its column and its share of the total (`columnShareLabel`, `totalShareLabel`). The table names its columns with `indexLabel`, `seriesLabel` and `valueLabel`.
  - **Labels** (`labels`, on by default) write each cell's share of its column inside it, only where it fits whole. `grid` draws gridlines across the share axis.
  - **The legend** hides a series, and the columns are laid out again from the rest.

  charts-core exports `marimekkoChartModel`, `marimekkoRenderer`, and the `MarimekkoChartInput` and `MarimekkoChartSpec` types.

- b860855: New chart models: `xyChartModel`, `donutChartModel` and `sparklineModel` turn a chart's props and its hidden series into the spec, the table, the legend entries and the empty state (`ChartModel`). React, Svelte, Vue and Angular now all render their charts from these. Nothing a chart draws or takes changes. `mountChart` also skips an update whose spec holds the same values as the one already drawn, instead of replaying the transition.
- 881c767: `NetworkChart` is new, in React, Svelte, Vue and Angular (`figure[uioNetworkChart]`). It shows who or what is linked to what, such as people by the reviews they share, or products bought together.
  - **Nodes and links:** each row of `data` is a node, named by `index`, with an optional `group`. Each row of `links` joins two nodes by name, `source` to `target`, with an optional `value` for how strong the link is.
  - **Rows left out:** a node with no name or a name already taken, and a link with an end no node has, the same node at both ends, or two nodes already linked, are left out of the plot and the table.
  - **Layout:** d3-force, run to the end at once from a seeded start, so the same rows lay out the same way every time and in every browser. It never animates.
  - **Colour:** nodes take their group's palette slot, and links are thin and grey, a little wider for a bigger `value`.
  - **Names:** the best-linked nodes are named first, beside their dots, and a name with no room is left out. The readout and the table give every name.
  - **Groups are series:** the legend hides a group's nodes and their links, and nothing else moves. `hiddenSeries`, `defaultHiddenSeries` and their change events work as on the other series charts.
  - **Readouts:** a node's readout gives its group (`groupLabel`) and how many links it has (`linksLabel`), and picks out its neighbours. A click pins the readout, and the keyboard steps through the nodes in the table's order.
  - **The table** lists each node with its group, its link count and the nodes it links to (`linkedToLabel`), with each link's value when there is one.

  charts-core exports `networkChartModel`, `networkRenderer`, and the `NetworkChartInput` and `NetworkChartSpec` types. It now depends on `d3-force`.

- fb1391c: Charts take a `palette` prop: `"categorical"` (the default, fourteen slots led by the brand) or `"brand"`, four shades of the theme's brand.
  - With `palette="brand"`, the series are `--color-chart-brand-1` to `--color-chart-brand-4`, a fifth series onwards takes the categorical palette from slot 2 (`--color-chart-2`, `--color-chart-3` and on; slot 1 is the brand), and the sequential scale (heatmaps, maps, hexbins) is `--color-chart-brand-seq-1` to `--color-chart-brand-seq-7`. The diverging scale stays fixed.
  - It works by a class on the chart's root, `chart--palette-brand`, that remaps the slot tokens, so legends, readouts and tables follow with no other change.
  - A donut and a waffle keep three parts and fold the rest into Other, instead of seven.
  - `serializeChartSvg(..., { tokens: true })` names a branded chart's marks by the brand tokens, so a pasted chart binds the brand variables.
  - charts-core's token contract now requires the brand tokens. A theme exported from the Theme Builder before this release has none of them, so a branded chart on it draws in the default brand's shades. Export the theme again to give it its own.

  Use it for one to four series on a branded page. For more series, keep the categorical palette.

- 60f112d: New `radarRenderer` and `RadarChartSpec`, for `mountChart(element, spec, radarRenderer)`: a radar drawn as charts-core's own Unovis component, with hover and keyboard readouts and the legend's isolate. `ChartKind` gains `"radar"`. A page that doesn't use it ships none of it. No framework component uses it yet; RadarChart follows.
- c363131: `RadarChart` is new, in React, Svelte, Vue and Angular (`figure[uioRadarChart]`). It compares a few items scored on the same measures, such as releases rated on speed, support and price.
  - **Spokes and polygons:** each row of `data` is a measure, a spoke clockwise from the top, and each of `series` is a polygon through its values: a 2px line over a light wash, in its palette slot.
  - **Rings** fall on the values a value axis would tick, from 0 at the centre, and are labelled beside the top spoke. `max` fixes the outer ring, such as 5 for a score out of 5.
  - **Readouts:** the pointer reads the spoke nearest it, with every series' value, and shows that spoke's points. A click pins the readout, and the keyboard steps through the spokes.
  - **The legend** hides a series and, under the pointer, sets back the others.
  - **The table** lists a row per spoke and a column per series.

  charts-core exports `radarChartModel`, `radarRenderer`, and the `RadarChartInput` and `RadarChartSpec` types.

- d95b390: `RadialChart` is new, in React, Svelte, Vue and Angular (`figure[uioRadialChart]`). It puts values round a clock face, for a cycle such as the hours of a day or the months of a year.
  - **Spokes:** each row of `data` is a spoke, clockwise from the top, so the last row sits beside the first. Names sit beyond the rim, thinned where they would crowd.
  - **`variant`:** `bar` (the default) puts each row's series side by side in its wedge, growing out from a small hole; `line` closes a 2px line per series round the dial; `area` adds a light wash under it.
  - **Rings** fall on the values a value axis would tick, labelled beside the top spoke. `max` fixes the rim.
  - **Readouts:** the pointer reads the row whose wedge it is in, with every series' value, and the others step back. A click pins the readout, and the keyboard steps through the rows.
  - **The legend** hides a series and, under the pointer, sets back the others.
  - **The table** lists a row per spoke and a column per series.

  charts-core exports `radialChartModel`, `radialRenderer`, and the `RadialChartInput`, `RadialChartSpec` and `ChartRadialVariant` types. React, Svelte and Vue export `ChartRadialVariant` too.

- baf2910: Line, area and bar charts take `references`: lines and bands to read the data against, such as a target, a normal range or a launch. A reference sits on the value axis, or at index values with `axis: "index"`. Each is drawn on the plot with its label, which goes in a gutter beside the plot or a row above it, never on the data. Each is also listed under the table, as a row of a new `<tfoot>`. The value axis stretches to reach every value-axis reference.

  A chart whose values cross 0 now draws a solid zero line. A legend entry under the pointer, or under keyboard focus, sets the other series back, so one series can be followed among several. The value axis' gridlines now fall on its labelled ticks: before, every other gridline had no label.

  charts-core exports the `ChartReference` types, `placeReferences`, `referenceFootnotes` and `ChartFootnote`. `ChartTableModel` gains `footnotes`, and a renderer can implement `highlight(key)` to support the legend.

- 65343b0: Each kind of chart is now drawn by its own renderer, so a bundle carries only the kinds its charts use. `mountChart(element, spec)` draws line, area, bar, donut and sparkline exactly as before. A new kind passes its renderer as a third argument, `mountChart(element, spec, renderer)`, using the new `ChartRenderer` and `ChartInstance` types; `xyRenderer`, `donutRenderer` and `sparklineRenderer` are the built-in five. Bundle sizes are unchanged.
- 64180bf: `SankeyChart` is new, in React, Svelte, Vue and Angular (`figure[uioSankeyChart]`). It shows how much flows from each thing to the next, such as visits from where they came from to the page they landed on, and on to an order.
  - **Flows:** each row of `data` is a flow. `source` and `target` name its ends and `value` holds how much. The nodes are the names the rows give, each a bar as tall as what passes through it, with a band per flow as wide as its value.
  - **Flows left out:** a row with no end, the same name at both ends, no value above 0, or a flow back to a node it came from (a loop) is left out of the plot and the table.
  - **Order:** the layout comes out the same every time. `nodeOrder` lists names in the order each column keeps.
  - **Colours:** each node takes the next palette slot in the order the rows first name it, and each flow its source's colour. Every node is named beside its bar, so the legend is left out unless `legend` asks for it.
  - **Readouts:** a node's readout gives its totals in and out (`inLabel`, `outLabel`); a flow's gives "source → target" and its value. A click pins the readout, and the keyboard steps through the flows.
  - **The table** lists each flow under `sourceLabel`, `targetLabel` and `valueLabel`.

  charts-core exports `sankeyChartModel`, `sankeyRenderer`, and the `SankeyChartInput` and `SankeyChartSpec` types.

- 109c7b5: `ScatterChart` takes `variant="hexbin"`, in React, Svelte, Vue and Angular. It counts the points into hexagons, each coloured by how many points it holds, for more points than can be read one by one.
  - **Hexagons** tile the plot in the axes' units, so the table lists the same ones at any width. `hexbinColumns` sets about how many fit across (20 by default). A hexbin needs a number `x`, and leaves out `size` and `group`.
  - **Colour** is the count, on the seven steps of the sequential scale, with the scale legend where the groups' legend goes. `countLabel` names what is counted ("Count" by default).
  - **Readouts:** the pointer reads the hexagon under it and rings it. The readout gives the hexagon's extent across and up and its count. A click pins it, and the keyboard steps through the hexagons, row by row from the top.
  - **The table** lists every hexagon with points in it: its extent across, its extent up and its count.
  - **charts-core:** a point near a hexagon's corner is now always counted in the hexagon whose centre is nearest.

  charts-core exports the `ChartScatterVariant` type.

- 4d09354: `ScatterChart` is new, in React, Svelte, Vue and Angular (`figure[uioScatterChart]`). It draws a point for each row, placed by two fields.
  - **`x` and `y`:** place each point. `x` can hold numbers, dates or categories. Each axis is titled with its field's name (`xLabel`, `yLabel`) and rounded out to a tick. Either axis draws a zero line where it crosses 0, and `xDomain` and `yDomain` fix an axis's ends.
  - **`size`:** makes it a bubble chart. A bubble's area is in proportion to its value, up to 32px across. The largest bubbles are drawn first, so a small one is never hidden.
  - **`group`:** colours each point by its group. Each group gets a legend entry that hides it, and pointing at an entry sets back the other groups.
  - **`index`:** names each point. The name heads the point's readout and its row in the table.
  - **Readouts:** the pointer reads the point nearest it, within 16px, and sets back the rest. A click pins the readout. The keyboard steps through the points in the table's order.
  - **The table:** a row per point, with a column for each field. Each value is written as the readout writes it.

  charts-core exports `scatterRenderer` and `scatterChartModel`.

- f6f5330: `SunburstChart` is new, in React, Svelte, Vue and Angular (`figure[uioSunburstChart]`). It shows parts of a whole, and the parts of those, as rings of arcs whose sweeps are their values, the top level innermost, such as revenue by region, country and city.
  - **The treemap's rows and props:** each row of `data` is a node, named by `index` and naming its parent in `parent`, and `value` sizes each leaf. The colours, legend, readout, keyboard and table are the treemap's.
  - **One ring per level** round a hole, each arc's children inside its sweep in the next ring out. A parent worth more than its children leaves the rest of its sweep empty.
  - **Labels** (`labels`, on by default) write each arc's name inside it, along its ring or across it, turned to read left to right, only where it fits whole.

  charts-core exports `sunburstChartModel`, `sunburstRenderer`, and the `SunburstChartInput` and `SunburstChartSpec` types.

- c4c72a2: New `serializeChartSvg(root, options)`: a drawn chart's plot as a standalone SVG, with each paint as the browser computed it and each line of text where it was drawn, so it reads the same with no stylesheet or webfont. With `{ tokens: true }` each element is also named, in its `id`, by the design tokens its paint and type came from, which is how Figma's chart components bind back to its variables. A page that doesn't call it ships none of it. No framework component uses it yet; the chart frame's download control follows.
- 7567754: Linked cursors: `LineChart`, `AreaChart`, `BarChart`, `ComposedChart` and `CandlestickChart` take a `syncId`. Charts on the page that share one move together, so small multiples read across.
  - Hovering or stepping through one chart shows the same index value's readout and mark on the others. They match by value, not by position, so a chart without that value shows nothing.
  - Leaving the plot, Escape, or letting go of a pin clears them all. A pin stays on the chart that made it, and only that chart's live region speaks.
  - charts-core's `ChartInteraction` gains an optional `valueAt(i)`, the index value of step `i`; a custom renderer that provides it can follow a group too.

- a2e7d39: Chart text is larger, and every chart takes a `textSize` to set it: `"sm"`, `"md"` (the default) or `"lg"`, in React, Svelte, Vue and Angular. It is named `textSize`, not `size`, because ScatterChart's `size` already names the field that sizes its bubbles.
  - **Larger by default:** the plot's text (axis ticks, value, data, reference, node and cell labels, and a scale legend's numbers) is 12px, up from 10px. The legend and the Table toggle are 14px, up from 12px. Charts whose labels no longer all fit show fewer of them, so expect the visual baselines for every chart to change.
  - **`"sm"`** keeps the old 10px and 12px for dense dashboards, and **`"lg"`** sets 14px and 16px for a chart read from further away. Each step is a type token (`caption`, `body-small`, `body-medium` and `body-large`), so a theme's type scale carries through. The caption, the readout and the table keep their sizes.
  - **Evenly spaced axis labels:** when an axis has too little room for every tick label, it now shows every second, third or k-th label instead of leaving uneven gaps.
  - **Every row keeps its name:** a category axis whose labels stack (a horizontal bar chart's categories, a heatmap's rows, a Gantt chart's tasks, a funnel's steps, a ridgeline's groups) shows every label whenever its rows have room for one, wrapped lines included, and thins them only when they don't.
  - **Sparkline** draws no text, and takes no `textSize`.

  charts-core exports the `ChartTextSize` type, and `chartRootClass(kind, textSize)` adds `chart--text-sm` or `chart--text-lg` to the figure. Two new CSS variables on `.chart`, `--chart-text-plot` and `--chart-text-legend` (each with a `--chart-leading-*` partner), set the sizes, and a theme can override them.

- 443f868: `TreeChart` is new, in React, Svelte, Vue and Angular (`figure[uioTreeChart]`). It shows how things nest, such as teams under the team they report to, or pages under their sections.
  - **Nodes:** each row of `data` is a node. `index` names it and `parent` (default `"parent"`) names its parent's row. A row with no parent is a root; more than one makes a forest. `value`, when given, is a number for the readout and the table, and a parent without one takes its children's sum.
  - **Rows left out:** a row with no name, a name already taken, a parent no row names, or a parent that loops back to it is left out of the plot and the table, with the rows under it.
  - **Orientation:** `horizontal` (the default) runs the levels left to right, each node a dot with its name beside it. `vertical` is an org chart, each node a box with its name inside.
  - **Names:** every name is measured. When the longest don't fit, every name is cut to one width with an ellipsis, and left out when there is room for only a few characters. The readout and the table give every name in full.
  - **Colour:** every node is the first palette slot and the links are thin and grey, so the legend is left out unless `legend` asks for it.
  - **Readouts:** a node's readout gives its parent (`parentLabel`), its level (`levelLabel`) and its value (`valueLabel`), and picks out the path down to it. A click pins the readout, and the keyboard steps through the nodes, each before its children.
  - **The table** lists the nodes in the same order, with their parent, level and value.

  charts-core exports `treeChartModel`, `treeRenderer`, and the `TreeChartInput`, `TreeChartSpec` and `TreeOrientation` types. It now depends on `d3-hierarchy`.

- deb6b2a: `TreemapChart` is new, in React, Svelte, Vue and Angular (`figure[uioTreemapChart]`). It shows parts of a whole, and the parts of those, as tiles whose areas are their values, such as spend by department and team.
  - **Flat rows:** each row of `data` is a node, named by `index` (unique across the hierarchy), naming its parent in `parent` (default `"parent"`). A row with no parent is a top-level branch, and a single one with children is the whole. `value` sizes each leaf; a parent without one is the sum of its children.
  - **Colour follows the branch:** every tile takes its top-level branch's colour, with 2px of surface between tiles. The legend lists the branches and hides one, as a donut's hides a slice.
  - **Labels** (`labels`, on by default) write each tile's name and value inside it, only where they fit whole. `nested` adds a strip above each parent's tiles with its name, for deeper hierarchies.
  - **Readouts:** the pointer reads a tile's path, its value, its share of its parent and its share of the whole. A click pins the readout, and the keyboard steps through every node, a parent picking out all its tiles.
  - **The table** lists every node with its parent, value, share of parent and share of total. `parentLabel`, `parentShareLabel` and `totalShareLabel` rename those columns.

  charts-core exports `treemapChartModel`, `treemapRenderer`, and the `TreemapChartInput` and `TreemapChartSpec` types, and `hierarchyOf`, which turns flat rows into a hierarchy and reports the rows it leaves out. charts-core now depends on `d3-hierarchy`, at the version Unovis already uses.

- 050f139: `WaffleChart` is new, in React, Svelte, Vue and Angular (`figure[uioWaffleChart]`). It shows parts of one whole as a 10 × 10 grid of squares, each a hundredth of it, so a share reads as a count.
  - **Parts:** each row of `data` is a part, named by `index` and sized by `value`, as a donut's slices are. The squares fill row by row from the top left, part by part in the data's order, in palette slots, and past eight parts the smallest fold into Other (`otherLabel`).
  - **Whole squares:** shares are rounded by the largest remainder, so the squares always number exactly 100.
  - **One share of a total:** `total` makes the grid a fixed whole, such as 73 of 100 members renewed. The squares past the parts are left unfilled.
  - **The legend** keys each part and hides it; without `total`, the shown parts then share the grid.
  - **Readouts:** the pointer reads the part under it, with its exact share and value, and the other parts step back. A click pins the readout, and the keyboard steps through the parts.
  - **The table** lists each part's value and its exact share (`indexLabel`, `valueLabel`, `shareLabel`).

  charts-core exports `waffleChartModel`, `waffleRenderer`, and the `WaffleChartInput` and `WaffleChartSpec` types.

- f1b4f56: `WaterfallChart` is new, in React, Svelte, Vue and Angular (`figure[uioWaterfallChart]`). It shows how a starting value becomes a final one, a step at a time: revenue down to operating profit, or a month's cash from its opening balance to its closing one.
  - **Steps:** each row of `data` is a step, and `value` holds its change. A change is a bar from where the running total stood to where it leaves it, and a thin line joins each bar's end to the next.
  - **Totals:** a row where the `total` field is true draws a bar from 0 to the running total, for a subtotal or the result. A total with a value of its own sets the running total to it, as an opening balance does.
  - **Colours by kind:** increases take palette slot 1, decreases slot 2 and totals the Other grey. The legend keys the kinds the data has and hides any of them. `increaseLabel`, `decreaseLabel` and `totalLabel` rename them.
  - **Value labels** (`valueLabels`, on by default) sit past each bar's end: a change with its sign, a total as it is. A label that would overlap another is left out.
  - **The XY charts' props:** `yDomain`, `grid`, `references`, `indexFormat` and the formats work as they do on a bar chart, and `orientation="horizontal"` lists the steps down the plot.
  - **Readouts:** the pointer reads the step at it, anywhere along its column, with the change and the running total after it. A click pins the readout, and the keyboard steps through the steps.
  - **The table** lists every step's change and the running total after it.

  charts-core exports `waterfallChartModel`, `waterfallRenderer`, and the `WaterfallChartInput`, `WaterfallChartSpec` and `ChartWaterfallKind` types.

### Patch Changes

- a8f1f1e: An export right after a series is hidden no longer draws that series. The SVG and PNG now wait for the plot to finish moving, so the file matches what the chart shows.
- bf18958: Chart pointer, touch and keyboard fixes, in React, Svelte, Vue and Angular.
  - **Linked cursors** now follow the pointer over a bar chart. Before, a hovered bar left the other charts blank.
  - **Taps** pin the row under the tap on line, area and composed charts. Before, a tap pinned the row from the tap before it.
  - **Candlesticks** show and pin the candle under a tap, as a click does.
  - **Escape** on a chart's plot acts on that chart only.
  - **A zoomed bar chart** keeps its readout and highlighted bar while the arrow keys move the range.

- f17f622: A Mercator map now fits the shapes between 56°S and 84°N and clips the rest at the plot's edge. Fitted to Antarctica, which runs almost to the pole, a world map was drawn at about half the plot's width.
- 0d709fa: A network chart names each node on its outer side, away from the middle, and clear of the links where it can. The layout narrows to make room for those names. A node on the right edge was named on its left, across its own links.
- c05a2f5: A tap now shows and pins the readout on every chart. Scatter, hexbin, dot, Gantt, waterfall, funnel, heatmap, histogram, density, ECDF, distribution, network, tree, waffle and globe charts read the mark under the tap from its point. Before, they waited for a pointer move that a tap never makes.
- 5ea050a: A finger dragged along a chart now shows the readout under it, and linked charts follow. Lifting the finger hides it; a tap still pins. A vertical drag still scrolls the page, and a drag on the brush strip still moves the range. A globe map keeps its highlighted country while it turns to a keyboard step.
- c089333: A line, area or bar chart whose values are all whole numbers now ticks its value axis on whole numbers only. A bump chart's rank axis no longer shows half ranks like 1.5.
- Updated dependencies [2875f23]
- Updated dependencies [ff1f490]
- Updated dependencies [90671da]
  - @ui-organized/tokens@3.7.0

## 6.3.0

### Minor Changes

- 822aecb: Charts: line, area, bar and donut charts and a sparkline, drawn by Unovis, in two new packages.
  - **`@ui-organized/react-charts`**: `LineChart`, `AreaChart`, `BarChart` (`layout` grouped or stacked, `orientation` vertical or horizontal), `DonutChart` (`centerLabel`, `centerValue`) and `Sparkline` (for a Stat's `chart` slot). Import `@ui-organized/react-charts/styles` after the component styles.
  - **Shared props**: `label` (required), `description`, `captionVisible`, `data`, `index`, `indexLabel`, `series` (`{ key, label, color?, format? }`, in colour order), `hiddenSeries` / `defaultHiddenSeries` / `onHiddenSeriesChange`, `view` / `defaultView` / `onViewChange`, `tableToggle`, `legend`, `height`, `loading`, `empty`, `valueFormat`, `indexFormat`, `locale`, `tooltip`, `yDomain`, `grid`.
  - **Accessible by default**: each chart is a named figure with a real table of its data, always in the page and shown on demand; the drawing is hidden from screen readers. Legend entries are toggle buttons. A Sparkline is an image named with its trend.
  - **Colour**: series take `--color-chart-1` to `--color-chart-14` in order and keep them when others are hidden; past fourteen they turn grey, and a donut keeps eight slices and folds the smallest into Other.
  - **Theming**: a chart follows its theme's spacing, radius and type, plot included: bar ends and donut corners take the radius tokens, the plot's padding the spacing tokens, and every label the type tokens. A theme change redraws the plot. Series colours stay the palette's. A `Sparkline` can take `color="brand"`.
  - **`@ui-organized/charts-core`**: the framework-neutral half every adapter shares, with the one Unovis mount (`mountChart`), the models and formatters, the stylesheet, and `@ui-organized/charts-core/testing` for jsdom.

### Patch Changes

- Updated dependencies [eac425a]
- Updated dependencies [dd85153]
- Updated dependencies [8d35c6a]
- Updated dependencies [b50eb13]
- Updated dependencies [7766c5f]
- Updated dependencies [67a26fb]
- Updated dependencies [f6b3af2]
- Updated dependencies [7eba10e]
- Updated dependencies [b5607b0]
- Updated dependencies [61d98cd]
- Updated dependencies [f4c4b2d]
  - @ui-organized/tokens@3.6.0
