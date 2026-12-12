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
    const eli = (await networkDot(page, "Eli").boundingBox())!;
    await settleOn(page, eli.x + eli.width / 2, eli.y + eli.height / 2);
    const readout = page.locator(".chart-readout");
    await expect(readout).toBeVisible();
    await expect(readout).toContainText("Eli");
    await expect(readout).toContainText("EngineeringTeam");
    await expect(readout).toContainText("5Links");
    // Eli and the five Eli reviewed with keep their colour, with the links between.
    await expect(page.locator(`${NETWORK_NODES}.chart__network-near`)).toHaveCount(5);
    await expect(page.locator(`${NETWORK_LINKS}.chart__network-near`)).toHaveCount(5);
    await page.mouse.click(eli.x + eli.width / 2, eli.y + eli.height / 2);
    await expect(plot(page)).toHaveAttribute("data-pinned", "");
    const box = (await plot(page).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 60);
    await expect(readout).toContainText("Eli");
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
    await expect(live).toHaveText("Ada. Team: Design, Links: 5");
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText("Ben. Team: Design, Links: 4");
    await page.keyboard.press("End");
    await expect(live).toHaveText("Nia. Team: Research, Links: 3");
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
    // Nia, Max, Ben and Hal keep their colour; the other ten step back.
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
    const ada = await networkDot(page, "Ada").boundingBox();
    // Picking a legend entry sets every other team's people back.
    await page.locator('.chart__legend-item[data-series="Engineering"]').hover();
    await expect.poll(() => page.locator(`${NETWORK_NODES}.chart__mark--muted`).count()).toBe(8);
    await page.locator('.chart__legend-item[data-series="Docs"]').click();
    await expect(page.locator(NETWORK_NODES)).toHaveCount(12);
    await expect(page.locator(NETWORK_LINKS)).toHaveCount(19);
    await page.mouse.move(0, 0);
    expect(await networkDot(page, "Ada").boundingBox()).toEqual(ada);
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
