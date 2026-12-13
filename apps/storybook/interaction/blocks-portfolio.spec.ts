import { expect, test, type Locator, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * Portfolio: what a screenshot cannot show.
 *
 * - The tabs narrow the list, the chosen tab's panel holds it, and a polite
 *   live region says how many projects are left after each change.
 * - The arrow keys move the filter a category at a time.
 * - A category with nothing in it shows the `noResults` slot.
 * - The columns follow the section's width, in a grid and in a masonry.
 * - A project is one link, its title, covering the whole card.
 * - Right to left, the tabs and the first card start at the other edge.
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

/** How many distinct columns the list's projects fall into. */
async function columns(page: Page) {
  const xs = await page
    .locator(".block-portfolio__list > li")
    .evaluateAll((items) => items.map((li) => Math.round(li.getBoundingClientRect().x)));
  return new Set(xs).size;
}

const titles = (page: Page) => page.locator(".block-entry__title");
const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });

storyTest(
  "components-blocks-portfolio--default",
  "the tabs narrow the list, and the live region says how many are left",
  async (page) => {
    const filter = page.getByRole("group", { name: "Category" });
    await expect(filter.getByRole("tab")).toHaveText([
      "All work",
      "Identity",
      "Websites",
      "Print",
      "Film",
    ]);
    const status = page.getByRole("status");
    await expect(status).toHaveText("");
    await expect(titles(page)).toHaveCount(6);

    await tab(page, "Print").click();
    await expect(tab(page, "Print")).toHaveAttribute("aria-selected", "true");
    await expect(titles(page)).toHaveText(["Larkspur Quarterly", "Copperleaf"]);
    await expect(status).toHaveText("Results: 2");
    // The chosen tab's panel is the one that holds the list.
    const panel = page.getByRole("tabpanel", { name: "Print" });
    await expect(panel.locator(".block-portfolio__list > li")).toHaveCount(2);

    await tab(page, "All work").click();
    await expect(titles(page)).toHaveCount(6);
    await expect(status).toHaveText("Results: 6");
  },
);

storyTest(
  "components-blocks-portfolio--default",
  "the arrow keys move the filter, one category at a time",
  async (page) => {
    await tab(page, "All work").focus();
    await page.keyboard.press("ArrowRight");
    await expect(tab(page, "Identity")).toHaveAttribute("aria-selected", "true");
    await expect(titles(page)).toHaveText(["Ottermill", "Tidewell", "Copperleaf"]);
    await page.keyboard.press("End");
    await expect(tab(page, "Film")).toHaveAttribute("aria-selected", "true");
    await expect(page.locator(".block-portfolio__list")).toHaveCount(0);
    await expect(page.getByText("Nothing here yet")).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("Results: 0");
  },
);

storyTest(
  "components-blocks-portfolio--no-results",
  "a category with nothing in it shows noResults, and another brings the list back",
  async (page) => {
    await expect(tab(page, "Film")).toHaveAttribute("aria-selected", "true");
    await expect(page.locator(".block-portfolio__list")).toHaveCount(0);
    await expect(page.getByText("Nothing here yet")).toBeVisible();
    await tab(page, "Websites").click();
    await expect(titles(page)).toHaveText(["Ottermill", "Brightfern", "Tidewell", "Quillworks"]);
  },
);

storyTest(
  "components-blocks-portfolio--default",
  "the grid holds three columns on a wide section, two on a tablet and one on a phone",
  async (page) => {
    await resize(page, WIDE);
    expect(await columns(page)).toBe(3);
    await resize(page, 640);
    expect(await columns(page)).toBe(2);
    await resize(page, NARROW);
    expect(await columns(page)).toBe(1);
    // The tabs scroll inside their row, and the page never scrolls sideways.
    const sizes = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(sizes.scroll).toBeLessThanOrEqual(sizes.client);
    await tab(page, "Film").click();
    await expect(tab(page, "Film")).toBeInViewport();
  },
);

storyTest(
  "components-blocks-portfolio--default",
  "a grid crops every image to one shape",
  async (page) => {
    await resize(page, WIDE);
    const ratios = await page.locator(".block-entry__image").evaluateAll((images) =>
      images.map((image) => {
        const rect = image.getBoundingClientRect();
        return Math.round((rect.width / rect.height) * 100) / 100;
      }),
    );
    expect(new Set(ratios).size).toBe(1);
    expect(ratios[0]).toBeCloseTo(4 / 3, 1);
  },
);

storyTest(
  "components-blocks-portfolio--masonry",
  "a masonry flows the cards down three columns, each image at its own shape",
  async (page) => {
    await resize(page, WIDE);
    expect(await columns(page)).toBe(3);
    const ratios = await page.locator(".block-entry__image").evaluateAll((images) =>
      images.map((image) => {
        const rect = image.getBoundingClientRect();
        return Math.round((rect.width / rect.height) * 10) / 10;
      }),
    );
    expect(new Set(ratios).size).toBeGreaterThan(1);
    await resize(page, 640);
    expect(await columns(page)).toBe(2);
    await resize(page, NARROW);
    expect(await columns(page)).toBe(1);
  },
);

storyTest(
  "components-blocks-portfolio--default",
  "a project is one link, its title, and a click on its picture follows it",
  async (page) => {
    const first = page.getByRole("article").first();
    await expect(first.getByRole("link")).toHaveCount(1);
    await expect(page.getByRole("link", { name: "Ottermill" })).toHaveAttribute(
      "href",
      "#ottermill",
    );
    // The picture's corner, well away from the title: the link is stretched over it.
    await first.click({ position: { x: 24, y: 24 } });
    await expect(page).toHaveURL(/#ottermill$/);

    // See WEBKIT_TAB_ORDER: Safari's default tab order skips links.
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    await tab(page, "All work").focus();
    // The panel takes focus only when nothing in it can; here the cards can.
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Ottermill" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Brightfern" })).toBeFocused();
  },
);

storyTest(
  "components-blocks-portfolio--inverse",
  "an inverse section draws its cards and tabs in the other mode",
  async (page) => {
    const section = page.locator('[data-testid="portfolio-inverse"]');
    expect(await section.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
    const card = page.locator(".block-entry__card").first();
    expect(await card.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-portfolio--default",
    `${dir}: the first tab and the first card sit at the start edge`,
    async (page) => {
      await resize(page, WIDE);
      const list = await box(page.locator(".block-portfolio__list"));
      const first = await box(page.locator(".block-portfolio__list > li").first());
      const firstTab = await box(page.getByRole("tab").first());
      if (dir === "rtl") {
        expect(Math.abs(list.x + list.width - (first.x + first.width))).toBeLessThan(1);
        expect(Math.abs(list.x + list.width - (firstTab.x + firstTab.width))).toBeLessThan(1);
      } else {
        expect(Math.abs(first.x - list.x)).toBeLessThan(1);
        expect(Math.abs(firstTab.x - list.x)).toBeLessThan(1);
      }
    },
    { dir },
  );
}

storyTest(
  "components-blocks-portfolio--square",
  "centred, the tabs sit in the middle of their row while they fit",
  async (page) => {
    await resize(page, WIDE);
    const row = await box(page.getByRole("tablist"));
    const first = await box(page.getByRole("tab").first());
    const last = await box(page.getByRole("tab").last());
    const before = first.x - row.x;
    const after = row.x + row.width - (last.x + last.width);
    expect(Math.abs(before - after)).toBeLessThan(2);
    expect(before).toBeGreaterThan(8);
  },
);
