import { expect, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * Charts: what a static screenshot cannot show.
 *
 * - A legend click hides a series and leaves every other series its colour.
 * - The hover readout lists the values at the pointer.
 * - The table toggle swaps the plot for the same data.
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
