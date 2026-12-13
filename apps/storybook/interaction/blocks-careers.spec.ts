import { expect, test, type Locator, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * Careers: what a screenshot cannot show.
 *
 * - The tabs narrow the openings to one department, in the chosen tab's panel,
 *   and a polite live region says how many are left after each change.
 * - The Select does the same from one control, named by `filterLabel`.
 * - A department with nothing open shows the `noJobs` slot.
 * - A job with a link is one link named by its title; a click anywhere on its
 *   row follows it, and its focus ring goes round the row.
 * - The facts sit at the row's end on a wide section and under the text on a
 *   phone, in either direction.
 */

const NARROW = 390;
const WIDE = 1280;

async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

async function box(locator: Locator) {
  const b = await locator.boundingBox();
  if (!b) throw new Error("not laid out");
  return b;
}

const titles = (page: Page) => page.locator(".block-careers__title");
const departments = (page: Page) => page.locator(".block-careers__department");
const fits = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

storyTest(
  "components-blocks-careers--default",
  "the tabs narrow the openings to one department, and the live region says how many are left",
  async (page) => {
    const status = page.getByRole("status");
    await expect(status).toHaveText("");
    await expect(titles(page)).toHaveCount(5);
    await expect(departments(page)).toHaveText(["Design", "Engineering", "Support"]);
    await expect(page.getByRole("tab")).toHaveText([
      "All",
      "Design",
      "Engineering",
      "Support",
      "Operations",
    ]);

    await page.getByRole("tab", { name: "Engineering" }).click();
    await expect(departments(page)).toHaveText(["Engineering"]);
    await expect(titles(page)).toHaveText([
      "Design systems engineer",
      "Platform engineer",
      "Technical writer",
    ]);
    await expect(status).toHaveText("Results: 3");
    // The openings are the chosen tab's panel, and in the page once.
    const panel = page.getByRole("tabpanel");
    await expect(panel).toHaveCount(1);
    await expect(panel.locator(".block-careers__job")).toHaveCount(3);
    await expect(panel).toHaveAccessibleName("Engineering");

    await page.getByRole("tab", { name: "All" }).click();
    await expect(titles(page)).toHaveCount(5);
    await expect(status).toHaveText("Results: 5");
  },
);

storyTest(
  "components-blocks-careers--default",
  "the arrow keys move the tabs, and a department with nothing open shows noJobs",
  async (page) => {
    await page.getByRole("tab", { name: "Support" }).click();
    await expect(titles(page)).toHaveText(["Support specialist"]);
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Operations" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.locator(".block-careers__groups")).toHaveCount(0);
    await expect(page.getByRole("tabpanel").getByText("No openings here right now")).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("Results: 0");
  },
);

storyTest(
  "components-blocks-careers--default",
  "each department is a heading with its count read as words, over a list of its jobs",
  async (page) => {
    const section = page.getByRole("region", { name: "Open roles" });
    await expect(section.getByRole("heading", { level: 3 })).toHaveText([
      "Design",
      "Engineering",
      "Support",
    ]);
    await expect(section.getByRole("heading", { level: 4 })).toHaveCount(5);
    const header = page.locator(".block-careers__group-header").nth(1);
    await expect(header.locator(".tag")).toHaveText("3");
    await expect(header.locator(".tag")).toHaveAttribute("aria-hidden", "true");
    await expect(header.locator(".block-careers__count-label")).toHaveText("Openings: 3");
    await expect(page.locator(".block-careers__group").nth(1).getByRole("listitem")).toHaveCount(
      3 + 3 * 2,
    );
  },
);

storyTest(
  "components-blocks-careers--default",
  "a job is one link named by its title, and its focus ring goes round the row",
  async (page) => {
    const link = page.getByRole("link", { name: "Product designer", exact: true });
    await expect(link).toHaveAttribute("href", "#product-designer");
    const row = page.locator(".block-careers__job").first();
    await expect(row.locator("a, button")).toHaveCount(1);

    // See WEBKIT_TAB_ORDER: Safari's default tab order skips links.
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    // From the chosen tab, Tab leaves the tab list: for the panel when the
    // library makes it a stop, and then for the first job's link.
    await page.getByRole("tab", { name: "All" }).focus();
    await page.keyboard.press("Tab");
    if (await page.getByRole("tabpanel").evaluate((el) => el === document.activeElement))
      await page.keyboard.press("Tab");
    await expect(link).toBeFocused();
    const ring = await link.evaluate((el) => {
      const after = getComputedStyle(el, "::after");
      return {
        own: getComputedStyle(el).outlineStyle,
        after: after.outlineStyle,
        covers:
          after.position === "absolute" &&
          getComputedStyle(el.closest("li")!).position === "relative" &&
          [after.top, after.right, after.bottom, after.left].every((v) => parseFloat(v) <= 0),
      };
    });
    expect(ring).toEqual({ own: "none", after: "solid", covers: true });
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Design systems engineer" })).toBeFocused();
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-careers--default",
    `${dir}: the facts sit at the row's end when wide and under the text on a phone, and a click anywhere follows the link`,
    async (page) => {
      await resize(page, WIDE);
      const row = page.locator(".block-careers__job").first();
      const main = await box(row.locator(".block-careers__main"));
      const facts = await box(row.locator(".block-careers__facts"));
      const whole = await box(row);
      if (dir === "rtl") {
        expect(facts.x + facts.width).toBeLessThanOrEqual(main.x);
        expect(Math.abs(facts.x - whole.x)).toBeLessThan(1);
      } else {
        expect(facts.x).toBeGreaterThanOrEqual(main.x + main.width);
        expect(Math.abs(facts.x + facts.width - (whole.x + whole.width))).toBeLessThan(1);
      }

      // The facts are not part of the link, but a click on them follows it.
      await page.mouse.click(facts.x + facts.width / 2, facts.y + facts.height / 2);
      await expect.poll(() => page.evaluate(() => location.hash)).toBe("#product-designer");

      await resize(page, NARROW);
      const below = await box(row.locator(".block-careers__facts"));
      const above = await box(row.locator(".block-careers__main"));
      expect(below.y).toBeGreaterThanOrEqual(above.y + above.height);
      expect(await fits(page)).toBe(true);
    },
    { dir },
  );
}

storyTest(
  "components-blocks-careers--default",
  "on a phone the tabs keep to one line and scroll, and the page does not",
  async (page) => {
    await resize(page, NARROW);
    const list = page.getByRole("tablist");
    const sizes = await list.evaluate((el) => ({
      scroll: el.scrollWidth,
      client: el.clientWidth,
      tops: new Set([...el.children].map((tab) => Math.round(tab.getBoundingClientRect().top)))
        .size,
    }));
    expect(sizes.tops).toBe(1);
    expect(sizes.scroll).toBeGreaterThan(sizes.client);
    expect(await fits(page)).toBe(true);
  },
);

storyTest(
  "components-blocks-careers--select-filter",
  "the Select narrows the openings, named by filterLabel, and the live region follows",
  async (page) => {
    const select = page.getByRole("combobox", { name: "Department" });
    await expect(select).toHaveText("Engineering");
    await expect(page.getByRole("tab")).toHaveCount(0);
    await expect(departments(page)).toHaveText(["Engineering"]);
    await expect(page.getByRole("status")).toHaveText("");

    await select.click();
    await page.getByRole("option", { name: "Design", exact: true }).click();
    await expect(titles(page)).toHaveText(["Product designer"]);
    await expect(page.getByRole("status")).toHaveText("Results: 1");

    await select.click();
    await page.getByRole("option", { name: "All departments" }).click();
    await expect(titles(page)).toHaveCount(5);
    await expect(page.getByRole("status")).toHaveText("Results: 5");
    // Its label names it without being drawn.
    const label = await box(page.locator(".block-careers__filter .field__label"));
    expect(label.width).toBeLessThanOrEqual(1);
  },
);

storyTest(
  "components-blocks-careers--no-filter",
  "with no filter there is no control and no live region, under a centred heading",
  async (page) => {
    await resize(page, WIDE);
    await expect(page.getByRole("tab")).toHaveCount(0);
    await expect(page.getByRole("combobox")).toHaveCount(0);
    await expect(page.getByRole("status")).toHaveCount(0);
    await expect(departments(page)).toHaveText(["Design", "Support"]);
    const section = await box(page.locator('[data-testid="careers-none"] .block-careers__layout'));
    const footer = await box(page.locator(".block-careers__footer > button"));
    const middle = section.x + section.width / 2;
    expect(Math.abs(footer.x + footer.width / 2 - middle)).toBeLessThan(1);
  },
);

storyTest(
  "components-blocks-careers--inverse",
  "an inverse section draws its tabs and rows in the other mode",
  async (page) => {
    const section = page.locator('[data-testid="careers-inverse"]');
    expect(await section.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
    const row = section.locator(".block-careers__job").first();
    expect(await row.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
  },
);
