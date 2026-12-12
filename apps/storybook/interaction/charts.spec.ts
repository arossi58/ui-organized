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

    expect(await tickSize()).toBe("10px");
    await setToken("--type-size-caption", "14px");
    await expect.poll(tickSize).toBe("14px");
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
          .evaluateAll((dots) => dots.filter((d) => getComputedStyle(d).fillOpacity === "0.35").length),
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
        const xs = Array.from(row.querySelectorAll("circle")).map((c) => Number(c.getAttribute("cx")));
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
    for (const a of cells) {
      for (const b of cells) {
        if (a === b) continue;
        const apart =
          a.x + a.width <= b.x - 2 + 0.01 ||
          b.x + b.width <= a.x - 2 + 0.01 ||
          a.y + a.height <= b.y - 2 + 0.01 ||
          b.y + b.height <= a.y - 2 + 0.01;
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
