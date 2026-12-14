import { expect, type Locator, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * ProductGrid: what a screenshot cannot show.
 *
 * - The grid's columns follow the section's width, and the page never scrolls
 *   sideways.
 * - The products are a list of articles, each titled one level under the
 *   section.
 * - The sort is a Select named by a label that isn't drawn. Choosing an order
 *   reports it: the caller sorts, and the list follows.
 * - The count is the caller's words: plain text, and a polite live region
 *   only with `announceCount`.
 * - An add button reports its product, and a list's rows keep their picture
 *   at the start.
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

/** How many distinct columns the list's products fall into. */
async function columns(page: Page) {
  const xs = await page
    .locator(".block-product-grid__list > li")
    .evaluateAll((items) => items.map((li) => Math.round(li.getBoundingClientRect().x)));
  return new Set(xs).size;
}

async function noSidewaysScroll(page: Page) {
  const sizes = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(sizes.scroll).toBeLessThanOrEqual(sizes.client);
}

const titles = (page: Page) => page.locator(".block-product-card__title");

storyTest(
  "components-blocks-productgrid--default",
  "the grid holds three columns on a wide section, two on a tablet and one on a phone",
  async (page) => {
    await resize(page, WIDE);
    expect(await columns(page)).toBe(3);
    await resize(page, 640);
    expect(await columns(page)).toBe(2);
    await resize(page, NARROW);
    expect(await columns(page)).toBe(1);
    await noSidewaysScroll(page);
  },
);

storyTest(
  "components-blocks-productgrid--four-columns",
  "four columns step from one to two to four, and never three",
  async (page) => {
    await resize(page, WIDE);
    expect(await columns(page)).toBe(4);
    await resize(page, 900);
    expect(await columns(page)).toBe(2);
    await resize(page, NARROW);
    expect(await columns(page)).toBe(1);
    await noSidewaysScroll(page);
    // Portrait, as asked.
    const media = await box(page.locator(".block-product-card__media").first());
    expect(Math.abs(media.height / media.width - 4 / 3)).toBeLessThan(0.02);
  },
);

storyTest(
  "components-blocks-productgrid--default",
  "the products are a list of articles, each titled by a heading under the section's",
  async (page) => {
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("For the desk");
    await expect(page.getByRole("listitem").filter({ has: page.getByRole("article") })).toHaveCount(
      6,
    );
    await expect(page.getByRole("heading", { level: 3 })).toHaveCount(6);
    await expect(page.getByRole("region", { name: "For the desk" })).toBeVisible();
  },
);

storyTest(
  "components-blocks-productgrid--default",
  "the toolbar sets the count at the start and the sort at the end, and wraps on a phone",
  async (page) => {
    await resize(page, WIDE);
    // Plain text: the block announces nothing unless asked.
    const count = page.locator(".block-product-grid__count");
    await expect(count).toHaveText("6 products");
    await expect(page.getByRole("status")).toHaveCount(0);
    const sort = page.getByRole("combobox", { name: "Sort by" });
    await expect(sort).toHaveText("Featured");
    const c = await box(count);
    const s = await box(sort);
    const list = await box(page.locator(".block-product-grid__list"));
    expect(Math.abs(c.x - list.x)).toBeLessThan(1);
    expect(Math.abs(s.x + s.width - (list.x + list.width))).toBeLessThan(1);
    expect(Math.abs(c.y + c.height / 2 - (s.y + s.height / 2))).toBeLessThan(2);
    // Its label names it without being drawn.
    const label = await box(page.locator(".block-product-grid__sort .field__label"));
    expect(label.width).toBeLessThanOrEqual(1);

    await resize(page, NARROW);
    const narrow = await box(sort);
    const section = await box(page.locator(".block-product-grid__body"));
    expect(narrow.x).toBeGreaterThanOrEqual(section.x - 1);
    expect(narrow.x + narrow.width).toBeLessThanOrEqual(section.x + section.width + 1);
    await noSidewaysScroll(page);
  },
);

storyTest(
  "components-blocks-productgrid--interactive",
  "choosing an order reports it, and the caller's sorted list is what shows",
  async (page) => {
    await expect(titles(page).first()).toHaveText("Arc desk lamp");
    const sort = page.getByRole("combobox", { name: "Sort by" });
    await sort.click();
    await expect(page.getByRole("option")).toHaveText([
      "Featured",
      "Price, low to high",
      "Price, high to low",
      "Top rated",
    ]);
    await page.getByRole("option", { name: "Price, low to high" }).click();
    await expect(sort).toHaveText("Price, low to high");
    await expect(titles(page)).toHaveText([
      "Dot grid notebook",
      "Cedar candle",
      "Glass carafe",
      "Stoneware planter",
      "Arc desk lamp",
      "Wool throw",
    ]);

    // By keyboard too: open, move to the last order, choose it. Arrow keys
    // reach the machine once focus is in the listbox, which Ark moves there a
    // tick after marking it open, and Enter chooses only a highlighted option.
    const listbox = page.getByRole("listbox", { name: "Sort by" });
    await expect(listbox).toBeHidden();
    await sort.focus();
    await page.keyboard.press("Enter");
    await expect(listbox).toBeVisible();
    await expect(listbox).toBeFocused();
    await page.keyboard.press("End");
    const last = page.getByRole("option", { name: "Top rated" });
    await expect(last).toHaveAttribute("data-highlighted", "");
    await page.keyboard.press("Enter");
    await expect(listbox).toBeHidden();
    await expect(sort).toHaveText("Top rated");
    await expect(titles(page).first()).toHaveText("Dot grid notebook");
    await expect(sort).toBeFocused();
  },
);

storyTest(
  "components-blocks-productgrid--interactive",
  "an add button reports its product, the count follows in its live region, and a sold-out one is disabled",
  async (page) => {
    const count = page.getByRole("status");
    await expect(count).toHaveText("6 products, 0 in your cart");
    const lamp = page.getByRole("article").filter({ hasText: "Arc desk lamp" });
    const add = lamp.getByRole("button", { name: "Add to cart" });
    await expect(add).toHaveAccessibleDescription("Arc desk lamp");
    await add.click();
    await add.click();
    await expect(count).toHaveText("6 products, 2 in your cart");

    const sold = page.getByRole("article").filter({ hasText: "Wool throw" });
    await expect(sold.getByRole("button", { name: "Sold out" })).toBeDisabled();
    await expect(count).toHaveText("6 products, 2 in your cart");
  },
);

storyTest(
  "components-blocks-productgrid--interactive",
  "the toolbar slot sits before the sort, and a per-product action works above the card's link",
  async (page) => {
    await resize(page, WIDE);
    const filters = await box(page.getByRole("button", { name: "Filters" }));
    const sort = await box(page.getByRole("combobox", { name: "Sort by" }));
    expect(filters.x + filters.width).toBeLessThanOrEqual(sort.x);

    const save = page.getByRole("button", { name: "Save Glass carafe" });
    await expect(save).toHaveAttribute("aria-pressed", "false");
    const before = page.url();
    await save.click();
    await expect(save).toHaveAttribute("aria-pressed", "true");
    expect(page.url()).toBe(before);
    await expect(page.getByRole("button", { name: /^Save / })).toHaveCount(6);
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-productgrid--list",
    `${dir}: a list is one column of rows, each with its picture at the start`,
    async (page) => {
      for (const width of [WIDE, NARROW]) {
        await resize(page, width);
        expect(await columns(page)).toBe(1);
        const card = page.locator(".block-product-card").first();
        await expect(card).toHaveClass(/block-product-card--row/);
        const media = await box(card.locator(".block-product-card__media"));
        const body = await box(card.locator(".block-product-card__body"));
        if (dir === "rtl") expect(body.x + body.width).toBeLessThanOrEqual(media.x + 1);
        else expect(media.x + media.width).toBeLessThanOrEqual(body.x + 1);
        await noSidewaysScroll(page);
      }
    },
    { dir },
  );
}

storyTest(
  "components-blocks-productgrid--no-products",
  "an empty block keeps its toolbar and shows noProducts in place of the list",
  async (page) => {
    await expect(page.locator(".block-product-grid__list")).toHaveCount(0);
    await expect(page.getByText("Nothing matches")).toBeVisible();
    await expect(page.locator(".block-product-grid__count")).toHaveText("0 products");
    await expect(page.getByRole("combobox", { name: "Sort by" })).toBeVisible();
  },
);

storyTest(
  "components-blocks-productgrid--inverse",
  "an inverse section draws its cards and its sort in the other mode",
  async (page) => {
    const section = page.locator('[data-testid="product-grid-inverse"]');
    expect(await section.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
    const card = page.locator(".block-product-card__card").first();
    expect(await card.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
    const sort = page.getByRole("combobox", { name: "Sort by" });
    expect(await sort.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
  },
);
