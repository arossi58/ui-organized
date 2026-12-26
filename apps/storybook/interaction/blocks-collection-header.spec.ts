import { expect, test, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * CollectionHeader: what a screenshot cannot show.
 *
 * - The filter is a group of tabs named Category, one stop in the tab order,
 *   moved with the arrow keys; it draws no panel of its own.
 * - It shares its state with the page: choosing a tab or typing in the search
 *   narrows the page's own list.
 * - The search sits at the end of the tabs' row from 45rem and under them
 *   narrower; centred, the tabs sit over the search at every width.
 * - Tabs that don't fit scroll inside the filter, never the page.
 */

const NARROW = 390;
const WIDE = 1280;

async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

const filter = (page: Page) => page.getByRole("group", { name: "Category" });
const posts = (page: Page) => page.locator('[data-testid="posts"] > li');

/** Where the filter and the search sit, relative to each other and the column. */
const controls = (page: Page, testId: string) =>
  page.locator(`[data-testid="${testId}"]`).evaluate((root) => {
    const box = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
    const row = box(".block-collection-header__controls");
    const tabs = box(".block-collection-header__filter");
    const search = box(".block-collection-header__search");
    const list = box(".tabs__list");
    return {
      sameRow: Math.abs((tabs.top + tabs.bottom) / 2 - (search.top + search.bottom) / 2) < 12,
      searchUnder: search.top >= tabs.bottom,
      searchAtRight: Math.abs(search.right - row.right) <= 1,
      searchAtLeft: Math.abs(search.left - row.left) <= 1,
      tabsAtLeft: Math.abs(tabs.left - row.left) <= 1,
      tabsAtRight: Math.abs(tabs.right - row.right) <= 1,
      searchWidth: Math.round(search.width),
      ruleWidth: Math.round(list.width),
      filterWidth: Math.round(tabs.width),
      tabsCentre: Math.round((list.left + list.right) / 2 - (row.left + row.right) / 2),
      searchCentre: Math.round((search.left + search.right) / 2 - (row.left + row.right) / 2),
      pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
    };
  });

storyTest(
  "components-blocks-collectionheader--default",
  "is the page's heading over a group of tabs named Category, All first and chosen",
  async (page) => {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Notes from the team");
    const tabs = filter(page).getByRole("tab");
    await expect(tabs).toHaveText(["All posts", "Releases", "Guides", "Field notes"]);
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("searchbox", { name: "Search" })).toBeVisible();
    // The tabs filter the page's list: they have no panels of their own to show.
    await expect(page.getByRole("tabpanel")).toHaveCount(0);
    await expect(page.getByRole("status")).toHaveCount(0);
  },
);

storyTest(
  "components-blocks-collectionheader--default",
  "a click chooses a tab, and the arrow keys move the choice",
  async (page) => {
    const tabs = filter(page).getByRole("tab");
    await tabs.nth(2).click();
    await expect(tabs.nth(2)).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(3)).toHaveAttribute("aria-selected", "true");
    await expect(tabs.nth(3)).toBeFocused();
    await page.keyboard.press("Home");
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
  },
);

storyTest(
  "components-blocks-collectionheader--default",
  "ArrowLeft moves the choice forward right to left",
  async (page) => {
    const tabs = filter(page).getByRole("tab");
    await tabs.nth(0).click();
    await page.keyboard.press("ArrowLeft");
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  },
  { dir: "rtl" },
);

storyTest(
  "components-blocks-collectionheader--default",
  "the tabs are one stop in the tab order, then the search",
  async (page) => {
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    await page.keyboard.press("Tab");
    await expect(filter(page).getByRole("tab", { name: "All posts" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("searchbox", { name: "Search" })).toBeFocused();
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-collectionheader--default",
    `sets the search at the end of the tabs' row from md, and under them narrower (${dir})`,
    async (page) => {
      await resize(page, WIDE);
      const wide = await controls(page, "collection-header");
      expect(wide.sameRow).toBe(true);
      expect(dir === "ltr" ? wide.searchAtRight : wide.searchAtLeft).toBe(true);
      expect(dir === "ltr" ? wide.tabsAtLeft : wide.tabsAtRight).toBe(true);
      expect(wide.searchWidth).toBe(320);
      // The tabs' rule runs the width of the filter, up to the search.
      expect(wide.ruleWidth).toBe(wide.filterWidth);
      expect(wide.pageOverflow).toBe(false);

      await resize(page, NARROW);
      const narrow = await controls(page, "collection-header");
      expect(narrow.sameRow).toBe(false);
      expect(narrow.searchUnder).toBe(true);
      // Full width, between the 20px gutters.
      expect(narrow.searchWidth).toBe(NARROW - 40);
      expect(narrow.pageOverflow).toBe(false);
    },
    { dir },
  );
}

storyTest(
  "components-blocks-collectionheader--default",
  "tabs that don't fit scroll inside the filter, never the page",
  async (page) => {
    await resize(page, 320);
    // The tab list itself scrolls, between its scroll buttons, once Tabs has
    // measured the new width: a frame after the resize, hence the poll.
    await expect
      .poll(() =>
        page.locator('[data-testid="collection-header"]').evaluate((root) => {
          const filter = root.querySelector(".block-collection-header__filter")!;
          const list = filter.querySelector(".tabs__list")!;
          return {
            scrolls: list.scrollWidth > list.clientWidth,
            buttons: !!filter.querySelector(".tabs__header[data-overflowing]"),
            pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
          };
        }),
      )
      .toEqual({ scrolls: true, buttons: true, pageOverflow: false });
    // The last tab is brought into view when it is chosen from the keyboard.
    await filter(page).getByRole("tab").nth(0).focus();
    await page.keyboard.press("End");
    await expect(filter(page).getByRole("tab").nth(3)).toBeInViewport();
  },
);

storyTest(
  "components-blocks-collectionheader--centered",
  "centres the tabs over the search at every width",
  async (page) => {
    for (const width of [WIDE, NARROW]) {
      await resize(page, width);
      const layout = await controls(page, "collection-header-centered");
      expect(layout.searchUnder, String(width)).toBe(true);
      expect(Math.abs(layout.tabsCentre), String(width)).toBeLessThanOrEqual(1);
      expect(Math.abs(layout.searchCentre), String(width)).toBeLessThanOrEqual(1);
      expect(layout.pageOverflow, String(width)).toBe(false);
    }
    await resize(page, WIDE);
    expect((await controls(page, "collection-header-centered")).searchWidth).toBe(352);
  },
);

storyTest(
  "components-blocks-collectionheader--featured",
  "draws the featured entry between the heading and the controls, starting at defaultCategory",
  async (page) => {
    const order = await page
      .locator('[data-testid="collection-header-featured"]')
      .evaluate((root) => {
        const top = (selector: string) => root.querySelector(selector)!.getBoundingClientRect().top;
        return [
          top(".section-header"),
          top(".block-collection-header__featured"),
          top(".block-collection-header__controls"),
        ];
      });
    expect(order[0]!).toBeLessThan(order[1]!);
    expect(order[1]!).toBeLessThan(order[2]!);
    await expect(filter(page).getByRole("tab", { name: "Guides" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  },
);

storyTest(
  "components-blocks-collectionheader--with-list",
  "shares its category and search with the page, which narrows its own list",
  async (page) => {
    const count = page.getByTestId("count");
    await expect(posts(page)).toHaveCount(4);
    await filter(page).getByRole("tab", { name: "Guides" }).click();
    await expect(posts(page)).toHaveText([
      "Laying out against the container",
      "Tokens that survive a rebrand",
    ]);
    await expect(count).toHaveText("2 posts");

    await page.getByRole("searchbox", { name: "Search" }).fill("tokens");
    await expect(posts(page)).toHaveText(["Tokens that survive a rebrand"]);
    await expect(count).toHaveText("1 post");

    // Clearing the search keeps the category.
    await page.getByRole("button", { name: /clear/i }).click();
    await expect(posts(page)).toHaveCount(2);
    await filter(page).getByRole("tab", { name: "All posts" }).click();
    await expect(posts(page)).toHaveCount(4);
  },
);

storyTest(
  "components-blocks-collectionheader--inverse",
  "takes the page's other mode when inverse, with a search named by its label",
  async (page) => {
    const root = page.locator('[data-testid="collection-header-inverse"]');
    await expect(root).toHaveAttribute("data-tone", "inverse");
    expect(await root.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
    await expect(page.getByRole("searchbox", { name: "Search events" })).toBeVisible();
    await expect(page.getByRole("tab")).toHaveCount(0);
  },
);
