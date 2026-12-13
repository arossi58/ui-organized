import { expect, type Locator, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * CategoryFilters: what a screenshot cannot show.
 *
 * - The panel is in place where the block is 60rem wide, beside the content
 *   it was given; narrower, the block is a button that opens a Sheet.
 * - A ProductGrid in the content starts at the block's own edge, and beside
 *   the panel it is never one product across.
 * - A range's two fills meet: the low end's runs from its thumb to the end.
 * - The Sheet exists only while it is open, takes focus, and hands it back to
 *   the button when it closes.
 * - A removed chip hands focus to the next one, and "clear" to the title.
 * - The count the caller passes back is announced after it changes.
 * - A range's two sliders stop at each other.
 */

async function resize(page: Page, width: number, height = 900) {
  await page.setViewportSize({ width, height });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

async function box(locator: Locator) {
  const b = await locator.boundingBox();
  if (!b) throw new Error("not laid out");
  return b;
}

const panel = (page: Page) => page.locator(".block-category-filters__panel");
const trigger = (page: Page) => page.locator(".block-category-filters__trigger");
const content = (page: Page) => page.locator(".block-category-filters__content");
const sheet = (page: Page) => page.locator(".block-category-filters__sheet");
const chips = (scope: Locator) => scope.locator(".block-category-filters__chip");

storyTest(
  "components-blocks-categoryfilters--default",
  "the panel is in place beside the content when wide, and behind its button when narrow",
  async (page) => {
    await resize(page, 1280);
    await expect(panel(page)).toBeVisible();
    await expect(trigger(page)).toBeHidden();
    const wide = { panel: await box(panel(page)), content: await box(content(page)) };
    expect(wide.panel.x + wide.panel.width).toBeLessThanOrEqual(wide.content.x);
    expect(Math.abs(wide.panel.y - wide.content.y)).toBeLessThan(2);
    expect(Math.round(wide.panel.width)).toBe(288);

    // 60rem of block, plus the story's own gutter.
    await resize(page, 1010);
    await expect(panel(page)).toBeVisible();
    expect(Math.round((await box(panel(page))).width)).toBe(256);
    // What is left for the content: room for two columns of a ProductGrid.
    expect((await box(content(page))).width).toBeGreaterThanOrEqual(41 * 16);

    for (const width of [1000, 800, 390, 340]) {
      await resize(page, width);
      await expect(panel(page)).toBeHidden();
      await expect(trigger(page)).toBeVisible();
      const narrow = { trigger: await box(trigger(page)), content: await box(content(page)) };
      expect(narrow.trigger.y + narrow.trigger.height).toBeLessThanOrEqual(narrow.content.y);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
    }
  },
);

storyTest(
  "components-blocks-categoryfilters--with-products",
  "a ProductGrid in the content starts at the block's edge, and is two across beside the panel",
  async (page) => {
    const list = page.locator(".block-product-grid__list");
    const across = async () => {
      const lefts = await list
        .locator(".block-product-grid__item")
        .evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().x)));
      return new Set(lefts).size;
    };

    // Beside the panel, from the step up: never one very large card across.
    for (const [width, columns] of [
      [1280, 3],
      [1060, 2],
      [1010, 2],
    ] as const) {
      await resize(page, width);
      await expect(panel(page)).toBeVisible();
      const edges = { content: await box(content(page)), list: await box(list) };
      expect(Math.abs(edges.list.x - edges.content.x)).toBeLessThan(1);
      expect(Math.abs(edges.list.width - edges.content.width)).toBeLessThan(1);
      expect(await across()).toBe(columns);
    }

    // Under the button: the grid's edge is the button's, with no gutter of its own.
    for (const [width, columns] of [
      [1000, 3],
      [700, 2],
      [390, 1],
    ] as const) {
      await resize(page, width);
      await expect(trigger(page)).toBeVisible();
      const edges = { trigger: await box(trigger(page)), list: await box(list) };
      expect(Math.abs(edges.list.x - edges.trigger.x)).toBeLessThan(1);
      expect(await across()).toBe(columns);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
    }
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-categoryfilters--default",
    `the range's two fills read as one range: low from its thumb to the end (${dir})`,
    async (page) => {
      await resize(page, 1280);
      const ranges = page.locator(".block-category-filters__range .range");
      await expect(ranges).toHaveCount(2);
      const parts = async (index: number) => {
        const range = ranges.nth(index);
        return {
          track: await box(range.locator(".range__track")),
          fill: await box(range.locator(".range__indicator")),
          thumb: await box(range.locator(".range__thumb")),
        };
      };
      const start = (b: { x: number; width: number }) => (dir === "rtl" ? b.x + b.width : b.x);
      const end = (b: { x: number; width: number }) => (dir === "rtl" ? b.x : b.x + b.width);
      const middle = (b: { x: number; width: number }) => b.x + b.width / 2;

      // $10 to $60 of $0 to $80.
      const low = await parts(0);
      expect(Math.abs(end(low.fill) - end(low.track))).toBeLessThan(1);
      expect(Math.abs(start(low.fill) - middle(low.thumb))).toBeLessThan(low.thumb.width / 2);
      expect(low.fill.width / low.track.width).toBeCloseTo(7 / 8, 1);

      const high = await parts(1);
      expect(Math.abs(start(high.fill) - start(high.track))).toBeLessThan(1);
      expect(Math.abs(end(high.fill) - middle(high.thumb))).toBeLessThan(high.thumb.width / 2);
      expect(high.fill.width / high.track.width).toBeCloseTo(6 / 8, 1);
    },
    { dir },
  );
}

storyTest(
  "components-blocks-categoryfilters--narrow",
  "the button says how many are chosen, opens the Sheet, and gets focus back when it closes",
  async (page) => {
    await expect(sheet(page)).toHaveCount(0);
    const button = page.getByRole("button", { name: /^Filters/ });
    await expect(button).toContainText("Active filters: 4");
    await expect(button).toHaveAttribute("aria-expanded", "false");

    await button.click();
    const dialog = page.getByRole("dialog", { name: "Filters" });
    await expect(dialog).toBeVisible();
    // The page behind a modal Sheet is hidden from roles, so by class.
    await expect(trigger(page)).toHaveAttribute("aria-expanded", "true");
    await expect
      .poll(() => page.evaluate(() => !!document.activeElement?.closest("[role='dialog']")))
      .toBe(true);
    await expect(chips(dialog)).toHaveCount(4);
    await expect(dialog.getByRole("status")).toHaveText("18 products");
    await expect(dialog.getByRole("checkbox", { name: "Planters (12)" })).toBeChecked();

    await page.keyboard.press("Escape");
    await expect(sheet(page)).toHaveCount(0);
    await expect(button).toBeFocused();
  },
);

storyTest(
  "components-blocks-categoryfilters--narrow",
  "the Sheet's filters change the one value, and its apply button closes it",
  async (page) => {
    await trigger(page).click();
    const dialog = page.getByRole("dialog", { name: "Filters" });
    await dialog.getByText("Tools (8)").click();
    await expect(chips(dialog)).toHaveCount(5);
    await expect(dialog.getByRole("checkbox", { name: "Tools (8)" })).toBeChecked();

    await dialog.getByRole("button", { name: "Clear all" }).click();
    await expect(chips(dialog)).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: "Clear all" })).toHaveCount(0);
    // The button that had focus is gone, so the title has it, still in the Sheet.
    await expect(dialog.locator(".block-category-filters__title")).toBeFocused();

    await dialog.getByRole("button", { name: "Show results" }).click();
    await expect(sheet(page)).toHaveCount(0);
    await expect(trigger(page)).toBeFocused();
    await expect(trigger(page).locator(".block-category-filters__count")).toHaveCount(0);
  },
);

storyTest(
  "components-blocks-categoryfilters--default",
  "a removed chip hands focus to the next, and the last to the title",
  async (page) => {
    await resize(page, 1280);
    const group = page.getByRole("group", { name: "Filters" });
    await expect(chips(group)).toHaveText(["Planters", "Seeds", "4 stars and up", "$10 – $60"]);

    await group.getByRole("button", { name: "Remove filter: Seeds" }).focus();
    await page.keyboard.press("Enter");
    await expect(chips(group)).toHaveText(["Planters", "4 stars and up", "$10 – $60"]);
    await expect(
      group.getByRole("button", { name: "Remove filter: 4 stars and up" }),
    ).toBeFocused();
    await expect(group.getByRole("checkbox", { name: "Seeds (24)" })).not.toBeChecked();

    await page.keyboard.press("Enter");
    await expect(group.getByRole("button", { name: "Remove filter: $10 – $60" })).toBeFocused();
    await expect(group.getByRole("radio", { name: "4 stars and up" })).not.toBeChecked();

    await page.keyboard.press("Enter");
    await expect(group.getByRole("button", { name: "Remove filter: Planters" })).toBeFocused();
    await expect(group.getByRole("slider", { name: "Minimum" })).toHaveAttribute(
      "aria-valuenow",
      "0",
    );

    await page.keyboard.press("Enter");
    await expect(chips(group)).toHaveCount(0);
    await expect(group.getByRole("heading", { name: "Filters" })).toBeFocused();
    await expect(group.getByRole("button", { name: "Clear all" })).toHaveCount(0);
  },
);

storyTest(
  "components-blocks-categoryfilters--default",
  "each group opens and closes, under a heading a level below the title",
  async (page) => {
    await resize(page, 1280);
    const group = page.getByRole("group", { name: "Filters" });
    await expect(group.getByRole("heading", { level: 2, name: "Filters" })).toBeVisible();
    const kind = group.getByRole("button", { name: "Kind" });
    await expect(group.getByRole("heading", { level: 3, name: "Kind" })).toBeVisible();
    await expect(kind).toHaveAttribute("aria-expanded", "true");
    await kind.click();
    await expect(kind).toHaveAttribute("aria-expanded", "false");
    await expect(group.getByRole("checkbox", { name: "Planters (12)" })).toBeHidden();
    // The other groups stay open.
    await expect(group.getByRole("radio", { name: "3 stars and up" })).toBeVisible();
  },
);

storyTest(
  "components-blocks-categoryfilters--controlled",
  "the caller's count is announced after a change, never before",
  async (page) => {
    await resize(page, 1280);
    const status = page.locator(".block-category-filters__status");
    await expect(status).toHaveText("");
    const group = page.getByRole("group", { name: "Filters" });
    await group.getByText("Tools (8)").click();
    await expect(status).toHaveText("37 products");
    await expect(content(page)).toHaveText("37 products");

    // A radio group, moved by the arrow keys, is one choice.
    await group.getByText("4 stars and up").click();
    await expect(status).toHaveText("30 products");
    await page.keyboard.press("ArrowDown");
    await expect(group.getByRole("radio", { name: "3 stars and up" })).toBeChecked();
    await expect(chips(group)).toHaveText(["Tools", "3 stars and up"]);
    await expect(status).toHaveText("30 products");
  },
);

storyTest(
  "components-blocks-categoryfilters--controlled",
  "a range's sliders step, show their value in the group's words, and stop at each other",
  async (page) => {
    await resize(page, 1280);
    const group = page.getByRole("group", { name: "Filters" });
    const low = group.getByRole("slider", { name: "Minimum" });
    const high = group.getByRole("slider", { name: "Maximum" });
    await expect(low).toHaveAttribute("aria-valuenow", "0");
    await expect(high).toHaveAttribute("aria-valuenow", "80");
    await expect(chips(group)).toHaveCount(0);

    await low.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(low).toHaveAttribute("aria-valuenow", "10");
    await expect(chips(group)).toHaveText(["$10 – $80"]);
    await expect(group.locator(".block-category-filters__range .range__value")).toHaveText([
      "$10",
      "$80",
    ]);

    await high.focus();
    await page.keyboard.press("Home");
    // The high end stops at the low one.
    await expect(high).toHaveAttribute("aria-valuenow", "10");
    await expect(chips(group)).toHaveText(["$10 – $10"]);

    await low.focus();
    await page.keyboard.press("End");
    await expect(low).toHaveAttribute("aria-valuenow", "10");
  },
);

storyTest(
  "components-blocks-categoryfilters--inline",
  "inline is only its panel, in the element the caller chose, at any width",
  async (page) => {
    const root = page.getByTestId("category-filters-inline");
    await expect(root).toHaveJSProperty("tagName", "ASIDE");
    await expect(panel(page)).toBeVisible();
    await expect(trigger(page)).toHaveCount(0);
    await expect(root.getByRole("heading", { level: 3, name: "Filters" })).toBeVisible();
    await expect(root.getByRole("heading", { level: 4, name: "Kind" })).toBeVisible();
    await resize(page, 340);
    await expect(panel(page)).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  },
);
