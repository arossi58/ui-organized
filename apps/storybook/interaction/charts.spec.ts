import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * Charts: what a static screenshot cannot show.
 *
 * - A legend click hides a series and leaves every other series its colour.
 * - The hover readout lists the values at the pointer.
 * - The table toggle swaps the plot for the same data.
 * - The keyboard steps through the readouts and says each one; a click pins
 *   one, and a pinned readout stays when the pointer leaves.
 * - A legend entry under the pointer, or under keyboard focus, sets every
 *   other series back.
 * - Charts that share a `syncId` read out the month hovered or stepped on
 *   one, by value, and mark it; only the chart driven speaks or pins.
 * - References are drawn on the plot and listed under the table; a plot that
 *   crosses 0 draws its zero line.
 * - A line's end labels stay whole and apart, a reversed axis puts first
 *   place at the top, a band reads as a range, and a live line keeps its
 *   window and pauses.
 * - A pie's wedges meet at the centre, a half donut stands on the plot's
 *   foot, and a bar sparkline's columns share one floor.
 * - A scatter reads the nearest point to the pointer, not only the one under
 *   it, steps through its points and sets back other groups; a bubble's area
 *   follows its size, and the largest are drawn first.
 * - A hexbin scatter reads the hexagon under the pointer and rings it, steps
 *   through the hexagons in the table's order, parts them by the surface's
 *   2px, and keys their counts on the scale legend.
 * - A dot chart reads the row nearest the pointer and sets back the others; a
 *   lollipop's stems start on the axis line, and a dumbbell's bar runs from a
 *   row's least value to its most.
 * - A composed chart's right axis labels the left axis' gridlines, a value on
 *   it is drawn where its label says, and the readout writes each series in
 *   its own units; a reference's label sits in the gutter, clear of the marks.
 * - A waterfall reads the step at the pointer, wherever along it; each
 *   connector runs level from one bar's end to the next one's start; totals
 *   stand on 0; and labels keep clear of the bars.
 * - A funnel reads the stage in the pointer's row, wherever along it, steps
 *   through the stages with both shares, and keeps every value and share
 *   clear of the bars.
 * - A candlestick reads the candle in the pointer's column, wherever along
 *   it; a rise is hollow and a fall filled; each wick runs through its body's
 *   middle from the high to the low; and a dense year names only some weeks.
 * - A distribution chart reads the group in the pointer's column (a ridge's
 *   row reaches up to the baseline above it), steps through the groups with
 *   each one's summary, draws each outlier past its whiskers, mirrors each
 *   violin, grows a ridgeline with its groups, and on a beeswarm reads the
 *   dot at the pointer from a swarm in which no dot covers another.
 * - A map reads the area under the pointer, or the bubble, route or arrow
 *   nearest it, and steps through its rows in the table's order; a bubble's
 *   area follows its value, a route bends along its great circle, an arrow
 *   points its bearing, and a globe turns to face each step, by a drag, and
 *   by Shift and an arrow key without stepping.
 * - A radar reads every series at the spoke nearest the pointer, steps
 *   through its spokes, keeps each polygon inside the rim and each spoke's
 *   name inside the plot.
 * - A radial chart reads every series in the wedge under the pointer, steps
 *   through its rows and picks out each one's bars, and keeps its bars round
 *   the centre, inside the rim.
 * - A gauge reads a ring from the ring or its bare track, steps through its
 *   rings and sets back the others, keeps every ring and its middle text
 *   inside the plot, and its legend hides a ring and leaves the rest their
 *   colours.
 * - A histogram's bars touch but for the 2px gap, a bin's groups stack, and
 *   the readout says the bin under the pointer and its counts; a density's
 *   and an ECDF's readout is the row nearest the pointer, marked on each
 *   curve; an ECDF climbs to 100%; and hiding a group leaves the bins where
 *   they were.
 * - A Sankey reads a node's totals in and out and a flow's value under the
 *   pointer, steps through the flows in the table's order, setting back the
 *   rest, and keeps every node's name inside the plot and clear of the others.
 * - A tree reads a node's parent, level and value under the pointer, steps
 *   through the nodes depth first, picking out the path down to each, and
 *   keeps every name inside the plot and clear of the others and the dots; an
 *   org chart's boxes hold their names and never overlap.
 * - A network reads a node's group and link count under the pointer, steps
 *   through the nodes picking out each one's neighbours, hides a group
 *   without moving the rest, and keeps every name inside the plot and clear
 *   of the others and the dots.
 * - A heatmap reads the cell under the pointer and rings it, steps through
 *   every cell row by row, writes each value inside its cell, leaves a
 *   missing one empty, and keys its shades with a scale legend.
 * - A waffle's squares number 100 and stay square; it reads the part under
 *   the pointer and sets back the rest, steps through the parts, and leaves
 *   the squares past a total unfilled.
 * - A Gantt chart reads the task in the pointer's row, wherever along it,
 *   steps through the tasks with their dates and durations, keeps its rows
 *   even and a milestone square, and hides a group's bars but not its rows.
 * - A treemap reads the tile under the pointer with its path and both shares,
 *   steps through every node in the table's order, a parent picking out its
 *   tiles, sizes each tile by its value with a gap round it, and writes a name
 *   or a value only where it fits whole; nested, each parent's strip sits
 *   above its tiles.
 * - A sunburst reads the arc under the pointer with its path and both
 *   shares, steps through every node as the treemap does, sits centred in
 *   its plot, and writes a name only where it fits whole inside its arc,
 *   turned to read upright.
 * - A marimekko reads the cell under the pointer with its value and both
 *   shares, steps through every cell drawn, sizes each column by its total
 *   and each cell by its share of the column with a gap round it, and writes
 *   a share only where it fits whole.
 * - Zoom: dragging the brush's handle or selection, Ctrl or Cmd with the
 *   wheel over the plot, and `+`, `-` and `0` on the focused plot each set the
 *   range the plot draws; the axis follows it and the table keeps every row;
 *   a plain wheel scrolls the page; Reset zoom shows every row and leaves
 *   focus on the plot; a controlled range follows the page's buttons.
 * - The marks keep to their specs once drawn.
 *
 * Unovis draws after mount, so each test first waits for the marks.
 */

const LINES = 'path[class*="-linePath"]';
const BARS = 'path[class*="-bar"]';
const SLICES = 'path[class*="-segment"]';

/** The colour each series line resolved to, read from the browser rather than the attribute. */
const lineColours = (page: Page) =>
  page.locator(LINES).evaluateAll((paths) => paths.map((p) => getComputedStyle(p).stroke));

const plot = (page: Page) => page.locator(".chart__plot").first();

/** Each line's stroke opacity, in series order: 0.35 is set back, 1 is not. */
const lineOpacities = (page: Page) =>
  page.locator(LINES).evaluateAll((paths) => paths.map((p) => getComputedStyle(p).strokeOpacity));

/** Each bar's series and fill opacity. */
const barOpacities = (page: Page) =>
  page
    .locator(BARS)
    .evaluateAll((bars) =>
      bars.map((b) => [b.getAttribute("unovis-series-key"), getComputedStyle(b).fillOpacity]),
    );

/**
 * Every plotline the plot shows that is not a reference: the zero line. Unovis
 * hides a plotline with no value by `display: none` on its group, which leaves
 * it in the DOM, so count only the ones with a box.
 */
const zeroLines = (page: Page) =>
  page.locator('.chart__plot line[class*="-plotline"]').evaluateAll((lines) =>
    lines
      .filter((line) => !line.closest(".chart__reference"))
      .filter((line) => line.getBoundingClientRect().width > 0)
      .map((line) => ({
        horizontal: line.getAttribute("y1") === line.getAttribute("y2"),
        dashed: getComputedStyle(line).strokeDasharray !== "none",
      })),
  );

/**
 * A viewport point inside a mark's fill. A ring slice's bounding box centre is
 * often in the hole, and a hover there reaches nothing, so sample the box for a
 * point the shape actually covers.
 */
async function pointInside(page: Page, selector: string, index = 0) {
  return page
    .locator(selector)
    .nth(index)
    .evaluate((el) => {
      const shape = el as SVGGeometryElement;
      const box = shape.getBBox();
      const matrix = shape.getScreenCTM()!;
      for (let i = 1; i < 10; i++) {
        for (let j = 1; j < 10; j++) {
          const point = new DOMPoint(box.x + (box.width * i) / 10, box.y + (box.height * j) / 10);
          if (shape.isPointInFill(point)) {
            const screen = point.matrixTransform(matrix);
            return { x: screen.x, y: screen.y };
          }
        }
      }
      throw new Error("no point inside the mark");
    });
}

storyTest(
  "components-charts-line-chart--default",
  "draws one 2px line per series, in its slot",
  async (page) => {
    await expect(page.locator(LINES)).toHaveCount(3);
    const slots = await page.evaluate(() => {
      const probe = document.createElement("span");
      document.querySelector(".chart")!.appendChild(probe);
      const out = [1, 2, 3].map((n) => {
        probe.style.color = `var(--color-chart-${n})`;
        return getComputedStyle(probe).color;
      });
      probe.remove();
      return out;
    });
    expect(await lineColours(page)).toEqual(slots);
    const width = await page
      .locator(LINES)
      .first()
      .evaluate((p) => getComputedStyle(p).strokeWidth);
    expect(width).toBe("2px");
  },
);

storyTest(
  "components-charts-line-chart--default",
  "hides a series from the legend and keeps the others' colours",
  async (page) => {
    await expect(page.locator(LINES)).toHaveCount(3);
    const [first, , third] = await lineColours(page);
    const services = page.locator('.chart__legend-item[data-series="services"]');
    await services.click();
    await expect(services).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator(LINES)).toHaveCount(2);
    expect(await lineColours(page)).toEqual([first, third]);
    // And back.
    await services.click();
    await expect(page.locator(LINES)).toHaveCount(3);
  },
);

storyTest(
  "components-charts-line-chart--default",
  "reads every series at the pointer",
  async (page) => {
    await expect(page.locator(LINES)).toHaveCount(3);
    const box = (await plot(page).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout.locator(".chart-readout__row")).toHaveCount(3);
    await expect(readout.locator(".chart-readout__label")).toHaveText([
      "Subscriptions",
      "Services",
      "Refunds",
    ]);
    await expect(readout.locator(".chart-readout__value").first()).toHaveText(
      /^\$\d{1,3}(,\d{3})*$/,
    );
  },
);

storyTest(
  "components-charts-line-chart--default",
  "swaps the plot for the table and back",
  async (page) => {
    const figure = page.locator("figure.chart");
    const toggle = page.locator(".chart__view-toggle");
    const table = page.locator(".chart__table");
    await expect(table).toBeAttached();
    await toggle.click();
    await expect(figure).toHaveAttribute("data-view", "table");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(table).toBeVisible();
    await expect(plot(page)).toBeHidden();
    await expect(table.locator("tbody tr")).toHaveCount(12);
    await toggle.click();
    await expect(figure).toHaveAttribute("data-view", "chart");
    await expect(plot(page)).toBeVisible();
  },
);

storyTest(
  "components-charts-bar-chart--grouped",
  "caps bars at 24px and reads the hovered one",
  async (page) => {
    await expect(page.locator(BARS)).toHaveCount(8);
    // getBBox, the path's own geometry: Firefox's getBoundingClientRect on an SVG
    // path measures a looser box (32px for a 24px bar) than Chromium and WebKit.
    const widths = await page
      .locator(BARS)
      .evaluateAll((bars) => bars.map((b) => (b as SVGGraphicsElement).getBBox().width));
    for (const width of widths) expect(width).toBeLessThanOrEqual(24.5);
    const point = await pointInside(page, BARS, 1);
    await page.mouse.move(point.x, point.y);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout.locator(".chart-readout__row")).toHaveCount(1);
    await expect(readout.locator(".chart-readout__label")).toHaveText("Q4");
    await expect(readout.locator(".chart-readout__title")).toHaveText("North America");
  },
);

storyTest(
  "components-charts-donut-chart--default",
  "draws a slice per row and reads the hovered one",
  async (page) => {
    await expect(page.locator(SLICES)).toHaveCount(4);
    const point = await pointInside(page, SLICES);
    await page.mouse.move(point.x, point.y);
    await expect(page.locator(".chart-readout")).toBeVisible();
    await expect(page.locator(".chart-readout__value")).toHaveText("4,820");
  },
);

storyTest(
  "components-charts-line-chart--default",
  "steps through the months from the keyboard and says each one",
  async (page) => {
    await expect(page.locator(LINES)).toHaveCount(3);
    const live = page.locator(".chart__live");
    const readout = page.locator(".chart-readout");
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText(
      "Jan. Subscriptions: $18,000, Services: $10,500, Refunds: $1,600",
    );
    await expect(readout).toBeVisible();
    await expect(readout.locator(".chart-readout__title")).toHaveText("Jan");
    await page.keyboard.press("End");
    await expect(readout.locator(".chart-readout__title")).toHaveText("Dec");
    await expect(live).toHaveText(/^Dec\. Subscriptions: \$/);
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
    await expect(live).toHaveText("");
  },
);

storyTest(
  "components-charts-bar-chart--grouped",
  "pins a clicked bar's readout, which stays when the pointer leaves",
  async (page) => {
    await expect(page.locator(BARS)).toHaveCount(8);
    const readout = page.locator(".chart-readout");
    const point = await pointInside(page, BARS, 1);
    await page.mouse.click(point.x, point.y);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    // A pin reads the whole group, as a step from the keyboard does.
    await expect(readout.locator(".chart-readout__title")).toHaveText("North America");
    await expect(readout.locator(".chart-readout__row")).toHaveCount(2);
    await expect(page.locator(".chart__focus")).toBeFocused();
    await page.mouse.move(0, 0);
    // Longer than the readout's 300ms fade: a hover readout would be gone by now.
    await page.waitForTimeout(500);
    await expect(readout).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(readout.locator(".chart-readout__title")).toHaveText("Europe");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
    await expect(plot(page)).not.toHaveAttribute("data-pinned", "");
  },
);

storyTest(
  "components-charts-donut-chart--default",
  "picks out a slice from the keyboard and sets the others back",
  async (page) => {
    await expect(page.locator(SLICES)).toHaveCount(4);
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(".chart__mark--active")).toHaveCount(1);
    await expect(page.locator(".chart-readout__value")).toHaveText("4,820");
    const opacities = await page
      .locator(SLICES)
      .evaluateAll((slices) => slices.map((s) => getComputedStyle(s).fillOpacity));
    expect(opacities).toEqual(["1", "0.35", "0.35", "0.35"]);
  },
);

/**
 * The donut's centre text: the value it names, then its label. Unovis gives
 * both the class label `central-label`, in that order.
 */
const centreText = (page: Page) =>
  page
    .locator(".chart__plot")
    .first()
    .evaluate((el) =>
      [...el.querySelectorAll('[class*="-central-label"]')].map((t) => t.textContent ?? ""),
    );

storyTest(
  "components-charts-donut-chart--pie",
  "draws wedges that meet at the centre, with no text where a hole would be",
  async (page) => {
    await expect(page.locator(SLICES)).toHaveCount(3);
    // Every slice covers some point close in to the centre, which a ring's
    // hole leaves empty. A slice's path is drawn about the centre, so its
    // own origin is the centre.
    const reachCentre = await page.locator(SLICES).evaluateAll((slices) => {
      const radius = Math.max(...slices.map((s) => (s as SVGGraphicsElement).getBBox().width)) / 2;
      return slices.map((s) => {
        const shape = s as SVGGeometryElement;
        for (let deg = 0; deg < 360; deg++) {
          const a = (deg * Math.PI) / 180;
          const r = radius * 0.12;
          if (shape.isPointInFill(new DOMPoint(Math.sin(a) * r, -Math.cos(a) * r))) return true;
        }
        return false;
      });
    });
    expect(reachCentre).toEqual([true, true, true]);
    expect((await centreText(page)).join("")).toBe("");
    const point = await pointInside(page, SLICES, 1);
    await page.mouse.move(point.x, point.y);
    await expect(page.locator(".chart-readout__value")).toHaveText("3,960");
  },
);

storyTest(
  "components-charts-donut-chart--half-donut",
  "draws the top half, its flat side on the plot's foot, read like a donut",
  async (page) => {
    await expect(page.locator(SLICES)).toHaveCount(4);
    const [ring, svg] = await page.evaluate((selector) => {
      const boxes = [...document.querySelectorAll(selector)].map((s) => s.getBoundingClientRect());
      const plotBox = document.querySelector(".chart__plot svg")!.getBoundingClientRect();
      return [
        {
          left: Math.min(...boxes.map((b) => b.left)),
          right: Math.max(...boxes.map((b) => b.right)),
          top: Math.min(...boxes.map((b) => b.top)),
          bottom: Math.max(...boxes.map((b) => b.bottom)),
        },
        { top: plotBox.top, bottom: plotBox.bottom, height: plotBox.height },
      ];
    }, SLICES);
    // The whole height is the radius: twice as wide as it is tall, top to foot.
    // Unovis pads both ends of every slice, the half's two outer ends too, so
    // they sit half a pad (about 3px here) above the foot the centre is on.
    expect(svg.bottom - ring.bottom).toBeGreaterThanOrEqual(0);
    expect(svg.bottom - ring.bottom).toBeLessThan(4);
    expect(Math.abs(ring.top - svg.top)).toBeLessThan(1);
    expect((ring.right - ring.left) / (ring.bottom - ring.top)).toBeCloseTo(2, 1);
    expect(await centreText(page)).toEqual(["10,550", "Visits"]);

    const point = await pointInside(page, SLICES, 1);
    await page.mouse.move(point.x, point.y);
    await expect(page.locator(".chart-readout__value")).toHaveText("3,140");
    await page.mouse.move(0, 0);

    const live = page.locator(".chart__live");
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText("Organic search, 45.7%: 4,820");
    await page.keyboard.press("End");
    await expect(live).toHaveText("Social, 9.3%: 980");
  },
);

storyTest(
  "components-charts-line-chart--default",
  "sets the other lines back while the pointer is on a legend entry",
  async (page) => {
    await expect(page.locator(LINES)).toHaveCount(3);
    expect(await lineOpacities(page)).toEqual(["1", "1", "1"]);
    await page.locator('.chart__legend-item[data-series="services"]').hover();
    await expect.poll(() => lineOpacities(page)).toEqual(["0.35", "1", "0.35"]);
    await page.mouse.move(0, 0);
    await expect.poll(() => lineOpacities(page)).toEqual(["1", "1", "1"]);
  },
);

storyTest(
  "components-charts-line-chart--default",
  "sets the other lines back while keyboard focus is on a legend entry",
  async (page) => {
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    await expect(page.locator(LINES)).toHaveCount(3);
    // Back from the plot: past the table toggle, onto the last legend entry.
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(page.locator('.chart__legend-item[data-series="refunds"]')).toBeFocused();
    await expect.poll(() => lineOpacities(page)).toEqual(["0.35", "0.35", "1"]);
    await page.keyboard.press("Shift+Tab");
    await expect.poll(() => lineOpacities(page)).toEqual(["0.35", "1", "0.35"]);
    await page.keyboard.press("Shift+Tab");
    await expect.poll(() => lineOpacities(page)).toEqual(["1", "0.35", "0.35"]);
  },
);

// A click focuses the button in most engines, but that focus does not show, so
// a series picked out by the pointer is let go when the pointer leaves.
storyTest(
  "components-charts-line-chart--default",
  "lets a clicked legend entry go once the pointer leaves",
  async (page) => {
    await expect(page.locator(LINES)).toHaveCount(3);
    const services = page.locator('.chart__legend-item[data-series="services"]');
    await services.click();
    await expect(page.locator(LINES)).toHaveCount(2);
    await services.click();
    await expect(page.locator(LINES)).toHaveCount(3);
    await expect.poll(() => lineOpacities(page)).toEqual(["0.35", "1", "0.35"]);
    await page.mouse.move(0, 0);
    await expect.poll(() => lineOpacities(page)).toEqual(["1", "1", "1"]);
  },
);

storyTest(
  "components-charts-bar-chart--grouped",
  "sets the other series' bars back while the pointer is on a legend entry",
  async (page) => {
    await expect(page.locator(BARS)).toHaveCount(8);
    await page.locator('.chart__legend-item[data-series="q3"]').hover();
    await expect
      .poll(async () => new Set((await barOpacities(page)).map(([key, o]) => `${key} ${o}`)))
      .toEqual(new Set(["key:q3 1", "key:q4 0.35"]));
  },
);

storyTest(
  "components-charts-line-chart--references",
  "draws each reference with its label and lists it under the table",
  async (page) => {
    await expect(page.locator(LINES)).toHaveCount(1);
    const references = page.locator(".chart__plot .chart__reference");
    await expect(references).toHaveCount(2);
    await expect(references.locator("text")).toHaveText(["Summer promotion", "Target"]);
    const target = references.locator('line[class*="-plotline"]');
    expect(await target.evaluate((line) => getComputedStyle(line).strokeDasharray)).not.toBe(
      "none",
    );
    const footnotes = page.locator(".chart__table tfoot tr");
    await expect(footnotes.locator("th")).toHaveText(["Target", "Summer promotion"]);
    await expect(footnotes.locator("td")).toHaveText(["$32,000", "Jun–Aug"]);
    // A reference never takes the pointer: the readout still reads the month.
    const box = (await plot(page).boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height / 2);
    await expect(page.locator(".chart-readout")).toBeVisible();
    await expect(page.locator(".chart-readout__row")).toHaveCount(1);
  },
);

storyTest(
  "components-charts-bar-chart--negative",
  "draws a solid zero line where the values cross 0",
  async (page) => {
    await expect(page.locator(BARS).first()).toBeVisible();
    expect(await zeroLines(page)).toEqual([{ horizontal: true, dashed: false }]);
  },
);

storyTest(
  "components-charts-bar-chart--grouped",
  "draws no zero line when every value is above 0",
  async (page) => {
    await expect(page.locator(BARS)).toHaveCount(8);
    expect(await zeroLines(page)).toEqual([]);
  },
);

/**
 * Each mark's own geometry (getBBox) in viewport pixels, for comparing where
 * marks sit. Not getBoundingClientRect: Firefox's is looser on an SVG path,
 * and reaches past a rounded bar's end by its corner radius.
 */
const boxes = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((els) =>
    els.map((el) => {
      const shape = el as SVGGraphicsElement;
      const box = shape.getBBox();
      const matrix = shape.getScreenCTM()!;
      const a = new DOMPoint(box.x, box.y).matrixTransform(matrix);
      const b = new DOMPoint(box.x + box.width, box.y + box.height).matrixTransform(matrix);
      return {
        left: Math.min(a.x, b.x),
        right: Math.max(a.x, b.x),
        top: Math.min(a.y, b.y),
        bottom: Math.max(a.y, b.y),
      };
    }),
  );

storyTest(
  "components-charts-bar-chart--stacked",
  "reads the hovered segment's own row",
  async (page) => {
    await expect(page.locator(BARS)).toHaveCount(24);
    // Unovis binds a stacked bar to a record holding its row, not the row; read
    // as the row, the title was empty and the value "–".
    const point = await pointInside(page, BARS, 0);
    await page.mouse.move(point.x, point.y);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout.locator(".chart-readout__title")).toHaveText(/^[A-Z][a-z]{2}$/);
    await expect(readout.locator(".chart-readout__value")).toHaveText(/^\$\d{1,3}(,\d{3})*$/);
  },
);

storyTest(
  "components-charts-bar-chart--diverging",
  "puts disagreement left of 0, agreement right, and the middle across it",
  async (page) => {
    await expect(page.locator(BARS)).toHaveCount(20);
    const of = (key: string) => boxes(page, `${BARS}[unovis-series-key="${key}"]`);
    const [sd, d, n, a, sa] = await Promise.all(["sd", "d", "n", "a", "sa"].map(of));
    const leftSide = [...sd!, ...d!];
    const rightSide = [...a!, ...sa!];
    const zero = Math.max(...leftSide.map((b) => b.right));
    // Every disagreeing bar ends where every agreeing one starts: at 0.
    expect(Math.min(...rightSide.map((b) => b.left))).toBeGreaterThanOrEqual(zero - 1);
    for (const bar of n!) {
      expect(bar.left).toBeLessThan(zero);
      expect(bar.right).toBeGreaterThan(zero);
    }
    // And the axis counts away from 0 both ways.
    const ticks = await page
      .locator('.chart__plot [class*="-tick"] text')
      .evaluateAll((texts) => texts.map((t) => t.textContent).filter(Boolean));
    expect(ticks.filter((t) => t!.includes("%"))).toEqual(["100%", "50%", "0%", "50%", "100%"]);
  },
);

storyTest(
  "components-charts-bar-chart--value-labels",
  "names each bar's value past its end, clear of every bar",
  async (page) => {
    await expect(page.locator(BARS)).toHaveCount(8);
    const labels = page.locator(".chart__value-label");
    await expect(labels).toHaveCount(8);
    const texts = await labels.allTextContents();
    expect(texts.map(Number).sort((x, y) => x - y)).toEqual([12, 15, 28, 35, 36, 38, 42, 51]);
    const bars = await boxes(page, BARS);
    for (const label of await boxes(page, ".chart__value-label")) {
      for (const bar of bars) {
        const overlaps =
          label.left < bar.right - 0.5 &&
          label.right > bar.left + 0.5 &&
          label.top < bar.bottom - 0.5 &&
          label.bottom > bar.top + 0.5;
        expect(overlaps).toBe(false);
      }
    }
  },
);

storyTest(
  "components-charts-area-chart--expanded",
  "fills solid bands and reads each value with its share",
  async (page) => {
    const bands = page.locator(".chart__solid-area path");
    await expect(bands).toHaveCount(4);
    const paint = await bands
      .first()
      .evaluate((p) => [getComputedStyle(p).fillOpacity, getComputedStyle(p).strokeWidth]);
    expect(paint).toEqual(["1", "2px"]);
    const box = (await plot(page).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout.locator(".chart-readout__value")).toHaveText(
      Array(4).fill(/^\d{1,3}(,\d{3})* \(\d{1,3}%\)$/),
    );
  },
);

storyTest(
  "components-charts-area-chart--stream",
  "has no value axis, and reads its values from the readout",
  async (page) => {
    await expect(page.locator(".chart__solid-area path")).toHaveCount(4);
    const ticks = await page
      .locator('.chart__plot [class*="-tick"] text')
      .evaluateAll((texts) => texts.map((t) => t.textContent).filter(Boolean));
    expect(ticks.length).toBeGreaterThan(0);
    for (const tick of ticks) expect(tick).toMatch(/^[A-Z][a-z]{2}$/);
    const box = (await plot(page).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.locator(".chart-readout__row")).toHaveCount(4);
  },
);

/**
 * The box a mark is clipped to, in viewport pixels. Unovis clips each
 * component's group to the plot area, so a mark drawn past it is cut off
 * whatever its own box says: the line's end labels are drawn in its group.
 */
const clipBox = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => {
      let group: Element | null = el;
      while (group && !(group as SVGElement).style.clipPath) group = group.parentElement;
      if (!group) throw new Error("the mark is not clipped");
      const id = /#([^")]+)/.exec((group as SVGElement).style.clipPath)![1]!;
      const rect = document.getElementById(id)!.querySelector("rect")!;
      const matrix = (group as SVGGraphicsElement).getScreenCTM()!;
      const at = (name: string) => Number(rect.getAttribute(name));
      const a = new DOMPoint(at("x"), at("y")).matrixTransform(matrix);
      const b = new DOMPoint(at("x") + at("width"), at("y") + at("height")).matrixTransform(matrix);
      return { left: a.x, top: a.y, right: b.x, bottom: b.y };
    });

/** Every end label lies whole inside the plot's clip, and no two overlap. */
async function expectEndLabelsWholeAndApart(page: Page) {
  const clip = await clipBox(page, ".chart__end-label");
  const labels = await boxes(page, ".chart__end-label text");
  for (const label of labels) {
    expect(label.top).toBeGreaterThanOrEqual(clip.top - 0.5);
    expect(label.bottom).toBeLessThanOrEqual(clip.bottom + 0.5);
    expect(label.right).toBeLessThanOrEqual(clip.right + 0.5);
  }
  const byTop = [...labels].sort((a, b) => a.top - b.top);
  for (let i = 1; i < byTop.length; i++) {
    expect(byTop[i]!.top).toBeGreaterThanOrEqual(byTop[i - 1]!.bottom - 0.5);
  }
}

storyTest(
  "components-charts-line-chart--slope",
  "names each line at its end with its last value, whole and apart",
  async (page) => {
    await expect(page.locator(LINES)).toHaveCount(4);
    await expect(page.locator(".chart__point")).toHaveCount(8);
    await expect(page.locator(".chart__end-label-name")).toHaveText([
      "North America",
      "Europe",
      "Asia Pacific",
      "Latin America",
    ]);
    await expect(page.locator(".chart__end-label-value")).toHaveText(["51", "38", "36", "15"]);
    // Europe ends at 38 and Asia Pacific at 36: drawn at their values, their
    // labels would overlap.
    await expectEndLabelsWholeAndApart(page);
  },
);

storyTest(
  "components-charts-line-chart--bump",
  "puts first place at the top, and names June's ranks in order",
  async (page) => {
    await expect(page.locator(LINES)).toHaveCount(5);
    const ticks = await page
      .locator('.chart__plot [class*="-tick"] text')
      .evaluateAll((texts) =>
        texts
          .filter((t) => (t.textContent ?? "").startsWith("#"))
          .map((t) => ({ text: t.textContent, top: t.getBoundingClientRect().top })),
      );
    expect(ticks.sort((a, b) => a.top - b.top).map((t) => t.text)).toEqual([
      "#1",
      "#2",
      "#3",
      "#4",
      "#5",
    ]);
    const june = await page.locator(".chart__end-label").evaluateAll((groups) =>
      groups
        .map((g) => ({
          name: g.querySelector(".chart__end-label-name")!.textContent,
          top: g.querySelector("text")!.getBoundingClientRect().top,
        }))
        .sort((a, b) => a.top - b.top)
        .map((g) => g.name),
    );
    expect(june).toEqual(["Blog", "Storefront", "Dashboard", "Docs", "Portfolio"]);
    // Last place sits on the plot's foot; its label is still whole.
    await expectEndLabelsWholeAndApart(page);
  },
);

storyTest(
  "components-charts-line-chart--uncertainty",
  "draws the forecast's range under its line, and reads it",
  async (page) => {
    await expect(page.locator(LINES)).toHaveCount(2);
    const band = page.locator(".chart__series-band");
    await expect(band).toHaveCount(1);
    const paint = await band.evaluate((b) => {
      const forecast = document.querySelectorAll('path[class*="-linePath"]')[1]!;
      return {
        tint: getComputedStyle(b).fill === getComputedStyle(forecast).stroke,
        opacity: getComputedStyle(b).opacity,
        under: !!(b.compareDocumentPosition(forecast) & Node.DOCUMENT_POSITION_FOLLOWING),
      };
    });
    expect(paint).toEqual({ tint: true, opacity: "0.16", under: true });
    // The range starts where the forecast does, in August.
    const [range] = await boxes(page, ".chart__series-band");
    const [, forecast] = await boxes(page, LINES);
    expect(Math.abs(range!.left - forecast!.left)).toBeLessThan(1);

    await page.locator(".chart__focus").focus();
    await page.keyboard.press("End");
    const readout = page.locator(".chart-readout");
    await expect(readout.locator(".chart-readout__title")).toHaveText("Dec");
    const interval = readout.locator(".chart-readout__row").filter({ hasText: "80% interval" });
    await expect(interval.locator(".chart-readout__value")).toHaveText(
      /^\$\d{1,3}(,\d{3})*–\$\d{1,3}(,\d{3})*$/,
    );
    await expect(page.locator(".chart__live")).toHaveText(
      /^Dec\. .*80% interval: \$[\d,]+–\$[\d,]+/,
    );
    await expect(page.locator(".chart__table thead th")).toHaveText([
      "Month",
      "Actual",
      "Forecast",
      "80% interval",
    ]);
  },
);

storyTest(
  "components-charts-line-chart--live",
  "starts paused, keeps the last 30 seconds as rows arrive, and pauses again",
  async (page) => {
    await expect(page.locator(LINES)).toHaveCount(1);
    const rows = page.locator(".chart__table tbody tr");
    await expect(rows).toHaveCount(30);
    const latest = () => rows.last().locator("th").textContent();
    expect(await latest()).toBe("09:00:29");
    await page.waitForTimeout(1_500);
    expect(await latest()).toBe("09:00:29");

    await page.getByRole("button", { name: "Start updates" }).click();
    await expect.poll(latest, { timeout: 5_000 }).not.toBe("09:00:29");
    await expect(rows).toHaveCount(30);
    await expect(page.locator(LINES)).toHaveCount(1);

    await page.getByRole("button", { name: "Pause updates" }).click();
    await expect(page.getByRole("button", { name: "Start updates" })).toBeVisible();
    const paused = await latest();
    await page.waitForTimeout(1_500);
    expect(await latest()).toBe(paused);
    await expect(rows).toHaveCount(30);
  },
);

storyTest(
  "components-data-display-stat--with-sparkline",
  "names the sparkline with its trend",
  async (page) => {
    const spark = page.locator(".sparkline");
    await expect(spark).toHaveAttribute("role", "img");
    await expect(spark).toHaveAttribute(
      "aria-label",
      /^Visits, last 30 days, rising from 1,200 to /,
    );
    await expect(spark.locator(LINES)).toHaveCount(1);
  },
);

/**
 * A theme reaches the plot, not just the frame: bar rounding follows the radius
 * token, the plot's padding the spacing tokens, and the axis labels the type
 * tokens. Set here the way a theme sets them, on an ancestor's style, so the
 * chart has to notice the change and redraw.
 */
storyTest(
  "components-charts-bar-chart--grouped",
  "follows the theme's radius, spacing and type",
  async (page) => {
    await expect(page.locator(BARS).first()).toBeVisible();
    const firstBar = () => page.locator(BARS).first().getAttribute("d");
    const firstBarLeft = () =>
      page
        .locator(BARS)
        .first()
        .evaluate((el) => el.getBoundingClientRect().left);
    const tickSize = () =>
      page
        .locator('.chart__plot [class*="-tick"] text')
        .first()
        .evaluate((el) => getComputedStyle(el).fontSize);
    const setToken = (name: string, value: string) =>
      page.evaluate(([n, v]) => document.documentElement.style.setProperty(n!, v!), [name, value]);

    expect(await firstBar()).toMatch(/a4,4/);
    await setToken("--border-radius-02", "0px");
    await expect.poll(firstBar).not.toMatch(/a4,4/);

    const before = await firstBarLeft();
    await setToken("--spacing-space-04", "40px");
    await expect.poll(firstBarLeft).toBeGreaterThan(before + 20);

    // The default text size sets plot labels in the body-small token.
    expect(await tickSize()).toBe("12px");
    await setToken("--type-size-body-small", "16px");
    await expect.poll(tickSize).toBe("16px");
  },
);

storyTest(
  "components-charts-sparkline--bar",
  "draws a column a day from zero, in the first slot, with no line",
  async (page) => {
    const spark = page.locator(".sparkline");
    await expect(spark.locator(BARS)).toHaveCount(14);
    await expect(spark.locator(LINES)).toHaveCount(0);
    await expect(spark).toHaveAttribute("aria-label", /^Orders a day, falling from 42 to 33 /);
    const [columns, slot] = await spark.evaluate((el, selector) => {
      const probe = document.createElement("span");
      probe.style.color = "var(--color-chart-1)";
      el.appendChild(probe);
      const colour = getComputedStyle(probe).color;
      probe.remove();
      const bars = [...el.querySelectorAll(selector)].map((b) => {
        const box = b.getBoundingClientRect();
        return { bottom: box.bottom, height: box.height, fill: getComputedStyle(b).fill };
      });
      return [bars, colour];
    }, BARS);
    // Every column stands on the same floor, and its height is its value's
    // share of the tallest (61 orders), so 28 orders is a column, not a dot.
    const floor = columns[0]!.bottom;
    const tallest = Math.max(...columns.map((c) => c.height));
    for (const c of columns) expect(c.bottom).toBeCloseTo(floor, 0);
    expect(columns[6]!.height / tallest).toBeCloseTo(28 / 61, 1);
    expect(new Set(columns.map((c) => c.fill))).toEqual(new Set([slot]));
  },
);

storyTest("components-charts-sparkline--brand", "draws in the brand colour", async (page) => {
  await expect(page.locator(LINES).first()).toBeVisible();
  const [line, brand] = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.color = "var(--color-chart-brand)";
    document.body.appendChild(probe);
    const path = document.querySelector('path[class*="-linePath"]')!;
    return [getComputedStyle(path).stroke, getComputedStyle(probe).color];
  });
  expect(brand).not.toBe("");
  expect(line).toBe(brand);
});

storyTest(
  "components-charts-bar-chart--brand-palette",
  "paints its series and their keys in the four brand shades",
  async (page) => {
    await expect(page.locator(BARS).first()).toBeVisible();
    const [fills, keys, shades] = await page.evaluate((selector) => {
      const figure = document.querySelector("figure.chart")!;
      const probe = document.createElement("span");
      figure.appendChild(probe);
      const shades = [1, 2, 3, 4].map((n) => {
        probe.style.color = `var(--color-chart-brand-${n})`;
        return getComputedStyle(probe).color;
      });
      probe.remove();
      const fills = [...figure.querySelectorAll(selector)].map((b) => getComputedStyle(b).fill);
      const keys = [...figure.querySelectorAll(".chart__legend-item .chart__key")].map(
        (k) => getComputedStyle(k).backgroundColor,
      );
      return [[...new Set(fills)], keys, shades];
    }, BARS);
    expect(new Set(shades).size).toBe(4);
    expect(new Set(fills)).toEqual(new Set(shades));
    expect(keys).toEqual(shades);
  },
);

storyTest(
  "components-charts-donut-chart--brand-palette",
  "keeps three slices and folds the rest into Other",
  async (page) => {
    const items = page.locator(".chart__legend-item");
    await expect(items).toHaveCount(4);
    await expect(items.last()).toContainText("Other");
  },
);

const POINTS = '.chart__plot g[class*="-point"]:not([class*="-point-group"])';

/** Each drawn point: its row's name, its centre in the viewport, its diameter and its fill opacity. */
const scatterPoints = (page: Page) =>
  page.locator(POINTS).evaluateAll((els) =>
    els.map((el) => {
      const path = el.querySelector("path")!;
      const box = path.getBoundingClientRect();
      const row = (el as Element & { __data__: { row: Record<string, unknown> } }).__data__.row;
      return {
        name: String(row.campaign),
        x: box.x + box.width / 2,
        y: box.y + box.height / 2,
        size: path.getBBox().width,
        opacity: getComputedStyle(path).fillOpacity,
      };
    }),
  );

storyTest(
  "components-charts-scatter-chart--default",
  "reads the nearest point to the pointer, and pins it on a click",
  async (page) => {
    await expect(page.locator(POINTS)).toHaveCount(13);
    await expect(plot(page).getByText("Ad spend", { exact: true })).toBeVisible();
    await expect(plot(page).getByText("Revenue", { exact: true })).toBeVisible();
    const newsletter = (await scatterPoints(page)).find((p) => p.name === "Newsletter")!;
    // Beside the point, not on it: the readout is still the point's.
    await page.mouse.move(newsletter.x + 9, newsletter.y + 6);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("Newsletter");
    await expect(readout).toContainText("$150");
    await expect(readout).toContainText("$2,900");
    await expect(readout).toContainText("Email");
    const points = await scatterPoints(page);
    expect(points.filter((p) => p.opacity === "1").map((p) => p.name)).toEqual(["Newsletter"]);

    // Far from every point, nothing is read.
    const box = (await plot(page).boundingBox())!;
    await page.mouse.move(box.x + box.width - 30, box.y + box.height - 60);
    await expect(readout).toBeHidden();

    // A click pins what the pointer reads, and it stays when the pointer leaves.
    await page.mouse.move(newsletter.x + 9, newsletter.y + 6);
    await expect(readout).toContainText("Newsletter");
    await page.mouse.click(newsletter.x + 9, newsletter.y + 6);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    await page.mouse.move(box.x + box.width - 30, box.y + box.height - 60);
    await expect(readout).toContainText("Newsletter");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
  },
);

storyTest(
  "components-charts-scatter-chart--default",
  "steps through the points in the table's order, and sets back other groups for a legend entry",
  async (page) => {
    await expect(page.locator(POINTS)).toHaveCount(13);
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    const live = page.locator(".chart__live");
    await expect(live).toHaveText(
      "Spring seed sale. Ad spend: $2,400, Revenue: $9,600, Channel: Search",
    );
    await page.keyboard.press("End");
    await expect(live).toHaveText("Gift guide. Ad spend: $450, Revenue: $5,200, Channel: Email");
    await page.keyboard.press("Escape");

    await page.locator('.chart__legend-item[data-series="Email"]').hover();
    await expect
      .poll(async () => (await scatterPoints(page)).filter((p) => p.opacity === "0.35").length)
      .toBe(9);
  },
);

storyTest(
  "components-charts-scatter-chart--bubble",
  "sizes each bubble's area by its orders, and draws the largest first",
  async (page) => {
    await expect(page.locator(POINTS)).toHaveCount(13);
    const points = await scatterPoints(page);
    // Spring seed sale's 310 orders are the most: the largest bubble, drawn
    // under every other. Win-back's 60 are a bubble with 60/310 of its area.
    expect(points[0]!.name).toBe("Spring seed sale");
    const size = (name: string) => points.find((p) => p.name === name)!.size;
    expect(size("Spring seed sale")).toBeCloseTo(32, 0);
    expect((size("Win-back") / size("Spring seed sale")) ** 2).toBeCloseTo(60 / 310, 2);
    const sizes = points.map((p) => p.size);
    expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
  },
);

const DOT_ROWS = ".chart__plot .chart__dot-row";

/** Each dot's centre in the viewport, with its row's place and its series. */
const dotCentres = (page: Page) =>
  page.locator(".chart__plot .chart__dot").evaluateAll((els) =>
    els.map((el) => {
      const box = el.getBoundingClientRect();
      return {
        row: Array.from(el.parentElement!.parentElement!.children).indexOf(el.parentElement!),
        series: el.getAttribute("unovis-series-key"),
        x: box.x + box.width / 2,
        y: box.y + box.height / 2,
      };
    }),
  );

storyTest(
  "components-charts-dot-chart--default",
  "reads the row nearest the pointer, sets back the others, and pins it on a click",
  async (page) => {
    await expect(page.locator(DOT_ROWS)).toHaveCount(6);
    await expect(page.locator(".chart__plot .chart__dot")).toHaveCount(12);
    // Denver is the third row: between its two dots, on its line but on neither.
    const denver = (await dotCentres(page)).filter((d) => d.row === 2);
    const between = { x: (denver[0]!.x + denver[1]!.x) / 2, y: denver[0]!.y + 4 };
    await page.mouse.move(between.x, between.y);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("Denver");
    await expect(readout).toContainText("71");
    await expect(readout).toContainText("80");
    await expect(page.locator(`${DOT_ROWS}.chart__mark--active`)).toHaveCount(1);
    const opacities = await page
      .locator(DOT_ROWS)
      .evaluateAll((rows) => rows.map((r) => getComputedStyle(r).opacity));
    expect(opacities).toEqual(["0.35", "0.35", "1", "0.35", "0.35", "0.35"]);

    await page.mouse.click(between.x, between.y);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    const box = (await plot(page).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 40);
    await expect(readout).toContainText("Denver");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
  },
);

storyTest(
  "components-charts-dot-chart--default",
  "steps through the rows in the table's order, and sets back a series for a legend entry",
  async (page) => {
    await expect(page.locator(DOT_ROWS)).toHaveCount(6);
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    const live = page.locator(".chart__live");
    await expect(live).toHaveText("Portland. Last year: 78, This year: 86");
    await page.keyboard.press("ArrowDown");
    await expect(live).toHaveText("Austin. Last year: 82, This year: 84");
    await page.keyboard.press("End");
    await expect(live).toHaveText("Seattle. Last year: 80, This year: 91");
    await page.keyboard.press("Escape");

    await page.locator('.chart__legend-item[data-series="last"]').hover();
    await expect
      .poll(() =>
        page
          .locator(".chart__plot .chart__dot")
          .evaluateAll(
            (dots) => dots.filter((d) => getComputedStyle(d).fillOpacity === "0.35").length,
          ),
      )
      .toBe(6);
  },
);

storyTest(
  "components-charts-dot-chart--lollipop",
  "starts every stem on the axis line and ends it at its dot",
  async (page) => {
    await expect(page.locator(".chart__plot .chart__dot-stem")).toHaveCount(8);
    const geometry = await page.locator(".chart__plot .chart__dot-row").evaluateAll((rows) =>
      rows.map((row) => {
        const stem = row.querySelector("line")!.getBoundingClientRect();
        const dot = row.querySelector("circle")!.getBoundingClientRect();
        return { start: stem.left, end: stem.right, dot: dot.left + dot.width / 2 };
      }),
    );
    // Where 0 is: its tick's gridline on the value axis.
    const zero = await page
      .locator('.chart__plot g[class*="-axis"] .tick')
      .filter({ hasText: /^0$/ })
      .locator("line")
      .evaluate((line) => line.getBoundingClientRect().left);
    for (const row of geometry) {
      expect(Math.abs(row.start - zero)).toBeLessThanOrEqual(1.5);
      expect(Math.abs(row.end - row.dot)).toBeLessThanOrEqual(1.5);
    }
    // Most first, as the data lists them.
    const ends = geometry.map((r) => r.end);
    expect(ends).toEqual([...ends].sort((a, b) => b - a));
  },
);

storyTest(
  "components-charts-dot-chart--dumbbell",
  "joins each row's dots from its least value to its most",
  async (page) => {
    await expect(page.locator(".chart__plot .chart__dot-connector")).toHaveCount(6);
    const rows = await page.locator(".chart__plot .chart__dot-row").evaluateAll((rows) =>
      rows.map((row) => {
        // In the row's own coordinates: a box would take in the rounded caps
        // in some browsers and not others.
        const bar = row.querySelector(".chart__dot-connector")!;
        const xs = Array.from(row.querySelectorAll("circle")).map((c) =>
          Number(c.getAttribute("cx")),
        );
        return {
          from: Math.min(Number(bar.getAttribute("x1")), Number(bar.getAttribute("x2"))),
          to: Math.max(Number(bar.getAttribute("x1")), Number(bar.getAttribute("x2"))),
          least: Math.min(...xs),
          most: Math.max(...xs),
        };
      }),
    );
    for (const row of rows) {
      expect(row.from).toBeCloseTo(row.least, 1);
      expect(row.to).toBeCloseTo(row.most, 1);
    }
  },
);

const RIGHT_TICKS = ".chart__axis-right g.tick";

/** Each tick of an axis' group, by its label: its y in the viewport. */
const tickYs = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((ticks) =>
    Object.fromEntries(
      ticks.map((t) => {
        const box = t.getBoundingClientRect();
        return [t.textContent ?? "", Math.round((box.y + box.height / 2) * 10) / 10];
      }),
    ),
  );

storyTest(
  "components-charts-composed-chart--default",
  "labels the left axis' gridlines on the right, and draws a rate where its label says",
  async (page) => {
    await expect(page.locator('[class*="-barGroup"]')).toHaveCount(12);
    await expect(page.locator(RIGHT_TICKS)).toHaveCount(8);
    // Every right label sits on a left gridline: the two axes share one set.
    const right = Object.values(await tickYs(page, RIGHT_TICKS));
    const left = Object.values(
      await tickYs(page, '.chart__plot [class*="axis-component"]:not(.chart__axis-right) g.tick'),
    ).filter((y) => y < Math.max(...right) + 2);
    for (const y of right) expect(left.some((l) => Math.abs(l - y) <= 1)).toBe(true);

    // January's rate is 3.2%: its line starts on the 3.2% gridline.
    const at = (await tickYs(page, RIGHT_TICKS))["3.2%"]!;
    const start = await page.locator('.chart__plot path[class*="linePath"]').evaluate((path) => {
      const p = (path as SVGPathElement).getPointAtLength(0);
      return new DOMPoint(p.x, p.y).matrixTransform((path as SVGPathElement).getScreenCTM()!).y;
    });
    expect(Math.abs(start - at)).toBeLessThanOrEqual(1.5);

    await expect(page.locator(".chart__legend-item").nth(1)).toHaveText(
      "Conversion rate (right axis)",
    );
  },
);

storyTest(
  "components-charts-composed-chart--default",
  "reads every series at the pointer in its own units, pins it, and steps from the keyboard",
  async (page) => {
    await expect(page.locator('[class*="-barGroup"]')).toHaveCount(12);
    const bars = page.locator('[class*="-barGroup"]');
    const may = (await bars.nth(4).boundingBox())!;
    await page.mouse.move(may.x + may.width / 2, may.y + may.height / 2);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("May");
    await expect(readout).toContainText("52,192");
    await expect(readout).toContainText("2.6%");
    await page.mouse.click(may.x + may.width / 2, may.y + may.height / 2);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    const box = (await plot(page).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 60);
    await expect(readout).toContainText("May");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();

    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    const live = page.locator(".chart__live");
    await expect(live).toHaveText("Jan. Sessions: 42,000, Conversion rate: 3.2%");
    await page.keyboard.press("End");
    await expect(live).toHaveText("Dec. Sessions: 64,589, Conversion rate: 3.3%");
    await page.keyboard.press("Escape");

    await page.locator('.chart__legend-item[data-series="conversion"]').hover();
    await expect
      .poll(() =>
        page.locator('.chart__plot [class*="-bar"][unovis-series-key].chart__mark--muted').count(),
      )
      .toBe(12);
  },
);

storyTest(
  "components-charts-composed-chart--one-axis",
  "names a reference in the gutter beside the plot, clear of the bars",
  async (page) => {
    await expect(page.locator('[class*="-barGroup"]')).toHaveCount(12);
    await expect(page.locator(".chart__axis-right")).toHaveCount(0);
    const label = (await page
      .locator(".chart__reference text")
      .filter({ hasText: "Target" })
      .boundingBox())!;
    const last = (await page.locator('[class*="-barGroup"]').last().boundingBox())!;
    expect(label.x).toBeGreaterThanOrEqual(last.x + last.width);
  },
);

const STEPS = ".chart__plot .chart__waterfall-step";

/** Each step's kind and bar, in the plot's own coordinates. */
const waterfallBars = (page: Page) =>
  page.locator(STEPS).evaluateAll((steps) =>
    steps.map((step) => {
      const bar = step.querySelector(".chart__waterfall-bar")!;
      const n = (name: string) => Number(bar.getAttribute(name));
      return {
        kind: step.getAttribute("unovis-series-key")!.replace("key:", ""),
        x: n("x"),
        y: n("y"),
        width: n("width"),
        height: n("height"),
      };
    }),
  );

storyTest(
  "components-charts-waterfall-chart--default",
  "reads the step at the pointer, wherever along it, sets back the others, and pins it on a click",
  async (page) => {
    await expect(page.locator(STEPS)).toHaveCount(7);
    // Above the cost of goods' bar, in its column but on none of it.
    const costs = (await page.locator(".chart__plot .chart__waterfall-bar").nth(1).boundingBox())!;
    const above = { x: costs.x + costs.width / 2, y: costs.y - 12 };
    await page.mouse.move(above.x, above.y);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("Cost of goods");
    await expect(readout).toContainText("-$210");
    await expect(readout).toContainText("$310");
    await expect(page.locator(`${STEPS}.chart__mark--active`)).toHaveCount(1);
    const opacities = await page
      .locator(STEPS)
      .evaluateAll((steps) => steps.map((s) => getComputedStyle(s).opacity));
    expect(opacities).toEqual(["0.35", "1", "0.35", "0.35", "0.35", "0.35", "0.35"]);

    await page.mouse.click(above.x, above.y);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    const box = (await plot(page).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 60);
    await expect(readout).toContainText("Cost of goods");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
  },
);

storyTest(
  "components-charts-waterfall-chart--default",
  "steps through the steps with the running total, and sets back other kinds for a legend entry",
  async (page) => {
    await expect(page.locator(STEPS)).toHaveCount(7);
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    const live = page.locator(".chart__live");
    await expect(live).toHaveText("Revenue. Increase: +$520, Total: $520");
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText("Cost of goods. Decrease: -$210, Total: $310");
    await page.keyboard.press("End");
    await expect(live).toHaveText("Operating profit. Total: $130");
    await page.keyboard.press("Escape");

    await page.locator('.chart__legend-item[data-series="total"]').hover();
    await expect.poll(() => page.locator(`${STEPS}.chart__mark--muted`).count()).toBe(5);
  },
);

storyTest(
  "components-charts-waterfall-chart--default",
  "runs each connector level from one bar's end to the next one's start, and stands totals on the axis line",
  async (page) => {
    await expect(page.locator(".chart__plot .chart__waterfall-connector")).toHaveCount(6);
    // Settled: the last bar has grown to its full height.
    await expect.poll(async () => (await waterfallBars(page)).at(-1)!.height).toBeGreaterThan(10);
    const bars = await waterfallBars(page);
    const lines = await page
      .locator(".chart__plot .chart__waterfall-connector")
      .evaluateAll((lines) =>
        lines.map((l) => ({
          x1: Number(l.getAttribute("x1")),
          x2: Number(l.getAttribute("x2")),
          y1: Number(l.getAttribute("y1")),
          y2: Number(l.getAttribute("y2")),
        })),
      );
    // Every total here is above 0, so a rise and a total end at the top, and
    // a fall at the foot; a change starts at the other end.
    const end = (b: (typeof bars)[number]) => (b.kind === "decrease" ? b.y + b.height : b.y);
    const start = (b: (typeof bars)[number]) => (b.kind === "increase" ? b.y + b.height : b.y);
    lines.forEach((line, i) => {
      const from = bars[i]!;
      const to = bars[i + 1]!;
      expect(line.y2).toBe(line.y1);
      expect(line.x1).toBeCloseTo(from.x + from.width, 1);
      expect(line.x2).toBeCloseTo(to.x, 1);
      expect(line.y1).toBeCloseTo(end(from), 1);
      expect(line.y1).toBeCloseTo(start(to), 1);
    });
    // No label hangs near 0, so the plot's foot is 0: the axis line runs
    // under the revenue and both profits, with no gap.
    // From the line's own geometry: Firefox's box for the path takes in its
    // stroke and then some, 2px either side.
    const axis = await page
      .locator('.chart__plot g[class*="-axis"] .domain')
      .first()
      .evaluate((path) => {
        const line = path as SVGGraphicsElement;
        const box = line.getBBox();
        return new DOMPoint(box.x, box.y + box.height).matrixTransform(line.getScreenCTM()!).y;
      });
    const feet = await page
      .locator(".chart__plot .chart__waterfall-bar")
      .evaluateAll((rects) => rects.map((r) => r.getBoundingClientRect().bottom));
    for (const i of [0, 2, 6]) expect(Math.abs(feet[i]! - axis)).toBeLessThanOrEqual(1.5);
  },
);

storyTest(
  "components-charts-waterfall-chart--horizontal",
  "stands each balance on 0, keeps every label clear of the bars, and lists the reference",
  async (page) => {
    await expect(page.locator(STEPS)).toHaveCount(7);
    await expect.poll(async () => (await waterfallBars(page)).at(-1)!.width).toBeGreaterThan(10);
    const bars = await page
      .locator(".chart__plot .chart__waterfall-bar")
      .evaluateAll((rects) => rects.map((r) => r.getBoundingClientRect().toJSON() as DOMRect));
    // Down the plot, in the data's order.
    const tops = bars.map((b) => b.top);
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    // Where 0 is: its tick's gridline on the value axis.
    const zero = await page
      .locator('.chart__plot g[class*="-axis"] .tick')
      .filter({ hasText: /^\$0$/ })
      .locator("line")
      .evaluate((line) => line.getBoundingClientRect().left);
    expect(Math.abs(bars[0]!.left - zero)).toBeLessThanOrEqual(1.5);
    expect(Math.abs(bars.at(-1)!.left - zero)).toBeLessThanOrEqual(1.5);

    // In the plot's own coordinates, from each label's advance: Firefox's box
    // for an SVG text takes in the font's whole em and side bearings, several
    // px past the glyphs, so a label 4px clear of its bar measures over it.
    const labels = await page.locator(".chart__plot .chart__value-label").evaluateAll((texts) =>
      texts.map((t) => {
        const text = t as SVGTextElement;
        const x = Number(text.getAttribute("x"));
        const y = Number(text.getAttribute("y"));
        const width = text.getComputedTextLength();
        const size = parseFloat(getComputedStyle(text).fontSize);
        const end = text.getAttribute("text-anchor") === "end";
        return {
          left: end ? x - width : x,
          right: end ? x : x + width,
          top: y - size / 2,
          bottom: y + size / 2,
        };
      }),
    );
    expect(labels).toHaveLength(7);
    const drawn = await waterfallBars(page);
    for (const label of labels) {
      for (const bar of drawn) {
        const apart =
          label.right <= bar.x ||
          label.left >= bar.x + bar.width ||
          label.bottom <= bar.y ||
          label.top >= bar.y + bar.height;
        expect(apart, JSON.stringify({ label, bar })).toBe(true);
      }
    }

    await expect(page.locator(".chart__reference")).toContainText("Minimum balance");
    await expect(page.locator(".chart__table tfoot")).toContainText("Minimum balance");
  },
);

const STAGES = ".chart__plot .chart__funnel-stage";

/** Each stage's bar, in the plot's own coordinates. */
const funnelBars = (page: Page) =>
  page.locator(".chart__plot .chart__funnel-bar").evaluateAll((rects) =>
    rects.map((r) => {
      const n = (name: string) => Number(r.getAttribute(name));
      return { x: n("x"), y: n("y"), width: n("width"), height: n("height") };
    }),
  );

/**
 * Each value and share's box, in the plot's own coordinates, from its advance:
 * Firefox's box for an SVG text takes in the font's whole em and side
 * bearings, several px past the glyphs.
 */
const funnelTexts = (page: Page) =>
  page
    .locator(".chart__plot .chart__value-label, .chart__plot .chart__funnel-rate")
    .evaluateAll((texts) =>
      texts.map((t) => {
        const text = t as SVGTextElement;
        const x = Number(text.getAttribute("x"));
        const y = Number(text.getAttribute("y"));
        const width = text.getComputedTextLength();
        const size = parseFloat(getComputedStyle(text).fontSize);
        const anchor = text.getAttribute("text-anchor");
        const left = anchor === "middle" ? x - width / 2 : anchor === "end" ? x - width : x;
        // `central` sets the text's middle on y; otherwise y is its baseline.
        const top = text.getAttribute("dominant-baseline") === "central" ? y - size / 2 : y - size;
        return { text: text.textContent, left, right: left + width, top, bottom: top + size };
      }),
    );

/** No value or share over a bar or another label. */
async function expectFunnelLabelsClear(page: Page, count: number) {
  // Settled: the last label has faded in.
  await expect
    .poll(() =>
      page
        .locator(".chart__plot .chart__funnel-rate")
        .last()
        .evaluate((t) => getComputedStyle(t).opacity),
    )
    .toBe("1");
  const texts = await funnelTexts(page);
  expect(texts).toHaveLength(count);
  const bars = await funnelBars(page);
  const apart = (
    a: { left: number; right: number; top: number; bottom: number },
    b: { left: number; right: number; top: number; bottom: number },
  ) => a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom;
  const box = (b: (typeof bars)[number]) => ({
    left: b.x,
    right: b.x + b.width,
    top: b.y,
    bottom: b.y + b.height,
  });
  for (const text of texts) {
    for (const bar of bars) expect(apart(text, box(bar)), JSON.stringify({ text, bar })).toBe(true);
    for (const other of texts) {
      if (other !== text) expect(apart(text, other), JSON.stringify({ text, other })).toBe(true);
    }
  }
}

storyTest(
  "components-charts-funnel-chart--default",
  "reads the stage in the pointer's row, wherever along it, sets back the others, and pins it on a click",
  async (page) => {
    await expect(page.locator(STAGES)).toHaveCount(5);
    await expect(page.locator(".chart__legend-item")).toHaveCount(0);
    // In Paid's row, well past its narrow bar.
    const paid = (await page.locator(".chart__plot .chart__funnel-bar").last().boundingBox())!;
    const beside = { x: paid.x + paid.width / 2 + 80, y: paid.y + paid.height / 2 };
    await page.mouse.move(beside.x, beside.y);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("Paid");
    await expect(readout).toContainText("690");
    await expect(readout).toContainText("37.3%");
    await expect(readout).toContainText("1.4%");
    await expect(page.locator(`${STAGES}.chart__mark--active`)).toHaveCount(1);
    const opacities = await page
      .locator(STAGES)
      .evaluateAll((stages) => stages.map((s) => getComputedStyle(s).opacity));
    expect(opacities).toEqual(["0.35", "0.35", "0.35", "0.35", "1"]);

    await page.mouse.click(beside.x, beside.y);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    const box = (await plot(page).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 60);
    await expect(readout).toContainText("Paid");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
  },
);

storyTest(
  "components-charts-funnel-chart--default",
  "steps through the stages with each one's share of the stage before and of the first",
  async (page) => {
    await expect(page.locator(STAGES)).toHaveCount(5);
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    const live = page.locator(".chart__live");
    await expect(live).toHaveText("Visited the site. People: 48,200, Overall: 100%");
    await page.keyboard.press("ArrowDown");
    await expect(live).toHaveText("Signed up. People: 9,640, Conversion: 20%, Overall: 20%");
    await page.keyboard.press("End");
    await expect(live).toHaveText("Paid. People: 690, Conversion: 37.3%, Overall: 1.4%");
  },
);

storyTest(
  "components-charts-funnel-chart--default",
  "centres every bar on one line, and keeps each value and share clear of the bars",
  async (page) => {
    await expect(page.locator(STAGES)).toHaveCount(5);
    // Five values and four shares.
    await expectFunnelLabelsClear(page, 9);
    const bars = await funnelBars(page);
    const centres = bars.map((b) => b.x + b.width / 2);
    for (const c of centres) expect(c).toBeCloseTo(centres[0]!, 0);
    const tops = bars.map((b) => b.y);
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
  },
);

storyTest(
  "components-charts-funnel-chart--vertical",
  "runs the stages across, centred on one line, with each value and share clear of the bars",
  async (page) => {
    await expect(page.locator(STAGES)).toHaveCount(5);
    await expectFunnelLabelsClear(page, 9);
    const bars = await funnelBars(page);
    const middles = bars.map((b) => b.y + b.height / 2);
    for (const m of middles) expect(m).toBeCloseTo(middles[0]!, 0);
    const lefts = bars.map((b) => b.x);
    expect(lefts).toEqual([...lefts].sort((a, b) => a - b));
  },
);

const CANDLES = ".chart__plot .chart__candle";

/** Each candle's body and wick, in the plot's own coordinates. */
const candleShapes = (page: Page) =>
  page.locator(CANDLES).evaluateAll((groups) =>
    groups.map((g) => {
      const body = g.querySelector(".chart__candle-body")!;
      const n = (name: string) => Number(body.getAttribute(name));
      const wick = (g.querySelector(".chart__candle-wick") as SVGPathElement).getBBox();
      return {
        kind: g.getAttribute("unovis-series-key"),
        fill: getComputedStyle(body).fill,
        stroke: getComputedStyle(body).stroke,
        x: n("x"),
        y: n("y"),
        width: n("width"),
        height: n("height"),
        wick: { x: wick.x + wick.width / 2, top: wick.y, bottom: wick.y + wick.height },
      };
    }),
  );

storyTest(
  "components-charts-candlestick-chart--default",
  "reads the candle in the pointer's column, wherever along it, sets back the others, and pins it on a click",
  async (page) => {
    await expect(page.locator(CANDLES)).toHaveCount(22);
    // Over Mar 5's column, at the plot's top, well clear of its candle.
    const box = (await plot(page).boundingBox())!;
    const candle = (await page.locator(CANDLES).nth(3).boundingBox())!;
    const above = { x: candle.x + candle.width / 2, y: box.y + 8 };
    await page.mouse.move(above.x, above.y);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("Mar 5");
    await expect(readout).toContainText("Down");
    await expect(readout).toContainText("-$2.92");
    await expect(readout).toContainText("$188.56");
    await expect(page.locator(`${CANDLES}.chart__mark--active`)).toHaveCount(1);
    const opacities = await page
      .locator(CANDLES)
      .evaluateAll((groups) => groups.map((g) => getComputedStyle(g).opacity));
    expect(opacities.filter((o) => o === "1")).toHaveLength(1);
    expect(opacities[3]).toBe("1");

    await page.mouse.click(above.x, above.y);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 60);
    await expect(readout).toContainText("Mar 5");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
  },
);

storyTest(
  "components-charts-candlestick-chart--default",
  "steps through the days with each one's change and its four prices",
  async (page) => {
    await expect(page.locator(CANDLES)).toHaveCount(22);
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    const live = page.locator(".chart__live");
    await expect(live).toHaveText(
      "Mar 2. Up: +$2.32, Open: $182.40, High: $186.72, Low: $182.00, Close: $184.72",
    );
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText(
      "Mar 3. Up: +$3.62, Open: $185.50, High: $189.81, Low: $184.06, Close: $189.12",
    );
    await page.keyboard.press("End");
    await expect(live).toHaveText(
      "Mar 31. Up: +$1.64, Open: $195.16, High: $197.92, Low: $193.47, Close: $196.80",
    );
  },
);

storyTest(
  "components-charts-candlestick-chart--default",
  "draws a rise hollow and a fall filled, each wick through its body's middle from the high to the low",
  async (page) => {
    await expect(page.locator(CANDLES)).toHaveCount(22);
    // Settled: the last candle has faded in.
    await expect
      .poll(() =>
        page
          .locator(CANDLES)
          .last()
          .evaluate((g) => getComputedStyle(g).opacity),
      )
      .toBe("1");
    const candles = await candleShapes(page);
    const up = candles.filter((c) => c.kind === "key:up");
    const down = candles.filter((c) => c.kind === "key:down");
    expect(up).toHaveLength(13);
    expect(down).toHaveLength(9);
    for (const c of up) {
      expect(c.fill).toBe("rgba(0, 0, 0, 0)");
      expect(c.stroke).not.toBe("none");
    }
    for (const c of down) expect(c.fill).not.toBe("rgba(0, 0, 0, 0)");
    // A hollow body's outline is inside its box: both kinds take the same room.
    const outer = (c: (typeof candles)[number]) => (c.kind === "key:up" ? c.width + 1.5 : c.width);
    for (const c of candles) expect(outer(c)).toBeCloseTo(outer(candles[0]!), 1);
    for (const c of candles) {
      expect(c.wick.x).toBeCloseTo(c.x + c.width / 2, 0);
      expect(c.wick.top).toBeLessThanOrEqual(c.y + 0.5);
      expect(c.wick.bottom).toBeGreaterThanOrEqual(c.y + c.height - 0.5);
    }
    // Evenly spaced in the data's order: weekends leave no gaps.
    const centres = candles.map((c) => c.wick.x);
    const step = centres[1]! - centres[0]!;
    for (let i = 1; i < centres.length; i++) {
      expect(centres[i]! - centres[i - 1]!).toBeCloseTo(step, 0);
    }
    // The month's highest high, Mar 31's, is the highest wick's top.
    const top = Math.min(...candles.map((c) => c.wick.top));
    expect(candles.at(-1)!.wick.top).toBeCloseTo(top, 0);
  },
);

storyTest(
  "components-charts-candlestick-chart--default",
  "hides the falls from the legend and keeps every rise where it was",
  async (page) => {
    await expect(page.locator(CANDLES)).toHaveCount(22);
    const before = await candleShapes(page);
    await page.locator('.chart__legend-item[data-series="down"]').click();
    await expect(page.locator(CANDLES)).toHaveCount(13);
    const after = await candleShapes(page);
    const rises = before.filter((c) => c.kind === "key:up");
    expect(after.map((c) => c.x)).toEqual(rises.map((c) => c.x));
    await expect(page.locator('.chart__legend-item[data-series="up"]')).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    // The table, there for a screen reader whatever the view, still lists every day.
    await expect(page.locator(".chart__table tbody tr")).toHaveCount(22);
  },
);

storyTest(
  "components-charts-candlestick-chart--weekly",
  "names only every tenth week on a year of candles, and draws and lists the offer price",
  async (page) => {
    await expect(page.locator(CANDLES)).toHaveCount(52);
    const ticks = await page
      .locator('.chart__plot g[class*="-axis"]')
      .first()
      .locator(".tick text")
      .allTextContents();
    expect(ticks).toEqual(["Jan 6", "Mar 17", "May 26", "Aug 4", "Oct 13", "Dec 22"]);
    await expect(page.locator(".chart__reference")).toContainText("Offer price");
    await expect(page.locator(".chart__table tfoot")).toContainText("Offer price");
  },
);

const GROUPS = ".chart__plot .chart__distribution-group";

/** Each group's opacity, in order: 0.35 is set back, 1 is not. */
const groupOpacities = (page: Page) =>
  page.locator(GROUPS).evaluateAll((groups) => groups.map((g) => getComputedStyle(g).opacity));

storyTest(
  "components-charts-distribution-chart--box-plot",
  "reads the day in the pointer's column, wherever along it, sets back the others, and pins it on a click",
  async (page) => {
    await expect(page.locator(GROUPS)).toHaveCount(7);
    await expect(page.locator(".chart__legend-item")).toHaveCount(0);
    // Sunday's column, high above its box.
    const sun = (await page.locator(".chart__distribution-box").last().boundingBox())!;
    const box = (await plot(page).boundingBox())!;
    const above = { x: sun.x + sun.width / 2, y: box.y + 12 };
    await page.mouse.move(above.x, above.y);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("Sun");
    await expect(readout).toContainText("55.5 min");
    await expect(readout).toContainText("128 min");
    await expect(readout).toContainText("Outliers");
    expect(await groupOpacities(page)).toEqual([...Array(6).fill("0.35"), "1"]);

    await page.mouse.click(above.x, above.y);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 60);
    await expect(readout).toContainText("Sun");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
  },
);

storyTest(
  "components-charts-distribution-chart--box-plot",
  "steps through the days with each one's count, five numbers and outliers",
  async (page) => {
    await expect(page.locator(GROUPS)).toHaveCount(7);
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    const live = page.locator(".chart__live");
    await expect(live).toHaveText(
      "Mon. Count: 30, Min: 21 min, Q1: 29 min, Median: 33 min, Q3: 41 min, Max: 96 min, Outliers: 2",
    );
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText(
      "Tue. Count: 30, Min: 13 min, Q1: 23 min, Median: 28.5 min, Q3: 34.8 min, Max: 52 min, Outliers: 0",
    );
    await page.keyboard.press("End");
    await expect(live).toHaveText(
      "Sun. Count: 30, Min: 25 min, Q1: 50 min, Median: 55.5 min, Q3: 71 min, Max: 128 min, Outliers: 1",
    );
  },
);

storyTest(
  "components-charts-distribution-chart--box-plot",
  "puts the median inside each box, and each outlier past its whiskers' caps",
  async (page) => {
    await expect(page.locator(GROUPS)).toHaveCount(7);
    const groups = await page.locator(GROUPS).evaluateAll((els) =>
      els.map((g) => {
        const n = (el: Element, name: string) => Number(el.getAttribute(name));
        const box = g.querySelector(".chart__distribution-box")!;
        const median = g.querySelector(".chart__distribution-median")!;
        const whisker = g.querySelector(".chart__distribution-whisker")!.getAttribute("d")!;
        const ends = [...whisker.matchAll(/V(-?[\d.]+)/g)].map((m) => Number(m[1]));
        return {
          top: n(box, "y"),
          bottom: n(box, "y") + n(box, "height"),
          median: n(median, "y1"),
          // Up is a smaller y: the whiskers' ends span from the highest to the lowest.
          reach: [Math.min(...ends), Math.max(...ends)],
          caps: [...whisker.matchAll(/M-?[\d.]+,(-?[\d.]+)H/g)].map((m) => Number(m[1])),
          outliers: [...g.querySelectorAll(".chart__distribution-outlier")].map((c) => n(c, "cy")),
        };
      }),
    );
    // Two on Monday, one each on Thursday to Sunday.
    expect(groups.map((g) => g.outliers.length)).toEqual([2, 0, 0, 1, 1, 1, 1]);
    // Each end is rounded to 0.01px on its own, so a whisker that starts on
    // its box's edge may read a hundredth inside it.
    const px = 0.05;
    for (const g of groups) {
      expect(g.median).toBeGreaterThanOrEqual(g.top - px);
      expect(g.median).toBeLessThanOrEqual(g.bottom + px);
      expect(g.reach[0]).toBeLessThanOrEqual(g.top + px);
      expect(g.reach[1]).toBeGreaterThanOrEqual(g.bottom - px);
      const [high, low] = [Math.min(...g.caps), Math.max(...g.caps)];
      for (const y of g.outliers) expect(y < high || y > low).toBe(true);
    }
  },
);

storyTest(
  "components-charts-distribution-chart--violin",
  "mirrors each violin about its quartiles' box, with the median on the box",
  async (page) => {
    await expect(page.locator(GROUPS)).toHaveCount(4);
    const violins = await page.locator(GROUPS).evaluateAll((els) =>
      els.map((g) => {
        const n = (el: Element, name: string) => Number(el.getAttribute(name));
        const d = g.querySelector(".chart__distribution-violin")!.getAttribute("d")!;
        const points = [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => [+m[1]!, +m[2]!]);
        const inner = g.querySelector(".chart__distribution-inner")!;
        const median = g.querySelector("circle.chart__distribution-median")!;
        return {
          points,
          centre: n(inner, "x") + n(inner, "width") / 2,
          top: n(inner, "y"),
          bottom: n(inner, "y") + n(inner, "height"),
          median: [n(median, "cx"), n(median, "cy")],
        };
      }),
    );
    for (const v of violins) {
      const half = v.points.length / 2;
      for (let i = 0; i < half; i++) {
        const [x1, y1] = v.points[i]!;
        const [x2, y2] = v.points[v.points.length - 1 - i]!;
        expect(y1).toBeCloseTo(y2!, 1);
        expect((x1! + x2!) / 2).toBeCloseTo(v.centre, 0);
      }
      expect(v.median[0]).toBeCloseTo(v.centre, 0);
      expect(v.median[1]).toBeGreaterThanOrEqual(v.top);
      expect(v.median[1]).toBeLessThanOrEqual(v.bottom);
    }
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    await expect(page.locator(".chart__live")).toHaveText(
      "Leeds. Count: 80, Min: 2.7 hr, Q1: 6.5 hr, Median: 8.7 hr, Q3: 21.8 hr, Max: 36.1 hr, Outliers: 0",
    );
  },
);

storyTest(
  "components-charts-distribution-chart--ridgeline",
  "grows to a row per month, top to bottom, and reads the lower ridge between two baselines",
  async (page) => {
    await expect(page.locator(GROUPS)).toHaveCount(12);
    // Twelve rows of 32px and the first ridge's room: taller than the 240 asked for.
    expect((await plot(page).boundingBox())!.height).toBeCloseTo(432, 0);
    const baselines = await page
      .locator(".chart__plot .chart__distribution-ridge")
      .evaluateAll((paths) =>
        paths.map((p) => {
          const box = (p as SVGGraphicsElement).getBoundingClientRect();
          return box.bottom;
        }),
      );
    expect(baselines).toEqual([...baselines].sort((a, b) => a - b));
    const x = (await plot(page).boundingBox())!.x + 120;
    const readout = page.locator(".chart-readout");
    // Just above December's baseline, and just below November's: both December's.
    await page.mouse.move(x, baselines[11]! - 4);
    await expect(readout).toContainText("Dec");
    await page.mouse.move(x, baselines[10]! + 4);
    await expect(readout).toContainText("Dec");
    await page.mouse.move(x, baselines[10]! - 4);
    await expect(readout).toContainText("Nov");
    await expect(readout).toContainText("9°C");
  },
);

storyTest(
  "components-charts-distribution-chart--beeswarm",
  "reads the dot at the pointer, from a swarm in which no dot covers another",
  async (page) => {
    await expect(page.locator(".chart__plot .chart__distribution-dot")).toHaveCount(96);
    const dots = await page
      .locator(".chart__plot .chart__distribution-dot")
      .evaluateAll((circles) =>
        circles.map((c) => [Number(c.getAttribute("cx")), Number(c.getAttribute("cy"))]),
      );
    for (let i = 0; i < dots.length; i++)
      for (let j = i + 1; j < dots.length; j++)
        expect(
          Math.hypot(dots[i]![0]! - dots[j]![0]!, dots[i]![1]! - dots[j]![1]!),
        ).toBeGreaterThan(8);

    // Mobile's one slow review, the highest dot in its swarm.
    const mobile = page.locator(GROUPS).nth(2).locator(".chart__distribution-dot");
    const ys = await mobile.evaluateAll((cs) => cs.map((c) => Number(c.getAttribute("cy"))));
    const slow = mobile.nth(ys.indexOf(Math.min(...ys)));
    const at = (await slow.boundingBox())!;
    await page.mouse.move(at.x + at.width / 2 + 3, at.y + at.height / 2);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("Mobile");
    await expect(readout).toContainText("10.5 hr");
    await expect(slow).toHaveClass(/chart__mark--active/);
    const opacities = await page
      .locator(".chart__plot .chart__distribution-dot")
      .evaluateAll((cs) => cs.map((c) => getComputedStyle(c).opacity));
    expect(opacities.filter((o) => o === "1")).toHaveLength(1);

    // The keyboard steps through the teams, each with its summary.
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    await expect(page.locator(".chart__live")).toHaveText(
      "Platform. Count: 24, Min: 1 hr, Q1: 4.4 hr, Median: 5.8 hr, Q3: 8 hr, Max: 10.5 hr, Outliers: 0",
    );
  },
);

/** A map's areas, by the name each shape carries. */
const mapAreaDs = (page: Page) =>
  page
    .locator(".chart__plot .chart__map-area")
    .evaluateAll((paths) =>
      Object.fromEntries(
        paths.map((p) => [
          (p as SVGPathElement & { __data__: { label: string } }).__data__.label,
          p.getAttribute("d") ?? "",
        ]),
      ),
    );

/** A viewport point on a path, `at` of the way along it. */
const pointOnPath = (page: Page, selector: string, at: number) =>
  page
    .locator(selector)
    .first()
    .evaluate((p, at) => {
      const path = p as SVGPathElement;
      const local = path.getPointAtLength(path.getTotalLength() * at);
      const screen = new DOMPoint(local.x, local.y).matrixTransform(path.getScreenCTM()!);
      return { x: screen.x, y: screen.y };
    }, at);

storyTest(
  "components-charts-map-chart--choropleth",
  "reads the country under the pointer, outlines it, and pins it on a click",
  async (page) => {
    const areas = page.locator(".chart__plot .chart__map-area");
    await expect(areas).toHaveCount(177);
    await expect(page.locator(".chart__legend-item")).toHaveCount(0);
    const usa = await page
      .locator(".chart__plot .chart__map-area")
      .evaluateAll((paths) =>
        paths.findIndex(
          (p) =>
            (p as SVGPathElement & { __data__: { label: string } }).__data__.label ===
            "United States of America",
        ),
      );
    const target = await pointInside(page, ".chart__plot .chart__map-area", usa);
    await page.mouse.move(target.x, target.y);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("United States of America");
    await expect(readout).toContainText("34%");
    await expect(page.locator(".chart__plot .chart__map-area.chart__mark--active")).toHaveCount(1);
    await page.mouse.click(target.x, target.y);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
  },
);

storyTest(
  "components-charts-map-chart--choropleth",
  "steps through the countries in the table's order",
  async (page) => {
    await expect(page.locator(".chart__plot .chart__map-area")).toHaveCount(177);
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    const live = page.locator(".chart__live");
    await expect(live).toHaveText("United States of America. Conversion: 34%");
    await page.keyboard.press("End");
    await expect(live).toHaveText("Egypt. Conversion: 12%");
    await expect(page.locator(".chart-readout")).toContainText("Egypt");
  },
);

storyTest(
  "components-charts-map-chart--bubble-map",
  "reads the nearest bubble, sizes each by area, and draws the largest first",
  async (page) => {
    const bubbles = page.locator(".chart__plot .chart__map-point");
    await expect(bubbles).toHaveCount(19);
    const radii = await bubbles.evaluateAll((cs) => cs.map((c) => Number(c.getAttribute("r"))));
    expect(radii).toEqual([...radii].sort((a, b) => b - a));
    // San Francisco's 420 teams to Nairobi's 35: areas in proportion.
    expect((radii[0]! / radii.at(-1)!) ** 2).toBeCloseTo(420 / 35, 0);
    // Beside the smallest bubble, not on it.
    const nairobi = (await bubbles.last().boundingBox())!;
    await page.mouse.move(nairobi.x + nairobi.width + 6, nairobi.y + nairobi.height / 2);
    const readout = page.locator(".chart-readout");
    await expect(readout).toContainText("Nairobi");
    await expect(readout).toContainText("35");
    const opacities = await bubbles.evaluateAll((cs) => cs.map((c) => getComputedStyle(c).opacity));
    expect(opacities.filter((o) => o === "1")).toHaveLength(1);
  },
);

storyTest(
  "components-charts-map-chart--route-map",
  "bends each route along its great circle, reads the route nearest the pointer, and steps through them",
  async (page) => {
    const routes = page.locator(".chart__plot .chart__map-route");
    await expect(routes).toHaveCount(10);
    await expect(page.locator(".chart__plot .chart__map-place")).toHaveCount(9);
    // Virginia to Dublin arcs north of the straight line between its ends.
    const dublin = page.locator(".chart__plot .chart__map-route").nth(1);
    const [start, middle, end] = await dublin.evaluate((p) => {
      const path = p as SVGPathElement;
      const length = path.getTotalLength();
      // A DOMPoint doesn't cross back from the page; its coordinates do.
      return [0, 0.5, 1].map((t) => {
        const { x, y } = path.getPointAtLength(length * t);
        return { x, y };
      });
    });
    expect(middle!.y).toBeLessThan((start!.y + end!.y) / 2 - 4);
    const near = await pointOnPath(page, ".chart__plot .chart__map-route >> nth=1", 0.5);
    await page.mouse.move(near.x, near.y + 4);
    await expect(page.locator(".chart-readout")).toContainText("Virginia → Dublin");
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    await expect(page.locator(".chart__live")).toHaveText("Virginia → Oregon. GB a day: 840");
  },
);

storyTest(
  "components-charts-map-chart--vector-field",
  "points each arrow its bearing and reads its speed and direction",
  async (page) => {
    const arrows = page.locator(".chart__plot .chart__map-vector");
    await expect(arrows).toHaveCount(84);
    // The roaring fifties blow east: each arrow's tip is right of its tail.
    const ends = await arrows.evaluateAll((paths) =>
      paths.slice(-12).map((p) => {
        const [tail, tip] = [...(p.getAttribute("d") ?? "").matchAll(/(-?[\d.]+),(-?[\d.]+)/g)];
        return Number(tip![1]) - Number(tail![1]);
      }),
    );
    for (const dx of ends) expect(dx).toBeGreaterThan(0);
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    await expect(page.locator(".chart__live")).toHaveText(
      /^65°N 165°W\. Speed: [\d.]+ m\/s, Blowing toward: \d+°$/,
    );
  },
);

storyTest(
  "components-charts-map-chart--globe",
  "turns to face each step, by a drag, and by Shift and an arrow key without stepping",
  async (page) => {
    await expect(page.locator(".chart__plot .chart__map-sphere")).toHaveCount(1);
    // Japan is on the far side of a globe facing the Atlantic.
    expect((await mapAreaDs(page))["Japan"]).toBe("");
    await page.locator(".chart__focus").focus();
    const live = page.locator(".chart__live");
    // Japan is the 26th row.
    await page.keyboard.press("Home");
    for (let i = 0; i < 25; i++) await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText("Japan. Conversion: 28%");
    await expect.poll(async () => (await mapAreaDs(page))["Japan"]).not.toBe("");
    await expect(page.locator(".chart-readout")).toContainText("Japan");
    await page.keyboard.press("Escape");

    // Shift+arrows turn without stepping or announcing.
    const before = (await mapAreaDs(page))["Japan"];
    await page.keyboard.press("Shift+ArrowRight");
    await expect.poll(async () => (await mapAreaDs(page))["Japan"]).not.toBe(before);
    await expect(live).toHaveText("");

    // A drag turns it; letting go pins nothing.
    const turned = (await mapAreaDs(page))["Japan"];
    const box = (await plot(page).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, { steps: 6 });
    await page.mouse.up();
    expect((await mapAreaDs(page))["Japan"]).not.toBe(turned);
    await expect(plot(page)).not.toHaveAttribute("data-pinned", "");
  },
);

const RADAR_SECTORS = ".chart__plot .chart__radar-sector";

/** A viewport point a fraction of the way out along spoke `i`, from the line the radar draws. */
const alongSpoke = (page: Page, i: number, fraction: number) =>
  page
    .locator(".chart__plot .chart__radar-spoke")
    .nth(i)
    .evaluate((line, f) => {
      const spoke = line as SVGLineElement;
      const n = (name: string) => Number(spoke.getAttribute(name));
      const svg = spoke.ownerSVGElement!;
      const point = svg.createSVGPoint();
      point.x = n("x1") + (n("x2") - n("x1")) * f;
      point.y = n("y1") + (n("y2") - n("y1")) * f;
      const screen = point.matrixTransform(spoke.getScreenCTM()!);
      return { x: screen.x, y: screen.y };
    }, fraction);

storyTest(
  "components-charts-radar-chart--radar",
  "reads every series at the spoke nearest the pointer, and pins it on a click",
  async (page) => {
    await expect(page.locator(RADAR_SECTORS)).toHaveCount(6);
    await expect(page.locator(".chart__plot .chart__radar-area")).toHaveCount(2);
    // Out along Reliability's spoke, a little off it: the sector still reads it.
    const point = await alongSpoke(page, 1, 0.55);
    await page.mouse.move(point.x + 6, point.y + 6);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout.locator(".chart-readout__title")).toHaveText("Reliability");
    await expect(readout.locator(".chart-readout__label")).toHaveText(["Version 5", "Version 6"]);
    await expect(readout.locator(".chart-readout__value")).toHaveText(["4.1", "4.3"]);
    await page.mouse.click(point.x + 6, point.y + 6);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    await expect(page.locator(`${RADAR_SECTORS}.chart__mark--active`)).toHaveCount(1);
    await page.mouse.move(0, 0);
    await page.waitForTimeout(500);
    await expect(readout.locator(".chart-readout__title")).toHaveText("Reliability");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
  },
);

storyTest(
  "components-charts-radar-chart--radar",
  "steps through the spokes from the keyboard, showing each one's points",
  async (page) => {
    await expect(page.locator(RADAR_SECTORS)).toHaveCount(6);
    const live = page.locator(".chart__live");
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    await expect(live).toHaveText("Speed. Version 5: 3.4, Version 6: 4.4");
    const active = page.locator(`${RADAR_SECTORS}.chart__mark--active`);
    await expect(active.locator(".chart__radar-point")).toHaveCount(2);
    await expect
      .poll(() =>
        active
          .locator(".chart__radar-point")
          .evaluateAll((points) => points.map((p) => getComputedStyle(p).opacity)),
      )
      .toEqual(["1", "1"]);
    await page.keyboard.press("End");
    await expect(live).toHaveText("Price. Version 5: 3.8, Version 6: 3.1");
    await page.keyboard.press("Escape");
    await expect(page.locator(".chart-readout")).toBeHidden();
  },
);

storyTest(
  "components-charts-radar-chart--radar",
  "keeps every polygon inside the rim and every spoke's name inside the plot",
  async (page) => {
    await expect(page.locator(RADAR_SECTORS)).toHaveCount(6);
    const geometry = await page.locator(".chart__plot svg").evaluate((svg) => {
      const spoke = svg.querySelector(".chart__radar-spoke")!;
      const n = (el: Element, name: string) => Number(el.getAttribute(name));
      const cx = n(spoke, "x1");
      const cy = n(spoke, "y1");
      const rim = Math.hypot(n(spoke, "x2") - cx, n(spoke, "y2") - cy);
      const reach = [...svg.querySelectorAll(".chart__radar-area")].map((area) =>
        Math.max(
          ...(area.getAttribute("d") ?? "")
            .replace(/^M|Z$/g, "")
            .split("L")
            .map((p) => {
              const [x, y] = p.split(",").map(Number);
              return Math.hypot(x! - cx, y! - cy);
            }),
        ),
      );
      const box = svg.getBoundingClientRect();
      const labels = [...svg.querySelectorAll<SVGTextElement>(".chart__radar-label")].map((t) => {
        const b = t.getBBox();
        const m = t.getScreenCTM()!;
        return {
          text: t.textContent,
          left: m.a * b.x + m.e,
          right: m.a * (b.x + b.width) + m.e,
          top: m.d * b.y + m.f,
          bottom: m.d * (b.y + b.height) + m.f,
        };
      });
      return {
        rim,
        reach,
        labels,
        box: { left: box.left, right: box.right, top: box.top, bottom: box.bottom },
      };
    });
    expect(geometry.rim).toBeGreaterThan(40);
    for (const r of geometry.reach) expect(r).toBeLessThanOrEqual(geometry.rim + 0.5);
    expect(geometry.labels).toHaveLength(6);
    for (const label of geometry.labels) {
      expect(label.left, JSON.stringify(label)).toBeGreaterThanOrEqual(geometry.box.left - 0.5);
      expect(label.right, JSON.stringify(label)).toBeLessThanOrEqual(geometry.box.right + 0.5);
      expect(label.top, JSON.stringify(label)).toBeGreaterThanOrEqual(geometry.box.top - 0.5);
      expect(label.bottom, JSON.stringify(label)).toBeLessThanOrEqual(geometry.box.bottom + 0.5);
    }
  },
);

const RADIAL_SECTORS = ".chart__plot .chart__radial-sector";

/** A viewport point a fraction of the way out along the radial chart's spoke `i`. */
const alongRadialSpoke = (page: Page, i: number, fraction: number) =>
  page
    .locator(".chart__plot .chart__radial-spoke")
    .nth(i)
    .evaluate((line, f) => {
      const spoke = line as SVGLineElement;
      const n = (name: string) => Number(spoke.getAttribute(name));
      const svg = spoke.ownerSVGElement!;
      const point = svg.createSVGPoint();
      point.x = n("x1") + (n("x2") - n("x1")) * f;
      point.y = n("y1") + (n("y2") - n("y1")) * f;
      const screen = point.matrixTransform(spoke.getScreenCTM()!);
      return { x: screen.x, y: screen.y };
    }, fraction);

storyTest(
  "components-charts-radial-chart--radial",
  "reads every series in the wedge under the pointer, and pins it on a click",
  async (page) => {
    await expect(page.locator(RADIAL_SECTORS)).toHaveCount(24);
    await expect(page.locator(".chart__plot .chart__radial-bar")).toHaveCount(48);
    // Out along 09:00's spoke, between its two bars: the wedge reads the row.
    const point = await alongRadialSpoke(page, 9, 0.7);
    await page.mouse.move(point.x, point.y);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout.locator(".chart-readout__title")).toHaveText("09:00");
    await expect(readout.locator(".chart-readout__label")).toHaveText(["Weekdays", "Weekends"]);
    await expect(readout.locator(".chart-readout__value")).toHaveText(["62", "19"]);
    await page.mouse.click(point.x, point.y);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    await expect(page.locator(`${RADIAL_SECTORS}.chart__mark--active`)).toHaveCount(1);
    await page.mouse.move(0, 0);
    await page.waitForTimeout(500);
    await expect(readout.locator(".chart-readout__title")).toHaveText("09:00");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
  },
);

storyTest(
  "components-charts-radial-chart--radial",
  "steps through the rows from the keyboard, picking out each one's bars",
  async (page) => {
    await expect(page.locator(RADIAL_SECTORS)).toHaveCount(24);
    const live = page.locator(".chart__live");
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    await expect(live).toHaveText("00:00. Weekdays: 6, Weekends: 9");
    const opacities = (selector: string) =>
      page
        .locator(selector)
        .first()
        .locator(".chart__radial-bar")
        .evaluateAll((bars) => bars.map((b) => getComputedStyle(b).opacity));
    await expect.poll(() => opacities(`${RADIAL_SECTORS}.chart__mark--active`)).toEqual(["1", "1"]);
    await expect
      .poll(() => opacities(`${RADIAL_SECTORS}:not(.chart__mark--active)`))
      .toEqual(["0.35", "0.35"]);
    await page.keyboard.press("End");
    await expect(live).toHaveText("23:00. Weekdays: 9, Weekends: 12");
    await page.keyboard.press("Escape");
    await expect(page.locator(".chart-readout")).toBeHidden();
  },
);

storyTest(
  "components-charts-radial-chart--radial",
  "keeps every bar round the centre and inside the rim, and every name inside the plot",
  async (page) => {
    await expect(page.locator(".chart__plot .chart__radial-bar")).toHaveCount(48);
    // Let the bars grow to their values before they are measured.
    await page.waitForTimeout(1000);
    const geometry = await page.locator(".chart__plot svg").evaluate((svg) => {
      const spoke = svg.querySelector(".chart__radial-spoke")!;
      const m = spoke.getScreenCTM()!;
      const at = (x: number, y: number) => ({ x: m.a * x + m.e, y: m.d * y + m.f });
      const centre = at(Number(spoke.getAttribute("x1")), Number(spoke.getAttribute("y1")));
      const rimPoint = at(Number(spoke.getAttribute("x2")), Number(spoke.getAttribute("y2")));
      // The top spoke runs from the hole to the rim: the hole's edge is not the centre.
      const top = svg.querySelector(".chart__radial-ring")!;
      const ring = top.getBoundingClientRect();
      const middle = { x: ring.left + ring.width / 2, y: ring.top + ring.height / 2 };
      const rim = Math.hypot(rimPoint.x - middle.x, rimPoint.y - middle.y);
      const bars = [...svg.querySelectorAll(".chart__radial-bar")].map((bar) => {
        const b = bar.getBoundingClientRect();
        return { left: b.left, right: b.right, top: b.top, bottom: b.bottom };
      });
      const box = svg.getBoundingClientRect();
      const labels = [...svg.querySelectorAll<SVGTextElement>(".chart__radial-label")].map((t) => {
        const b = t.getBBox();
        const tm = t.getScreenCTM()!;
        return {
          text: t.textContent,
          left: tm.a * b.x + tm.e,
          right: tm.a * (b.x + b.width) + tm.e,
          top: tm.d * b.y + tm.f,
          bottom: tm.d * (b.y + b.height) + tm.f,
        };
      });
      return {
        centre,
        middle,
        rim,
        bars,
        labels,
        box: { left: box.left, right: box.right, top: box.top, bottom: box.bottom },
      };
    });
    expect(geometry.rim).toBeGreaterThan(40);
    expect(Math.abs(geometry.middle.x - geometry.centre.x)).toBeLessThan(1);
    for (const bar of geometry.bars) {
      const out = { geometry: geometry.middle, bar };
      expect(bar.left, JSON.stringify(out)).toBeGreaterThanOrEqual(
        geometry.middle.x - geometry.rim - 1,
      );
      expect(bar.right, JSON.stringify(out)).toBeLessThanOrEqual(
        geometry.middle.x + geometry.rim + 1,
      );
      expect(bar.top, JSON.stringify(out)).toBeGreaterThanOrEqual(
        geometry.middle.y - geometry.rim - 1,
      );
      expect(bar.bottom, JSON.stringify(out)).toBeLessThanOrEqual(
        geometry.middle.y + geometry.rim + 1,
      );
    }
    expect(geometry.labels.length).toBeGreaterThanOrEqual(12);
    for (const label of geometry.labels) {
      expect(label.left, JSON.stringify(label)).toBeGreaterThanOrEqual(geometry.box.left - 0.5);
      expect(label.right, JSON.stringify(label)).toBeLessThanOrEqual(geometry.box.right + 0.5);
      expect(label.top, JSON.stringify(label)).toBeGreaterThanOrEqual(geometry.box.top - 0.5);
      expect(label.bottom, JSON.stringify(label)).toBeLessThanOrEqual(geometry.box.bottom + 0.5);
    }
  },
);

const GAUGE_RINGS = ".chart__plot .chart__gauge-ring";

/** A viewport point on ring `i`'s bare track, found along a ray from the centre at `degrees` clockwise from twelve. */
const onTrack = (page: Page, i: number, degrees: number) =>
  page.locator(".chart__plot svg").evaluate(
    (svg, [index, deg]) => {
      const tracks = [...svg.querySelectorAll(".chart__gauge-track")];
      const track = tracks[index]!;
      const box = tracks[0]!.getBoundingClientRect();
      const cx = box.left + box.width / 2;
      const cy = box.top + box.width / 2;
      const a = (deg * Math.PI) / 180;
      for (let r = 0; r < box.width / 2; r += 0.5) {
        const x = cx + r * Math.sin(a);
        const y = cy - r * Math.cos(a);
        if (document.elementFromPoint(x, y) === track) return { x, y };
      }
      return null;
    },
    [i, degrees] as const,
  );

storyTest(
  "components-charts-gauge-chart--ring",
  "reads a ring from its bare track, and pins it on a click",
  async (page) => {
    await expect(page.locator(GAUGE_RINGS)).toHaveCount(3);
    // Reviews answered is three quarters round: its track is bare up to twelve.
    const point = await onTrack(page, 2, 315);
    expect(point).not.toBeNull();
    await page.mouse.move(point!.x, point!.y);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout.locator(".chart-readout__title")).toHaveText("Reviews answered");
    await expect(readout.locator(".chart-readout__label")).toHaveText(["Done", "Target", "Share"]);
    await expect(readout.locator(".chart-readout__value")).toHaveText(["9", "12", "75%"]);
    await page.mouse.click(point!.x, point!.y);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    await page.mouse.move(0, 0);
    await page.waitForTimeout(500);
    await expect(readout.locator(".chart-readout__title")).toHaveText("Reviews answered");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
  },
);

storyTest(
  "components-charts-gauge-chart--ring",
  "steps through the rings from the keyboard, setting back the others",
  async (page) => {
    await expect(page.locator(GAUGE_RINGS)).toHaveCount(3);
    const live = page.locator(".chart__live");
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    await expect(live).toHaveText("Orders packed. Done: 412, Target: 500, Share: 82.4%");
    await expect(page.locator(`${GAUGE_RINGS}.chart__mark--active`)).toHaveCount(1);
    await expect
      .poll(() =>
        page
          .locator(GAUGE_RINGS)
          .evaluateAll((rings) => rings.map((r) => getComputedStyle(r).fillOpacity)),
      )
      .toEqual(["1", "0.35", "0.35"]);
    await page.keyboard.press("End");
    await expect(live).toHaveText("Reviews answered. Done: 9, Target: 12, Share: 75%");
    await page.keyboard.press("Escape");
    await expect(page.locator(".chart-readout")).toBeHidden();
  },
);

storyTest(
  "components-charts-gauge-chart--ring",
  "hides a ring from the legend and leaves the others their colours",
  async (page) => {
    await expect(page.locator(GAUGE_RINGS)).toHaveCount(3);
    await page.locator('.chart__legend-item[data-series="Orders packed"]').click();
    await expect(page.locator(GAUGE_RINGS)).toHaveCount(2);
    await expect
      .poll(() =>
        page
          .locator(GAUGE_RINGS)
          .evaluateAll((rings) =>
            rings.map((r) => [r.getAttribute("unovis-series-key"), (r as SVGElement).style.fill]),
          ),
      )
      .toEqual([
        ["key:Tickets closed", "var(--color-chart-2)"],
        ["key:Reviews answered", "var(--color-chart-3)"],
      ]);
  },
);

storyTest(
  "components-charts-gauge-chart--gauge",
  "keeps the arc inside the plot and its value inside the ring",
  async (page) => {
    await expect(page.locator(GAUGE_RINGS)).toHaveCount(1);
    await page.waitForTimeout(1000);
    const geometry = await page.locator(".chart__plot svg").evaluate((svg) => {
      const rect = (el: Element) => {
        const b = el.getBoundingClientRect();
        return { left: b.left, right: b.right, top: b.top, bottom: b.bottom };
      };
      const track = svg.querySelector(".chart__gauge-track")!;
      const texts = [...svg.querySelectorAll("text")].filter((t) => t.textContent);
      return {
        box: rect(svg),
        track: rect(track),
        texts: texts.map((t) => ({ text: t.textContent, ...rect(t) })),
      };
    });
    const { box, track, texts } = geometry;
    expect(track.left).toBeGreaterThanOrEqual(box.left - 0.5);
    expect(track.right).toBeLessThanOrEqual(box.right + 0.5);
    expect(track.top).toBeGreaterThanOrEqual(box.top - 0.5);
    expect(track.bottom).toBeLessThanOrEqual(box.bottom + 0.5);
    expect(texts.map((t) => t.text)).toEqual(["$186.4K", "Revenue"]);
    // The text sits within the ring's hole, well clear of the track's band.
    const cx = (track.left + track.right) / 2;
    const r = (track.right - track.left) / 2;
    for (const t of texts) {
      expect(t.left, JSON.stringify(t)).toBeGreaterThan(cx - r * 0.75);
      expect(t.right, JSON.stringify(t)).toBeLessThan(cx + r * 0.75);
    }
  },
);

const HISTOGRAM_BINS = ".chart__plot .chart__histogram-bin";

/** Each bar segment's box in the viewport, with its group. */
const histogramBars = (page: Page) =>
  page.locator(".chart__plot .chart__histogram-bar").evaluateAll((paths) =>
    paths.map((p) => {
      const box = p.getBoundingClientRect();
      const bin = p.closest(".chart__histogram-bin")!;
      const bins = bin.parentElement!.querySelectorAll(":scope > .chart__histogram-bin");
      return {
        key: p.getAttribute("unovis-series-key"),
        bin: [...bins].indexOf(bin),
        left: box.left,
        right: box.right,
        top: box.top,
        bottom: box.bottom,
      };
    }),
  );

/**
 * The x axis' ticks, by label: where each sits across the viewport. d3 places
 * a bottom axis' ticks at `translate(x,0)`, a left axis' at `translate(0,y)`.
 */
const xTicks = (page: Page) =>
  page
    .locator(".chart__plot svg")
    .first()
    .evaluate((svg) =>
      Object.fromEntries(
        [...svg.querySelectorAll("g.tick")]
          .filter((t) =>
            /translate\(\s*[-\d.]+\s*,\s*0\s*\)/.test(t.getAttribute("transform") ?? ""),
          )
          .map((t) => [t.textContent ?? "", (t as SVGGraphicsElement).getScreenCTM()!.e]),
      ),
    );

storyTest(
  "components-charts-histogram-chart--histogram",
  "draws a bar per bin, each touching the next but for the 2px gap",
  async (page) => {
    await expect(page.locator(HISTOGRAM_BINS)).toHaveCount(22);
    await expect(page.locator(".chart__legend-item")).toHaveCount(0);
    // Settled: the tallest bar has grown in.
    await expect
      .poll(async () => Math.max(...(await histogramBars(page)).map((b) => b.bottom - b.top)))
      .toBeGreaterThan(100);
    const bars = (await histogramBars(page)).filter((b) => b.bottom - b.top > 0.5);
    const width = bars[0]!.right - bars[0]!.left;
    for (let i = 1; i < bars.length; i++) {
      if (bars[i]!.bin !== bars[i - 1]!.bin + 1) continue;
      expect(bars[i]!.left - bars[i - 1]!.right).toBeCloseTo(2, 0);
      expect(bars[i]!.right - bars[i]!.left).toBeCloseTo(width, 0);
    }
    // One floor for every bar.
    for (const bar of bars) expect(bar.bottom).toBeCloseTo(bars[0]!.bottom, 0);
  },
);

storyTest(
  "components-charts-histogram-chart--inspect",
  "stacks a bin's groups, reads the bin under the pointer, and keeps the bins when a group hides",
  async (page) => {
    await expect(page.locator(HISTOGRAM_BINS)).toHaveCount(22);
    await expect
      .poll(async () => Math.max(...(await histogramBars(page)).map((b) => b.bottom - b.top)))
      .toBeGreaterThan(60);
    const before = await histogramBars(page);
    const ticksBefore = await xTicks(page);
    // $40–$50 holds both channels: Web at the foot, Shop on top, 2px apart.
    const bin = before.filter((b) => b.bin === 4);
    expect(bin.map((b) => b.key)).toEqual(["key:Web", "key:Shop"]);
    expect(bin[0]!.top - bin[1]!.bottom).toBeCloseTo(2, 0);

    // High in the bin's column, over its top: the bin still reads.
    const anchor = (await page.locator(HISTOGRAM_BINS).nth(4).boundingBox())!;
    await page.mouse.move(anchor.x + anchor.width / 2, anchor.y - 4);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("$40–$50");
    await expect(readout).toContainText("31");
    await expect(readout).toContainText("15");
    await expect(page.locator(`${HISTOGRAM_BINS}.chart__mark--active`)).toHaveCount(1);
    await page.mouse.move(0, 0);

    await page.locator('.chart__legend-item[data-series="Web"]').click();
    await expect(page.locator('.chart__legend-item[data-series="Web"]')).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await expect
      .poll(async () => (await histogramBars(page)).every((b) => b.key === "key:Shop"))
      .toBe(true);
    // The bins keep their edges: Shop's $40–$50 bar is where the bin was along
    // the x axis. The plot itself can move a pixel, as the value axis' labels
    // change width (Linux fonts), so compare places between two ticks; a rebin
    // would move the edge by most of a 22px bin.
    const after = (await histogramBars(page)).find((b) => b.bin === 4)!;
    const ticksAfter = await xTicks(page);
    const labels = Object.keys(ticksBefore);
    const [first, last] = [labels[0]!, labels.at(-1)!];
    expect(Object.keys(ticksAfter)).toEqual(labels);
    const across = (x: number, ticks: Record<string, number>) =>
      (x - ticks[first]!) / (ticks[last]! - ticks[first]!);
    expect(across(after.left, ticksAfter)).toBeCloseTo(across(bin[0]!.left, ticksBefore), 2);
    expect(across(after.right, ticksAfter)).toBeCloseTo(across(bin[0]!.right, ticksBefore), 2);
    await expect(page.locator(".chart__table thead")).not.toContainText("Web");
  },
);

storyTest(
  "components-charts-histogram-chart--inspect",
  "steps through the bins with each one's span and counts",
  async (page) => {
    await expect(page.locator(HISTOGRAM_BINS)).toHaveCount(22);
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    const live = page.locator(".chart__live");
    await expect(live).toHaveText("$0–$10. Web: 11, Shop: 0");
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText("$10–$20. Web: 24, Shop: 2");
    await page.keyboard.press("End");
    await expect(live).toHaveText("$210–$220. Web: 0, Shop: 1");
  },
);

storyTest(
  "components-charts-histogram-chart--density",
  "reads the row nearest the pointer, with a dot on each curve, all lines over all fills",
  async (page) => {
    await expect(page.locator(".chart__plot .chart__histogram-line")).toHaveCount(2);
    await expect(page.locator(".chart__plot .chart__histogram-area")).toHaveCount(2);
    // Each fill under every line: the fills' layer comes first.
    const layers = await page
      .locator(".chart__plot .chart__histogram-areas, .chart__plot .chart__histogram-lines")
      .evaluateAll((gs) => gs.map((g) => g.getAttribute("class")));
    expect(layers).toEqual(["chart__histogram-areas", "chart__histogram-lines"]);
    const box = (await plot(page).boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("Web");
    await expect(readout).toContainText("Shop");
    await expect(page.locator(".chart__plot .chart__histogram-hairline")).toHaveCount(1);
    await expect(page.locator(".chart__plot .chart__histogram-dot")).toHaveCount(2);
    // The hairline stands at the row the readout names.
    const header = (await readout.locator(".chart-readout__title").textContent())!;
    expect(header).toMatch(/^\$\d+$/);
    await page.mouse.move(0, 0);
    await expect(page.locator(".chart__plot .chart__histogram-marker")).toHaveCount(0);
  },
);

storyTest(
  "components-charts-histogram-chart--ecdf",
  "climbs from 0 to 100% for every group, and steps through the bins' upper edges",
  async (page) => {
    await expect(page.locator(".chart__plot .chart__histogram-line")).toHaveCount(2);
    const lines = await page
      .locator(".chart__plot .chart__histogram-line")
      .evaluateAll((paths) => paths.map((p) => p.getBoundingClientRect().toJSON() as DOMRect));
    // 100%'s gridline: each line reaches it, and starts at 0's.
    const tick = (label: string) =>
      page
        .locator('.chart__plot g[class*="-axis"] .tick')
        .filter({ hasText: new RegExp(`^${label}$`) })
        .locator("line")
        .evaluate((line) => line.getBoundingClientRect().top);
    const full = await tick("100%");
    const none = await tick("0%");
    for (const line of lines) {
      expect(Math.abs(line.top - full)).toBeLessThanOrEqual(1.5);
      expect(Math.abs(line.bottom - none)).toBeLessThanOrEqual(1.5);
    }
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    const live = page.locator(".chart__live");
    await expect(live).toHaveText("$10. Web: 4.8%, Shop: 0.7%");
    await page.keyboard.press("End");
    await expect(live).toHaveText("$220. Web: 100%, Shop: 100%");
  },
);

const HEXAGONS = ".chart__plot .chart__hexagon";

storyTest(
  "components-charts-scatter-chart--hexbin",
  "reads the hexagon under the pointer and rings it, the rest left as they are",
  async (page) => {
    const count = await page.locator(HEXAGONS).count();
    expect(count).toBeGreaterThan(20);
    await expect(page.locator(".chart__table tbody tr")).toHaveCount(count);
    // The darkest hexagon: the most deliveries.
    const darkest = await page
      .locator(HEXAGONS)
      .evaluateAll((paths) =>
        paths.findIndex((p) => (p.getAttribute("fill") ?? "").includes("--color-chart-seq-7")),
      );
    expect(darkest).toBeGreaterThanOrEqual(0);
    const box = (await page.locator(HEXAGONS).nth(darkest).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("Distance (km)");
    await expect(readout).toContainText("Deliveries");
    const active = page.locator(`${HEXAGONS}.chart__mark--active`);
    await expect(active).toHaveCount(1);
    // Ringed in the text colour; every other hexagon keeps its surface gap.
    const strokes = await page
      .locator(HEXAGONS)
      .evaluateAll((paths) =>
        paths.map((p) => [p.classList.contains("chart__mark--active"), getComputedStyle(p).stroke]),
      );
    const others = new Set(strokes.filter(([on]) => !on).map(([, stroke]) => stroke));
    expect(others.size).toBe(1);
    const ring = strokes.find(([on]) => on)![1];
    expect(others.has(ring)).toBe(false);
    // Onto the axis, inside the plot but over no hexagon: nothing to read.
    const plotBox = (await plot(page).boundingBox())!;
    await page.mouse.move(plotBox.x + 4, plotBox.y + plotBox.height - 4);
    await expect(readout).toBeHidden();
    await expect(active).toHaveCount(0);
  },
);

storyTest(
  "components-charts-scatter-chart--hexbin",
  "steps through the hexagons in the table's order, with each one's extent and count",
  async (page) => {
    await expect(page.locator(HEXAGONS).first()).toBeVisible();
    const rows = await page
      .locator(".chart__table tbody tr")
      .evaluateAll((trs) => trs.map((tr) => [...tr.children].map((c) => c.textContent)));
    const said = ([x, y, n]: (string | null)[]) =>
      `Distance (km): ${x}, Time (minutes): ${y}. Deliveries: ${n}`;
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    const live = page.locator(".chart__live");
    await expect(live).toHaveText(said(rows[0]!));
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText(said(rows[1]!));
    await page.keyboard.press("End");
    await expect(live).toHaveText(said(rows.at(-1)!));
    // Every delivery is in one hexagon.
    expect(rows.reduce((n, row) => n + Number(row[2]), 0)).toBe(1600);
  },
);

storyTest(
  "components-charts-scatter-chart--hexbin",
  "keys the counts on the scale legend, from the fewest a hexagon holds to the most",
  async (page) => {
    await expect(page.locator(HEXAGONS).first()).toBeVisible();
    await expect(page.locator(".chart__legend-item")).toHaveCount(0);
    const scale = page.locator(".chart__scale");
    await expect(scale.locator(".chart__scale-label")).toHaveText("Deliveries");
    await expect(scale.locator(".chart__scale-step")).toHaveCount(7);
    const counts = await page
      .locator(".chart__table tbody tr td:last-child")
      .evaluateAll((tds) => tds.map((td) => Number(td.textContent)));
    await expect(scale.locator(".chart__scale-low")).toHaveText(`${Math.min(...counts)}`);
    await expect(scale.locator(".chart__scale-high")).toHaveText(`${Math.max(...counts)}`);
    // Parted by the surface's 2px.
    const width = await page
      .locator(HEXAGONS)
      .first()
      .evaluate((p) => getComputedStyle(p).strokeWidth);
    expect(width).toBe("2px");
  },
);

const SANKEY_LINKS = ".chart__plot .chart__sankey-link";

/**
 * Move the pointer to a point, then a pixel on, as a real pointer arrives.
 * Unovis redraws a Sankey node as the pointer enters or leaves it (raising
 * it, and its name, over its neighbours), and Firefox and WebKit drop the
 * move that crossed the edge. The next move reads what is under it.
 */
async function settleOn(page: Page, x: number, y: number) {
  await page.mouse.move(x, y - 1);
  await page.mouse.move(x, y);
}
const SANKEY_NODES = ".chart__plot .chart__sankey-node";

storyTest(
  "components-charts-sankey-chart--sankey",
  "reads a node's totals and a flow's value under the pointer, and pins a flow on a click",
  async (page) => {
    await expect(page.locator(SANKEY_LINKS)).toHaveCount(12);
    await expect(page.locator(SANKEY_NODES)).toHaveCount(8);
    await expect(page.locator(".chart__legend-item")).toHaveCount(0);
    // Home: 6,300 in from Search and Social, 6,300 out to Signed up and Left.
    const home = page
      .locator(SANKEY_NODES)
      .filter({ hasText: "Home" })
      .locator('rect[class*="-node"]:not([class*="selection"])');
    const node = (await home.boundingBox())!;
    await settleOn(page, node.x + node.width / 2, node.y + node.height / 2);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("Home");
    await expect(readout).toContainText("6,300In");
    await expect(readout).toContainText("6,300Out");

    // Email → Pricing, at the middle of its band.
    const middle = await page
      .locator(`${SANKEY_LINKS} .chart__sankey-anchor`)
      .nth(4)
      .evaluate((c) => {
        const r = c.getBoundingClientRect();
        return { x: r.x, y: r.y };
      });
    await settleOn(page, middle.x, middle.y);
    await expect(readout).toContainText("Email → Pricing");
    await expect(readout).toContainText("900Visits");
    await page.mouse.click(middle.x, middle.y);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    await expect(page.locator(`${SANKEY_LINKS}.chart__mark--active`)).toHaveCount(1);
    const box = (await plot(page).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 60);
    await expect(readout).toContainText("Email → Pricing");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
  },
);

storyTest(
  "components-charts-sankey-chart--sankey",
  "steps through the flows in the table's order, setting back the others",
  async (page) => {
    await expect(page.locator(SANKEY_LINKS)).toHaveCount(12);
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    const live = page.locator(".chart__live");
    await expect(live).toHaveText("Search → Home. Visits: 4,200");
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText("Search → Pricing. Visits: 1,800");
    await page.keyboard.press("End");
    await expect(live).toHaveText("Blog → Left. Visits: 1,700");
    // The readout sits by the middle of the flow, in every engine.
    const middle = await page
      .locator(`${SANKEY_LINKS} .chart__sankey-anchor`)
      .last()
      .evaluate((c) => {
        const circle = c as SVGCircleElement;
        const at = new DOMPoint(circle.cx.baseVal.value, circle.cy.baseVal.value).matrixTransform(
          circle.getScreenCTM()!,
        );
        return { x: at.x, y: at.y };
      });
    const readout = (await page.locator(".chart-readout").boundingBox())!;
    const dx = Math.max(readout.x - middle.x, 0, middle.x - readout.x - readout.width);
    const dy = Math.max(readout.y - middle.y, 0, middle.y - readout.y - readout.height);
    expect(Math.hypot(dx, dy)).toBeLessThan(24);
    const opacities = await page
      .locator(`${SANKEY_LINKS} path[class*="-visible"]`)
      .evaluateAll((paths) => paths.map((p) => getComputedStyle(p).fillOpacity));
    expect(opacities.filter((o) => o === "0.6")).toHaveLength(1);
    expect(opacities.at(-1)).toBe("0.6");
    expect(opacities.filter((o) => o === "0.12")).toHaveLength(11);
  },
);

storyTest(
  "components-charts-sankey-chart--sankey",
  "keeps every node's name inside the plot and clear of the others",
  async (page) => {
    await expect(page.locator(SANKEY_NODES)).toHaveCount(8);
    const box = (await plot(page).boundingBox())!;
    // Each name's box on screen, from its advance: Firefox's box for an SVG
    // text takes in the font's whole em and side bearings, past the glyphs.
    const names = await page.locator(".chart__plot .chart__sankey-label").evaluateAll((texts) =>
      texts
        .filter((t) => getComputedStyle(t).visibility !== "hidden" && t.textContent)
        .map((t) => {
          const text = t as SVGTextElement;
          const bbox = text.getBBox();
          const ctm = text.getScreenCTM()!;
          const width = text.getComputedTextLength();
          const anchor = text.getAttribute("text-anchor");
          const x = anchor === "end" ? bbox.x + bbox.width - width : bbox.x;
          const a = new DOMPoint(x, bbox.y).matrixTransform(ctm);
          const b = new DOMPoint(x + width, bbox.y + bbox.height).matrixTransform(ctm);
          return { text: text.textContent, left: a.x, right: b.x, top: a.y, bottom: b.y };
        }),
    );
    expect(names.map((n) => n.text).sort()).toEqual([
      "Blog",
      "Email",
      "Home",
      "Left",
      "Pricing",
      "Search",
      "Signed up",
      "Social",
    ]);
    for (const n of names) {
      expect(n.left, n.text!).toBeGreaterThanOrEqual(box.x - 1);
      expect(n.right, n.text!).toBeLessThanOrEqual(box.x + box.width + 1);
      for (const m of names) {
        if (m === n) continue;
        const apart =
          n.right <= m.left || n.left >= m.right || n.bottom <= m.top || n.top >= m.bottom;
        expect(apart, JSON.stringify({ n, m })).toBe(true);
      }
    }
  },
);

const TREE_NODES = ".chart__plot .chart__tree-node";

/**
 * Each drawn name's box on screen, from its advance: Firefox's box for an SVG
 * text takes in the font's whole em and side bearings, past the glyphs.
 */
const textBoxes = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((texts) =>
    texts
      .filter((t) => t.textContent)
      .map((t) => {
        const text = t as SVGTextElement;
        const bbox = text.getBBox();
        const ctm = text.getScreenCTM()!;
        const width = text.getComputedTextLength();
        const anchor = text.getAttribute("text-anchor");
        const x =
          anchor === "end"
            ? bbox.x + bbox.width - width
            : anchor === "middle"
              ? bbox.x + (bbox.width - width) / 2
              : bbox.x;
        const a = new DOMPoint(x, bbox.y).matrixTransform(ctm);
        const b = new DOMPoint(x + width, bbox.y + bbox.height).matrixTransform(ctm);
        return { text: text.textContent!, left: a.x, right: b.x, top: a.y, bottom: b.y };
      }),
  );

/** A node's dot or box, found by its name. */
const treeMark = (page: Page, name: string) =>
  page
    .locator(TREE_NODES)
    .filter({ has: page.locator(".chart__tree-label", { hasText: new RegExp(`^${name}$`) }) })
    .locator(".chart__tree-dot, .chart__tree-box");

storyTest(
  "components-charts-tree-chart--tree",
  "reads a node's parent, level and pages under the pointer, and pins it on a click",
  async (page) => {
    await expect(page.locator(TREE_NODES)).toHaveCount(17);
    await expect(page.locator(".chart__plot .chart__tree-link")).toHaveCount(16);
    await expect(page.locator(".chart__legend-item")).toHaveCount(0);
    const forms = (await treeMark(page, "Forms").boundingBox())!;
    await settleOn(page, forms.x + forms.width / 2, forms.y + forms.height / 2);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("Forms");
    await expect(readout).toContainText("ComponentsParent");
    await expect(readout).toContainText("3Level");
    await expect(readout).toContainText("10Pages");
    // Near a dot, not on it, still reads it.
    const input = (await treeMark(page, "Input").boundingBox())!;
    await settleOn(page, input.x + input.width / 2 + 8, input.y + input.height / 2 + 4);
    await expect(readout).toContainText("Input");
    await page.mouse.click(input.x + input.width / 2 + 8, input.y + input.height / 2 + 4);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    await expect(page.locator(`${TREE_NODES}.chart__mark--active`)).toHaveCount(1);
    const box = (await plot(page).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 60);
    await expect(readout).toContainText("Input");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
  },
);

storyTest(
  "components-charts-tree-chart--tree",
  "steps through the nodes depth first, picking out the path down to each",
  async (page) => {
    await expect(page.locator(TREE_NODES)).toHaveCount(17);
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    const live = page.locator(".chart__live");
    await expect(live).toHaveText("UI Organized. Level: 1, Pages: 35");
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText("Foundations. Parent: UI Organized, Level: 2, Pages: 9");
    await page.keyboard.press("End");
    await expect(live).toHaveText("Tree chart. Parent: Charts, Level: 3, Pages: 3");
    // The readout sits by the node's dot, in every engine.
    const dot = await treeMark(page, "Tree chart").evaluate((c) => {
      const circle = c as SVGCircleElement;
      const at = new DOMPoint(0, 0).matrixTransform(circle.getScreenCTM()!);
      return { x: at.x, y: at.y };
    });
    const readout = (await page.locator(".chart-readout").boundingBox())!;
    const dx = Math.max(readout.x - dot.x, 0, dot.x - readout.x - readout.width);
    const dy = Math.max(readout.y - dot.y, 0, dot.y - readout.y - readout.height);
    expect(Math.hypot(dx, dy)).toBeLessThan(24);
    // Its ancestors and the links down to it keep their colour.
    const path = await page
      .locator(`${TREE_NODES}.chart__tree-path .chart__tree-label`)
      .allTextContents();
    expect(path).toEqual(["UI Organized", "Charts"]);
    await expect(page.locator(".chart__plot .chart__tree-link.chart__tree-path")).toHaveCount(2);
    const opacities = await page
      .locator(TREE_NODES)
      .evaluateAll((nodes) => nodes.map((n) => getComputedStyle(n).opacity));
    expect(opacities.filter((o) => o === "1")).toHaveLength(3);
  },
);

storyTest(
  "components-charts-tree-chart--tree",
  "keeps every name inside the plot, clear of the others and of the dots",
  async (page) => {
    await expect(page.locator(TREE_NODES)).toHaveCount(17);
    const box = (await plot(page).boundingBox())!;
    const names = await textBoxes(page, ".chart__plot .chart__tree-label");
    expect(names).toHaveLength(17);
    const dots = await page
      .locator(".chart__plot .chart__tree-dot")
      .evaluateAll((circles) => circles.map((c) => c.getBoundingClientRect()));
    for (const n of names) {
      expect(n.left, n.text).toBeGreaterThanOrEqual(box.x - 1);
      expect(n.right, n.text).toBeLessThanOrEqual(box.x + box.width + 1);
      for (const m of names) {
        if (m === n) continue;
        const apart =
          n.right <= m.left || n.left >= m.right || n.bottom <= m.top || n.top >= m.bottom;
        expect(apart, JSON.stringify({ n, m })).toBe(true);
      }
      for (const d of dots) {
        const apart =
          n.right <= d.left || n.left >= d.right || n.bottom <= d.top || n.top >= d.bottom;
        expect(apart, n.text).toBe(true);
      }
    }
  },
);

storyTest(
  "components-charts-tree-chart--org-chart",
  "draws each team as a box holding its name, no two boxes overlapping, and reads who it reports to",
  async (page) => {
    await expect(page.locator(TREE_NODES)).toHaveCount(8);
    await expect(page.locator(".chart__plot .chart__tree-dot")).toHaveCount(0);
    const boxes = await page
      .locator(TREE_NODES)
      .evaluateAll((nodes) =>
        nodes.map((n) => n.querySelector(".chart__tree-box")!.getBoundingClientRect()),
      );
    const names = await textBoxes(page, ".chart__plot .chart__tree-label");
    expect(names).toHaveLength(8);
    names.forEach((n, i) => {
      const b = boxes[i]!;
      expect(n.left, n.text).toBeGreaterThanOrEqual(b.left);
      expect(n.right, n.text).toBeLessThanOrEqual(b.right);
    });
    for (const a of boxes) {
      for (const b of boxes) {
        if (a === b) continue;
        const apart =
          a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom;
        expect(apart).toBe(true);
      }
    }
    const web = (await treeMark(page, "Web").boundingBox())!;
    await settleOn(page, web.x + web.width / 2, web.y + web.height / 2);
    const readout = page.locator(".chart-readout");
    await expect(readout).toContainText("EngineeringReports to");
    await expect(readout).toContainText("5People");
  },
);

const NETWORK_NODES = ".chart__plot .chart__network-node";
const NETWORK_LINKS = ".chart__plot .chart__network-link";

/** A node's dot, found by the name beside it. */
const networkDot = (page: Page, name: string) =>
  page
    .locator(NETWORK_NODES)
    .filter({ has: page.locator(".chart__network-label", { hasText: new RegExp(`^${name}$`) }) })
    .locator(".chart__network-dot");

storyTest(
  "components-charts-network-chart--network",
  "reads a node's team and link count under the pointer, and pins it on a click",
  async (page) => {
    await expect(page.locator(NETWORK_NODES)).toHaveCount(14);
    await expect(page.locator(NETWORK_LINKS)).toHaveCount(23);
    await expect(page.locator(".chart__legend-item")).toHaveCount(4);
    const silvio = (await networkDot(page, "Silvio").boundingBox())!;
    await settleOn(page, silvio.x + silvio.width / 2, silvio.y + silvio.height / 2);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("Silvio");
    await expect(readout).toContainText("EngineeringTeam");
    await expect(readout).toContainText("5Links");
    // Silvio and the five Silvio reviewed with keep their colour, with the links between.
    await expect(page.locator(`${NETWORK_NODES}.chart__network-near`)).toHaveCount(5);
    await expect(page.locator(`${NETWORK_LINKS}.chart__network-near`)).toHaveCount(5);
    await page.mouse.click(silvio.x + silvio.width / 2, silvio.y + silvio.height / 2);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    const box = (await plot(page).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 60);
    await expect(readout).toContainText("Silvio");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
  },
);

storyTest(
  "components-charts-network-chart--network",
  "steps through the nodes in the table's order, picking out each one's neighbours",
  async (page) => {
    await expect(page.locator(NETWORK_NODES)).toHaveCount(14);
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    const live = page.locator(".chart__live");
    await expect(live).toHaveText("Vinny. Team: Design, Links: 5");
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText("Tony. Team: Design, Links: 4");
    await page.keyboard.press("End");
    await expect(live).toHaveText("Adriana. Team: Research, Links: 3");
    // The readout sits by the node's dot, in every engine. It can sit off a
    // corner of the dot, where the tooltip's padding counts on both axes, so
    // the box measured is the tooltip's own (the readout's parent).
    const dot = await page
      .locator(`${NETWORK_NODES}.chart__mark--active .chart__network-dot`)
      .evaluate((c) => {
        const at = new DOMPoint(0, 0).matrixTransform((c as SVGCircleElement).getScreenCTM()!);
        return { x: at.x, y: at.y };
      });
    const readout = (await page.locator(".chart-readout").locator("..").boundingBox())!;
    const dx = Math.max(readout.x - dot.x, 0, dot.x - readout.x - readout.width);
    const dy = Math.max(readout.y - dot.y, 0, dot.y - readout.y - readout.height);
    expect(Math.hypot(dx, dy)).toBeLessThan(24);
    // Adriana, Artie, Tony and Hesh keep their colour; the other ten step back.
    const opacities = await page
      .locator(NETWORK_NODES)
      .evaluateAll((nodes) => nodes.map((n) => getComputedStyle(n).opacity));
    expect(opacities.filter((o) => o === "1")).toHaveLength(4);
    expect(opacities.filter((o) => o === "0.35")).toHaveLength(10);
  },
);

storyTest(
  "components-charts-network-chart--network",
  "hides a team's people and their links from the legend, moving no one else",
  async (page) => {
    await expect(page.locator(NETWORK_NODES)).toHaveCount(14);
    const vinny = await networkDot(page, "Vinny").boundingBox();
    // Picking a legend entry sets every other team's people back.
    await page.locator('.chart__legend-item[data-series="Engineering"]').hover();
    await expect.poll(() => page.locator(`${NETWORK_NODES}.chart__mark--muted`).count()).toBe(8);
    await page.locator('.chart__legend-item[data-series="Docs"]').click();
    await expect(page.locator(NETWORK_NODES)).toHaveCount(12);
    await expect(page.locator(NETWORK_LINKS)).toHaveCount(19);
    await page.mouse.move(0, 0);
    expect(await networkDot(page, "Vinny").boundingBox()).toEqual(vinny);
  },
);

storyTest(
  "components-charts-network-chart--network",
  "keeps every name inside the plot, clear of the others and of the dots",
  async (page) => {
    await expect(page.locator(NETWORK_NODES)).toHaveCount(14);
    const box = (await plot(page).boundingBox())!;
    const names = await textBoxes(page, ".chart__plot .chart__network-label");
    expect(names.length).toBeGreaterThanOrEqual(12);
    const dots = await page
      .locator(".chart__plot .chart__network-dot")
      .evaluateAll((circles) => circles.map((c) => c.getBoundingClientRect()));
    for (const n of names) {
      expect(n.left, n.text).toBeGreaterThanOrEqual(box.x - 1);
      expect(n.right, n.text).toBeLessThanOrEqual(box.x + box.width + 1);
      for (const m of names) {
        if (m === n) continue;
        const apart =
          n.right <= m.left || n.left >= m.right || n.bottom <= m.top || n.top >= m.bottom;
        expect(apart, JSON.stringify({ n, m })).toBe(true);
      }
      for (const d of dots) {
        const apart =
          n.right <= d.left || n.left >= d.right || n.bottom <= d.top || n.top >= d.bottom;
        expect(apart, n.text).toBe(true);
      }
    }
  },
);

const CELLS = ".chart__plot .chart__cell";

storyTest(
  "components-charts-heatmap-chart--default",
  "reads the cell under the pointer, rings it alone, and pins it on a click",
  async (page) => {
    await expect(page.locator(CELLS)).toHaveCount(84);
    await expect(page.locator(".chart__legend-item")).toHaveCount(0);
    // Friday, 8pm: the fifth row, the eleventh column.
    const cell = page
      .locator(CELLS)
      .nth(4 * 12 + 10)
      .locator(".chart__cell-fill");
    const box = (await cell.boundingBox())!;
    const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await page.mouse.move(at.x, at.y);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("Fri, 8pm");
    await expect(readout).toContainText("340");
    await expect(page.locator(`${CELLS}.chart__mark--active`)).toHaveCount(1);
    const ring = await cell.evaluate((el) => getComputedStyle(el).strokeWidth);
    expect(ring).toBe("2px");

    await page.mouse.click(at.x, at.y);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    const plotBox = (await plot(page).boundingBox())!;
    await page.mouse.move(plotBox.x + plotBox.width / 2, plotBox.y + plotBox.height + 60);
    await expect(readout).toContainText("Fri, 8pm");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
  },
);

storyTest(
  "components-charts-heatmap-chart--default",
  "steps through every cell, row by row, and keys its shades with a scale legend",
  async (page) => {
    await expect(page.locator(CELLS)).toHaveCount(84);
    const scale = page.locator(".chart__scale");
    await expect(scale.locator(".chart__scale-label")).toHaveText("Sessions");
    await expect(scale.locator(".chart__scale-low")).toHaveText("47");
    await expect(scale.locator(".chart__scale-high")).toHaveText("394");
    await expect(scale.locator(".chart__scale-step")).toHaveCount(7);
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    const live = page.locator(".chart__live");
    await expect(live).toHaveText("Mon, 12am. Sessions: 50");
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText("Mon, 2am. Sessions: 52");
    await page.keyboard.press("End");
    await expect(live).toHaveText("Sun, 10pm. Sessions: 128");
  },
);

storyTest(
  "components-charts-heatmap-chart--diverging",
  "writes each value inside its cell, leaves a missing one empty, and keys 0 at the middle",
  async (page) => {
    await expect(page.locator(CELLS)).toHaveCount(30);
    await expect(page.locator(".chart__plot .chart__cell-fill--empty")).toHaveCount(1);
    // Every value but the missing one, each inside its own cell.
    const labels = await page.locator(CELLS).evaluateAll((cells) =>
      cells.flatMap((cell) => {
        const text = cell.querySelector(".chart__cell-label");
        if (!text) return [];
        const r = cell.querySelector(".chart__cell-fill")!.getBoundingClientRect();
        const t = text.getBoundingClientRect();
        // Firefox's text box runs wide; its centre is still the text's.
        const cx = t.x + t.width / 2;
        const cy = t.y + t.height / 2;
        return [
          {
            text: text.textContent,
            inside:
              Math.abs(cx - (r.x + r.width / 2)) < 1 &&
              Math.abs(cy - (r.y + r.height / 2)) < 3 &&
              (text as SVGTextElement).getComputedTextLength() < r.width,
          },
        ];
      }),
    );
    expect(labels).toHaveLength(29);
    expect(labels[0]!.text).toBe("+6%");
    expect(labels.every((l) => l.inside)).toBe(true);
    const scale = page.locator(".chart__scale--diverging");
    await expect(scale.locator(".chart__scale-step")).toHaveCount(9);
    await expect(scale.locator(".chart__scale-low")).toHaveText("-24%");
    await expect(scale.locator(".chart__scale-middle")).toHaveText("0%");
    await expect(scale.locator(".chart__scale-high")).toHaveText("+24%");
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("End");
    await expect(page.locator(".chart__live")).toHaveText("Middle East and Africa, Dec. Change: –");
  },
);

const SQUARES = ".chart__plot .chart__waffle-cell";

storyTest(
  "components-charts-waffle-chart--default",
  "reads the part under the pointer, sets back the others, and pins it on a click",
  async (page) => {
    await expect(page.locator(SQUARES)).toHaveCount(100);
    await expect(page.locator(".chart__legend-item")).toHaveCount(4);
    // 47 Annual squares, then Monthly's 31: the 61st square is Monthly's.
    const square = page.locator(SQUARES).nth(60).locator(".chart__cell-fill");
    const box = (await square.boundingBox())!;
    const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await page.mouse.move(at.x, at.y);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("Monthly, 30.8%");
    await expect(readout).toContainText("3,150");
    await expect(page.locator(`${SQUARES}.chart__mark--active`)).toHaveCount(31);
    const opacity = (i: number) =>
      page
        .locator(SQUARES)
        .nth(i)
        .evaluate((el) => getComputedStyle(el).opacity);
    expect(await opacity(0)).toBe("0.35");
    expect(await opacity(60)).toBe("1");

    await page.mouse.click(at.x, at.y);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    const plotBox = (await plot(page).boundingBox())!;
    await page.mouse.move(plotBox.x + plotBox.width / 2, plotBox.y + plotBox.height + 60);
    await expect(readout).toContainText("Monthly, 30.8%");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
  },
);

storyTest(
  "components-charts-waffle-chart--default",
  "keeps its squares square and centred, steps through the parts, and sets back the rest for a legend entry",
  async (page) => {
    await expect(page.locator(SQUARES)).toHaveCount(100);
    const boxes = await page
      .locator(`${SQUARES} .chart__cell-fill`)
      .evaluateAll((rects) => rects.map((r) => r.getBoundingClientRect().toJSON() as DOMRect));
    for (const b of boxes) {
      expect(b.width).toBeCloseTo(boxes[0]!.width, 1);
      expect(b.height).toBeCloseTo(b.width, 1);
    }
    // Ten across: the 11th starts the second row, under the first.
    expect(boxes[10]!.x).toBeCloseTo(boxes[0]!.x, 1);
    expect(boxes[10]!.y).toBeGreaterThan(boxes[0]!.y);
    const plotBox = (await plot(page).boundingBox())!;
    const middle = (boxes[0]!.x + boxes[9]!.x + boxes[9]!.width) / 2;
    expect(middle).toBeCloseTo(plotBox.x + plotBox.width / 2, 0);

    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    const live = page.locator(".chart__live");
    await expect(live).toHaveText("Annual, 47.2%: 4,820");
    await page.keyboard.press("End");
    await expect(live).toHaveText("Team, 7.7%: 790");
    await page.keyboard.press("Escape");

    await page.locator(".chart__legend-item", { hasText: "Trial" }).hover();
    await expect(page.locator(`${SQUARES}.chart__mark--muted`)).toHaveCount(86);
    await page.mouse.move(0, 0);
    await expect(page.locator(`${SQUARES}.chart__mark--muted`)).toHaveCount(0);
  },
);

storyTest(
  "components-charts-waffle-chart--share-of-total",
  "fills the share of its total and leaves the rest unfilled, with no legend",
  async (page) => {
    await expect(page.locator(SQUARES)).toHaveCount(100);
    await expect(page.locator(".chart__plot .chart__cell-fill--empty")).toHaveCount(25);
    await expect(page.locator(".chart__legend-item")).toHaveCount(0);
    const readout = page.locator(".chart-readout");
    const centre = async (i: number) => {
      const box = (await page.locator(SQUARES).nth(i).locator(".chart__cell-fill").boundingBox())!;
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    };
    const filled = await centre(10);
    await page.mouse.move(filled.x, filled.y);
    await expect(readout).toContainText("Renewed, 75%");
    await expect(readout).toContainText("1,732");
    // An unfilled square is no part: nothing to read.
    const empty = await centre(99);
    await page.mouse.move(empty.x, empty.y);
    await expect(readout).toBeHidden();
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("End");
    await expect(page.locator(".chart__live")).toHaveText("Renewed, 75%: 1,732");
  },
);

const GANTT_BARS = ".chart__plot .chart__gantt-bar";

storyTest(
  "components-charts-gantt-chart--default",
  "reads the task in the pointer's row, wherever along it, sets back the others, and pins it on a click",
  async (page) => {
    await expect(page.locator(GANTT_BARS)).toHaveCount(7);
    await expect(page.locator(".chart__legend-item")).toHaveCount(0);
    // The API task's row, well right of its bar, which ends on 10 April: half
    // way to the Launch milestone on 11 May, the time axis' last day.
    const bar = (await page.locator(GANTT_BARS).nth(2).locator("rect").boundingBox())!;
    const launch = (await page.locator(GANTT_BARS).nth(6).locator("rect").boundingBox())!;
    const plotBox = (await plot(page).boundingBox())!;
    const end = bar.x + bar.width;
    const at = { x: (end + launch.x + launch.width / 2) / 2, y: bar.y + bar.height / 2 };
    expect(at.x - end).toBeGreaterThan(40);
    await page.mouse.move(at.x, at.y);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("API");
    await expect(readout).toContainText("Mar 16, 2026");
    await expect(readout).toContainText("Apr 10, 2026");
    await expect(readout).toContainText("25 days");
    await expect(page.locator(`${GANTT_BARS}.chart__mark--active`)).toHaveCount(1);
    const fade = (i: number) =>
      page
        .locator(GANTT_BARS)
        .nth(i)
        .locator("rect")
        .evaluate((el) => getComputedStyle(el).fillOpacity);
    expect(await fade(0)).toBe("0.35");
    expect(await fade(2)).toBe("1");

    await page.mouse.click(at.x, at.y);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    await page.mouse.move(plotBox.x + plotBox.width / 2, plotBox.y + plotBox.height + 60);
    await expect(readout).toContainText("API");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
  },
);

storyTest(
  "components-charts-gantt-chart--default",
  "keeps its rows even and a milestone square, marks today, and steps through the tasks",
  async (page) => {
    await expect(page.locator(GANTT_BARS)).toHaveCount(7);
    const boxes = await page
      .locator(`${GANTT_BARS} rect`)
      .evaluateAll((rects) => rects.map((r) => r.getBoundingClientRect().toJSON() as DOMRect));
    // One row each, read down in the data's order, every bar as thick as the next.
    const step = boxes[1]!.y - boxes[0]!.y;
    expect(step).toBeGreaterThan(boxes[0]!.height);
    for (let i = 1; i < boxes.length; i++) {
      expect(boxes[i]!.y - boxes[i - 1]!.y).toBeCloseTo(step, 0);
      expect(boxes[i]!.height).toBeCloseTo(boxes[0]!.height, 1);
    }
    expect(boxes[0]!.height).toBeLessThanOrEqual(24);
    // Beta and Launch end as they start: squares, the last one whole at the plot's edge.
    expect(boxes[4]!.width).toBeCloseTo(boxes[4]!.height, 1);
    expect(boxes[6]!.width).toBeCloseTo(boxes[6]!.height, 1);
    await expect(page.locator(".chart__plot text", { hasText: "Today" })).toHaveCount(1);
    await expect(page.locator(".chart__plot text", { hasText: "Mar 2" })).toHaveCount(1);

    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    const live = page.locator(".chart__live");
    await expect(live).toHaveText(
      "Discovery. Start: Mar 2, 2026, End: Mar 13, 2026, Duration: 11 days",
    );
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText(
      "Wireframes. Start: Mar 9, 2026, End: Mar 20, 2026, Duration: 11 days",
    );
    await page.keyboard.press("End");
    await expect(live).toHaveText(
      "Launch. Start: May 11, 2026, End: May 11, 2026, Duration: 0 days",
    );
  },
);

storyTest(
  "components-charts-gantt-chart--grouped",
  "colours each team, sets back the others for a legend entry, and hides a team's bars but not its rows",
  async (page) => {
    await expect(page.locator(GANTT_BARS)).toHaveCount(7);
    await expect(page.locator(".chart__legend-item")).toHaveCount(3);
    await expect(page.locator(".chart__plot text", { hasText: "Code freeze" })).toHaveCount(1);
    await page.locator(".chart__legend-item", { hasText: "Engineering" }).hover();
    await expect(page.locator(`${GANTT_BARS}.chart__mark--muted`)).toHaveCount(4);
    await page.mouse.move(0, 0);
    await expect(page.locator(`${GANTT_BARS}.chart__mark--muted`)).toHaveCount(0);

    const rowOf = (i: number) =>
      page.locator(".chart__plot text", { hasText: ["Discovery", "Wireframes", "API"][i]! });
    const before = (await rowOf(2).boundingBox())!.y;
    await page.locator(".chart__legend-item", { hasText: "Design" }).click();
    await expect(page.locator(`${GANTT_BARS}:visible`)).toHaveCount(5);
    // Design's tasks keep their rows, so the API row has not moved.
    expect((await rowOf(2).boundingBox())!.y).toBeCloseTo(before, 0);
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    await expect(page.locator(".chart__live")).toHaveText(
      "API. Team: Engineering, Start: Mar 16, 2026, End: Apr 10, 2026, Duration: 25 days",
    );
  },
);

const TREEMAP_TILES = ".chart__plot .chart__treemap-tile";

/** Each tile's branch and box, in the plot's own coordinates. */
const treemapTiles = (page: Page) =>
  page.locator(TREEMAP_TILES).evaluateAll((rects) =>
    rects.map((r) => {
      const n = (name: string) => Number(r.getAttribute(name));
      return {
        branch: r.parentElement!.getAttribute("unovis-series-key"),
        x: n("x"),
        y: n("y"),
        width: n("width"),
        height: n("height"),
      };
    }),
  );

/**
 * Each name and value drawn in a tile or a strip, its box from its advance (as
 * the funnel's), beside the box of the rect it belongs to.
 */
const treemapTexts = (page: Page) =>
  page
    .locator(
      ".chart__plot .chart__treemap-label, .chart__plot .chart__treemap-detail, .chart__plot .chart__treemap-header-label",
    )
    .evaluateAll((texts) =>
      texts.map((t) => {
        const text = t as SVGTextElement;
        const x = Number(text.getAttribute("x"));
        const y = Number(text.getAttribute("y"));
        const size = parseFloat(getComputedStyle(text).fontSize);
        const header = text.classList.contains("chart__treemap-header-label");
        const rect = text.parentElement!.querySelector(
          header ? ".chart__treemap-header" : ".chart__treemap-tile",
        )!;
        const n = (name: string) => Number(rect.getAttribute(name));
        return {
          text: text.textContent,
          left: x,
          right: x + text.getComputedTextLength(),
          top: y - size / 2,
          bottom: y + size / 2,
          box: {
            left: n("x"),
            right: n("x") + n("width"),
            top: n("y"),
            bottom: n("y") + n("height"),
          },
        };
      }),
    );

/** Every name and value lies whole inside its own tile or strip. */
async function expectTreemapTextInside(page: Page) {
  // Settled: the last text has faded in.
  await expect
    .poll(() =>
      page
        .locator(".chart__plot .chart__treemap-node text")
        .last()
        .evaluate((t) => getComputedStyle(t).opacity),
    )
    .toBe("1");
  const texts = await treemapTexts(page);
  expect(texts.length).toBeGreaterThan(0);
  for (const t of texts) {
    const inside =
      t.left >= t.box.left &&
      t.right <= t.box.right &&
      t.top >= t.box.top &&
      t.bottom <= t.box.bottom;
    expect(inside, JSON.stringify(t)).toBe(true);
  }
}

storyTest(
  "components-charts-treemap-chart--treemap",
  "reads the tile under the pointer with its path and both shares, and pins it on a click",
  async (page) => {
    await expect(page.locator(TREEMAP_TILES)).toHaveCount(13);
    // Data, Engineering's third team.
    const data = page.locator(".chart__plot .chart__treemap-node", { hasText: "Data" });
    const box = (await data.locator(".chart__treemap-tile").boundingBox())!;
    const at = { x: box.x + box.width / 2, y: box.y + box.height - 12 };
    await page.mouse.move(at.x, at.y);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("Engineering / Data");
    await expect(readout).toContainText("$210,000");
    await expect(readout).toContainText("19.1%");
    await expect(readout).toContainText("8.6%");

    await page.mouse.click(at.x, at.y);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    await expect(page.locator(".chart__plot .chart__treemap-node.chart__mark--active")).toHaveCount(
      1,
    );
    const plotBox = (await plot(page).boundingBox())!;
    await page.mouse.move(plotBox.x + plotBox.width / 2, plotBox.y + plotBox.height + 60);
    await expect(readout).toContainText("Engineering / Data");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
  },
);

storyTest(
  "components-charts-treemap-chart--treemap",
  "steps through every node in the table's order, a department picking out its teams",
  async (page) => {
    await expect(page.locator(TREEMAP_TILES)).toHaveCount(13);
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    const live = page.locator(".chart__live");
    await expect(live).toHaveText("Engineering. Spend: $1,100,000, Share of total: 45%");
    // Engineering's four tiles stay; every other tile steps back.
    const opacities = await page
      .locator(".chart__plot .chart__treemap-node:has(.chart__treemap-tile)")
      .evaluateAll((nodes) =>
        nodes.map((n) => [n.getAttribute("unovis-series-key"), getComputedStyle(n).opacity]),
      );
    for (const [branch, opacity] of opacities)
      expect(opacity).toBe(branch === "key:Engineering" ? "1" : "0.35");
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText(
      "Engineering / Platform. Spend: $420,000, Share of parent: 38.2%, Share of total: 17.2%",
    );
    await page.keyboard.press("End");
    await expect(live).toHaveText(
      "Operations / Legal. Spend: $60,000, Share of parent: 22.6%, Share of total: 2.5%",
    );
  },
);

storyTest(
  "components-charts-treemap-chart--treemap",
  "sizes each tile by its value, keeps a gap round it, and writes text only where it fits",
  async (page) => {
    await expect(page.locator(TREEMAP_TILES)).toHaveCount(13);
    await expectTreemapTextInside(page);
    const tiles = await treemapTiles(page);
    // Platform (420,000) against Legal (60,000): 7 to 1, give or take the
    // whole pixels and gaps.
    const area = (t: (typeof tiles)[number]) => t.width * t.height;
    const sorted = tiles.map(area).sort((a, b) => b - a);
    expect(sorted[0]! / sorted.at(-1)!).toBeGreaterThan(6);
    expect(sorted[0]! / sorted.at(-1)!).toBeLessThan(8.5);
    for (const a of tiles) {
      for (const b of tiles) {
        if (a === b) continue;
        const apart =
          a.x + a.width <= b.x - 2 ||
          b.x + b.width <= a.x - 2 ||
          a.y + a.height <= b.y - 2 ||
          b.y + b.height <= a.y - 2;
        expect(apart, JSON.stringify({ a, b })).toBe(true);
      }
    }
    // A legend entry under the pointer sets back every other department.
    await page.locator('.chart__legend-item[data-series="Sales"]').hover();
    const muted = await page
      .locator(".chart__plot .chart__treemap-node.chart__mark--muted")
      .evaluateAll((nodes) => [...new Set(nodes.map((n) => n.getAttribute("unovis-series-key")))]);
    expect(muted.sort()).toEqual(["key:Engineering", "key:Marketing", "key:Operations"]);
  },
);

storyTest(
  "components-charts-treemap-chart--nested",
  "puts each parent's strip above its tiles, and its name inside the strip",
  async (page) => {
    await expect(page.locator(TREEMAP_TILES)).toHaveCount(16);
    await expectTreemapTextInside(page);
    const headers = await page
      .locator(".chart__plot .chart__treemap-header-label")
      .allTextContents();
    expect(headers).toEqual(
      expect.arrayContaining(["Americas", "United States", "Europe", "Germany", "Asia Pacific"]),
    );
    // Germany's strip sits above Berlin's and Munich's tiles.
    const strip = (await page
      .locator(".chart__plot .chart__treemap-node", {
        has: page.locator("text", { hasText: /^Germany$/ }),
      })
      .locator(".chart__treemap-header")
      .boundingBox())!;
    for (const city of ["Berlin", "Munich"]) {
      const tile = (await page
        .locator(".chart__plot .chart__treemap-node", {
          has: page.locator("text", { hasText: new RegExp(`^${city}$`) }),
        })
        .locator(".chart__treemap-tile")
        .boundingBox())!;
      expect(tile.y).toBeGreaterThanOrEqual(strip.y + strip.height - 0.5);
      expect(tile.x).toBeGreaterThanOrEqual(strip.x - 0.5);
      expect(tile.x + tile.width).toBeLessThanOrEqual(strip.x + strip.width + 0.5);
    }
  },
);

const SUNBURST_ARCS = ".chart__plot .chart__sunburst-arc";

interface SunburstDatum {
  x0: number;
  x1: number;
  data: { mark: { key: string } };
}

/**
 * A point inside a node's arc, in the page's coordinates: on the line from
 * the centre through the middle of its sweep, halfway across its ring.
 */
const arcPoint = (page: Page, name: string) =>
  page.locator(".chart__plot .chart__sunburst-node").evaluateAll((nodes, key) => {
    const datum = (n: Element) => (n as unknown as { __data__: SunburstDatum }).__data__;
    const node = nodes.find((n) => datum(n).data.mark.key === key)!;
    const path = node.querySelector<SVGPathElement>(".chart__sunburst-arc")!;
    const angle = (datum(node).x0 + datum(node).x1) / 2;
    const along = (r: number) => new DOMPoint(r * Math.sin(angle), -r * Math.cos(angle));
    const inside: number[] = [];
    for (let r = 0; r < 1000; r += 1) if (path.isPointInFill(along(r))) inside.push(r);
    const point = along((inside[0]! + inside.at(-1)!) / 2).matrixTransform(path.getScreenCTM()!);
    return { x: point.x, y: point.y };
  }, name);

storyTest(
  "components-charts-sunburst-chart--sunburst",
  "reads the arc under the pointer with its path and both shares, and pins it on a click",
  async (page) => {
    await expect(page.locator(SUNBURST_ARCS)).toHaveCount(24);
    const at = await arcPoint(page, "Tokyo");
    await page.mouse.move(at.x, at.y);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("Asia Pacific / Japan / Tokyo");
    await expect(readout).toContainText("$180,000");
    await expect(readout).toContainText("75%");
    await expect(readout).toContainText("7.8%");

    await page.mouse.click(at.x, at.y);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    await expect(
      page.locator(".chart__plot .chart__sunburst-node.chart__mark--active"),
    ).toHaveCount(1);
    const plotBox = (await plot(page).boundingBox())!;
    await page.mouse.move(plotBox.x + plotBox.width / 2, plotBox.y + plotBox.height + 60);
    await expect(readout).toContainText("Asia Pacific / Japan / Tokyo");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
  },
);

storyTest(
  "components-charts-sunburst-chart--sunburst",
  "steps through every node in the table's order, a region picking out its rings",
  async (page) => {
    await expect(page.locator(SUNBURST_ARCS)).toHaveCount(24);
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    const live = page.locator(".chart__live");
    await expect(live).toHaveText("Americas. Revenue: $1,110,000, Share of total: 48.3%");
    // Every arc in the Americas stays; every other arc steps back.
    const opacities = await page
      .locator(".chart__plot .chart__sunburst-node")
      .evaluateAll((nodes) =>
        nodes.map((n) => [n.getAttribute("unovis-series-key"), getComputedStyle(n).opacity]),
      );
    for (const [branch, opacity] of opacities)
      expect(opacity).toBe(branch === "key:Americas" ? "1" : "0.35");
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText(
      "Americas / United States. Revenue: $830,000, Share of parent: 74.8%, Share of total: 36.1%",
    );
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText(
      "Americas / United States / New York. Revenue: $380,000, Share of parent: 45.8%, Share of total: 16.5%",
    );
    await page.keyboard.press("End");
    await expect(live).toHaveText(
      "Asia Pacific / Singapore. Revenue: $70,000, Share of parent: 15.2%, Share of total: 3%",
    );
  },
);

storyTest(
  "components-charts-sunburst-chart--sunburst",
  "sits centred in its plot, and writes a name only where it fits whole, upright",
  async (page) => {
    await expect(page.locator(SUNBURST_ARCS)).toHaveCount(24);
    // Settled: the last name has faded in.
    await expect
      .poll(() =>
        page
          .locator(".chart__plot .chart__sunburst-label")
          .last()
          .evaluate((t) => getComputedStyle(t).opacity),
      )
      .toBe("1");
    // Centred in the plot: the innermost ring, the regions, goes once round,
    // so its box is the circle's. Every ring stays inside the plot's height.
    const plotBox = (await plot(page).boundingBox())!;
    const box = (depth?: number) =>
      page.locator(SUNBURST_ARCS).evaluateAll((paths, only) => {
        const rects = paths
          .filter(
            (p) =>
              only === undefined ||
              (p.parentElement as unknown as { __data__: { depth: number } }).__data__.depth ===
                only,
          )
          .map((p) => p.getBoundingClientRect());
        const left = Math.min(...rects.map((r) => r.left));
        const right = Math.max(...rects.map((r) => r.right));
        const top = Math.min(...rects.map((r) => r.top));
        const bottom = Math.max(...rects.map((r) => r.bottom));
        return {
          x: (left + right) / 2,
          y: (top + bottom) / 2,
          width: right - left,
          height: bottom - top,
        };
      }, depth);
    const regions = await box(1);
    expect(Math.abs(regions.x - (plotBox.x + plotBox.width / 2))).toBeLessThan(1.5);
    expect(Math.abs(regions.y - (plotBox.y + plotBox.height / 2))).toBeLessThan(1.5);
    const all = await box();
    expect(all.height).toBeLessThanOrEqual(plotBox.height + 1);
    expect(all.width).toBeLessThanOrEqual(plotBox.height + 1);
    // Each name's box, from its advance and its size, turned with it, lies
    // inside its own arc; and none reads upside down.
    const labels = await page.locator(".chart__plot .chart__sunburst-label").evaluateAll((texts) =>
      texts.map((t) => {
        const text = t as SVGTextElement;
        const path = text.parentElement!.querySelector<SVGPathElement>(".chart__sunburst-arc")!;
        const half = text.getComputedTextLength() / 2;
        const size = parseFloat(getComputedStyle(text).fontSize) / 2;
        const toPath = path.getCTM()!.inverse().multiply(text.getCTM()!);
        const corners = [
          [-half, -size],
          [half, -size],
          [-half, size],
          [half, size],
        ].map(([x, y]) => path.isPointInFill(new DOMPoint(x, y).matrixTransform(toPath)));
        const turn = Number(/rotate\((-?[\d.]+)\)/.exec(text.getAttribute("transform")!)![1]);
        return { text: text.textContent, inside: corners.every(Boolean), turn };
      }),
    );
    expect(labels.map((l) => l.text)).toEqual(
      expect.arrayContaining(["Americas", "Europe", "Asia Pacific", "United States"]),
    );
    for (const l of labels) {
      expect(l.inside, JSON.stringify(l)).toBe(true);
      expect(Math.abs(l.turn), JSON.stringify(l)).toBeLessThanOrEqual(90);
    }
    // A legend entry under the pointer sets back every other region.
    await page.locator('.chart__legend-item[data-series="Europe"]').hover();
    const muted = await page
      .locator(".chart__plot .chart__sunburst-node.chart__mark--muted")
      .evaluateAll((nodes) => [...new Set(nodes.map((n) => n.getAttribute("unovis-series-key")))]);
    expect(muted.sort()).toEqual(["key:Americas", "key:Asia Pacific"]);
  },
);

const MARIMEKKO_CELLS = ".chart__plot .chart__marimekko-cell";

/** Each cell's series, its column's key and its box, in the plot's own coordinates. */
const marimekkoCells = (page: Page) =>
  page.locator(MARIMEKKO_CELLS).evaluateAll((rects) =>
    rects.map((r) => {
      const n = (name: string) => Number(r.getAttribute(name));
      const group = r.parentElement as Element & { __data__: { key: string } };
      return {
        key: group.__data__.key,
        series: group.getAttribute("unovis-series-key"),
        x: n("x"),
        y: n("y"),
        width: n("width"),
        height: n("height"),
      };
    }),
  );

storyTest(
  "components-charts-marimekko-chart--marimekko",
  "reads the cell under the pointer with its value and both shares, and pins it on a click",
  async (page) => {
    await expect(page.locator(MARIMEKKO_CELLS)).toHaveCount(19);
    // Retail's seed pods.
    const cell = page.locator(".chart__plot .chart__marimekko-segment").nth(5);
    const box = (await cell.locator(".chart__marimekko-cell").boundingBox())!;
    const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await page.mouse.move(at.x, at.y);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("Retail");
    await expect(readout).toContainText("Seed pods");
    await expect(readout).toContainText("$80,000");
    await expect(readout).toContainText("16%");
    await expect(readout).toContainText("4.1%");

    await page.mouse.click(at.x, at.y);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    await expect(
      page.locator(".chart__plot .chart__marimekko-segment.chart__mark--active"),
    ).toHaveCount(1);
    const plotBox = (await plot(page).boundingBox())!;
    await page.mouse.move(plotBox.x + plotBox.width / 2, plotBox.y + plotBox.height + 60);
    await expect(readout).toContainText("$80,000");
    await page.keyboard.press("Escape");
    await expect(readout).toBeHidden();
  },
);

storyTest(
  "components-charts-marimekko-chart--marimekko",
  "steps through every cell drawn, column by column, the rest stepping back",
  async (page) => {
    await expect(page.locator(MARIMEKKO_CELLS)).toHaveCount(19);
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("Home");
    const live = page.locator(".chart__live");
    await expect(live).toHaveText(
      "Online. Gardens: $420,000, Share of column: 50%, Share of total: 21.4%",
    );
    const opacities = await page
      .locator(".chart__plot .chart__marimekko-segment")
      .evaluateAll((groups) => groups.map((g) => getComputedStyle(g).opacity));
    expect(opacities[0]).toBe("1");
    expect(opacities.slice(1).every((o) => o === "0.35")).toBe(true);
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText(
      "Online. Seed pods: $260,000, Share of column: 31%, Share of total: 13.3%",
    );
    await page.keyboard.press("End");
    await expect(live).toHaveText(
      "Partners. Accessories: $20,000, Share of column: 20%, Share of total: 1%",
    );
  },
);

storyTest(
  "components-charts-marimekko-chart--marimekko",
  "sizes each column by its total and each cell by its share, with a gap round it",
  async (page) => {
    await expect(page.locator(MARIMEKKO_CELLS)).toHaveCount(19);
    // Settled: the last share has faded in.
    await expect
      .poll(() =>
        page
          .locator(".chart__plot .chart__marimekko-label")
          .last()
          .evaluate((t) => getComputedStyle(t).opacity),
      )
      .toBe("1");
    const cells = await marimekkoCells(page);
    const width = (key: string) => cells.find((c) => c.key === key)!.width + 2;
    // Online's 840,000 against Partners' 100,000.
    expect(width("0:gardens") / width("4:gardens")).toBeGreaterThan(8);
    expect(width("0:gardens") / width("4:gardens")).toBeLessThan(8.8);
    // Each column fills the plot's height: its cells' heights, with their
    // gaps, add up to the same in every column.
    const heights = [0, 1, 2, 3, 4].map((col) =>
      cells.filter((c) => c.key.startsWith(`${col}:`)).reduce((sum, c) => sum + c.height + 2, 0),
    );
    for (const h of heights) expect(h).toBeCloseTo(heights[0]!, 0);
    // A cell's position and size are each rounded to 0.01px, so an edge
    // worked out from both, and the next cell's, can be 0.015px off the gap.
    const slack = 0.02;
    for (const a of cells) {
      for (const b of cells) {
        if (a === b) continue;
        const apart =
          a.x + a.width <= b.x - 2 + slack ||
          b.x + b.width <= a.x - 2 + slack ||
          a.y + a.height <= b.y - 2 + slack ||
          b.y + b.height <= a.y - 2 + slack;
        expect(apart, JSON.stringify({ a, b })).toBe(true);
      }
    }
    // Each share lies whole inside its own cell.
    const labels = await page.locator(".chart__plot .chart__marimekko-label").evaluateAll((texts) =>
      texts.map((t) => {
        const text = t as SVGTextElement;
        const rect = text.parentElement!.querySelector(".chart__marimekko-cell")!;
        const n = (name: string) => Number(rect.getAttribute(name));
        const x = Number(text.getAttribute("x"));
        const y = Number(text.getAttribute("y"));
        const half = text.getComputedTextLength() / 2;
        const size = parseFloat(getComputedStyle(text).fontSize) / 2;
        return {
          text: text.textContent,
          inside:
            x - half >= n("x") &&
            x + half <= n("x") + n("width") &&
            y - size >= n("y") &&
            y + size <= n("y") + n("height"),
        };
      }),
    );
    expect(labels.map((l) => l.text)).toEqual(expect.arrayContaining(["50%", "62%"]));
    for (const l of labels) expect(l.inside, JSON.stringify(l)).toBe(true);
    // A legend entry under the pointer sets back every other line.
    await page.locator('.chart__legend-item[data-series="pods"]').hover();
    const muted = await page
      .locator(".chart__plot .chart__marimekko-segment.chart__mark--muted")
      .evaluateAll((groups) => [
        ...new Set(groups.map((g) => g.getAttribute("unovis-series-key"))),
      ]);
    expect(muted.sort()).toEqual(["key:accessories", "key:gardens", "key:lighting"]);
  },
);

/** The Linked cursors story's three charts: revenue lines, session bars, and traffic from July. */
const linked = (page: Page) => {
  const figures = page.locator("figure.chart");
  return [figures.nth(0), figures.nth(1), figures.nth(2)] as const;
};

storyTest(
  "components-charts-line-chart--linked-cursors",
  "shows a hovered month's readout and mark on the charts that share its syncId",
  async (page) => {
    const [line, bars, traffic] = linked(page);
    await expect(bars.locator(BARS)).toHaveCount(12);
    await expect(line.locator(LINES)).toHaveCount(2);
    const box = (await line.locator(".chart__plot").boundingBox())!;
    // Early in the year: the traffic chart, which starts in July, has no such month.
    await page.mouse.move(box.x + box.width * 0.4, box.y + box.height / 2);
    const title = line.locator(".chart-readout__title");
    await expect(title).toBeVisible();
    const month = (await title.textContent())!;
    await expect(bars.locator(".chart-readout__title")).toHaveText(month);
    await expect(bars.locator(".chart__mark--active")).toHaveCount(1);
    await expect(traffic.locator(".chart-readout")).toBeHidden();
    // Late in the year, all three read the same month.
    await page.mouse.move(box.x + box.width * 0.9, box.y + box.height / 2);
    await expect(title).not.toHaveText(month);
    const late = (await title.textContent())!;
    await expect(bars.locator(".chart-readout__title")).toHaveText(late);
    await expect(traffic.locator(".chart-readout__title")).toHaveText(late);
    // Only the chart driven speaks.
    await expect(bars.locator(".chart__live")).toHaveText("");
    await page.mouse.move(0, 0);
    await expect(bars.locator(".chart-readout")).toBeHidden();
    await expect(traffic.locator(".chart-readout")).toBeHidden();
    await expect(bars.locator(".chart__mark--active")).toHaveCount(0);
  },
);

storyTest(
  "components-charts-line-chart--linked-cursors",
  "follows a keyboard step on another chart, and leaves the pin to it",
  async (page) => {
    const [line, bars, traffic] = linked(page);
    await expect(bars.locator(BARS)).toHaveCount(12);
    await bars.locator(".chart__focus").focus();
    await page.keyboard.press("ArrowRight");
    await expect(bars.locator(".chart__live")).toHaveText("Jan. Sessions: 42,000");
    await expect(line.locator(".chart-readout__title")).toHaveText("Jan");
    await expect(traffic.locator(".chart-readout")).toBeHidden();
    await page.keyboard.press("End");
    await expect(line.locator(".chart-readout__title")).toHaveText("Dec");
    await expect(traffic.locator(".chart-readout__title")).toHaveText("Dec");
    await expect(line.locator(".chart__live")).toHaveText("");
    await page.keyboard.press("Enter");
    await expect(bars.locator(".chart__plot")).toHaveAttribute("data-pinned", "");
    await expect(line.locator(".chart__plot")).not.toHaveAttribute("data-pinned", "");
    await page.keyboard.press("Escape");
    await expect(line.locator(".chart-readout")).toBeHidden();
    await expect(traffic.locator(".chart-readout")).toBeHidden();
    await expect(bars.locator(".chart__mark--active")).toHaveCount(0);
  },
);

/** Click one of a chart's Download buttons and read the file it saves. */
async function download(page: Page, format: "SVG" | "PNG", figure = "figure.chart") {
  const saved = page.waitForEvent("download");
  await page.locator(`${figure} .chart__export`).getByRole("button", { name: format }).click();
  const file = await saved;
  const path = await file.path();
  return { name: file.suggestedFilename(), body: readFileSync(path) };
}

/** An SVG file parsed in the page: whether it parsed, and its text, title and size. */
function readSvg(page: Page, markup: string) {
  return page.evaluate((source) => {
    const svg = new DOMParser().parseFromString(source, "image/svg+xml").documentElement;
    return {
      parsed: svg.localName === "svg" && !svg.querySelector("parsererror"),
      title: svg.querySelector(":scope > title")?.textContent,
      texts: [...svg.querySelectorAll("text")].map((t) => t.textContent),
      width: Number(svg.getAttribute("width")),
      height: Number(svg.getAttribute("height")),
      marks: svg.querySelectorAll(":scope > svg path").length,
    };
  }, markup);
}

/** A PNG's width and height, from its IHDR chunk; null if it is not a PNG. */
function pngSize(body: Buffer) {
  const signature = "89504e470d0a1a0a";
  if (body.subarray(0, 8).toString("hex") !== signature) return null;
  return { width: body.readUInt32BE(16), height: body.readUInt32BE(20) };
}

storyTest(
  "components-charts-line-chart--exportable",
  "saves the chart as an SVG with its title and legend, and as a PNG",
  async (page) => {
    await expect(page.locator(LINES)).toHaveCount(3);
    const group = page.getByRole("group", { name: "Download" });
    await expect(group.getByRole("button")).toHaveText(["SVG", "PNG"]);

    const svg = await download(page, "SVG");
    expect(svg.name).toBe("revenue-by-month.svg");
    const read = await readSvg(page, svg.body.toString("utf8"));
    expect(read.parsed).toBe(true);
    expect(read.title).toBe("Revenue by month");
    expect(read.texts).toContain("Revenue by month");
    for (const name of ["Subscriptions", "Services", "Refunds"]) expect(read.texts).toContain(name);
    // The axis labels come with the plot; the controls stay behind.
    expect(read.texts).toContain("Jan");
    expect(read.texts).not.toContain("Table");
    expect(read.texts).not.toContain("SVG");
    expect(read.marks).toBeGreaterThan(0);

    const png = await download(page, "PNG");
    expect(png.name).toBe("revenue-by-month.png");
    const size = pngSize(png.body);
    expect(size).not.toBeNull();
    // At twice the SVG's size or more (the screen's pixel ratio, at least 2).
    expect(size!.width).toBeGreaterThanOrEqual(read.width * 2);
    expect(size!.height).toBeGreaterThanOrEqual(read.height * 2);
    expect(png.body.length).toBeGreaterThan(5_000);
  },
);

storyTest(
  "components-charts-line-chart--exportable",
  "leaves a hidden series out, and still saves the chart in table view",
  async (page) => {
    await expect(page.locator(LINES)).toHaveCount(3);
    await page.locator('.chart__legend-item[data-series="refunds"]').click();
    await expect(page.locator(LINES)).toHaveCount(2);
    let read = await readSvg(page, (await download(page, "SVG")).body.toString("utf8"));
    expect(read.texts).toContain("Subscriptions");
    expect(read.texts).not.toContain("Refunds");

    await page.locator(".chart__view-toggle").click();
    await expect(page.locator("figure.chart")).toHaveAttribute("data-view", "table");
    read = await readSvg(page, (await download(page, "SVG")).body.toString("utf8"));
    expect(read.marks).toBeGreaterThan(0);
    expect(read.texts).toContain("Jan");
    await expect(page.locator("figure.chart")).toHaveAttribute("data-view", "table");
    await expect(plot(page)).toBeHidden();
  },
);

storyTest(
  "components-charts-line-chart--exportable",
  "draws and saves a chart mounted in table view, which never showed its plot",
  async (page) => {
    await page.goto(`${page.url()}&args=defaultView:table`);
    const figure = page.locator("figure.chart");
    await expect(figure).toHaveAttribute("data-view", "table");
    await expect(page.locator(".chart__table")).toBeVisible();
    const read = await readSvg(page, (await download(page, "SVG")).body.toString("utf8"));
    expect(read.marks).toBeGreaterThan(0);
    expect(read.width).toBeGreaterThan(300);
    expect(read.texts).toContain("Dec");
    await expect(figure).toHaveAttribute("data-view", "table");
    await expect(plot(page)).toBeHidden();
    await expect(page.locator(".chart__stage")).not.toHaveAttribute("style", /./);
    // And the chart on the page is drawn whole for when the reader shows it.
    await page.locator(".chart__view-toggle").click();
    await expect
      .poll(() =>
        page
          .locator(".chart__plot svg text")
          .evaluateAll(
            (texts) =>
              texts.filter(
                (t) =>
                  /^[A-Z][a-z]{2}$/.test(t.textContent ?? "") &&
                  getComputedStyle(t).opacity === "1",
              ).length,
          ),
      )
      .toBe(12);
  },
);

storyTest(
  "components-charts-line-chart--exportable",
  "puts the Download buttons in the tab order after the table toggle",
  async (page) => {
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    await page.locator(".chart__view-toggle").focus();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "SVG" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "PNG" })).toBeFocused();
  },
);

storyTest(
  "components-charts-donut-chart--exportable",
  "saves a donut with its slices' legend",
  async (page) => {
    await expect(page.locator(".chart__legend-item")).toHaveCount(4);
    const svg = await download(page, "SVG");
    expect(svg.name).toBe("visits-by-channel.svg");
    const read = await readSvg(page, svg.body.toString("utf8"));
    expect(read.parsed).toBe(true);
    for (const name of ["Visits by channel", "Organic search", "Direct", "Referral", "Social"]) {
      expect(read.texts).toContain(name);
    }
    const png = await download(page, "PNG");
    expect(pngSize(png.body)?.width).toBeGreaterThan(0);
  },
);

// ── Zoom ────────────────────────────────────────────────────────────────────

/** The rows the plot draws, as `first-last` row numbers. */
const zoomSpan = (page: Page) => plot(page).getAttribute("data-zoom-span");
const spanOf = async (page: Page) => {
  const [from, to] = (await zoomSpan(page))!.split("-").map(Number);
  return { from: from!, to: to! };
};
/** The brush strip's svg, once Unovis has drawn its selection. */
const brushSelection = (page: Page) => page.locator(".chart__brush .selection").first();
const zoomReady = async (page: Page) => {
  await expect(page.locator(".chart__zoom-view svg").first()).toBeAttached();
  await expect(brushSelection(page)).toBeVisible();
};
/** The index axis' tick labels, as drawn. */
const indexTicks = (page: Page) =>
  page
    .locator('.chart__zoom-view [class*="-axis"] text')
    .evaluateAll((texts) => texts.map((t) => t.textContent ?? ""));

storyTest(
  "components-charts-line-chart--zoom",
  "draws its range over a brush strip, and the table keeps every day",
  async (page) => {
    await zoomReady(page);
    await expect(plot(page)).toHaveAttribute("data-zoomed", "");
    expect(await zoomSpan(page)).toBe("9-23");
    // The axis names only days inside the range.
    const ticks = (await indexTicks(page)).filter((t) => /Nov \d+/.test(t));
    expect(ticks.length).toBeGreaterThan(0);
    for (const tick of ticks) {
      const day = Number(tick.replace("Nov ", ""));
      expect(day).toBeGreaterThanOrEqual(10);
      expect(day).toBeLessThanOrEqual(24);
    }
    // The strip sits under the plot, inside the figure, as wide as the plot.
    const view = (await page.locator(".chart__zoom-view").boundingBox())!;
    const strip = (await page.locator(".chart__brush").boundingBox())!;
    expect(strip.y).toBeGreaterThanOrEqual(view.y + view.height - 1);
    await page.locator(".chart__view-toggle").click();
    await expect(page.locator(".chart__table tbody tr")).toHaveCount(30);
  },
);

storyTest(
  "components-charts-line-chart--zoom",
  "narrows and moves the range by dragging the brush",
  async (page) => {
    await zoomReady(page);
    const before = await spanOf(page);
    // Drag the right handle a quarter of the strip to the left.
    const strip = (await page.locator(".chart__brush svg").boundingBox())!;
    const handle = (await page.locator(".chart__brush .handle--e").boundingBox())!;
    const y = handle.y + handle.height / 2;
    await page.mouse.move(handle.x + handle.width / 2, y);
    await page.mouse.down();
    await page.mouse.move(handle.x + handle.width / 2 - strip.width / 4, y, { steps: 8 });
    await page.mouse.up();
    await expect.poll(async () => (await spanOf(page)).to).toBeLessThan(before.to);
    const narrowed = await spanOf(page);
    expect(narrowed.from).toBe(before.from);
    // Drag the selection itself to the right: the range moves and keeps its length.
    const selection = (await brushSelection(page).boundingBox())!;
    const middle = { x: selection.x + selection.width / 2, y: selection.y + selection.height / 2 };
    await page.mouse.move(middle.x, middle.y);
    await page.mouse.down();
    await page.mouse.move(middle.x + strip.width / 6, middle.y, { steps: 8 });
    await page.mouse.up();
    await expect.poll(async () => (await spanOf(page)).from).toBeGreaterThan(narrowed.from);
    const moved = await spanOf(page);
    expect(moved.to - moved.from).toBe(narrowed.to - narrowed.from);
  },
);

storyTest(
  "components-charts-line-chart--zoom",
  "zooms with Ctrl and the wheel, and leaves a plain wheel to the page",
  async (page) => {
    await zoomReady(page);
    const box = (await page.locator(".chart__zoom-view").boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    // A plain wheel never zooms.
    await page.mouse.wheel(0, -200);
    await page.waitForTimeout(150);
    expect(await zoomSpan(page)).toBe("9-23");
    // Ctrl and the wheel up zoom in around the pointer; down zooms out.
    await page.keyboard.down("Control");
    await page.mouse.wheel(0, -200);
    await page.keyboard.up("Control");
    await expect
      .poll(async () => {
        const { from, to } = await spanOf(page);
        return to - from;
      })
      .toBeLessThan(14);
    const inner = await spanOf(page);
    expect(inner.from).toBeGreaterThanOrEqual(9);
    expect(inner.to).toBeLessThanOrEqual(23);
    await page.keyboard.down("Control");
    await page.mouse.wheel(0, 400);
    await page.keyboard.up("Control");
    await expect
      .poll(async () => {
        const { from, to } = await spanOf(page);
        return to - from;
      })
      .toBeGreaterThan(inner.to - inner.from);
  },
);

storyTest(
  "components-charts-line-chart--zoom",
  "Reset zoom shows every day and leaves focus on the plot",
  async (page) => {
    await zoomReady(page);
    const reset = page.locator(".chart__zoom-reset");
    await expect(reset).toHaveText("Reset zoom");
    await reset.click();
    await expect(reset).toHaveCount(0);
    expect(await zoomSpan(page)).toBe("0-29");
    await expect(plot(page)).not.toHaveAttribute("data-zoomed", "");
    await expect(page.locator(".chart__focus")).toBeFocused();
  },
);

storyTest(
  "components-charts-line-chart--zoom",
  "zooms in, out and back with +, - and 0, and says the range",
  async (page) => {
    await zoomReady(page);
    const focus = page.locator(".chart__focus");
    await focus.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("0");
    await expect.poll(() => zoomSpan(page)).toBe("0-29");
    await expect(page.locator(".chart__live")).toHaveText(/Nov 1.+Nov 30/);
    await page.keyboard.press("+");
    await expect
      .poll(async () => {
        const { from, to } = await spanOf(page);
        return to - from;
      })
      .toBeLessThan(29);
    const zoomed = await spanOf(page);
    await expect(page.locator(".chart__zoom-reset")).toBeVisible();
    await page.keyboard.press("-");
    await expect
      .poll(async () => {
        const { from, to } = await spanOf(page);
        return to - from;
      })
      .toBeGreaterThan(zoomed.to - zoomed.from);
    await page.keyboard.press("0");
    await expect.poll(() => zoomSpan(page)).toBe("0-29");
    await expect(page.locator(".chart__zoom-reset")).toHaveCount(0);
    await expect(focus).toBeFocused();
  },
);

storyTest(
  "components-charts-line-chart--zoom-controlled",
  "follows the page's range, and the page follows the chart's",
  async (page) => {
    await zoomReady(page);
    const output = page.getByTestId("zoom-range");
    await expect(output).toHaveText("Every day");
    await page.getByRole("button", { name: "Last 7 days" }).click();
    await expect.poll(() => zoomSpan(page)).toBe("23-29");
    await expect(output).toHaveText("Nov 24 to Nov 30");
    await page.locator(".chart__zoom-reset").click();
    await expect(output).toHaveText("Every day");
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("+");
    await expect(output).not.toHaveText("Every day");
  },
);

storyTest(
  "components-charts-bar-chart--zoom",
  "draws only the months in range, wider, and the table keeps all twelve",
  async (page) => {
    await zoomReady(page);
    expect(await zoomSpan(page)).toBe("3-8");
    // Three series stacked over six months.
    await expect(page.locator(`.chart__zoom-view ${BARS}`)).toHaveCount(18);
    const width = await page
      .locator(`.chart__zoom-view ${BARS}`)
      .first()
      .evaluate((b) => (b as SVGGraphicsElement).getBBox().width);
    await page.locator(".chart__zoom-reset").click();
    await expect(page.locator(`.chart__zoom-view ${BARS}`)).toHaveCount(36);
    const whole = await page
      .locator(`.chart__zoom-view ${BARS}`)
      .first()
      .evaluate((b) => (b as SVGGraphicsElement).getBBox().width);
    expect(width).toBeGreaterThanOrEqual(whole);
    await page.locator(".chart__view-toggle").click();
    await expect(page.locator(".chart__table tbody tr")).toHaveCount(12);
  },
);

// ── Interaction fixes (6.4.0) ───────────────────────────────────────────────

storyTest(
  "components-charts-line-chart--linked-cursors",
  "follows a hovered bar on the other charts that share its syncId",
  async (page) => {
    const [line, bars] = linked(page);
    await expect(bars.locator(BARS)).toHaveCount(12);
    await expect(line.locator(LINES)).toHaveCount(2);
    // Unovis' tooltip stops the move on a bar; the linked cursor still sees it.
    const bar = (await bars.locator(BARS).nth(10).boundingBox())!;
    await page.mouse.move(bar.x + bar.width / 2, bar.y + bar.height / 2);
    await expect(bars.locator(".chart-readout__title")).toHaveText("Nov");
    await expect(line.locator(".chart-readout__title")).toHaveText("Nov");
  },
);

storyTest(
  "components-charts-bar-chart--zoom",
  "keeps the readout and the bar marked as the arrow keys move the range",
  async (page) => {
    await zoomReady(page);
    expect(await zoomSpan(page)).toBe("3-8");
    await page.locator(".chart__focus").focus();
    await page.keyboard.press("End");
    const readout = page.locator(".chart-readout");
    await expect(readout.locator(".chart-readout__title")).toHaveText("Sep");
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => zoomSpan(page)).toBe("4-9");
    await expect(page.locator(".chart__live")).toContainText("Oct");
    await expect(readout.locator(".chart-readout__title")).toHaveText("Oct");
    await expect(page.locator(".chart__zoom-view .chart__mark--active")).toHaveCount(1);
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Home");
    await page.keyboard.press("ArrowLeft");
    await expect.poll(() => zoomSpan(page)).toBe("3-8");
    await expect(readout.locator(".chart-readout__title")).toHaveText("Apr");
    await expect(page.locator(".chart__zoom-view .chart__mark--active")).toHaveCount(1);
  },
);

storyTest(
  "components-charts-line-chart--exportable",
  "leaves out a series hidden just before the export, while it is still fading",
  async (page) => {
    await expect(page.locator(LINES)).toHaveCount(3);
    const saved = page.waitForEvent("download");
    await page.evaluate(() => {
      document.querySelector<HTMLElement>('.chart__legend-item[data-series="refunds"]')!.click();
      // Well inside the lines' transition.
      setTimeout(
        () =>
          [...document.querySelectorAll<HTMLElement>(".chart__export button")]
            .find((b) => b.textContent === "SVG")!
            .click(),
        60,
      );
    });
    const early = await readSvg(page, readFileSync(await (await saved).path()).toString("utf8"));
    await expect(page.locator(LINES)).toHaveCount(2);
    const settled = await readSvg(page, (await download(page, "SVG")).body.toString("utf8"));
    expect(early.marks).toBe(settled.marks);
  },
);

storyTest(
  "components-charts-line-chart--linked-cursors",
  "lets Escape on one chart clear only that chart, leaving another's pin",
  async (page) => {
    const [line, bars] = linked(page);
    await expect(bars.locator(BARS)).toHaveCount(12);
    // Pin March on the bars with a click, then step the line from the keyboard.
    const bar = (await bars.locator(BARS).nth(2).boundingBox())!;
    await page.mouse.click(bar.x + bar.width / 2, bar.y + bar.height / 2);
    await expect(bars.locator(".chart__plot")).toHaveAttribute("data-pinned", "");
    await line.locator(".chart__focus").focus();
    await page.keyboard.press("End");
    await expect(line.locator(".chart__live")).toContainText("Dec");
    await page.keyboard.press("Escape");
    await expect(line.locator(".chart__live")).toHaveText("");
    await expect(line.locator(".chart__plot")).not.toHaveAttribute("data-active", "");
    await expect(bars.locator(".chart__plot")).toHaveAttribute("data-pinned", "");
    await expect(bars.locator(".chart-readout__title")).toHaveText("Mar");
    // Escape on the chart pinned clears it.
    await bars.locator(".chart__focus").focus();
    await page.keyboard.press("Escape");
    await expect(bars.locator(".chart__plot")).not.toHaveAttribute("data-pinned", "");
    await expect(bars.locator(".chart-readout")).toBeHidden();
    await expect(line.locator(".chart-readout")).toBeHidden();
  },
);

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true });

  storyTest(
    "components-charts-line-chart--default",
    "pins the month under each tap, not the one before",
    async (page) => {
      await expect(page.locator(LINES)).toHaveCount(3);
      const box = (await plot(page).boundingBox())!;
      const title = page.locator(".chart-readout__title");
      await page.touchscreen.tap(box.x + box.width * 0.15, box.y + box.height / 2);
      await expect(plot(page)).toHaveAttribute("data-pinned", "");
      const first = (await title.textContent())!;
      // A tap on a pinned plot lets the pin go, as a click does; the next pins.
      await page.touchscreen.tap(box.x + box.width * 0.85, box.y + box.height / 2);
      await expect(plot(page)).not.toHaveAttribute("data-pinned", "");
      await page.touchscreen.tap(box.x + box.width * 0.85, box.y + box.height / 2);
      await expect(plot(page)).toHaveAttribute("data-pinned", "");
      await expect(title).not.toHaveText(first);
      expect(["Oct", "Nov"]).toContain(await title.textContent());
    },
  );

  storyTest(
    "components-charts-composed-chart--default",
    "pins the month under a tap on a composed chart",
    async (page) => {
      await expect(page.locator(".chart__plot svg")).toBeAttached();
      const box = (await plot(page).boundingBox())!;
      // Clear of the line between two months: a touch's point is rounded.
      const at = { x: box.x + box.width * 0.8, y: box.y + box.height / 2 };
      await page.touchscreen.tap(at.x, at.y);
      await expect(plot(page)).toHaveAttribute("data-pinned", "");
      const title = page.locator(".chart-readout__title");
      await expect(title).toHaveText("Nov");
      // The same month a mouse click there pins.
      await page.touchscreen.tap(at.x, at.y);
      await expect(plot(page)).not.toHaveAttribute("data-pinned", "");
      await page.mouse.click(at.x, at.y);
      await expect(plot(page)).toHaveAttribute("data-pinned", "");
      await expect(title).toHaveText("Nov");
    },
  );

  storyTest(
    "components-charts-candlestick-chart--default",
    "shows and pins the candle under a tap",
    async (page) => {
      await expect(page.locator(CANDLES)).toHaveCount(22);
      const candle = (await page.locator(CANDLES).nth(3).boundingBox())!;
      await page.touchscreen.tap(candle.x + candle.width / 2, candle.y + candle.height / 2);
      await expect(plot(page)).toHaveAttribute("data-pinned", "");
      await expect(page.locator(".chart-readout")).toContainText("Mar 5");
      await expect(page.locator(`${CANDLES}.chart__mark--active`)).toHaveCount(1);
    },
  );
});

/**
 * One story for each kind of chart with a readout. Sparklines have none, so
 * they are left out.
 */
const TAPPABLE = [
  "area-chart--default",
  "area-chart--stacked",
  "area-chart--expanded",
  "area-chart--stream",
  "bar-chart--grouped",
  "bar-chart--stacked",
  "bar-chart--horizontal",
  "bar-chart--negative",
  "bar-chart--expanded",
  "bar-chart--diverging",
  "candlestick-chart--default",
  "composed-chart--default",
  "distribution-chart--box-plot",
  "distribution-chart--violin",
  "distribution-chart--ridgeline",
  "distribution-chart--beeswarm",
  "donut-chart--default",
  "donut-chart--pie",
  "donut-chart--half-donut",
  "dot-chart--default",
  "dot-chart--lollipop",
  "dot-chart--dumbbell",
  "funnel-chart--default",
  "funnel-chart--vertical",
  "gantt-chart--default",
  "gauge-chart--gauge",
  "gauge-chart--ring",
  "heatmap-chart--default",
  "histogram-chart--histogram",
  "histogram-chart--density",
  "histogram-chart--ecdf",
  "line-chart--default",
  "line-chart--slope",
  "line-chart--bump",
  "line-chart--uncertainty",
  "map-chart--choropleth",
  "map-chart--bubble-map",
  "map-chart--route-map",
  "map-chart--globe",
  "map-chart--vector-field",
  "marimekko-chart--marimekko",
  "network-chart--network",
  "radar-chart--radar",
  "radial-chart--radial",
  "radial-chart--lines",
  "sankey-chart--sankey",
  "scatter-chart--default",
  "scatter-chart--bubble",
  "scatter-chart--hexbin",
  "sunburst-chart--sunburst",
  "tree-chart--tree",
  "tree-chart--org-chart",
  "treemap-chart--treemap",
  "treemap-chart--nested",
  "waffle-chart--default",
  "waterfall-chart--default",
  "waterfall-chart--horizontal",
];

/**
 * A point on one of the plot's marks, and the readout's title there. The
 * keyboard finds a mark with a reading: a few steps in, the mark it picks out
 * is the one to tap, sampled for a point its shape covers. A chart that marks
 * no shape (a crosshair's) reads wherever the finger lands, so the plot's
 * middle does.
 */
async function pointOnMark(page: Page) {
  await page.locator(".chart__focus").first().focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  // A globe turns to face each step: wait until the mark is still.
  let last = "";
  let tries = 0;
  await expect
    .poll(
      async () => {
        const now = await plot(page).evaluate((root) =>
          JSON.stringify(
            root.querySelector(".chart__mark--active")?.getBoundingClientRect() ?? null,
          ),
        );
        // Nothing marked yet may be a globe mid-turn: give it a moment.
        const still = now === last && (now !== "null" || tries++ > 4);
        last = now;
        return still;
      },
      { intervals: [250] },
    )
    .toBe(true);
  const at = await plot(page).evaluate((root) => {
    const marked = [...root.querySelectorAll<SVGGeometryElement>(".chart__mark--active")];
    const shapes = marked.flatMap((el) =>
      el instanceof SVGGeometryElement
        ? [el]
        : [...el.querySelectorAll<SVGGeometryElement>("path, rect, circle, polygon, ellipse")],
    );
    // From the middle of each shape out, inside its fill before on its stroke:
    // a tap near an edge may be taken for the shape beside it.
    const grid = [...Array(81).keys()]
      .map((n) => [(n % 9) + 1, Math.floor(n / 9) + 1] as const)
      .sort(([a, b], [c, d]) => Math.hypot(a - 5, b - 5) - Math.hypot(c - 5, d - 5));
    for (const inStroke of [false, true]) {
      for (const shape of shapes) {
        const box = shape.getBBox();
        const matrix = shape.getScreenCTM();
        if (!matrix) continue;
        for (const [i, j] of grid) {
          const p = new DOMPoint(box.x + (box.width * i) / 10, box.y + (box.height * j) / 10);
          if (!(inStroke ? shape.isPointInStroke(p) : shape.isPointInFill(p))) continue;
          const screen = p.matrixTransform(matrix);
          const hit = document.elementFromPoint(screen.x, screen.y);
          if (hit && (hit === shape || shape.contains(hit) || hit.closest(".chart__mark--active")))
            return { x: screen.x, y: screen.y };
        }
      }
    }
    return null;
  });
  const title = await page.locator(".chart__live").first().textContent();
  await page.keyboard.press("Escape");
  if (at) return { ...at, title };
  const box = (await plot(page).boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, title: null };
}

test.describe("on a touch screen, every chart", () => {
  test.use({ hasTouch: true });

  for (const story of TAPPABLE) {
    storyTest(
      `components-charts-${story}`,
      "shows and pins the readout under a tap",
      async (page) => {
        await expect(page.locator(".chart__plot svg").first()).toBeAttached();
        await expect(page.locator(".chart__focus").first()).toBeAttached();
        // Unovis draws in after mount.
        await page.waitForTimeout(800);
        const at = await pointOnMark(page);
        await page.touchscreen.tap(at.x, at.y);
        await expect(plot(page)).toHaveAttribute("data-pinned", "");
        await expect(plot(page)).toHaveAttribute("data-active", "");
        await expect(page.locator(".chart-readout").first()).toBeVisible();
      },
    );
  }
});

/**
 * A finger on the page, through Chromium's protocol: Playwright's touchscreen
 * only taps. `down` puts it at a point, `move` slides it there in steps, and
 * `up` lifts it.
 */
async function finger(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  let at = { x: 0, y: 0 };
  const send = (type: string, points: { x: number; y: number }[]) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  return {
    down: async (x: number, y: number) => {
      at = { x, y };
      await send("touchStart", [at]);
    },
    move: async (x: number, y: number, steps = 8) => {
      const from = at;
      for (let i = 1; i <= steps; i++) {
        at = { x: from.x + ((x - from.x) * i) / steps, y: from.y + ((y - from.y) * i) / steps };
        await send("touchMove", [at]);
      }
    },
    up: () => send("touchEnd", []),
  };
}

test.describe("a finger dragged along a chart", () => {
  test.use({ hasTouch: true });
  test.skip(
    ({ browserName }) => browserName !== "chromium",
    "Touch drags are sent through Chromium's protocol.",
  );

  storyTest(
    "components-charts-line-chart--linked-cursors",
    "reads the month under it as it goes, on the linked charts too, and hides on lift",
    async (page) => {
      const [line, bars, traffic] = linked(page);
      await expect(bars.locator(BARS)).toHaveCount(12);
      await expect(line.locator(LINES)).toHaveCount(2);
      const box = (await line.locator(".chart__plot").boundingBox())!;
      const y = box.y + box.height / 2;
      const touch = await finger(page);
      await touch.down(box.x + box.width * 0.5, y);
      await touch.move(box.x + box.width * 0.7, y);
      const title = line.locator(".chart-readout__title");
      await expect(title).toBeVisible();
      await expect(line.locator(".chart__plot")).not.toHaveAttribute("data-pinned", "");
      const first = (await title.textContent())!;
      await expect(bars.locator(".chart-readout__title")).toHaveText(first);
      await touch.move(box.x + box.width * 0.95, y);
      await expect(title).not.toHaveText(first);
      const late = (await title.textContent())!;
      await expect(bars.locator(".chart-readout__title")).toHaveText(late);
      await expect(traffic.locator(".chart-readout__title")).toHaveText(late);
      await touch.up();
      await expect(line.locator(".chart-readout")).toBeHidden();
      await expect(bars.locator(".chart-readout")).toBeHidden();
      await expect(traffic.locator(".chart-readout")).toBeHidden();
      await expect(line.locator(".chart__plot")).not.toHaveAttribute("data-active", "");
    },
  );

  storyTest(
    "components-charts-bar-chart--grouped",
    "reads the bar under it on a bar chart",
    async (page) => {
      await expect(page.locator(BARS).first()).toBeAttached();
      const centre = async (i: number) => {
        const bar = (await page.locator(BARS).nth(i).boundingBox())!;
        return { x: bar.x + bar.width / 2, y: bar.y + bar.height - 4 };
      };
      const [a, b] = [await centre(0), await centre(6)];
      const touch = await finger(page);
      await touch.down(a.x - 8, a.y);
      await touch.move(a.x, a.y, 2);
      const title = page.locator(".chart-readout__title").first();
      await expect(title).toBeVisible();
      const first = (await title.textContent())!;
      await touch.move(b.x, b.y, 16);
      await expect(title).not.toHaveText(first);
      await touch.up();
      await expect(plot(page)).not.toHaveAttribute("data-active", "");
      await expect(page.locator(".chart-readout").first()).toBeHidden();
    },
  );

  storyTest(
    "components-charts-line-chart--zoom",
    "leaves a drag on the brush to the brush",
    async (page) => {
      await zoomReady(page);
      const before = await spanOf(page);
      const selection = (await brushSelection(page).boundingBox())!;
      const strip = (await page.locator(".chart__brush svg").boundingBox())!;
      const middle = {
        x: selection.x + selection.width / 2,
        y: selection.y + selection.height / 2,
      };
      const touch = await finger(page);
      await touch.down(middle.x, middle.y);
      await touch.move(middle.x + strip.width / 6, middle.y);
      await expect(plot(page)).not.toHaveAttribute("data-active", "");
      await touch.up();
      await expect.poll(async () => (await spanOf(page)).from).toBeGreaterThan(before.from);
      // Above the brush, a drag reads the plot.
      const view = (await page.locator(".chart__zoom-view").boundingBox())!;
      const y = view.y + view.height / 2;
      await touch.down(view.x + view.width * 0.4, y);
      await touch.move(view.x + view.width * 0.6, y);
      await expect(plot(page)).toHaveAttribute("data-active", "");
      await touch.up();
      await expect(plot(page)).not.toHaveAttribute("data-active", "");
    },
  );
});
