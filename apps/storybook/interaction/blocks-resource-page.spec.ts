import { expect, type Page } from "@playwright/test";
import { expectSettledOpen, storyTest } from "../shared/interaction";

/**
 * ResourcePage: what a screenshot cannot show.
 *
 * - The views are a group of tabs named Views, one stop in the tab order; they
 *   and the search narrow the page's own table.
 * - The search sits beside the tools from 45rem and over them narrower, and
 *   nothing runs past the page's edge at 390px.
 * - The selection's count is a polite live region that outlives the bar, and
 *   clearing empties the page's selection.
 * - The edit sheet and the delete dialog exist only while open, are named by
 *   their titles, and put focus back on the row's button that opened them.
 * - The table's region is named, and busy while loading.
 */

const NARROW = 390;
const WIDE = 1280;
const MANAGED = "components-app-blocks-resourcepage--managed";

async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

const views = (page: Page) => page.getByRole("group", { name: "Views" });
// Scoped to the block: the story page holds other tables.
const rows = (page: Page) => page.locator(".block-resource-page__table tbody > tr");
const sheet = (page: Page) => page.locator(".block-resource-page__sheet");
const confirm = (page: Page) => page.locator(".block-resource-page__confirm");

/** Open a panel from a row's button with the keyboard, so every engine focuses the button. */
async function openWith(page: Page, name: string) {
  const opener = page.getByRole("button", { name });
  await opener.focus();
  await page.keyboard.press("Enter");
  return opener;
}

storyTest(
  "components-app-blocks-resourcepage--default",
  "is the page's heading over views named Views and a named table region",
  async (page) => {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Orders");
    const tabs = views(page).getByRole("tab");
    await expect(tabs).toHaveText(["All5", "Unpaid2", "Refunded"]);
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
    // The tabs have no panels of their own to show.
    await expect(views(page).locator(".tabs__panels")).toBeHidden();
    await expect(page.getByRole("searchbox", { name: "Search orders" })).toBeVisible();
    const region = page.getByRole("region", { name: "Orders" });
    await expect(region.locator("table")).toBeVisible();
    await expect(region).not.toHaveAttribute("aria-busy", /.*/);
    // No selection was asked for, so there is no live region.
    await expect(page.locator(".block-resource-page__count")).toHaveCount(0);
  },
);

storyTest(
  "components-app-blocks-resourcepage--default",
  "sets the search beside the tools from 45rem, and over them narrower",
  async (page) => {
    const boxes = () =>
      page.locator('[data-testid="resource-page"]').evaluate((root) => {
        const box = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
        const bar = box(".block-resource-page__toolbar");
        const search = box(".block-resource-page__search");
        const tools = box(".block-resource-page__tools");
        return {
          sameRow: Math.abs((search.top + search.bottom) / 2 - (tools.top + tools.bottom) / 2) < 12,
          toolsUnder: tools.top >= search.bottom,
          searchAtStart: Math.abs(search.left - bar.left) <= 1,
          toolsAtEnd: Math.abs(tools.right - bar.right) <= 1,
          searchWidth: Math.round(search.width),
          barWidth: Math.round(bar.width),
          pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
        };
      });

    await resize(page, WIDE);
    const wide = await boxes();
    expect(wide.sameRow).toBe(true);
    expect(wide.searchAtStart).toBe(true);
    expect(wide.toolsAtEnd).toBe(true);
    expect(wide.searchWidth).toBe(320);
    expect(wide.pageOverflow).toBe(false);

    await resize(page, NARROW);
    const narrow = await boxes();
    expect(narrow.toolsUnder).toBe(true);
    expect(narrow.searchWidth).toBe(narrow.barWidth);
    expect(narrow.pageOverflow).toBe(false);
  },
);

storyTest(
  "components-app-blocks-resourcepage--selection",
  "says the selection in a polite live region, apart from its actions",
  async (page) => {
    const status = page.getByRole("status");
    await expect(status).toHaveText("Selected: 2");
    const bar = page.locator(".block-resource-page__bulk");
    await expect(bar.getByRole("button")).toHaveText([
      "Mark as paid",
      "Archive",
      "Clear selection",
    ]);
    await expect(status.getByRole("button")).toHaveCount(0);
    // The clear button sits at the bar's end.
    const ends = await bar.evaluate((el) => {
      const clear = el.querySelector(".block-resource-page__clear")!.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      const padding = parseFloat(getComputedStyle(el).paddingInlineEnd);
      return Math.abs(box.right - padding - clear.right);
    });
    expect(ends).toBeLessThanOrEqual(2);
  },
);

storyTest(
  "components-app-blocks-resourcepage--loading",
  "marks the region busy and stands the skeleton in for the table",
  async (page) => {
    const region = page.getByRole("region", { name: "Orders" });
    await expect(region).toHaveAttribute("aria-busy", "true");
    await expect(region.locator(".block-resource-page__state--loading")).toBeVisible();
    await expect(region.locator("table")).toHaveCount(0);
  },
);

storyTest(
  "components-app-blocks-resourcepage--inverse",
  "takes the page's other mode, eyebrow and bar included",
  async (page) => {
    const root = page.locator('[data-testid="resource-page-inverse"]');
    await expect(root).toHaveAttribute("data-tone", "inverse");
    const colours = await root.evaluate((el) => {
      const lightness = (colour: string) => {
        const [r = 0, g = 0, b = 0] = (colour.match(/[\d.]+/g) ?? []).map(Number);
        return (r + g + b) / 3;
      };
      return {
        surface: lightness(getComputedStyle(el).backgroundColor),
        title: lightness(getComputedStyle(el.querySelector(".page-header__title")!).color),
        count: lightness(getComputedStyle(el.querySelector(".block-resource-page__count")!).color),
      };
    });
    expect(colours.surface).toBeLessThan(80);
    expect(colours.title).toBeGreaterThan(180);
    expect(colours.count).toBeGreaterThan(180);
    await expect(root.locator(".block-resource-page__eyebrow")).toHaveText("Store");
  },
);

storyTest(MANAGED, "narrows the page's table by the chosen view and the search", async (page) => {
  await expect(rows(page)).toHaveCount(5);
  await views(page).getByRole("tab", { name: "Unpaid" }).click();
  await expect(rows(page)).toHaveCount(2);
  await expect(views(page).getByRole("tab", { name: "Unpaid" })).toHaveAttribute(
    "aria-selected",
    "true",
  );

  // The views are one stop: the arrow keys move between them.
  await page.keyboard.press("ArrowRight");
  await expect(views(page).getByRole("tab", { name: "Refunded" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(rows(page)).toHaveCount(1);

  await views(page).getByRole("tab", { name: "All" }).click();
  await page.getByRole("searchbox", { name: "Search customers" }).fill("zzz");
  // Nothing matches: the page's empty slot stands in for the table.
  await expect(page.locator(".block-resource-page__state--empty")).toContainText("No orders match");
  await expect(page.locator(".block-resource-page__table")).toHaveCount(0);
  await page.getByRole("searchbox", { name: "Search customers" }).fill("rowan");
  await expect(rows(page)).toHaveCount(1);
});

storyTest(MANAGED, "announces the selection as it changes, and clears it", async (page) => {
  const status = page.getByRole("status");
  // There from the start and empty, so the first selection is announced.
  await expect(status).toHaveText("");
  await expect(page.locator(".block-resource-page__bulk--active")).toHaveCount(0);
  const bar = await page.locator(".block-resource-page__bulk").boundingBox();
  expect(bar?.height ?? 0).toBe(0);

  // The input is under the library's drawn box, so the keyboard checks it.
  await page.getByRole("checkbox", { name: "Select order #1042" }).press("Space");
  await expect(status).toHaveText("Selected: 1");
  await page.getByRole("checkbox", { name: "Select order #1040" }).press("Space");
  await expect(status).toHaveText("Selected: 2");

  await page.getByRole("button", { name: "Clear selection" }).click();
  await expect(status).toHaveText("");
  await expect(page.getByRole("checkbox", { name: "Select order #1042" })).not.toBeChecked();
  await expect(page.getByRole("button", { name: "Clear selection" })).toHaveCount(0);
});

storyTest(
  MANAGED,
  "opens the edit sheet from a row, saves, and puts focus back on the row's button",
  async (page) => {
    await expect(sheet(page)).toHaveCount(0);
    const opener = await openWith(page, "Edit order #1041");
    await expectSettledOpen(page, ".block-resource-page__sheet");
    const dialog = page.getByRole("dialog", { name: "Edit order #1041" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAccessibleDescription("Changes save when you press Save.");

    const field = dialog.getByRole("textbox", { name: "Customer" });
    await expect(field).toHaveValue("Imani Okafor");
    await field.fill("Imani Adeyemi");
    await dialog.getByRole("button", { name: "Save changes" }).click();

    // Gone, not hidden: the sheet is in the document only while open.
    await expect(sheet(page)).toHaveCount(0);
    await expect(rows(page).nth(1)).toContainText("Imani Adeyemi");
    await expect(opener).toBeFocused();
  },
);

storyTest(
  MANAGED,
  "closes the edit sheet without saving from Cancel and from Escape",
  async (page) => {
    for (const leave of ["cancel", "escape"] as const) {
      const opener = await openWith(page, "Edit order #1042");
      await expectSettledOpen(page, ".block-resource-page__sheet");
      const dialog = page.getByRole("dialog");
      await dialog.getByRole("textbox", { name: "Customer" }).fill("Someone else");
      if (leave === "cancel") await dialog.getByRole("button", { name: "Cancel" }).click();
      else await page.keyboard.press("Escape");
      await expect(sheet(page), leave).toHaveCount(0);
      await expect(rows(page).nth(0), leave).toContainText("Rowan Castellanos");
      await expect(opener, leave).toBeFocused();
    }
  },
);

storyTest(
  MANAGED,
  "confirms a delete in an alert dialog, and keeps the row when it is cancelled",
  async (page) => {
    await openWith(page, "Delete order #1039");
    await expectSettledOpen(page, ".block-resource-page__confirm");
    const dialog = page.getByRole("alertdialog", { name: "Delete order #1039?" });
    await expect(dialog).toHaveAccessibleDescription(/can't be undone/);
    // A click outside does not dismiss a question that destroys something.
    await page.mouse.click(5, 5);
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Keep order" }).click();
    await expect(confirm(page)).toHaveCount(0);
    await expect(rows(page)).toHaveCount(5);
    await expect(page.getByRole("button", { name: "Delete order #1039" })).toBeFocused();

    await openWith(page, "Delete order #1039");
    await expectSettledOpen(page, ".block-resource-page__confirm");
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete order" }).click();
    await expect(confirm(page)).toHaveCount(0);
    await expect(rows(page)).toHaveCount(4);
    await expect(page.getByRole("region", { name: "Orders list" })).not.toContainText("#1039");
  },
);
