import { expect, test, type Locator, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * Integrations: what a screenshot cannot show.
 *
 * - The category filter and the search narrow the list together, and a polite
 *   live region says how many are left after each change.
 * - A search that finds nothing shows the `noResults` slot, and clearing it
 *   brings the list back.
 * - The grid's columns follow the section's width.
 * - A tile with an action is one link named by the integration; one without is
 *   not in the tab order.
 * - Right to left, the filter keeps to the start edge and the search to the end.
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

/** How many distinct rows and columns the list's items fall into. */
async function columns(page: Page) {
  const xs = await page
    .locator(".block-integrations__list > li")
    .evaluateAll((items) => items.map((li) => Math.round(li.getBoundingClientRect().x)));
  return new Set(xs).size;
}

const names = (page: Page) => page.locator(".block-integration__name");

/** Choose a category the way a pointer does: by its visible label. */
const pick = (page: Page, label: string) =>
  page.getByRole("radiogroup", { name: "Category" }).getByText(label, { exact: true }).click();

storyTest(
  "components-blocks-integrations--default",
  "the filter narrows the list, and the live region says how many are left",
  async (page) => {
    const status = page.getByRole("status");
    await expect(status).toHaveText("");
    await expect(names(page)).toHaveCount(8);

    await pick(page, "Files");
    await expect(names(page)).toHaveText(["Documents", "Uploads", "Exports"]);
    await expect(status).toHaveText("Results: 3");

    await pick(page, "All");
    await expect(names(page)).toHaveCount(8);
    await expect(status).toHaveText("Results: 8");
  },
);

storyTest(
  "components-blocks-integrations--default",
  "the arrow keys move the filter, one category at a time",
  async (page) => {
    await page.locator(".block-integrations__filter input[value='all']").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("radio", { name: "Messages" })).toBeChecked();
    await expect(names(page)).toHaveText(["Email", "Calendar", "Notes"]);
  },
);

storyTest(
  "components-blocks-integrations--default",
  "the search narrows within the chosen category, and matches category names",
  async (page) => {
    const search = page.getByRole("searchbox", { name: "Search" });
    await search.fill("data");
    // "Data" is a category's name, so its three members match.
    await expect(names(page)).toHaveText(["Exports", "Webhooks", "Directory"]);
    await expect(page.getByRole("status")).toHaveText("Results: 3");

    await pick(page, "Files");
    await expect(names(page)).toHaveText(["Exports"]);
    await expect(page.getByRole("status")).toHaveText("Results: 1");
  },
);

storyTest(
  "components-blocks-integrations--default",
  "a search that finds nothing shows noResults, and clearing it brings the list back",
  async (page) => {
    const search = page.getByRole("searchbox", { name: "Search" });
    await search.fill("spreadsheet");
    await expect(page.locator(".block-integrations__list")).toHaveCount(0);
    await expect(page.getByText("No integrations match")).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("Results: 0");

    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(search).toHaveValue("");
    await expect(names(page)).toHaveCount(8);
  },
);

storyTest(
  "components-blocks-integrations--default",
  "a tile with an action is one link named by its integration; one without takes no focus",
  async (page) => {
    const email = page.getByRole("link", { name: "Email" });
    await expect(email).toHaveAttribute("href", "#email");
    await expect(page.getByRole("link", { name: "Notes" })).toHaveCount(0);

    // See WEBKIT_TAB_ORDER: Safari's default tab order skips links.
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    await page.getByRole("searchbox", { name: "Search" }).focus();
    await page.keyboard.press("Tab");
    await expect(email).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Calendar" })).toBeFocused();
    await page.keyboard.press("Tab");
    // Notes has no action, so focus skips to Documents.
    await expect(page.getByRole("link", { name: "Documents" })).toBeFocused();
  },
);

storyTest(
  "components-blocks-integrations--default",
  "the grid holds four columns on a wide section and two on a phone",
  async (page) => {
    await resize(page, WIDE);
    expect(await columns(page)).toBe(4);
    await resize(page, NARROW);
    expect(await columns(page)).toBe(2);
    // The controls stack, and the page never scrolls sideways.
    const filter = await box(page.locator(".block-integrations__filter"));
    const search = await box(page.locator(".block-integrations__search"));
    expect(search.y).toBeGreaterThanOrEqual(filter.y + filter.height);
    const sizes = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(sizes.scroll).toBeLessThanOrEqual(sizes.client);
  },
);

storyTest(
  "components-blocks-integrations--cards",
  "cards hold three columns, each with its action as a link",
  async (page) => {
    await resize(page, WIDE);
    expect(await columns(page)).toBe(3);
    await expect(page.getByRole("heading", { level: 3 })).toHaveCount(6);
    await expect(page.getByRole("link", { name: "Set up email" })).toHaveAttribute(
      "href",
      "#email",
    );
    await pick(page, "Messages");
    await expect(page.getByRole("heading", { level: 3 })).toHaveText([
      "Email",
      "Calendar",
      "Notes",
    ]);
  },
);

storyTest(
  "components-blocks-integrations--inverse",
  "an inverse section draws its cards and controls in the other mode",
  async (page) => {
    const section = page.locator('[data-testid="integrations-inverse"]');
    expect(await section.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
    const card = page.locator(".block-integration__card").first();
    expect(await card.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-integrations--default",
    `${dir}: the filter keeps to the start edge and the search to the end`,
    async (page) => {
      await resize(page, WIDE);
      const filter = await box(page.locator(".block-integrations__filter"));
      const search = await box(page.locator(".block-integrations__search"));
      if (dir === "rtl") expect(search.x + search.width).toBeLessThanOrEqual(filter.x);
      else expect(search.x).toBeGreaterThanOrEqual(filter.x + filter.width);
      // The first tile sits at the start edge too.
      const list = await box(page.locator(".block-integrations__list"));
      const first = await box(page.locator(".block-integrations__list > li").first());
      if (dir === "rtl")
        expect(Math.abs(list.x + list.width - (first.x + first.width))).toBeLessThan(1);
      else expect(Math.abs(first.x - list.x)).toBeLessThan(1);
    },
    { dir },
  );
}
