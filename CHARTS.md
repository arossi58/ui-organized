# Charts

Line, area, bar, donut, scatter, dot, composed, waterfall, funnel, candlestick,
histogram, distribution, heatmap, waffle, Gantt, radar, radial, gauge, Sankey,
treemap, sunburst, marimekko, tree, network and map charts and a sparkline,
drawn by [Unovis](https://unovis.dev) 1.8.1, in one core and one adapter per
library:

| Package                        | What it holds                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@ui-organized/charts-core`    | The one Unovis mount every adapter shares, the series and colour model, formatters, the table-view and legend models, the hover readout, and the entire stylesheet. No framework.                                                                                                                                                                                                                            |
| `@ui-organized/react-charts`   | `LineChart`, `AreaChart`, `BarChart`, `DonutChart`, `ScatterChart`, `DotChart`, `ComposedChart`, `WaterfallChart`, `FunnelChart`, `CandlestickChart`, `HistogramChart`, `DistributionChart`, `HeatmapChart`, `WaffleChart`, `GanttChart`, `RadarChart`, `RadialChart`, `GaugeChart`, `SankeyChart`, `TreemapChart`, `SunburstChart`, `MarimekkoChart`, `TreeChart`, `NetworkChart`, `MapChart`, `Sparkline`. |
| `@ui-organized/svelte-charts`  | The same twenty-six, as Svelte 5 components: `bind:hiddenSeries`, `bind:view`, and `description` / `empty` snippets.                                                                                                                                                                                                                                                                                         |
| `@ui-organized/vue-charts`     | The same twenty-six, as Vue 3 components: `v-model:hidden-series`, `v-model:view`, and `description` / `empty` slots.                                                                                                                                                                                                                                                                                        |
| `@ui-organized/angular-charts` | The same twenty-six, as standalone attribute components (`figure[uioLineChart]`, `div[uioSparkline]`): `[(hiddenSeries)]`, `[(view)]`, and `uioChartEmpty`.                                                                                                                                                                                                                                                  |

All of them are in the 6.x lockstep (RELEASING.md).

```ts
import "@ui-organized/tokens/variables.css";
import "@ui-organized/react/styles";
import "@ui-organized/react-charts/styles"; // after the component styles
```

## How a chart is built

Each adapter renders the chart's **frame** as its own markup: a `<figure>` with a
`<figcaption>` (the label and description), a legend of toggle buttons, the table
toggle, an empty plot box, and a real `<table>` of the same data. The plot box is
`aria-hidden` and has its final height before anything is drawn, so a server
render and the first client render match and the page does not move.

After mount, the adapter hands the plot box to charts-core's
`mountChart(element, spec)`, which returns `{ update(spec), destroy() }`. From
there charts-core owns everything Unovis draws, so the plot is the same DOM in
every library by construction. `frame.ts` documents the frame's class contract.

What draws each kind is its **renderer**, one module per kind under
`src/renderers/` (`{ structureOf(spec), create(element, spec) }`). Every
component passes its own to `mountChart(element, spec, renderer)`, so a
kind's code is reached only from the component that uses it and a page with
one line chart never ships the rest. The smoke gate's budgets hold that line:
each library's smoke app with a few charts has a frozen budget, and a second
app beside it (`all/`) renders every chart, so a new chart is added there and
to `scripts/smoke-charts.expect.mjs`.
The two-argument `mountChart(element, spec)`, which picks the renderer for line,
area, bar, donut and sparkline itself, stays for callers outside the adapters.

A new kind joins `ChartKind` in `types.ts`, and with it `ChartFrameKind`, the
kinds every adapter's frame takes; `legendItems` keys it with a line unless
`legend.ts` maps it to a square or a point.

What a framed chart shows is its **model**, one pure function per kind under
`src/models/` (`xyChartModel`, `donutChartModel`, `sparklineModel`). Given the
component's props and the hidden series, it returns the spec, the table, the
legend entries, the empty state and what a legend click hides next. Each
adapter's internal `Chart` holds the state (hidden series, chart or table
view), calls the model when a prop it reads changes, and renders the frame from
the result, so the four libraries cannot work out a table or a legend
differently. They still declare their own props, because the docs and the
manifest scans read the declarations; code-connect's
`chart-props-parity.test.ts` holds the four to the same names.

- **Colour follows the series, never its rank.** `resolveSeries` gives each
  series the slot of its position (or an explicit `color`); hiding one never
  repaints the others. Past fourteen series, the rest take `--color-chart-other`;
  a donut keeps eight slices and folds the rest into one "Other" slice.
- **The table is always in the document.** Visually hidden in chart view, it is
  what a screen reader reads; the toggle shows it in the plot's place. Every
  value a hover readout shows is in it, so the hover layer never gates a number.
- **The readout is built with `textContent`**, never HTML: series names come from
  data.
- **The value axis ends on a tick.** Unovis sets the domain to the data's
  extent, so the tallest mark rose past the top gridline and the top of the
  scale went unlabelled. `niceValueDomain` widens it to whole steps of the axis'
  own ticks, with zero in it for bars and areas, and stretches it to reach every
  value-axis reference. A `yDomain` end you fix is kept as given. The gridlines
  are those labelled ticks (`valueTicks`): left to itself, Unovis draws a
  gridline at every half step, so every other one went unlabelled.
- **The first frame draws without animation**; only updates move, and with
  reduced motion they don't. A reload (`loading` with data) keeps the drawn
  chart, dimmed; only a first load shows a skeleton.

### Marks Unovis doesn't have

Unovis has no radar, so charts-core draws one. It does that as a Unovis
component of its own, not a second SVG system beside Unovis. `Radar`
(`src/custom/radar.ts`) subclasses `ComponentCore`, the base every Unovis
component extends, and draws into the group the base gives it. A
SingleContainer sizes and resizes it, the Tooltip finds its sectors by class,
and destroying the container destroys it, exactly as with a Donut.
`radarRenderer` drives it the way the donut's renderer drives a Donut, through
the same `HeldTooltip`, `markActive` and `muteAllBut`. So the keyboard, pinned
readouts and the legend's isolate need nothing radar-specific in the frame. Its
classes are ours and unhashed, styled by name in `styles/custom.css` from the
same tokens `vis.css` gives Unovis.

The radar was the spike for every mark charts-core will draw itself: polar,
tree, network and map components on `ComponentCore`, and XY marks (candles,
hexagons, violins) on `XYComponentCore`. What it showed:

- It draws, reads out, steps and isolates in jsdom (`renderers/radar.test.ts`),
  and a theme change redraws it like any other chart.
- Unused, it costs nothing: each library's core smoke bundle was byte-identical
  with and without the export.
  - That holds only while no module reads a mark's class names off its class
    at the top level, `const S = Mark.selectors`. A bundler keeps a property
    read it can't prove free of side effects, and the class with it: Angular's
    core bundle carried the treemap and the sunburst, about 4 KB gzip, until
    their class names became plain objects exported beside the classes
    (`TREEMAP_SELECTORS`, `SUNBURST_SELECTORS`; the marimekko's
    `MARIMEKKO_SELECTORS` were written that way). Read them inside functions,
    or export them apart.
- Used, it costs about 1.8 KB gzip, measured in Angular's every-chart app,
  which also builds it for production with a quiet console.
- Subclassing reaches Unovis internals (`_render`, `g`, `_width`, `_height`,
  `datamodel`), one more reason Unovis is pinned to exactly 1.8.1.

### A second value axis

Two value axes are easy to misread, so the second one never gets gridlines of
its own. `alignedAxis` (`stats/aligned.ts`) picks its ticks to fall on the
first axis' gridlines: as many steps, each 1, 2, 2.5 or 5 times a power of
ten, with both zeros on one gridline when the marks on both axes grow from
zero. A series on the second axis is drawn by mapping its values into the
first axis' units, and `RightAxis` (`src/custom/right-axis.ts`) labels the
first axis' ticks back in the second axis' units. The readout and the table
give every value as the data has it.

XYContainer lays out only its own x and y axes, so `RightAxis` rides in
`components` with the marks. It is never clipped. It places itself at the
plot's right edge by the offset Unovis gives its own axes, and the renderer
reserves its margin by measuring its labels. Its steps can be 2.5 times a
power of ten, so its labels take as many fraction digits as they need
(`tickPrecision`): 0.025 is not written "0.03".

`composedRenderer` is the first chart to use it: bars, lines and areas over
one index, each series on either axis. `ComposedChart` is built on it (see
[Composed charts](#composed-charts)).

### Maps

Maps are drawn by `Geo` (`src/custom/geo.ts`), a `ComponentCore` like the
radar, not by Unovis' TopoJSONMap. TopoJSONMap brings zoom, point clusters,
flow particles and point donuts, with d3-zoom and d3-hierarchy behind them. A
map that shows a value per area uses none of that. `Geo` draws each area
through a d3-geo projection fitted to the size its SingleContainer gives it,
with the globe's outline and a 10° graticule wherever the projection shows the
whole sphere.

- **Variants:** `variant` picks what goes on the shapes. A `choropleth` (the
  default) fills each area by its value. The others draw the shapes as land, in
  the grid's grey, under marks of their own: a `bubble` per place, its area in
  proportion to the value (32px across at most, 4px at least), drawn largest
  first so a small one is never hidden, with a 2px surface ring; `routes`, a
  great-circle arc between two places named in `places`, 1.5 to 6px wide by
  value, with a dot at each place; and `vectors`, an arrow per place pointing
  `direction` (degrees clockwise from north), 4 to 24px long by value. Bubbles
  and arrows are placed by a `lon` and a `lat` field. `object="land"` draws the
  world without borders, for the variants that don't need them.
- **Projections:** `equalEarth` (the default, each area at its true size),
  `mercator`, `albersUsa` (Alaska and Hawaii inset) and `globe` (orthographic,
  with the sphere's outline). `center` is the `[longitude, latitude]` to centre
  on: a flat world takes only the longitude, Albers takes neither, and the
  globe takes both. Equal Earth and the globe are fitted to the sphere, so the
  world sits the same way whatever the data covers. Mercator and Albers are
  fitted to the shapes, because a Mercator world fitted to its poles would be
  infinitely tall. Mercator takes the shapes' latitudes only from 56°S to 84°N
  and clips the rest at the plot's edge, so Antarctica's coast doesn't shrink
  the world to half the plot. A route that crosses the edge of a flat world breaks there,
  and one that crosses a globe's horizon breaks at it.
- **Colour:** a choropleth's area takes one of the seven equal steps of the
  sequential scale (`--color-chart-seq-1..7`), from the least value drawn to
  the most; one value throughout takes the middle step. Values on both sides
  of 0 take the diverging scale instead (`--color-chart-div-1..9`), its domain
  mirrored about 0, so -20 is as strong as 20 and 0 is the grey middle. A theme
  without the scale tokens falls back to slot 1 mixed into the surface by step.
  An area the data doesn't name keeps the grid's grey, so the map stays whole.
  The other variants draw in slot 1.
- **Legend:** a choropleth is keyed by the frame's scale legend
  (`.chart__scale`): the value's name, the ramp of steps, and the values at its
  ends (and 0, on a diverging scale). `mapScale` picks the scale and its domain,
  and the areas and the legend both quantise through `scaleColorVar`, so they
  can't disagree. `legend={false}` leaves it out. The other variants have one
  measure, which the caption names, so they show a key only with `legend`.
- **Rows and shapes:** each choropleth row names its area by the shape's `id`,
  or by a property (`match: "name"`). A row that names no shape is left off the
  map and out of the scale, so a typo can't wash out every other area. A bubble,
  arrow or route with no place or no value is left off the same way. The table
  lists every row: region and value; place, longitude, latitude (direction)
  and value; or from, to and value.
- **Readouts:** on a choropleth the Tooltip follows the pointer, since an area
  can be a continent. On the other variants it reads the bubble under the
  pointer, or else the nearest bubble, arrow or route within reach, and pins
  beside it. The keyboard steps through every drawn row in the rows' order, as
  the table lists them.

**Turning a globe.** A globe has two jobs for the keyboard, stepping and
turning, and they never share a key:

- **Arrows, Home and End only step,** as on every other chart. Each step turns
  the globe, eased and the short way round, to face the step's mark: an area's
  largest part (France's mainland, not the sea between it and its islands), a
  bubble or arrow, or a route's midpoint. So no value the keyboard reaches is
  out of sight, and the readout waits until it is.
- **Shift and an arrow key turn it 15°** (left and right in longitude, up and
  down in latitude) without stepping, and leave the pinned readout where it is.
  Presses during a turn add to where it is going, not where it is.
- **Dragging turns it** so the spot under the pointer stays under it, once the
  pointer has moved 3px; a shorter press is a click. A click away from any mark
  turns the globe to face the spot clicked.
- A globe turned any of these ways keeps its turn when its data changes, until
  `center` does.

Marks on the far side aren't drawn, so the pointer can't read through the
globe. A flat map takes Shift and the arrows as plain steps, since it has
nothing to turn.

`mapRenderer` takes the shapes as TopoJSON in a required `topology`, so no map
data reaches a bundle that doesn't import any. `ChartTopology` types only what
charts-core reads, so a file imported as JSON fits without a cast, and no
TopoJSON types reach a consumer.

What the spike measured:

|                                        | Gzip over a bare SingleContainer |
| -------------------------------------- | -------------------------------- |
| Unovis' TopoJSONMap                    | 50.0 KB                          |
| `Geo` with topojson-client's `feature` | 13.1 KB                          |

The whole map renderer adds 12.2 KB to the chart driver, which already carries
the Tooltip and readout. Unused, it costs nothing: each library's core smoke
bundle was byte-identical with and without it.

**Where the shapes come from.** Unovis ships map files under its own
Apache-2.0 licence but doesn't say where they came from. The world files'
properties are GeoNames' country fields word for word (capital, languages,
neighbours, currency, area), and GeoNames' data is CC BY 4.0, which needs
attribution that Unovis doesn't give. world-atlas (Natural Earth, public
domain) and us-atlas (the US Census Bureau's boundaries, public domain), both
ISC, have a documented source:

| File                              | Gzip    |
| --------------------------------- | ------- |
| world-atlas `countries-110m.json` | 37.5 KB |
| world-atlas `land-110m.json`      | 20.2 KB |
| us-atlas `states-10m.json`        | 35.4 KB |

world-atlas' ids are ISO 3166 numeric codes (`"840"`) and us-atlas' are FIPS
codes, so `match: "name"` reads rows that name the country or state.

**The `@ui-organized/charts-core/maps` entry** ships world-atlas 2.0.2's
countries (with its `land` object) as `worldCountries` and us-atlas 3.0.1's
states (with its `nation` object) as `usStates`, both ISC, with the licence in
the bundle and charts-core's README. It is a separate entry so the shapes reach
only a bundle that imports them: `topology` is a required prop, and nothing in
the main entry imports this one. tsup inlines the JSON into `dist/maps.mjs`
(80 KB gzipped for both; a bundler drops the one a page doesn't import), so
neither package is a runtime dependency. The data is only a starting point:
any TopoJSON fits `topology`, so swapping the source means importing another
file and passing it instead.

### The plot as a file, and in Figma

`serializeChartSvg(root, { tokens })` (`src/interaction/export.ts`) writes a
drawn plot out as an SVG of its own. The plot on the page leans on the page:
Unovis' hashed classes, `vis.css`, the theme's tokens, webfonts, and text
placed by baselines and anchors the browser works out. A copy of its markup
carries none of that, so the serializer writes it all down:

- every shape's fill and stroke as the browser computed them, in sRGB hex with
  an opacity, and its dashes, caps and joins;
- every line of text as a `<text>` of its own, at the point the browser drew
  it, in the font, size and weight it was drawn in. Unovis shifts its tick
  labels with `dominant-baseline` on a `tspan`, which the start position a
  browser reports leaves out, so each line is moved onto the box it was drawn
  in;
- nothing hidden, see-through or unpainted (Unovis' hover targets), and no
  class, style or data attribute;
- the definitions (the plot's clip path) under ids of its own, so a copy put on
  the page beside the chart never reaches for the chart's;
- a canvas grown to hold whatever the plot draws past its box (the y axis'
  labels), and geometry to a hundredth of a pixel.

The chart on the page is never touched: everything is read from a copy laid
out beside it, offscreen, under the same stylesheets.

**Tokens.** With `tokens: true`, each element is named in its `id` by the
tokens its paint and type came from:
`fill:--color-chart-1 stroke:--color-surface-primary`, or for a tick label
`fill:--color-content-secondary font-size:--type-size-caption font-weight:--type-weight-body-emphasis`.
A browser says what colour a paint is, never which token it came from, and two
tokens can share a colour. So each colour token is changed on the copy in turn,
and every paint that changes with it came from it. A paint that isn't one
token's own colour (a mix) keeps its colour and gets no name. Type is named by
value instead: Unovis sets an axis' font from numbers charts-core reads out of
the theme, so no stylesheet links it to a token, but the type tokens' values
all differ. Text always names its weight, as a number where no token has it.

What it measured, on the five charts the docs show, in light and dark:

|                                  |                                                     |
| -------------------------------- | --------------------------------------------------- |
| Pixels that differ from the page | Chromium 0.04% at most, Firefox 0.006%, WebKit none |
| Time                             | 6–23 ms a chart (Chromium)                          |
| Size                             | 1.5–8.3 KB                                          |
| Unused                           | each library's core smoke bundle byte-identical     |

**Into Figma.** Figma's `createNodeFromSvg` names each layer by its element's
id, whatever the characters and however often one repeats. It places text by
its baseline and anchor exactly, keeps dashes, caps and opacity, and turns a
clip path into a mask. It gets weights wrong (600 comes in bold, 500 regular),
which is why text always names its weight. Binding the import is a short
`use_figma` script:

- each named paint is bound to the variable whose web code syntax is
  `var(<token>)`, or failing that by name (`--color-content-secondary` is
  `content/secondary`);
- each text takes the file's style `<weight>/<size>` (`emphasis/caption`), or
  Inter at its weight where no style fits, and keeps its anchor and centre
  line as its box changes;
- the frame is filled with `surface/primary`.

A line, a bar and a donut chart serialized in light mode came through with
every paint bound (73, none left over). 32 of the 33 labels took a text
style; the donut's 20px total, which no style has, took Inter at its weight.
Set to Dark, each repainted from the variables. Laid over the browser's own
rendering, 0.4–0.6% of pixels differed, nearly all in text anti-aliasing. The
Figma components each wave adds are built this way (`tooling/figma-charts`,
with the first of them).

Its limits:

- A `use_figma` script is at most 50 KB. A line chart is 8.3 KB, but a map's
  paths alone are 132 KB (world-atlas' 110m countries) and 183 KB (us-atlas'
  states), so a map goes in in parts.
- Only the tokens charts-core paints with are tried (the palette, the scales,
  `--color-surface-primary` and the three content colours). A chart whose
  `--chart-surface` is set to another surface keeps that colour unbound.

### Saving a chart: `exportable`

A framed chart with `exportable` (all four libraries; off by default) ends its
controls row in a Download group after the table toggle:

```html
<div class="chart__export" role="group" aria-label="Download">
  <button type="button" class="chart__export-button" data-format="svg">SVG</button>
  <button type="button" class="chart__export-button" data-format="png">PNG</button>
</div>
```

Two plain buttons in the tab order after the toggle, in a named group. The
text comes from `CHART_TEXT` (`exportLabel`, `exportSvgLabel`,
`exportPngLabel`) and each library takes the same three as props, for
translation. The group shows with `tableToggle` off too. `exportFilename`
names the file (no extension); left out, it is the label slugified
(`chartFileName`: `Revenue by month` is `revenue-by-month.svg`). The Sparkline
has no frame and no group.

**What is saved** is the chart as a reader sees it, composed by
`chartToSvg(figure)` (`src/interaction/download.ts`): the label as a title,
the legend entries shown (or the scale legend: its name, steps and end values),
and the plot from `serializeChartSvg`, nested whole so its grown viewBox holds,
on the chart's surface (`--chart-surface`). The legend is drawn again as SVG
from the HTML one, each key in the shape and colour the page computed, and
wraps at the plot's width. A hidden series is out of the plot and out of the
legend. The caption's description, the toggle and the Download buttons are
left behind. The file has a `<title>`, the label, and no ids but the plot's
definitions'.

`chartToPng(figure, { scale })` draws that SVG through an `<img>` onto a canvas
filled with the surface, at the screen's `devicePixelRatio` and never under 2,
and `downloadChart(figure, format, filename?)` saves either through a link.

**Table view.** The plot is still what is saved. A chart that has been drawn is
read with its stage shown for the length of the synchronous read, so the page
never paints it. A chart mounted in table view has never been drawn at a
width: Unovis lays a hidden plot out in none, and draws it when its box is
shown. So `downloadChart` shows the stage offscreen, at the figure's width,
until Unovis has drawn it and faded its axis labels in (half a second or so),
then puts it back. The table never moves, and the plot is drawn for when the
reader shows it.

**Fonts.** Text keeps the font stack the page computed (`Inter, system-ui, …`).
An SVG opened where the font is installed draws in it. A PNG is drawn through
an `<img>`, which loads no webfonts, so its text falls to the first font of the
stack the machine has, usually the system's sans serif. Nothing is embedded: a
font file outweighs the chart.

**Cost.** The download code is its own entry, `@ui-organized/charts-core/download`,
and each adapter's click handler reaches it through a dynamic `import()`. Every
bundler the smokes use (Vite for React, Svelte and Vue; the Angular CLI's
esbuild) splits it into a lazy chunk of about 6.5 KB gzip that a page loads on
the first click. The smoke allows that one lazy chunk, told by a message only
it has, and weighs what the page loads. What every page pays is the buttons'
markup and the `import()` call, with Vite's preload helper: under 1 KB gzip
(React 0.7, Svelte 0.8, Vue 0.8, Angular 0.6, the last a chunk of esbuild's
helpers split out to share with the lazy one).

### The keyboard and pinned readouts

Every framed chart with readouts is one tab stop. A focus surface lies over the
plot (`.chart__focus`, a sibling of the `aria-hidden` plot, never inside it) and
lets the pointer through to the marks. With focus on it:

- the arrow keys step through the readouts in the table's row order, right and
  down to the next, left and up to the one before; Home and End jump to the
  ends;
- Enter pins the readout shown, and Enter again unpins it;
- Escape clears it, and is left to a dialog around the chart when nothing shows.

Each step is said in a polite live region, as one line ("Mar. Revenue: $1,200,
Costs: $800") built from the same rows as the readout. A click on a mark pins
its readout too and moves focus to the surface, so the keys carry on from
there. A pinned readout stays when the pointer leaves, and takes the pointer so
its text can be selected; a click on the plot, Escape, or a press outside the
chart lets it go. An unpinned one gives way to the pointer.

The surface is an `application`, because it handles every key it takes: in a
screen reader's browse mode a `group` would never see the arrow keys. Its hint
is `hidden` and referenced by `aria-describedby`, so browse mode does not read
it twice, and the table stays what a screen reader reads by default.

`keyboard={false}` drops the tab stop, and `tooltip={false}` drops it with the
readouts it would step through. `keyboardHint` translates the hint.

How each kind shows a step is its renderer's `interaction`
(`{ count, show(i), stepAt(target), clear() }`); `interaction/steps.ts` owns
the keys, the pin and the live region for every kind, and finds the surface
from the plot box, so no adapter wires a key. Lines and areas hold the
crosshair at the step with `forceShowAt`; bars and donuts render the step's
readout in a tooltip that ignores hover while it is held, and set the other
bar groups or slices back.

### Picking out a series

While the pointer or keyboard focus is on a legend entry, every other series
steps back to 35% opacity, the same as a keyboard step does on bars and donuts,
so one line among several can be followed. Focus counts only when it shows
(`:focus-visible`): a click focuses the button in most browsers, and a series
still picked out after the pointer left would read as a stuck hover. A click
still toggles the entry, and the entry of a hidden series picks nothing out.

`interaction/legend.ts` binds it for every kind, found from the plot box as
the keys are, and listens on the figure, so nothing is bound to the legend's
buttons; each carries its series' key in `data-series`. The renderer's
`highlight(key)` sets the other marks back (`.chart__mark--muted`); Unovis'
`colorKeys` tags each series' marks with its key, and keys its joins by series
so a hidden series never hands its marks to the next one.

### Linked cursors

Charts with an index axis and a readout (`LineChart`, `AreaChart`,
`BarChart`, `ComposedChart` and `CandlestickChart`) take a `syncId`. Charts
on the page that share one move together, so a row of small multiples reads
across:

```tsx
<LineChart syncId="months" label="Revenue" data={revenue} index="month" series={…} />
<BarChart syncId="months" label="Sessions" data={sessions} index="month" series={…} />
```

- Hovering or stepping through one shows the same index value's readout, and
  its mark (the crosshair, the bar group, the candle), on every other chart in
  the group. They match by **value**, never by position or row number: a
  chart whose data starts later still lines up, and a chart without that value
  shows nothing. Dates match by their time.
- Leaving the plot, Escape, or letting go of a pin clears the others.
- Only the chart driven is driven: its pin and its live region are its own.
  A follower is not pinned and says nothing, and a chart showing a step of its
  own (a keyboard step, a pin) ignores the group until it lets that go. The
  pointer on a follower takes it back for its own hover at once.

`interaction/sync.ts` holds it. The groups are one module-level `Map`, made
the first time a chart joins one, so nothing runs at import and a server
render never touches it; a chart leaves its group when it unmounts or its
`syncId` changes. Each renderer's `interaction` gains `valueAt(i)`, a step's
index value, which is how a follower finds its step. `mountRenderer` hands the
keyboard driver (`steps.ts`) the interaction wrapped, so each step it shows or
clears is passed on, and reads hover from the plot: after a mouse move, in an
animation frame queued behind the crosshair's own (Unovis' crosshair finds
its row in one), the renderer's `stepAt` is the hovered step. A touch drag
sends no mouse moves; it drives the group through the keyboard driver's
`show`, as a keyboard step does (below).

### Touch

- **A tap** shows and pins the readout under it on every chart with one, as a
  click does. Each renderer's `stepAt(target, point)` reads the mark from the
  tap's point with the lookup its hover uses (nearest point, cell, row, bar,
  node), because a tap moves no pointer first. Renderers that pick by element
  (donut, gauge, radar, radial, Sankey, treemap, sunburst, marimekko, bars)
  read the element tapped.
- **A finger dragged** along the plot shows the readout under it as it goes
  and hides it once lifted; it never pins. Linked charts follow it. The plot
  is `touch-action: pan-y` (chart.css), so a horizontal drag reads the chart
  and a vertical one still scrolls the page. `steps.ts` takes a touch pointer
  as a drag once it moves 6px, captures it on the plot, and asks `stepAt`
  with the element and point under the finger.
- **The brush strip and a globe keep their drags.** Both are
  `touch-action: none`, and a drag that starts on either is left to it.
- Every chart's tap is held by the "on a touch screen, every chart" spec; the
  drag (Chromium only, through `Input.dispatchTouchEvent`) by "a finger
  dragged along a chart". Sparklines have no readout and are left out.

A linked chart with `zoom` on follows only the values inside its range: a
value the brush has scrolled out of view shows nothing, as a value the chart
has no row for does. Its zoom keys and panning work as they do unlinked.

It is in every page that mounts a chart, whether or not any sets a `syncId`:
about 0.65 KB gzip in each library's core smoke bundle.

### Brush and zoom

`zoom` lets the reader pick the stretch of the index a line, area, vertical
bar, composed or candlestick chart draws. Horizontal bars ignore it: their
index runs down the plot, and a strip beside it would read as a bar. The range
is `zoomRange` (controlled: React `onZoomRangeChange`, Svelte
`bind:zoomRange`, Vue `v-model:zoom-range`, Angular `[(zoomRange)]`) or
`defaultZoomRange` (uncontrolled), both ends included, in index values as the
rows hold them: `{ from: "Mar", to: "Aug" }`, or two dates. `null` is every
row. Three ways in, each asking for a range that the chart then draws:

- the brush strip under the plot: a faint overview of the first shown series
  (the close, on a candlestick) with Unovis' Brush over it, whose handles and
  selection drag; it snaps to whole rows;
- Ctrl or Cmd with the wheel over the plot, around the pointer. A plain wheel
  is never taken, so the page still scrolls past a chart;
- on the focus surface, `+` or `=` zooms in around the step shown (the middle
  when none is), `-` zooms out, `0` shows every row, and the arrow keys past
  either end of the range move it by a row, so a step can walk the whole data.
  Each new range is said in the live region ("Mar–Aug").

While zoomed, Reset zoom (`zoomResetLabel`) joins the controls, before the
table toggle. It moves focus to the focus surface before it goes, so focus is
never dropped to the page.

**Keyboard.** The strip lives inside the plot box, which is `aria-hidden`, so
its handles are not tab stops: Unovis' Brush has no keyboard support, and a
pair of focusable handles inside a hidden subtree would be focusable but
unnamed. The keyboard path is the focus surface's keys and Reset zoom, which do
everything the handles do. The hint names the keys
(`CHART_TEXT.zoomKeyboardHint`) unless `keyboardHint` is given.

**What follows the range.** The axes, the crosshair, the readouts and the
keyboard steps work within it: the zoomed plot is the same renderer given the
rows in range. The table keeps every row, as it does for hidden series: it is
the data, not the view. The figure grows by the strip's 48px
(`ZOOM_STRIP_HEIGHT`), so `height` stays the plot's.

**`window`.** Without `zoom`, `window` is unchanged. With it, the window is
where the chart starts: a null range draws the last `window` rows and follows
live rows as they arrive, while the brush and the table reach every row. A
range the reader picks holds still; Reset zoom goes back to the window.

**Cost.** `@ui-organized/charts-core/zoom` is its own entry, and each library
loads it with `import()` the first time a chart turns `zoom` on, so a page
whose charts never zoom never fetches Brush or the range code (about 9 KB
gzip). The chart's first draw waits for it, so a zooming chart never draws
twice. The core smoke reports the chunk beside the budget and leaves it out.
The renderers are untouched: `zoom/zoomable.ts` wraps any index-axis renderer,
slicing its rows and offsetting its keyboard steps, and a range change redraws
without motion so the plot moves with the brush.

### References and the zero line

`references` on a line, area, bar or dot chart marks values to read the data
against: a line at one value (`{ label: "Target", value: 150 }`) or a band
between two (`{ label: "Normal range", from: 80, to: 120 }`). They sit on the
value axis, unless `axis: "index"` puts them at index values, written as the
rows hold them: a category, a date or a number.

- **Lines are dashed, gridlines solid**, so a reference reads as a threshold
  and a gridline as the scale: 1px in the axis colour, dashed 4/4. A band is a
  6% tint of the content colour (`--chart-band`), drawn over the marks: drawn
  under bars, the 2px surface gaps between them showed through as outlines.
  Neither takes the pointer, so a hover still reaches the marks under them.
- **Labels never sit on the data.** A value-axis reference is named in a gutter
  right of the plot, as wide as its longest label; an index one in a row above
  the plot. Each is reserved only when a reference needs it. A label has a
  halo in the surface colour, for a band's label inside its tint.
- **Every value-axis reference is on the plot**: the axis stretches to reach a
  target above the data. An index reference with no row to sit on (a category
  no row has) is left off the plot.
- **The table lists them.** Each is a row of the table's `<tfoot>`, its label
  as the row header and its place written as the axis writes it ("$32,000",
  "Jun–Aug"), so the table still holds everything the plot shows.

When the value axis runs from below 0 to 0 or above, a solid 1px line in the
axis colour marks 0, so negative values read as falling below a baseline. It
comes and goes with the data, and is not a reference: the table does not list
it.

Both are drawn by `renderers/reference-parts.ts`, which the XY renderer and
the dot chart's share: `referenceParts` turns the placed references into
Plotbands, Plotlines and the room their labels need, and `zeroLinePart` the
zero line.

### Bar and area layouts

`layout` says how a bar or area chart's series share a row.

| Chart | `layout`            | Draws                                                  |
| ----- | ------------------- | ------------------------------------------------------ |
| Bar   | `grouped` (default) | Side by side                                           |
| Bar   | `stacked`           | Added into one bar, rounded only at the stack's end    |
| Bar   | `expanded`          | Stacked to 100%, on a percent axis                     |
| Bar   | `diverging`         | Either side of 0, for answers on a scale               |
| Area  | `overlap` (default) | A light wash under each line, from 0                   |
| Area  | `stacked`           | Solid bands, one on another                            |
| Area  | `expanded`          | Solid bands stacked to 100%                            |
| Area  | `stream`            | Solid bands around a moving centre line, no value axis |

- **A layout is only what it hands Unovis.** StackedBar and Area stack
  positive values up from a `baseline` and negative ones down, so `stackOf`
  (`renderers/xy.ts`) decides the accessors and the baseline and nothing else:
  shares for `expanded` (of the values' sizes, so a negative value takes its
  share below 0), a baseline below 0 for `diverging`, and d3's wiggle offset
  for `stream` (`stackSeries`, with the series that peak earliest in the
  middle). The crosshair gets the same accessors and baseline, so its dots sit
  on each band's top.
- **A stacked area is solid.** The overlapping layout's 10% wash, stacked,
  mixed each band into the one under it as grey, so stacked areas fill at full
  opacity with a 2px gap in the surface colour between bands, as stacked bars
  have (`.chart__solid-area`), and the legend keys them with squares.
- **Diverging bars take the diverging scale.** The first half of the series sit
  below 0 and the rest above; with an odd count, the middle series straddles 0,
  half each side. Their colours are `--color-chart-div-*` steps spread by place
  (five series take 1, 3, 5, 7 and 9), so the middle answer is the grey
  midpoint. A series' side and colour come from its place among all the series,
  hidden ones too, so hiding one never moves another across 0. The axis is
  symmetric and counts away from 0 both ways: "50% 0% 50%".
- **Expanded charts read as shares.** The axis is in percent, the readout gives
  each value with its share ("6,005 (43%)"), and the table keeps the values.
- **A stream has no value axis.** Its baseline moves, so a band's height has
  no fixed 0 to be read against; the readout and the table have the values.
- **`valueLabels` on a bar chart** names each bar's value 4px past its end, in
  the caption type at emphasis weight with a surface-colour halo; stacked, each
  stack's total. Labels that would overlap are left out, the first one kept,
  and the value axis makes room for the rest. There are none on `expanded`
  (every stack ends at 100%) or `diverging` bars. `LabelledGroupedBar` and
  `LabelledStackedBar` (`custom/bar-labels.ts`) are Unovis' own bars with a
  `_render` that draws the labels after the bars, so labels move with the
  bars' transitions.

Unovis hands a StackedBar's tooltip the stacked record (`{ datum, … }`), not the
row, so the bar trigger reads the row from `datum`; a grouped bar gets the row
itself.

### Line options

Five props turn a line chart into the gallery's other line types.

| Prop        | Draws                                                     | Type        |
| ----------- | --------------------------------------------------------- | ----------- |
| `points`    | A dot at every value                                      | Slope, Bump |
| `endLabels` | Each series named, with its last value, at its line's end | Slope, Bump |
| `yReverse`  | The value axis run downwards, least value at the top      | Bump        |
| `window`    | Only the last `window` rows                               | Live line   |
| `bands`     | A range around a series' line, as a tint of its colour    | Uncertainty |

- **Points, end labels and bands are drawn by the line itself.** `MarkedLine`
  (`custom/line-marks.ts`) is Unovis' Line with a `_render` that draws them
  after the lines, from the line's own scales, accessors and curve, so they
  move with its transitions and a hidden series takes them with it. Each
  carries its series' key, so the legend's highlight sets them back with their
  line.
- **Points** are 8px dots in the series' colour inside a 2px ring in the
  surface colour, as the crosshair's markers are. Neither points nor end labels
  take the pointer: the crosshair reads the whole row.
- **End labels** name a series in the secondary text colour and its last value
  in the primary one at emphasis weight, never in the series' colour: the dot
  beside the label says which line it is. Labels that would overlap are moved
  apart around where they want to be (`spreadLabels`), never left out, since
  each names a whole line; the legend stays. The plot's right margin makes room
  for the widest label, and its top and bottom for half a label, so a series
  ending on the plot's edge keeps its label whole: Unovis clips each component
  to the plot area. A value-axis reference's label moves out past the end
  labels.
- **`yReverse`** sets Unovis' `yDirection` to `south`. With `yDomain` set to the
  ranks' ends, and `valueFormat` writing them as ranks, it draws a bump chart
  with first place at the top.
- **`window`** keeps the last rows (`windowRows`), in the plot, the readout,
  the keyboard's steps and the table alike, so a live chart keeps a fixed span
  as rows arrive. A chart that updates on its own needs a control beside it to
  pause the updates (WCAG 2.2.2); the Live story starts paused.
- **`bands`** reads each band's bounds from two fields of each row
  (`ChartSeriesBand`: `series`, `lower`, `upper`, `label`). Each is drawn under
  every line at 16% of its series' colour, with d3's `area().defined()`, so a
  row missing a bound leaves a gap; Unovis' Area has no `defined` and would draw
  it down to 0. The value axis takes in the bounds. The readout lists a band
  as a row after its series' ("80% interval", "$26,178–$31,778"), and the table
  gives it a column after its series'. Only line charts draw bands.

### Donut shapes and bar sparklines

A donut chart takes two props, and a sparkline one more variant.

| Prop                      | Draws                                                  | Type       |
| ------------------------- | ------------------------------------------------------ | ---------- |
| DonutChart `shape="pie"`  | Wedges that meet at the centre, with no text in it     | Pie        |
| DonutChart `angle="half"` | The top half of the ring or pie, flat side on the foot | Half donut |
| Sparkline `variant="bar"` | A column per value, from 0                             | Sparkline  |

- **A shape is only what it hands Unovis' Donut.** A pie is `arcWidth: 0`, and
  `centerValue`/`centerLabel` are dropped, since there is no hole to hold them.
  A half is Unovis' own `DONUT_HALF_ANGLE_RANGE_TOP`: Donut lays out a half
  only when `angleRange` is exactly one of its half ranges, and then takes
  the plot's whole height as the radius, so a half donut is twice the size of a
  full ring of the same height, with its centre on the plot's foot. Shape and
  angle are config, not structure, so changing either redraws the same mount.
- **The readout, the keyboard, the table and the legend are the donut's.** A
  slice's share is still of the whole, and the keyboard still steps through
  the slices in table order, whichever shape draws them.
- **A bar sparkline is a GroupedBar,** in the sparkline's container: grown
  from 0, where a line's scale would set the least value on the floor, capped
  at a bar's width with a bar chart's gap between columns, and rounded at the
  top by the theme's bar radius, which Unovis clamps to half a thin column's
  width. The 2px surface-coloured stroke that parts touching bars is off for
  sparklines (`vis.css`): one series never touches, and on a thin column the
  stroke would eat its colour. Switching between a line and columns remounts,
  since the marks differ.

### Scatter and bubble charts

`ScatterChart` draws a point per row, placed by two of its fields. A third
makes it a bubble chart, and a fourth sorts the points into groups.

| Prop    | Does                                                                  | Type    |
| ------- | --------------------------------------------------------------------- | ------- |
| `x`     | Places each point across: numbers, dates, or categories               | Scatter |
| `y`     | Places each point up: numbers                                         | Scatter |
| `size`  | Sizes each point, so its area is in proportion to the value           | Bubble  |
| `group` | Colours each point by its group, with a legend entry for each group   | Scatter |
| `index` | Names each point, in its readout and as its row's header in the table | Scatter |

Each field takes a name (`xLabel`, `yLabel`, `sizeLabel`, `groupLabel`), used
on its axis, in the readout and in the table, and a format: `xFormat` for x
(number or date options), `valueFormat` for y, `sizeFormat` for the size.
`xDomain` and `yDomain` fix either end of an axis.

- **Unovis' Scatter draws the points, between two value axes.**
  - Each axis is rounded out to a tick and titled with its field's name.
  - A date axis is not rounded.
  - Categories sit at whole positions in first-seen order, half a step in
    from each edge.
  - Either axis draws a zero line where its domain crosses 0.
  - A point outside a fixed domain is not drawn, and the keyboard skips it.
    Unovis culls points past the plot's edge on its own, so the two agree.
- **Points are 10px.** Bubbles run from 4 to 32px across. Each size is set
  against the largest value in the data, hidden groups included, so hiding a
  group never resizes the rest.
  - Bubbles are drawn largest first, so a small one is never covered by a
    large one.
  - Every point has the 2px ring in the surface colour that parts overlapping
    marks.
  - Unovis doesn't re-order points when the data changes, so `OrderedScatter`
    sorts them after each render.
- **The pointer reads the point nearest it, not only the one under it.** Points
  are small and often close, so the readout goes to the topmost point under the
  pointer, else the nearest within 16px. The rest are set back to 35% while it
  shows.
  - The Unovis Tooltip is handed no triggers (`PlacedTooltip`), since it hides
    itself whenever the pointer leaves one; the hover is entirely ours.
  - A click pins the readout and Escape releases it, as on the other charts.
- **The keyboard steps through the points in the table's order.** That is the
  data's order, skipping hidden groups.
  - The readout is headed by the point's name. Without an `index`, it is
    headed by its group, or by its y field when there are no groups.
- **The table has a row for every row of a shown group, missing values
  included.** Nothing the plot can't place is lost.
  - A named point's row is headed by its name, then x.
  - An unnamed point's row is headed by its x.
  - y, the size and the group follow, each written as the readout writes it
    (`pointsTable`).
- **A group's legend entry hides it, and pointing at the entry sets back every
  other group.** The scatter adds `point` to the legend's key shapes. With no
  `group`, there is one series, named for y, and no legend.

#### Hexbin

`variant="hexbin"` counts the points into hexagons instead of drawing each
one, for more points than can be read one by one: a thousand deliveries'
distance and time. Each hexagon is coloured by how many points fall in it.

- **The marks are ours: `HexagonMarks` (`src/custom/hexagons.ts`), an
  `XYComponentCore`**, over `hexbin` in `src/stats/hexbin.ts`. The renderer
  (`src/renderers/hexbin.ts`) takes over from Unovis' Scatter when the
  variant is set and `x` holds numbers. A date or category `x` still draws
  points.
- **Hexagons are tiled in the axes' units, not in pixels.** The table is
  built before anything is laid out, so it must list the same cells the plot
  draws at any width. The plot's domains are the scatter's, rounded out to
  ticks, or fixed by `xDomain` and `yDomain`. `hexbinColumns` (20 by default)
  sets how many hexagons fit across, and the rows follow from it.
  - Hexagons are regular on a plot 2.5 times as wide as it is tall, the shape
    of a chart in a card, and stretch with any other shape.
  - A hexagon on the plot's edge runs past it and is clipped there.
  - A point outside a fixed domain is not counted, as the scatter draws none.
  - `hexbin` puts each point in the hexagon whose centre is nearest, compared
    in pixels. d3-hexbin compares in grid units, which stretch x and y
    differently, and so misplaces some points near a corner.
- **Colour is the count, on the 7 sequential steps**, in equal bins from the
  fewest points any hexagon holds to the most (`scaleColorVar`). The frame's
  scale legend shows the same steps in place of the groups' legend, named by
  `countLabel` ("Count"). Each hexagon has a 2px stroke in the surface
  colour, so neighbours are parted by 2px, as stacked bars are.
- **`size` and `group` are left out.** A hexagon's colour already carries
  its count, and splitting it by group would need a hexagon per group.
- **The pointer reads the hexagon under it.** It rings the hexagon in the
  body's text colour and leaves the rest as they are, since every hexagon is
  a count, as the heatmap's cells are. The readout is headed by the
  hexagon's extent across and up, and gives its count.
- **The keyboard steps through the hexagons in the table's order**: row by
  row from the top, left to right, empty hexagons skipped.
- **The table** has a row per hexagon with points in it, headed by its
  extent across. Its extent up and its count follow. An extent is the
  hexagon's span along that axis, kept inside the plot, so a row's extents
  overlap the next row's, as the hexagons interlock. Each extent is written
  to the place that tells one hexagon's edges from the next.

### Dot charts

`DotChart` compares values across categories with a dot for each, in a row per
category. Its `variant` sets how the dots are joined:

| `variant`       | Draws                                                            | Type     |
| --------------- | ---------------------------------------------------------------- | -------- |
| `dot` (default) | The dots alone, every series' on its row's line                  | Dot plot |
| `lollipop`      | Each dot on a stem from 0, two or more series side by side       | Lollipop |
| `dumbbell`      | The dots, joined by a bar from the row's least value to its most | Dumbbell |

It takes the XY charts' props (`data`, `index`, `series`, `yDomain`, `grid`,
`references`, the formats), plus `orientation`. The default, `horizontal`,
lists rows down the plot in the data's order, so long category names read on
one line; `vertical` puts them across.

- **The marks are ours: `DotRows` (`src/custom/dots.ts`), an
  `XYComponentCore`.** Unovis has dots (Scatter) but no stems or connectors,
  and a row's dots, stems and bar need to be one group for a step to pick out.
  - Each row is a `g.chart__dot-row` of `line`s under `circle`s. The renderer
    gives the container both domains outright, so the component takes no part
    in them, and it is not clipped: a dot on the axis' end is drawn whole.
  - Rows sit at whole index positions, the index domain runs half a step past
    the first and the last, and the index axis names each row.
- **The axis starts where the values do, except for a lollipop.** A dot plot
  and a dumbbell are read by position, so their value axis is rounded out
  around the data. A lollipop's stems are lengths, so its axis includes 0 and
  the stems start on the axis line. References stretch the axis as on the
  other XY charts, and a value outside a fixed `yDomain` is not drawn.
- **Marks:** dots are 10px with the 2px surface ring, as a scatter's are.
  Stems are 2px in their series' colour; with two or more series a row's
  lollipops sit side by side, as grouped bars do, within four fifths of the
  row's step. A dumbbell's bar is 4px, rounded, in the gridline grey, under the
  dots: a span, not a series. A dot plot draws a gridline along each row.
- **The pointer reads a whole row.** Anywhere along a row reads all of its
  values, in series order, and the other rows step back to 35%. The readout is
  placed on the row's group through the same `PlacedTooltip` the scatter uses.
  - A click pins it and Escape releases it; the keyboard steps through the
    rows in the table's order.
- **The table is the XY charts'** (`chartTable`): a row per category, a column
  per series, missing values written as the readout writes them.
- **The legend** hides a series and, under the pointer, sets back the others'
  dots and stems across every row. Its key shape is `point`.

### Composed charts

`ComposedChart` draws bars, lines and areas over one index, for measures read
together: sessions as bars, with the share that converted as a line. Each
series says how it is drawn (`type`: `bar`, `line` or `area`) and, with
`axis: "secondary"`, that it is read against the second value axis on the
right ([A second value axis](#a-second-value-axis)).

It takes the XY charts' props (`data`, `index`, `series`, `yDomain`, `grid`,
`references`, the formats), plus `curve` for its lines and areas,
`secondaryValueFormat` for the right axis and its series, and
`secondaryAxisLabel`.

- **Zeros.** An axis with a bar or an area on it starts from zero, and the
  left one does whenever either axis has one. When both start from zero their
  zeros share a gridline, so a bar on either axis grows from the same line.
  A right axis of lines alone is rounded out around its data, as a line
  chart's is.
  - A right axis whose bars or areas go below zero while the left's don't
    widens the left axis below zero by the same share, so the zeros still
    meet.
  - `yDomain` fixes the left axis; the right one is still chosen to share its
    gridlines.
- **Bars** on either axis are grouped side by side within each index value, as
  a grouped bar chart's are. Lines and areas are drawn over them.
- **References** are read against the left axis, and stretch it as on the
  other XY charts. A level line's label goes in a gutter between the plot and
  the right axis: the right axis keeps its place and the plot narrows.
- **The legend says which axis.** A series on the right is named "Conversion
  rate (right axis)"; `secondaryAxisLabel` changes the words in brackets. Its
  key is a square for bars and a line for lines and areas.
  - In a legend with both kinds of key, every label sits on its own text
    baseline (`legend.css`). An inline-flex button takes its baseline from its
    first item, the empty key, and the two keys' heights differ. Other
    charts' legends keep the old alignment for now, because applying it
    everywhere moves every legend and plot up 3px and changes every chart
    baseline. That waits for its own rebaseline PR.
- **The readout, the live region and the table** give each series in its own
  format: a series on the right axis falls back to `secondaryValueFormat`, then
  to `valueFormat`. The keyboard steps through the index values in table order.

### Waterfall charts

`WaterfallChart` shows how a starting value becomes a final one, a step at a
time: revenue down to operating profit, or a month's cash from its opening
balance to its closing one. Each row of `data` is a step. `value` holds its
change, and a row where the `total` field is true is a total, a subtotal or
the result.

- **The marks are ours: `WaterfallSteps` (`src/custom/waterfall.ts`), an
  `XYComponentCore`**, built as `DotRows` is: the renderer sets both domains,
  steps sit at whole index positions, and the marks are not clipped.
  - A change is a bar from where the running total stood to where it leaves
    it. A total is a bar from 0 to the running total. A total with a value of
    its own sets the running total to it first, so an opening balance is a
    total, not an increase from 0.
  - A thin line in the axis colour joins each bar's end to the next bar, at the
    running total between them.
  - `orientation="horizontal"` lists the steps down the plot, so long names
    read on one line.
- **Colours are by kind, not by step.** Increases take palette slot 1,
  decreases slot 2 and totals the Other grey, never the status hues. A
  change's label carries its sign, so a step's kind never rests on colour
  alone.
- **Value labels** (`valueLabels`, on by default) sit past each bar's end: a
  change with its sign, a total as it is. A label that would overlap one
  already placed is left out, as the readout and the table still give it.
  - The plot leaves room past an end of the value axis only for a label that
    would not fit inside it, judged against a small plot. Elsewhere the plot's
    edge stays on the axis' end, so the axis line is the baseline totals stand
    on.
  - When a label does need room below 0, the zero line is drawn and the axis
    line is not.
- **The value axis covers every step, shown or hidden**, and always includes 0,
  so hiding a kind from the legend moves nothing. `yDomain` fixes it.
  References stretch it as on the other XY charts.
- **The pointer reads the step at it**, anywhere along the step's column,
  and the other steps step back to 35%. A change's readout gives the change
  and the running total after it; a total's gives the total. A click pins it,
  and the keyboard steps through the steps in table order.
- **The legend** keys the kinds the data has (Increase, Decrease, Total, or
  the words `increaseLabel`, `decreaseLabel` and `totalLabel` give). It hides a
  kind's bars and, under the pointer, sets back the others.
- **The table** lists every step, whatever the legend hides: its change, and
  the running total after it (a total's change is a dash).

### Funnel charts

`FunnelChart` shows how many reach each stage of a process: visits to sign-ups
to paid plans, or a hiring pipeline. Each row of `data` is a stage, in the
order people pass through them, and `value` holds how many reached it.

- **The marks are ours: `FunnelStages` (`src/custom/funnel.ts`), an
  `XYComponentCore`**, built as `WaterfallSteps` is.
  - Each stage is a bar centred on one middle line, its length in proportion
    to its value, so the whole narrows like a funnel. The value axis runs from
    minus half the largest value to plus half and is not drawn, as a centred
    bar's ends are not values.
  - A band joins each stage to the next, a gap's width clear of both bars and
    in from each end by the rounding, so it meets their straight edges. A bar
    too short to have a straight edge meets the band along half its length,
    so two thin stages are still joined.
  - `orientation="vertical"` runs the stages across, for a few short names.
- **One colour.** Every stage takes palette slot 1, and its band the same at
  16%. A funnel is one series, so `legend="auto"` leaves the legend out.
- **Labels.** `valueLabels` (on by default) writes each value past its bar's
  end. `conversionLabels` (on by default) writes the share of the stage before
  in the band, on the middle line, over a surface halo.
  - A share that doesn't fit between its bars is left out, and so is a value
    that would overlap another. The readout and the table still give both.
  - The plot leaves room past the bars' ends only for a label that would not
    fit beside its bar, judged against a small plot, as the waterfall does.
- **Two shares per stage.** Its conversion is its share of the stage before;
  its overall share is of the first stage. The first stage has no conversion,
  nor does a stage after one nobody reached. A missing or negative value draws
  as 0.
- **The pointer reads the stage in its row**, anywhere along it, and the other
  stages step back to 35%. The readout gives the value, the conversion and the
  overall share. A click pins it, and the keyboard steps through the stages in
  table order.
- **The table** lists each stage's value, conversion and overall share, under
  `valueLabel`, `conversionLabel` ("Conversion") and `overallLabel`
  ("Overall").

### Candlestick charts

`CandlestickChart` shows how a price moved in each period: a share, a currency
or a commodity, by day, week or month. Each row of `data` is a period, in
order, holding its `open`, `high`, `low` and `close` (fields of those names
unless the props name others).

- **The marks are ours: `Candles` (`src/custom/candles.ts`), an
  `XYComponentCore`**, built as `WaterfallSteps` is.
  - Each candle is a body from the open to the close and a wick from the low
    to the high, which stops at the body's edges so a hollow body stays empty.
    An unchanged period (a doji) draws as a line a stroke thick.
  - Candles sit evenly in the data's order, so a market's closed days leave
    no gaps, and a row missing any of its four values has no candle but keeps
    its place.
  - A body takes 60% of its room, at most 16px. Narrower than 5px it has no
    room inside its outline, so a rise is filled too: colour, the readout and
    the table still say which.
- **Rises are hollow, falls filled,** in palette slots 1 and 2: a polarity in
  the palette's first pair, never the status colours, with hollow against
  filled saying the same without colour. The legend keys them `Up` and `Down`
  (`upLabel`, `downLabel`) with matching keys, an outlined square and a filled
  one, and hides either.
- **The value axis starts where the prices do,** not at 0: prices are read
  against each other. Whole ticks drop a currency's cents ("$190"), and the
  readout and the table keep them. The index axis names every period while
  eight fit, then every 2nd, 5th, 10th… period.
- **The pointer reads the candle in its column**, anywhere along it, and the
  others step back to 35%. The readout gives the kind with the period's change,
  then its four prices. A click pins it, and the keyboard steps through the
  candles in table order.
- **The table** lists every period's four prices, whatever the legend hides;
  a period missing any is a row of dashes.

### Distribution charts

`DistributionChart` shows how the values of one measure spread within each
group: reply times by day, or delivery times by warehouse. Each row of `data`
is one value. `index` names its group and `value` holds the number. Groups
come in the order they first appear. `variant` picks the drawing: `box` (the
default), `violin`, `ridgeline` or `beeswarm`.

- **The marks are ours: `DistributionMarks` (`src/custom/distribution.ts`), an
  `XYComponentCore`**, built as `WaterfallSteps` is. Unovis' Boxplot takes
  quartiles as given but draws no dot past the whiskers, and nothing in Unovis
  draws a violin, a ridge or a swarm, so one component draws all four from one
  geometry for a group's column.
  - **Box.** A box from the first quartile to the third, tinted at 16% with a
    2px edge, the median across it, whiskers out to the furthest value within
    1.5 × IQR, capped, and a dot for each value past them, dodged so equal ones
    sit side by side.
  - **Violin.** The group's density, mirrored, trimmed to its least and most
    value, with a 4px bar from the first quartile to the third and the median
    as a hollow dot on it. Every violin shares one density scale, so each
    encloses the same area.
  - **Ridgeline.** A row per group down the plot, values across, each ridge an
    area on the surface colour (so a ridge hides the one behind it), tinted at
    24% under a 2px line. The tallest ridge rises a row and a half, into the
    row above. A ridge runs three bandwidths past its group's least and most
    value, not across the whole axis. Rows are at least 32px, so the model
    makes the plot taller than `height` when the groups need it.
  - **Beeswarm.** A dot per value, placed by `dodge`. A swarm wider than its
    column is drawn narrower, its dots overlapping, rather than into its
    neighbours.
  - Box, violin and beeswarm stand upright, groups across. The value axis is
    rounded out to a tick, so it starts at 0 only when the values do.
- **One colour.** Every group takes palette slot 1: one measure, so one hue,
  each group named by the index axis. `legend="auto"` leaves the legend out.
- **Every number drawn is one the table gives.** Quartiles, whiskers and
  outliers come from `boxSummary`, and the shapes from `kernelDensity` on a
  fixed grid with Silverman's bandwidth.
- **The pointer reads the group under it**, anywhere along its column (or its
  row, on a ridgeline), and the other groups step back to 35%. The readout
  gives the group's count, least value, quartiles, median, most and how many
  outliers it has. On a beeswarm the pointer reads the dot nearest it, and the
  other dots step back. A click pins the group. The keyboard steps through
  the groups in table order.
- **The table** lists each group's Count, Min, Q1, Median, Q3, Max and
  Outliers. `summaryLabels` renames them, in the table and the readout.

### Radar charts

`RadarChart` compares a few items scored on the same measures: releases rated
on speed, support and price, or plans on what each includes. Each row of
`data` is a measure, a spoke clockwise from the top, and each series an item,
drawn as a polygon through its values.

- **The marks are ours: `Radar` (`src/custom/radar.ts`), a `ComponentCore`**
  in a SingleContainer, the component the Wave 0c spike built. The geometry it
  shares with the radial chart (spoke angles, the rim's layout, sectors, where
  names sit) is in `src/custom/polar.ts`.
  - Each series is a closed polygon: a 2px line in its colour over a 10% wash,
    as an area chart draws one. A missing value draws at the centre.
  - Rings fall on the ticks a value axis would draw over the same data, from 0
    at the centre, with their values beside the top spoke over a surface halo.
    `max` fixes the outer ring, such as 5 for a score out of 5.
  - Spoke names sit beyond the rim, anchored away from the centre; the rim
    shrinks to leave room for the widest.
- **The pointer reads the spoke nearest it**, anywhere in its sector, with
  every series' value, and the sector's points show. A click pins it, and the
  keyboard steps through the spokes in table order.
- **The legend** keys each series with a line. It hides a series' polygon and,
  under the pointer, sets back the others; colours stay with their series.
- **The table** is the line chart's: a row per spoke and a column per series
  shown.

### Radial charts

`RadialChart` puts values round a clock face: each row of `data` is a spoke,
clockwise from the top, so a cycle such as the hours of a day or the months of
a year reads as it turns, and the last row sits beside the first.

- **The marks are ours: `Radial` (`src/custom/radial.ts`), a `ComponentCore`**
  in a SingleContainer, sharing the radar's polar geometry
  (`src/custom/polar.ts`). Unovis' `CircularBar` was read and passed over: it
  draws one series of petals with no rings, ticks or sectors to step through.
  - `variant="bar"` (the default) puts each row's series side by side in its
    wedge, growing out from a hole a fifth of the radius wide, so a full dial's
    narrow inner ends keep room. d3's `arc` keeps a 2px gap between two bars
    the same width all the way out, and rounds their corners as a bar chart's.
  - `variant="line"` closes a 2px line per series round the dial; `"area"`
    adds the area chart's 10% wash.
  - Rings fall on a value axis' ticks, with their values beside the top spoke,
    thinned to every second or more where the rings crowd, counted in from
    the rim so its value is always written. `max` fixes the rim.
  - Row names sit beyond the rim, thinned to every second spoke or fewer where
    they would crowd, so a small dial of 24 hours names every second hour.
- **The pointer reads the row whose wedge it is in**, with every series'
  value. The row's bars keep their colour while the others step back to 35%,
  or a line's points show. A click pins it, and the keyboard steps through
  the rows in table order.
- **The legend** keys bars with a square and lines with a line. It hides a
  series and, under the pointer, sets back the others.
- **The table** is the bar chart's: a row per spoke, a column per series.

### Gauge charts

`GaugeChart` reads a value against its maximum, as a ring filling its track.
Each row of `data` is a ring, the first outermost: `value` names its value and
`max` its maximum, either a number for every ring or the field holding each
ring's own goal (100 where a row has none).

- **The engine is Unovis' `RadialBar`**, subclassed as `GaugeRings`
  (`src/custom/gauge.ts`) in a SingleContainer. `CircularBar` was read and
  passed over: it draws petals round a centre, not rings against a goal.
  - `shape="arc"` (the default) sweeps three quarters of a turn, open at the
    foot, as a dial reads one value. `shape="ring"` sweeps a whole turn, for
    up to four concentric rings, each filling toward its own goal.
  - Each ring's width follows the space, worked out from the radius Unovis
    will fit before it draws: a single ring takes 18% of the radius (10 to
    24px), several share half of it (8 to 20px each), a space step apart.
    Ends are round.
  - The track is the gridline grey; a value past its maximum fills the track
    and no more, and a missing value leaves it bare.
  - A single ring names itself in the middle, its value leading in the
    donut's type; `centerValue` and `centerLabel` replace them.
- **The pointer reads the ring under it, or its bare track**, with its value,
  maximum and share. The others step back; a click pins it, and the keyboard
  steps through the rings from the outside in.
- **The legend** shows for two rings or more, keyed with a square. It hides a
  ring (the rest close up, their colours kept) and, under the pointer, sets
  back the others.
- **The table** is a row per ring shown, with its value, maximum and share
  (`valueLabel`, `maxLabel`, `shareLabel`).

### Histogram charts

`HistogramChart` shows how one measure's values are spread: what each order
came to, or how long each request took. Each row of `data` is one value, read
from its `value` field. A `group` field splits the values into two to four
groups, coloured by palette slot in the order they first appear and named in a
legend that hides them. `variant` picks the picture: `"histogram"` (the
default) counts the values in each bin as bars, `"density"` smooths them into
a curve per group, and `"ecdf"` climbs a step at each value, from 0 to 100%,
per group.

- **The marks are ours: `HistogramMarks` (`src/custom/histogram.ts`), an
  `XYComponentCore`**, built as `WaterfallSteps` is: the renderer sets both
  domains, and the marks are not clipped.
- **Bins come from `src/stats/bin.ts`.** By default they come from the data
  (`"auto"`, the larger count of Freedman–Diaconis and Sturges, on d3's round
  edges). `bins` is the one prop that changes them: a number asks for about
  that many, and `{ width }` sets their width, on multiples of it. The bins are
  worked out over every value, hidden groups' too, so every group shares the
  same edges and hiding a group moves none of them.
- **A histogram's bars touch.** A bin is a continuous span of the value, so
  its bar meets the next one with only the 2px surface gap between, top
  corners rounded. The value axis counts in whole numbers, up to the tallest
  bin of the groups shown.
- **How groups combine depends on the variant:**
  - Bars **stack**, first-seen at the foot, 2px apart. Each bin's height is
    then its total, so the shape of all the values still reads. Overlapping
    bars would hide each other, and bars side by side would break the bins
    into columns that no longer touch.
  - Densities **overlap**. Each curve has an area of 1 whatever its group's
    size, so their shapes compare directly, and a stacked density means
    nothing. Each curve has a 30% fill under a 2px line, with every fill drawn
    below every line.
  - ECDFs **overlap**, since each line runs from 0 to 100% of its own group,
    and stacking shares would run past 100%.
- **The density** is a Gaussian kernel density (`kde.ts`), with Silverman's
  bandwidth for each group unless `bandwidth` sets one for all. It is read on
  a fixed grid, four points to a bin, so a point falls on every bin's middle.
  The curve runs past the data by about three bandwidths, in whole bins, but
  never below 0 when no value is (nor above it when none is). Order values
  can't be negative, so the curve doesn't claim they can. The axis is density
  per unit of the value, written to about three digits of the peak.
- **The ECDF** (`ecdf.ts`) steps up at each value, to the share of the group
  at or below it, and its axis runs from 0% to 100%.
- **Rows are the bins, whatever the variant.** The table, the keyboard and the
  readouts all use them, so the table checks the picture row by row. It also
  keeps the steps few: never every value, nor every point on a curve's grid.
  - A histogram's row is the bin's span and each group's count.
  - A density's row is the bin's middle and each group's density there.
  - An ECDF's row is the bin's upper edge and each group's share at or below
    it.
- **The pointer** reads the bin under it, anywhere in the bin's column, and
  sets the other bins back to 35%. Over a curve it reads the row nearest the
  pointer, marked by a hairline in the axis colour and a dot on each curve. A
  click pins it, and the keyboard steps through the rows in table order.
- **Labels.** `valueLabel` names the value axis and the table's first column.
  `measureLabel` names the other axis and the readout's single series. It
  defaults to the variant's own word: Count, Density or Share at or below.
- **The legend** keys a group as a square for bars or a line for curves.
  `legend="auto"` shows it from two groups up. A grouped histogram's table has
  no total column. The total is the bin's height on the plot, so another
  column would need its own label prop for little gain.

### Sankey charts

`SankeyChart` shows how much flows from each thing to the next: visits from
where they came from to the page they landed on, and on to an order or not.
Each row of `data` is a flow. `source` and `target` name its two ends and
`value` holds how much. The nodes are the names the rows give.

- **The marks are Unovis' `Sankey`**, subclassed as `ChartSankey`
  (`src/renderers/sankey.ts`) only to class its nodes, labels and flows and to
  give each flow an anchor at its middle for the keyboard's readout.
  - Its layout is d3-sankey, run for a fixed 32 iterations, so the same rows
    lay out the same way every time. `nodeOrder` lists names in the order each
    column should keep; names not listed follow, as first seen. Without it,
    the layout orders each column.
  - Each node is a bar as tall as the larger of what flows in and what flows
    out. Each flow is a band as wide as its value.
  - The duplicate d3-array@2 and d3-shape@1 that Unovis' Sankey brings are in
    the `all` budget only: the core apps never import it.
- **Flows left out.** A row with no source or target, the same name at both
  ends, or no value above 0 is left out. So is a flow back to a node it
  started from, directly or through others: d3-sankey cannot lay out a loop.
  Unovis has nothing left to warn about, so the console stays quiet. The table
  lists only the flows drawn.
- **Colours are by node.** Each node takes the next palette slot in the order
  the rows first name it, source before target, and the Other grey past the
  fourteenth. A flow takes its source's colour at 40%.
- **Labels.** Each node's name sits beside its bar, over a surface halo: to
  its left in the plot's left half, to its right in the right half, so the
  outer columns' names sit outside the flows. A name too long for its
  room is cut at its end, and one that would overlap the one above it is left
  out; under the pointer either is shown in full.
- **No legend by default.** Every node is named on the plot, so a legend would
  restate it. `legend={true}` lists the nodes, none of them hideable, since a
  flow needs both its ends.
- **The pointer reads what is under it.** A node's readout gives its totals in
  and out (`inLabel`, `outLabel`; a side with nothing is left out). A flow's
  gives "source → target" and its value. The other flows step back while one
  is picked out. A click pins it, and the keyboard steps through the flows in
  table order, with each readout at its flow's middle.
- **The table** lists each flow: its source (`sourceLabel`), target
  (`targetLabel`) and value (`valueLabel`), built by `flowTable`
  (`src/tables/flow.ts`).

### Tree charts

`TreeChart` shows how things nest: teams under the team they report to, pages
under their sections. Each row of `data` is a node. `index` names it and
`parent` (default `"parent"`) names its parent's row; a row with no parent is a
root, and more than one root makes a forest. `value`, when given, is a number
for the readout and the table.

- **The rows become a hierarchy in `hierarchyOf`** (`src/hierarchy.ts`), the
  parser every hierarchy chart shares. A row with no name, a name already
  taken, a parent no row names, or a parent that loops back to it is left
  out, with every row under it, and listed in its `problems`; the chart draws
  the rest and never warns. A parent without a value takes its children's
  sum, or its own when that is larger.
- **The marks are our own `Tree`** (`src/custom/tree.ts`), a Unovis component
  like `Geo`, placed by d3-hierarchy's tidy layout. There is no randomness, so
  the same rows lay out the same way every time.
  - `orientation="horizontal"` (the default) runs the levels left to right,
    each node a dot. A parent's name sits to its left and a leaf's to its
    right, so names keep off the links between their own column and the next.
    Each column is as wide as the names it holds need, and spare room widens
    the links.
  - `orientation="vertical"` is an org chart: the levels top to bottom, each
    node a box with its name inside, joined by elbow links. Levels sit no
    further apart than three boxes' height.
- **Names fit or go.** Every name is measured. When the widest don't fit,
  every name is cut at its end to one width, the widest that does, with an
  ellipsis; below a few characters' room they are left out. A horizontal
  tree's name that would overlap the one above it in its column is left out
  too. The readout and the table always give every name in full.
- **One colour.** Every node is the first palette slot and the links are
  hairlines in the axis colour: the shape is the data, so nothing is coloured
  by depth or branch. No legend by default; `legend={true}` shows the one
  series, keyed as a dot or, for an org chart, a square.
- **The pointer reads the node it is on**, or the nearest within reach: its
  parent (`parentLabel`), its level, 1 for a root (`levelLabel`), and its value
  (`valueLabel`). The node is picked out with its ancestors and the links down
  to it, and the rest step back. A click pins it, and the keyboard steps
  through the nodes depth first, each before its children.
- **The table** lists the nodes in the same order: each name
  (`indexLabel`), its parent, its level and, with a `value`, its value.

### Network charts

`NetworkChart` shows who or what is linked to what: people by the reviews
they share, products bought together. Each row of `data` is a node, named by
`index`, with an optional `group`; each row of `links` joins two nodes by
name, `source` to `target`, with an optional `value` for how strong the link
is.

- **Rows that can't be drawn are left out.** A node with no name or a name
  already taken is left out, and so is a link with an end no node has, the
  same node at both ends, or two nodes already linked either way round (the
  first row keeps it). The chart draws the rest and never warns.
- **The layout is d3-force's, run to the end at once.** A fixed 300 ticks of
  link, charge and centring forces, with d3-force's randomness drawn from a
  seeded generator, so the same rows lay out the same way every time and in
  every browser. It is worked out once per rows, in a space of its own, and
  the plot fits that space to its size, stretching one axis up to 1.5 times
  the other to fill a plot of another shape.
- **The marks are our own `Network`** (`src/custom/network.ts`), a Unovis
  component like `Tree`: a line per link under a dot per node. Nodes take
  their group's palette slot. Links are hairlines in the axis colour, from 1px
  to 2.5px wide across the `value`s given.
- **Names go where they fit.** The best-linked nodes are named first, each on
  its dot's outer side (right in the plot's right half, left in its left),
  clear of the links where it can be, else on the inner side, else left out,
  so no name overlaps another name or a dot. The layout narrows, to 60% of the
  plot's width at most, so the outer names fit inside it; a node on the right
  edge would otherwise be named across its own links. The readout and the
  table give every name.
- **Groups are series.** The legend lists them and hides one on a click:
  its nodes and their links go, and nothing else moves. With no `group`,
  every node is the first slot and the legend is left out.
- **The pointer reads the nearest node**: its group (`groupLabel`) and how
  many links it has (`linksLabel`, default "Links"). The node is picked out
  with its neighbours and the links to them, and the rest step back. A click
  pins it, and the keyboard steps through the nodes in the table's order.
- **One table**, a row per node: its group, its link count, and the nodes at
  the other end of its links (`linkedToLabel`), each with the link's value
  when there is one. A link is listed under both its ends, so the table
  holds every link without a second table.

### Heatmaps

`HeatmapChart` shows a value for each pair of two categories as a grid of
cells shaded by the value: sessions by weekday and hour, or change by region
and month. Each row of `data` is one cell, naming its column (`x`), its row
(`y`) and its `value`. Columns and rows take the order their names first appear
in.

- **The marks are ours: `GridCells` (`src/custom/cells.ts`), an
  `XYComponentCore`**, built as `WaterfallSteps` is: the renderer sets both
  domains, cells sit at whole column and row positions, and they are not
  clipped. Unovis' own `Heatmap` fills a GitHub-style calendar from a flat list
  and draws its own labels, left-aligned to the cells, with no value labels.
  - Each cell fills its column and row less a 2px gap, so the surface parts
    neighbours as it parts bars. The column names run along the x axis and the
    row names down the y axis, with no gridlines or axis lines.
  - A missing cell, a pair with no row or a row with no number, is an outline
    in the gridline grey, so it reads as empty rather than low. The table and
    the readout write it "–".
- **Colour is graded, never categorical.** The sequential scale's 7 steps run
  from the least value to the most. `colorScale="diverging"` takes the
  diverging scale's 9 steps instead, mirrored either side of 0, for signed
  values. The steps are equal bins of the domain, and the frame's scale legend
  (`.chart__scale`, see The scales) shows them with the domain's ends and, for
  diverging, its middle. `legend={false}` leaves it out.
- **Value labels** (`valueLabels`, off by default) write each value in its
  cell, where it fits with room around it. On the strong steps (the three
  strongest sequential ones and the outer two at each diverging end) they take
  the inverse text colour, which reads in both themes because those steps are
  the ones furthest from the surface.
- **The pointer reads the cell under it**, outlined in the primary text colour.
  The readout names the row and the column and gives the value under
  `valueLabel`. A click pins it, and the keyboard steps through every cell row
  by row, missing ones included, as the table lists them.
- **The table** is the matrix: a row per row, a column per column, under
  `yLabel` (default `y`).

### Waffle charts

`WaffleChart` shows parts of one whole as a 10 × 10 grid of squares, each a
hundredth of it, so a share reads as a count: 3 squares in every 10. Each row
of `data` is a part, named by `index` and sized by `value`, as a donut's
slices are.

- **The marks are the heatmap's `GridCells`**, with square cells
  (`square: true`) centred in the plot and no axes. The squares fill row by
  row from the top left, part by part in the data's order, so sort the data
  first if size order is what you want.
- **Shares are rounded to whole squares by the largest remainder**
  (`largestRemainder`), so the squares always number exactly 100: each part
  takes its share's whole squares, and those left over go one each to the
  parts with the largest fractions, ties to the earlier part. A negative or
  missing value counts as 0.
- **`total` makes the grid a fixed whole,** for one share against it: 73 of
  100 members renewed. The squares past the parts are left unfilled, an
  outline in the gridline grey as a heatmap's missing cell is, and the rest
  takes part in the rounding, so filled and unfilled still make 100. A total
  below the parts' sum is ignored.
- **Colours and folding are the donut's** (`donutCategories`): palette slots
  in the data's order, and past eight parts the smallest fold into one Other
  in the other grey. The legend keys each part and hides it; without `total`
  the shown parts then share the grid, as a donut's slices share the ring.
- **The pointer reads the part under it**, and every other part's squares
  step back to 35%. The readout gives the part with its exact share and its
  value. A click pins it, and the keyboard steps through the parts in table
  order. An unfilled square reads nothing.
- **The table** lists each shown part's value and its exact share of the
  whole, under `valueLabel` and `shareLabel` ("Share").

### Gantt charts

`GanttChart` shows tasks as bars across time, a row each, from when each
starts to when it ends: a project plan, a release schedule, a rota. Each row of
`data` is a task, named by `index`, with its `start` and `end` fields: a
`Date`, a number of ms since the epoch, or a date string. A date alone
(`"2026-03-03"`) is that day's local midnight, not UTC's, so it never lands on
the day before west of Greenwich (`toTime`, `src/time.ts`).

- **The marks are Unovis' `Timeline`**, subclassed as `GanttBars`
  (`src/custom/gantt-bars.ts`). Timeline is built as a chart of its own, with
  its own row labels, striped rows and a scrollbar; here its rows fill the
  plot (`rowHeight: 0`), so nothing scrolls, and the subclass hides the row
  backgrounds and the scrollbar, clips nothing, takes no room past the plot,
  and draws a bar 60% of its row thick, up to the bar cap (24px), with the
  theme's bar radius instead of a pill. Unovis 1.8.1 keeps a bar's length,
  thickness and corners in private methods, which the subclass replaces on
  the instance; a bar's length is never below 0, so a plot with no width yet
  stays quiet.
- **Tasks read down in the data's order**, the names on a category axis on the
  left. `end` is the moment a task ends, so 3 to 7 March is four days. A task
  that ends as it starts is a milestone, drawn as a square on its date. A task
  missing either end, or ending before it starts, keeps its row with no bar,
  and the table writes what it lacks as "–".
- **The time axis is ticked on whole intervals** in the reader's time zone
  (`timeTicks`): hours, days, Mondays, months or years, the finest that puts
  at most six ticks on it, each written to its interval ("Mar 3", "Mar",
  "2026"). It spans every task's bar and the references.
- **`group` colours tasks by palette slot**, in the order the groups first
  appear, with a legend. Hiding a group hides its bars and drops its tasks
  from the table, but its rows and the time axis stay, so nothing else moves.
- **The plot grows with the tasks.** `height` is the least it takes; past
  32px a task (`GANTT_ROW_HEIGHT`), with room for the axis and any reference
  labels, the model's height grows instead, so every adapter's frame takes the
  taller box before anything is drawn.
- **References mark times**, a line at one ("Today") or a band between two,
  each a time as `start` takes. They sit across the plot with their labels in
  a row above it, and the table lists them as footnotes in its date format.
- **The pointer reads the task whose row it is in**, wherever along it, and
  the other bars step back. The readout names the task and gives its group,
  start, end and duration ("4 days", "6 hours"). Times are written in the
  medium date style, with the hour when any task's time is not a midnight, or
  in `dateFormat`. A click pins it, and the keyboard steps through the tasks
  with bars in the data's order.
- **The table** lists each shown task's group, start, end and duration.

### Treemap charts

`TreemapChart` shows parts of a whole, and the parts of those, as tiles whose
areas are their values: spend by department and team, or revenue by region,
country and city.

- **A hierarchy comes in as flat rows,** the convention the hierarchy charts
  share. `index` names each node, uniquely across the hierarchy. `parent`
  (default `"parent"`) names the field holding its parent's name, and a
  missing, null or empty parent makes a root. `value` sizes each leaf: a
  missing or negative one counts as 0. A parent without a value is the sum of
  its children; one with more than their sum keeps it, and what its children
  don't fill is left empty.
  - `hierarchyOf` (`src/hierarchy.ts`) does the parsing, once per data. It
    leaves out a row with no name, a repeated name (the first is kept), a
    parent no row has, or a cycle, with everything under it, and lists each in
    `problems`. The chart says which in a development warning and never
    throws.
  - A lone root with children is the whole: it is listed first in the table,
    but drawn as nothing but the plot, and its children are the branches.
    Otherwise every root is a branch.
- **The marks are ours: `TreemapTiles` (`src/custom/treemap.ts`), a
  `ComponentCore`** in a SingleContainer, laid out by d3-hierarchy's squarified
  treemap. `d3-hierarchy` is a dependency of charts-core, at the version Unovis
  already resolves. Unovis' own `Treemap` was not used because:
  - it builds the hierarchy from a list of layer accessors of one depth, so
    branches of uneven depth, and a parent's own value, need filler rows;
  - it draws each parent as a tile under its children;
  - it picks each label's colour by testing the tile's lightness against
    `document.body`, outside the tokens.
- **Colour follows the branch.** Every tile takes its top-level branch's
  palette slot, so a branch reads as one colour made of parts, each 2px of
  surface from the next. Tiles keep the data's order; nothing is sorted.
- **The legend lists the branches** and hides one as a donut's hides a slice:
  it and everything under it leave the plot and the table, the rest are laid
  out again over the whole plot, and the shares of the whole are of what is
  left. The last branch shown can't be hidden.
- **Labels.** `labels` (on by default) writes a tile's name in its top corner,
  at the emphasis weight, and its value under it, each only where it fits
  whole inside the tile. Both are measured on a canvas in the face and the
  weight tokens they are drawn in, so values use proportional figures: the
  canvas has no tabular ones. Text is in the primary text colour over a
  surface halo, never in the branch's colour.
- **`nested`** gives each parent a strip across the top of its area, its name
  on it in the secondary text colour and its tiles below, so the levels under
  the branches read too.
- **The pointer reads a tile**, or with `nested` a parent's strip: its path
  ("Engineering / Platform"), its value, its share of its parent and its share
  of the whole. A click pins it. The keyboard steps through every node in the
  table's order, and a parent's step picks out every tile under it while the
  rest step back to 35%.
- **The table** is a hierarchy table: each node's name, parent, value, share of
  its parent and share of the whole, under `indexLabel`, `parentLabel`
  ("Parent"), `valueLabel`, `parentShareLabel` ("Share of parent") and
  `totalShareLabel` ("Share of total"). A branch's share of its parent is a
  dash, unless there is a whole.

### Sunburst charts

`SunburstChart` shows the same hierarchy as the treemap, as rings of arcs whose
sweeps are their values, the top level innermost round a hole: revenue by
region, country and city, read outwards from the centre. It takes the
treemap's rows, props, colours, legend, readout, keyboard and table, and
`labels`, and has no `nested`: its rings are its levels.

- **The marks are ours: `SunburstArcs` (`src/custom/sunburst.ts`),** a
  `ComponentCore` in a SingleContainer, laid out by d3-hierarchy's
  `partition` and drawn with d3-shape's `arc`. Unovis' own `NestedDonut` lays
  out the same partition but was not used because:
  - it builds the hierarchy from layer accessors of one depth, as its Treemap
    does, so leaves at different depths, and a parent's own value, need filler
    rows;
  - its labels along a ring never turn, so on the lower half they read upside
    down;
  - it picks their colour from a brightness test against two fixed colours,
    outside the tokens;
  - its arcs' classes end in `-segment`, which the donut's rules in `vis.css`
    also match.
- **One ring per level,** the circle as wide as the plot is tall and centred
  across it, the hole 30% of the radius. Each arc's sweep is its value's share
  of the visible whole, its children inside its sweep in the next ring out. A
  parent worth more than its children leaves the rest of its sweep empty in
  the rings outside it. Gaps are each arc's 2px stroke in the surface colour,
  kept whole while an arc is set back.
- **Labels.** `labels` (on by default) writes an arc's name in it, at the
  emphasis weight, only where it fits whole: along the ring where the arc is
  long enough, otherwise across it where the ring is deep enough. Each is
  turned to read left to right, so no name is upside down. Values are left to
  the readout: an arc's room is mostly its length, and a second line rarely
  fits.
- **Hovering doesn't dim.** A keyboard step or a pin picks out the node and
  everything outside it in its sweep, and the rest step back to 35%, as on the
  treemap and the donut.
- **Arcs move by angle and radius.** A change of data or a hidden branch tweens
  each arc's sweep and ring, so arcs slide round the circle rather than
  morphing point by point.

### Marimekko charts

`MarimekkoChart` is a 100% stacked bar whose columns vary in width: a whole
split two ways at once, such as revenue by channel and by product line within
each. Each row of `data` is a column, named by `index`, as wide as its share
of the whole; each of `series` is a cell in it, as tall as its share of the
column. So a cell's area is its share of the whole. It takes a stacked bar
chart's `data`, `index` and `series`, and its legend.

- **The marks are ours: `MarimekkoSegments` (`src/custom/marimekko.ts`), an
  `XYComponentCore`.** Unovis' `StackedBar` was not used because its bars are
  all one width, set by the band each sits in (`barWidth` is one number for
  the chart), so a column's width can't carry a value of its own; a
  `GroupedBar` is the same. The renderer gives the XYContainer both domains
  outright, 0 to 1 each way, and each cell its edges as shares
  (`stats/marimekko.ts`), so the marks take no part in the domains.
  - Columns sit left to right in the data's order and fill the plot edge to
    edge; a column's cells sit bottom to top in the series' order, as a
    stacked bar's do.
  - A missing, negative or non-numeric value counts as 0: a share of a whole
    has no negative part. A cell worth 0 is not drawn and is not a step, but
    the table lists it. A column worth 0 has no width and no name on the axis.
- **Colours follow the series**, palette slot by slot, so a series reads
  across the columns. Cells keep 2px of surface between them, as stacked bars
  do, with the donut's corner radius.
- **Axes.** Each column's name sits under its middle, and a name that would
  overlap the one beside it is left out (a narrow column's name is still in
  the readout and the table). The share axis runs 0% to 100% by quarters, with
  gridlines across it unless `grid` is false.
- **Labels.** `labels` (on by default) writes each cell's share of its column
  at its centre, only where it fits whole, in a text colour over a halo in the
  surface colour, never in the series' colour.
- **The pointer reads the cell at it**, and hovering doesn't dim. Its readout
  gives the column, then the series' value, its share of the column and its
  share of the total (`columnShareLabel`, `totalShareLabel`). A click pins it,
  and the keyboard steps through the cells drawn in table order; a step or a
  pin keeps the cell's colour and sets the rest back to 35%.
- **The legend** hides a series, and the columns are laid out again from what
  is left: widths, heights and shares all change, so the table follows the
  legend. Under the pointer, a legend entry sets back the other series.
- **The table** lists a row per column and series shown: the column, the
  series (`seriesLabel`), the value (`valueLabel`), its share of the column
  and its share of the total.

### Statistics

What a statistical or stacked chart works out before anything is drawn lives
in `src/stats/`, one pure module per job:

- bins (`binValues`);
- kernel density (`kernelDensity`);
- box summaries (`boxSummary`);
- the ECDF;
- stacking (`stackSeries`), with every offset from stacked to 100%, stream and
  diverging;
- waterfall running totals (`waterfallSteps`), where a total with a value of
  its own sets the running total to it, as an opening balance does;
- the beeswarm (`dodge`);
- hex bins;
- a second value axis whose ticks fall on the first one's gridlines
  (`alignedAxis`).

A model calls them through `cached`, which keeps each result against the
data array it came from, so a prop change that leaves the data alone works
nothing out again.

- **Binning, quartiles and stacking are d3's** (`d3-array` and `d3-shape`, the
  versions Unovis already brings), so a reader gets the same numbers as from
  the same data elsewhere. Quartiles interpolate between values (type 7). Bins
  fall at round edges, and when the highest value lands on an edge the last bin
  is widened, never left narrow.
- **Every layout comes out the same way every time.** The density is read on
  a fixed grid. The beeswarm places dots in order along the axis, ties in the
  order given. Hexagons and their order depend on the points alone.
- **Not exported.** Each chart's model reads them; a module joins the public
  API when there is a reason to call it directly.

## Content Security Policy

Unovis styles its marks at runtime: the first chart adds one `<style>` element
to `<head>`. Under a `style-src` policy without `'unsafe-inline'`, give it your
nonce through `globalThis.UNOVIS_NONCE`. Unovis reads it once, when its styles
module first loads, so set it before anything imports a chart:

```html
<script nonce="…">
  globalThis.UNOVIS_NONCE = "…";
</script>
```

## Theming

A chart follows its theme's spacing, radius and type. Its colours stay the
palette's, whatever the theme.

| Follows the theme                                                                       | Tokens                                                 |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| The frame's gaps, the legend's and toggle's padding, and the plot's padding and margins | `--spacing-space-005` to `--spacing-space-04`          |
| Legend item and toggle corners; the readout's corners                                   | `--border-radius-02`; `--radius-interactive`           |
| A bar's rounded data end; a donut slice's corners                                       | `--border-radius-02`; `--border-radius-01`             |
| Every label's family, size and weight, the axes' included                               | `--type-font-body`, `--type-size-*`, `--type-weight-*` |
| How wide a category label grows before it wraps                                         | 16 times `--type-size-caption`                         |

What does not follow it, on purpose:

- **Most of the series colours and the scales.** Slot 1 is the brand, and the
  Theme Builder re-chooses slots 2 to 14 for it, but they stay core families,
  chosen as sets (below), and the two scales are fixed. Grid, axis, Other and
  the diverging scale's midpoint are greys, so they follow the theme's neutral.
  A chart drawn with `palette="brand"` is the exception: its series and its
  sequential scale are shades of the brand (The brand palette, below).
- **The mark specs:** bars at most 24px thick, 2px lines, a 24px donut ring and
  a 10% area wash. They are how much ink the data gets, not spacing.

The frame, legend, readout and table are CSS on tokens, so a theme restyles them
with no help. The plot needs some: Unovis takes radii and paddings as numbers in
its config and measures label text when it draws. So charts-core reads those
tokens at the chart's own element (`theme.ts`, which means a theme scoped to one
part of the page reaches it), and watches for changes: an ancestor's style,
class or `data-theme`, a stylesheet added to or edited in `<head>`, and window
resizes, for tokens set in media queries. When what the plot reads actually
differs, it redraws from scratch. It clears Unovis' text measurements first, and
loads a new font family before drawing, as at mount. A change that only
recolours, such as light to dark, needs no redraw: every mark is painted with
`var(--color-…)`.

### Brand sparklines

`color="brand"` draws a sparkline in `--color-chart-brand`, the brand step a
primary button uses, walked to 3:1 on the surfaces when it falls short. Slot 1
is the same colour, so a sparkline's default looks the same. They part at high
contrast, where slot 1 walks on to 4.5:1 and the brand token stops at 3:1, and
in a stylesheet that sets `--color-chart-1` by hand.

## Why not the official Unovis wrappers

A spike measured each option (2026-11-30, Vite 5 production builds of a
line-only app, gzip, framework runtime included):

| Build                                  | Loaded JS     | What else ships                                                                |
| -------------------------------------- | ------------- | ------------------------------------------------------------------------------ |
| `@unovis/react` root import            | 92 KB         | a 485 KB `maplibre-gl-worker` asset nothing loads                              |
| `@unovis/react` deep imports           | 93 KB         | nothing                                                                        |
| `@unovis/vue` deep imports             | 73 KB         | nothing                                                                        |
| `@unovis/svelte` deep imports          | 61 KB         | nothing (but the wrapper is Svelte 4 syntax)                                   |
| `@unovis/angular` (`ng build`)         | 85 KB initial | about 1.16 MB gzip of lazy chunks: elk, maplibre, a three.js renderer, leaflet |
| `@unovis/ts` deep imports (`ng build`) | 74 KB         | nothing                                                                        |

Every wrapper's root imports the leaflet map component, whose
`new URL("./maplibre-gl-worker.js", import.meta.url)` makes a bundler emit the
worker before tree-shaking runs; the Angular wrapper is a single bundle that
references every component, so every dynamic import becomes a chunk. So the
charts drive `@unovis/ts` directly, through one mount in charts-core, and reach
it through **deep entry points only** (`@unovis/ts/components/line`).

That rule is enforced three times: eslint bans Unovis barrels and wrappers in
the chart packages, charts-core's `purity.test.ts` bans them in source, and the
charts smoke gate fails if leaflet, maplibre, WebGLRenderer or elk code, or a
worker asset, reaches a consumer's production bundle.

Other findings that shaped the code:

- **Unovis' types don't resolve under `nodenext`**: its declaration files import
  their siblings without extensions, so its classes reach TypeScript without
  inherited members. charts-core therefore compiles with bundler resolution,
  which follows them, as its own components must; nothing Unovis-typed is
  exported, so a consumer on `nodenext` never meets the gap.
- **Dark mode**: Unovis switches palettes only on `html`/`body` markers. Our
  themes are `[data-theme]` blocks with a dark `:root`, so `vis.css` sets every
  `--vis-*` variable and its `--vis-dark-*` twin from semantic tokens on the
  chart's root; a theme change repaints with no re-render.
- **Fonts**: Unovis measures axis labels as it lays out and caches the widths,
  and a webfont loads only when text first asks for it, so a chart could be
  measured in the fallback face (its plot shifted 6px between runs). Before the
  first draw, `mountChart` loads the faces chart text uses; on a warm page that
  costs nothing.
- **jsdom** draws a chart once `@ui-organized/charts-core/testing`'s
  `installChartTestDom()` has stubbed the measuring APIs and reported reduced
  motion (d3's transform interpolation needs an SVG API jsdom lacks).

### Known deviations from the mark specs

- **Horizontal bar labels**: Unovis' margin pass under-measures long category
  labels on the y axis by around 15%. charts-core adds 16px of margin and lets
  the plot's SVG overflow, so labels up to the 160px wrap width stay whole.
- **Overlapping area washes** mix to a grey under the lower line, which is why
  the guide keeps the default `overlap` layout to one or two series and stacks
  more (`layout="stacked"`).

## The palette

Charts draw from forty-five semantic tokens, in both themes:

| Token                                                     | What it colours                                                                             |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `--color-chart-1` … `--color-chart-14`                    | Series, assigned in this order, never cycled. Slot 1 is the brand                           |
| `--color-chart-other`                                     | Every series past the fourteenth, and a donut's slices past the eighth, folded into "Other" |
| `--color-chart-brand`                                     | A sparkline with `color="brand"`: the same colour as slot 1                                 |
| `--color-chart-brand-1` … `--color-chart-brand-4`         | The brand palette's series: four shades of the brand, the first the same as slot 1          |
| `--color-chart-grid`                                      | Gridlines behind the data                                                                   |
| `--color-chart-axis`                                      | Axis and baseline rules                                                                     |
| `--color-chart-seq-1` … `--color-chart-seq-7`             | Amounts, least to most, where a chart colours by value (the sequential scale)               |
| `--color-chart-brand-seq-1` … `--color-chart-brand-seq-7` | The sequential scale in the brand's hue, for the brand palette                              |
| `--color-chart-div-1` … `--color-chart-div-9`             | Values either side of a midpoint, low to high (the diverging scale)                         |

Slot 1 is the brand: the step a primary button rests on, walked darker in light
mode or lighter in dark until it clears 3:1 on every surface. Slots 2 to 14 are
chosen for that brand (below), so they change when it does. The brand shades
and the brand scale are steps of the brand's own ramp. `--color-chart-grid`,
`--color-chart-axis`, `--color-chart-other` and `--color-chart-div-5` are
`grey.*` steps, so they follow the neutral chosen in the Theme Builder. The
sequential and diverging scales are fixed core families.

The shipped CSS holds what is chosen for `mars`, the default brand. Slot 1 and
the brand tokens are `brand.*` steps there, so a stylesheet that sets `--brand-*`
by hand moves them, but slots 2 to 14 stay mars's. The Theme Builder, and
anything else that resolves a theme with `resolveSemanticColors` or
`resolveSemanticRefs` from `@ui-organized/utils`, chooses all of them for the
brand.

A donut keeps eight slices (`DONUT_SLOTS`) and folds the rest into Other, though
the palette has fourteen: a ring of many thin slices is hard to compare, and
eight is what the donut checks below cover.

### Why the slots are what they are

The series colours were not picked by eye. For each brand, a search over the
core families (`chartSlotsFor` in `packages/utils/src/chartPalette.ts`) chooses
slots 2 to 14 in two steps. First the set: it starts from the families below,
drops any too close to the brand, and fills back to thirteen with the families
that keep the closest pair furthest apart. Then the order that keeps every pair
a chart can put side by side apart for colour-blind readers. Each slot keeps one
family in both modes, stepped for its surface at a similar place in that mode's
lightness band, so a series looks like itself after a theme switch. A custom
brand colour costs about 20 ms the first time it is resolved, and nothing after.

The palette for `mars`, the default brand, which the shipped CSS holds:

| Slot | Family    | Light | Dark | Reads as               |
| ---- | --------- | ----- | ---- | ---------------------- |
| 1    | the brand | 1400  | 1300 | burnt orange (mars)    |
| 2    | aqua      | 1200  | 1300 | blue                   |
| 3    | passion   | 700   | 900  | pink                   |
| 4    | lapis     | 1100  | 1100 | indigo                 |
| 5    | scooter   | 1100  | 1300 | cyan                   |
| 6    | purple    | 900   | 900  | lavender               |
| 7    | eggplant  | 1400  | 1400 | purple                 |
| 8    | violet    | 1100  | 1100 | magenta                |
| 9    | meteor    | 1700  | 1600 | brown                  |
| 10   | malachite | 1300  | 1400 | green                  |
| 11   | emerald   | 1700  | 1700 | deep green             |
| 12   | dove      | 1000  | 1000 | mauve grey (a neutral) |
| 13   | waterloo  | 1500  | 1400 | slate (a neutral)      |
| 14   | midas     | 1300  | 1400 | gold                   |

The checks, all in OKLab ΔE ×100. Colour-blind vision is simulated as
protanopia and deuteranopia (Machado, Oliveira and Fernandes, 2009) at full
severity.

- **Lightness band:** OKLCH L between 0.43 and 0.78 in light mode, and between 0.48 and 0.70 in dark. **Chroma** of at least 0.10, so a hue never reads as grey; the two neutrals are greys on purpose and skip it. Slot 1 is the brand, so it takes neither check.
- **Every pair a chart can put side by side stays apart:** ΔE of at least 8 under colour-blind simulation, and 15 or more with full colour vision. Those pairs are neighbours (a stacked bar, a grouped bar, a legend), slot 1 against slots 3 to 8 (a donut's last slice touches its first), and the first three pairwise (lines that cross). So **the order is part of the palette**. For mars the worst of them is 10.3 in both modes under colour-blind simulation, and 15.7 in light mode and 15.4 in dark with full colour vision.
- **Other stays apart from the slots it can sit beside:** slot 1 and slot 7 (a folded donut ends on Other and wraps), and slot 14 (a stack past the palette). Other starts at grey 1500 and, when that is too close to the brand, steps toward contrast until it clears: darker in light mode, lighter in dark. It holds 3:1 on the surfaces as slot 1 does, so it never steps the other way. A muted brand, grey-like all down its ramp, can push it to a dark grey in light mode.
- **No two slots alike anywhere:** at least 12 with full colour vision, for charts where any series can meet any other. For mars the closest pair is 12.8 in light mode and 12.3 in dark, slots 1 and 9 both times.
- **Neutrals only in the last third,** so a chart of three or four series never gets a grey that reads as disabled.
- **Slot 1 clears 3:1** on every surface, since it colours every single-series chart: mars clears 4.46:1 in light mode and 3.51:1 in dark.
- **Reserved hues stay out:** no status family (lima, cerulean, caribbean, candlelight, cerise, crimson), and the brand's own family stays out of slots 2 to 14. A series must never look like a success or an error, or like the brand when it is not.

Some slots sit below 3:1 on the surface: for mars, 3, 5, 10, 12 and 14 in light
mode, and 4, 7, 9, 11 and 13 in dark. That is allowed because no chart relies on
colour alone: every chart has a legend for two or more series and a table view.

Fourteen is where the set stops getting better. A sixteen-colour search could
keep neighbours apart, but its closest pair fell toward the floor and two golds
came out alike. Past fourteen series, use small multiples.

`packages/utils/src/chartPalette.test.ts` re-runs these checks for every brand
family, seventy-two custom colours round the hue wheel at two strengths, and
both modes. It also checks that the semantic map holds what the search chooses
for mars. To change how slots are chosen, change the search, re-run that test,
and copy mars's new palette into `semanticColorMap.ts` and the token JSON
(UPDATING-TOKENS.md).

### The brand palette

Four shades of the brand, for a chart that should read as the brand rather than
as a set of categories: `--color-chart-brand-1` to `--color-chart-brand-4`.
Shade 1 is slot 1. A fifth series and on take the categorical palette from slot
2 (slot 1 is the brand), so series 5 to 14 are slots 2 to 11, and a fifteenth
takes Other, as in the categorical palette. A search over the brand ramp (`pickBrandShades`) picks the
other three:

- **Every pair a chart can put side by side stays apart,** with the palette's floors: neighbours, the wrap from shade 4 to shade 1, and shades 1 and 3. Shades 2 and 4 keep the 12 any two slots keep.
- **Each shade shows on the chart surface,** at 1.5:1 or more, **and keeps a chroma of at least 0.03,** so it reads as the brand, not as black or white.
- **Other stays apart from shades 1, 3 and 4,** the ones a folded chart puts beside it.
- Of the sets that pass, the one spread widest wins, then the most colourful.

| Shade | mars light | mars dark |
| ----- | ---------- | --------- |
| 1     | 1400       | 1300      |
| 2     | 500        | 400       |
| 3     | 1800       | 1700      |
| 4     | 900        | 800       |

For mars the worst touching pair is 18.4 with full colour vision and 16.0 under
colour-blind simulation in light mode, and 17.2 and 16.5 in dark. A muted custom
brand, whose ramp runs out of chroma at its ends, may not find a set at those
floors. The search then lowers the chroma floor, and then the surface floor, in
steps (`BRAND_SHADE_TIERS`). No brand in the test sweep has to give up keeping
its shades apart.

#### `palette="brand"`

A chart takes the brand palette with `palette="brand"`, in all four libraries.
`"categorical"`, the default, is the fourteen slots. The prop adds
`chart--palette-brand` to the chart's root, and `chart.css` remaps the tokens:
the sequential steps on the root, and the slots on the root's children. A custom
property resolves on the element that declares it, so slot 5 re-pointed on the
root would read the brand's slot 2, not the theme's. The root names the theme's
slots 2 to 11 (`--chart-categorical-N`) and its children read those. vis.css
sets its `--vis-*` colours again on the children to follow.

| In a `chart--palette-brand` chart             | Reads                                                     |
| --------------------------------------------- | --------------------------------------------------------- |
| `--color-chart-1` … `--color-chart-4`         | `--color-chart-brand-1` … `--color-chart-brand-4`         |
| `--color-chart-5` … `--color-chart-14`        | the theme's `--color-chart-2` … `--color-chart-11`        |
| `--color-chart-seq-1` … `--color-chart-seq-7` | `--color-chart-brand-seq-1` … `--color-chart-brand-seq-7` |

Every mark, legend key and readout swatch is painted with `var(--color-chart-N)`
and reads it below the root, so the remap recolours all of them. No renderer
knows which palette it draws with, and a theme change still repaints with no
redraw. The diverging scale stays as it is.

A remap can recolour but not fold. A donut and a waffle fold their long tail
into Other in the model, so they read the palette too (`paletteSlots`, 4 or 14)
and keep four slices, three parts and Other, instead of eight, so a branded
donut stays in the brand. A chart with a series per slot draws its fifth series
onwards in categorical slots 2 on, so each series keeps a colour of its own, but
the chart stops reading as the brand: the brand palette is for one to four
series. The usage guides say so.

The export reads the palette from the root's class. With `tokens: true`, a
branded chart's marks are named by `--color-chart-brand-N` and
`--color-chart-brand-seq-N`, not by the slots that resolve to the same colours,
so a pasted chart binds the brand variables. A fifth series onwards is named by
the categorical slot it takes (`--color-chart-2` on).

charts-core's token contract lists the brand tokens as required. Its generator
(`scripts/token-contract.ts`) keeps a token declared only in the
`.chart--palette-brand` blocks on the list when another rule uses it, since those
blocks are the one place the stylesheets set the slots.

A theme exported from the Theme Builder before 6.4 sets no brand tokens, and no
`--brand-*` primitives either (an export writes resolved colours). On such a
theme the brand tokens fall through to `@ui-organized/tokens`, whose
`--brand-*` steps are the default brand's, so a branded chart draws in mars.
Export the theme again to give it its own shades.

### The scales

The series colours tell series apart. A chart that colours by value, such as a
heatmap or a choropleth map, needs colours that put values in order instead.
There are three scales for that, and they never stand in for series colours,
nor series colours for them.

- **Sequential,** `--color-chart-seq-1` (least) to `--color-chart-seq-7`
  (most), for amounts that start from nothing: counts, rates, density. It is one
  hue, aqua, running away from the surface: pale to dark in light mode and dark
  to light in dark mode, so more always stands out more.
- **Diverging,** `--color-chart-div-1` to `--color-chart-div-9`, for values
  with a meaningful middle: change, a gap to a target, a balance. Four steps of
  red (cinnabar) run below a grey midpoint, `--color-chart-div-5`, and four of
  blue (aqua) above it, the usual reading for loss and gain. Put the middle
  value, such as 0 or the target, at the midpoint. Diverging bars colour their
  series from it (see Bar and area layouts).
- **Brand sequential,** `--color-chart-brand-seq-1` to
  `--color-chart-brand-seq-7`, the sequential scale in the brand's hue, for the
  brand palette. It is picked from the brand's ramp for each theme
  (`pickBrandSequential`), so it follows the brand.

| Tokens                        | Light                                                  | Dark                                                     |
| ----------------------------- | ------------------------------------------------------ | -------------------------------------------------------- |
| `seq-1` … `seq-7`             | aqua 300, 600, 900, 1200, 1500, 1700, 1900             | aqua 2000, 1800, 1600, 1400, 1200, 900, 700              |
| `div-1` … `div-4`             | cinnabar 1800, 1400, 1000, 600                         | cinnabar 700, 1100, 1500, 1800                           |
| `div-5`                       | grey 400                                               | grey 2100                                                |
| `div-6` … `div-9`             | aqua 600, 1000, 1400, 1800                             | aqua 1800, 1500, 1100, 700                               |
| `brand-seq-1` … `brand-seq-7` | brand 300, 600, 900, 1200, 1400, 1600, 1800 (for mars) | brand 2100, 1900, 1700, 1500, 1300, 1000, 700 (for mars) |

A search over the core families chose the sequential and diverging scales with
these checks as hard gates, in the same ΔE as the palette:

- **Every step lies further from the surface than the one before,** in
  lightness. In dark mode that keeps the palest step lighter than the card, where
  a darker one would read as a hole. Each diverging arm grows away from the
  midpoint the same way, and the midpoint sits between the surface and the arms.
- **Each step stays apart from the next:** sequential steps by at least 8 with
  full colour vision and 7 under colour-blind simulation (the weakest are 8.7
  and 8.5 in light mode, 8.2 and 7.3 in dark), and diverging steps, the
  midpoint included, by at least 7 (the weakest is 15.4 in light mode and 13.2
  in dark).
- **The palest sequential step shows** against the chart surface: at least 5
  under every neutral and tint strength the Theme Builder offers (7.9 at worst
  in light mode, 7.4 in dark). This is why dark mode starts at aqua 2000: aqua
  2100 came within 3.9 of a strongly tinted flint card.
- **The strong ends keep their hue and clear 3:1** on the surface. The darkest
  sequential step has a chroma of at least 0.09, and each diverging end at least
  0.10, so neither reads as black or white. The lowest of their contrasts is
  8.1:1.
- **The arms mirror each other.** At each distance from the midpoint, the two
  steps are within 0.03 of each other in OKLCH lightness (0.009 at most), so
  neither side looks heavier, and at least 8 apart under colour-blind
  simulation, or 5 for the two beside the midpoint (the weakest is 14.1).
- **The midpoint is a grey that recedes:** a chroma of 0.02 or less, and between
  3 and 12 from the surface (5.7 in light mode, 5.9 in dark). As a `grey.*` step
  it follows a tinted neutral, and there it stays under half the arms' chroma,
  so it still reads as neither side.
- **Reserved hues stay out,** as in the palette.

Malachite scored higher than aqua in the sequential search, with a weakest step
of 11.8. Aqua was chosen anyway: it is the diverging scale's high end, so more
looks the same in both scales, and it clears every gate.

The brand scale is held to the sequential gates as far as its ramp allows: each
step further from the surface than the one before, each apart from the next by 8
with full colour vision and 7 under colour-blind simulation, the palest at least
5 from the surface with a chroma of 0.02 or more, so it is not white, and the
strongest at 3:1 with a chroma of 0.05 or more, so it is not black. For mars the
weakest steps are 9.0 and 7.9 in light mode, and 9.2 and 8.0 in dark, and the
palest step is 7.6 from the surface in light mode and 7.2 in dark. It is picked
against the theme's own surface, tint included, since that is where it is
drawn. A muted brand may need lower floors (`BRAND_SEQ_TIERS`).

The heatmap, the choropleth map and the hexbin draw with the scales. A chart
that colours by value sets the model's `scale` (`scaleLegend` builds one from
the domain and a formatter), and every frame shows it where the legend goes: the
value's name, the steps as a ramp hidden from assistive tech, and the domain's
ends (and a diverging scale's middle) as text. `scaleStep` and `scaleColorVar`
give a value's step and colour, in equal bins, so the marks and the ramp agree.

The steps reach a chart as inline `var()`s, each with a fallback mixed from the
series colours, so a theme made before the scale tokens still draws. The token
contract is derived from the stylesheets, which never name them, so they are
not in it yet; adding them to its optional map is owed.

`chartPalette.test.ts` holds the scales to these gates too, and the ones that
depend on the surface under every neutral and tint strength.
