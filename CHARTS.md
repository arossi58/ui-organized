# Charts

Line, area, bar and donut charts and a sparkline, drawn by
[Unovis](https://unovis.dev) 1.8.1, in one core and one adapter per library:

| Package                        | What it holds                                                                                                                                                                     |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@ui-organized/charts-core`    | The one Unovis mount every adapter shares, the series and colour model, formatters, the table-view and legend models, the hover readout, and the entire stylesheet. No framework. |
| `@ui-organized/react-charts`   | `LineChart`, `AreaChart`, `BarChart`, `DonutChart`, `Sparkline`.                                                                                                                  |
| `@ui-organized/svelte-charts`  | The same five, as Svelte 5 components: `bind:hiddenSeries`, `bind:view`, and `description` / `empty` snippets.                                                                    |
| `@ui-organized/vue-charts`     | The same five, as Vue 3 components: `v-model:hidden-series`, `v-model:view`, and `description` / `empty` slots.                                                                   |
| `@ui-organized/angular-charts` | The same five, as standalone attribute components (`figure[uioLineChart]`, `div[uioSparkline]`): `[(hiddenSeries)]`, `[(view)]`, and `uioChartEmpty`.                             |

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

- **Colour follows the series, never its rank.** `resolveSeries` gives each
  series the slot of its position (or an explicit `color`); hiding one never
  repaints the others. Past eight series, the rest take `--color-chart-other`;
  a donut folds its smallest slices into one "Other" slice instead.
- **The table is always in the document.** Visually hidden in chart view, it is
  what a screen reader reads; the toggle shows it in the plot's place. Every
  value a hover readout shows is in it, so the hover layer never gates a number.
- **The readout is built with `textContent`**, never HTML: series names come from
  data.
- **The value axis ends on a tick.** Unovis sets the domain to the data's
  extent, so the tallest mark rose past the top gridline and the top of the
  scale went unlabelled. `niceValueDomain` widens it to whole steps of the axis'
  own ticks, with zero in it for bars and areas. A `yDomain` end you fix is kept
  as given.
- **The first frame draws without animation**; only updates move, and with
  reduced motion they don't. A reload (`loading` with data) keeps the drawn
  chart, dimmed; only a first load shows a skeleton.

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
  inherited members. `mount.ts` describes the methods it calls in two small
  local interfaces; nothing Unovis-typed is exported.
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
- **No zero line** is drawn for negative values beyond the gridline at zero.
- **Overlapping area washes** mix to a grey under the lower line, which is why
  the guide keeps AreaChart to one or two series.
- **Stacked areas** are not in this release.

## The palette

Charts draw from eleven semantic tokens, in both themes:

| Token                                 | What it colours                                   |
| ------------------------------------- | ------------------------------------------------- |
| `--color-chart-1` … `--color-chart-8` | Series, assigned in this order, never cycled      |
| `--color-chart-other`                 | Every series past the eighth, folded into "Other" |
| `--color-chart-grid`                  | Gridlines behind the data                         |
| `--color-chart-axis`                  | Axis and baseline rules                           |

`--color-chart-grid`, `--color-chart-axis` and `--color-chart-other` are `grey.*`
steps, so they follow the neutral chosen in the Theme Builder. The eight series
hues are fixed core families and do not follow the brand.

### Why the slots are what they are

The series colours were not picked by eye. Each slot was snapped to the core
family step nearest a validated reference palette, then nudged until every check
below passed in both modes. Each slot keeps one family in both modes, stepped
for its surface:

| Slot | Family    | Light | Dark |
| ---- | --------- | ----- | ---- |
| 1    | aqua      | 1200  | 1300 |
| 2    | meteor    | 1000  | 1200 |
| 3    | scooter   | 1200  | 1300 |
| 4    | dough     | 1100  | 1300 |
| 5    | passion   | 800   | 1000 |
| 6    | malachite | 1600  | 1500 |
| 7    | lapis     | 1000  | 800  |
| 8    | cinnabar  | 1100  | 1300 |

The checks, all in OKLab ΔE ×100. Colour-blind vision is simulated as
protanopia and deuteranopia (Machado, Oliveira and Fernandes, 2009) at full
severity.

- **Lightness band:** OKLCH L between 0.43 and 0.78 in light mode, and between 0.48 and 0.70 in dark. **Chroma** of at least 0.10, so a hue never reads as grey.
- **Neighbours stay apart:** ΔE of at least 8 under colour-blind simulation, and 15 or more with full colour vision. Neighbouring slots are what a stacked bar, a grouped bar or two adjacent lines put side by side, so **the order is part of the palette**. The worst neighbours today are 11.2 (light) and 9.0 (dark).
- **The first three pass pairwise,** for charts where any two series can touch.
- **Slot 1 clears 3:1** on the chart surface, since it colours every single-series chart.
- **Reserved hues stay out:** no status family (lima, cerulean, caribbean, candlelight, cerise, crimson) and not `mars`, the default brand. A series must never look like a success or an error.

In light mode slots 2–5 sit below 3:1 on the surface. That is allowed because
no chart relies on colour alone: every chart has a legend for two or more
series and a table view.

`packages/utils/src/chartPalette.test.ts` re-runs these checks against the
semantic map. To change a slot, keep its family, try the neighbouring steps, and
re-run that test. Swapping families or reordering slots needs the whole set
re-validated, not just the slot you touched.
