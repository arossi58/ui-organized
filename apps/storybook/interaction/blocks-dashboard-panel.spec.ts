import { expect, test, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * DashboardPanel: what a static screenshot cannot show.
 *
 * - It is a section named by its title, holding one card.
 * - The range is a named control: picking one reports it, and the page's
 *   chart follows. It can be driven from the keyboard.
 * - A change's colour follows whether it is good news, and an arrow and a
 *   hidden word say which way it moved.
 * - The heading and its controls share a row from 30rem of the panel's own
 *   width, the controls at the end in either direction, and stack narrower.
 * - Loading, the body is busy, a skeleton stands in and the children are not
 *   rendered; empty and failed, the page's own content takes the body.
 * - With `padding="none"` a table runs to the card's edges.
 */

async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

const ID = "components-app-blocks-dashboardpanel";

storyTest(`${ID}--default`, "is a section named by its title, holding one card", async (page) => {
  const panel = page.getByRole("region", { name: "Revenue" });
  await expect(panel).toBeVisible();
  await expect(panel).toHaveAttribute("data-testid", "panel-default");
  await expect(panel.getByRole("heading", { level: 3 })).toHaveText("Revenue");
  await expect(panel.locator(":scope > .card")).toHaveCount(1);
  await expect(panel.locator(".block-dashboard-panel__description")).toHaveText(
    "Compared with the period before.",
  );
  const fills = await panel.evaluate((root) => {
    const box = root.getBoundingClientRect();
    const card = root.querySelector(".card")!.getBoundingClientRect();
    return Math.abs(box.width - card.width) < 1 && Math.abs(box.height - card.height) < 1;
  });
  expect(fills).toBe(true);
});

storyTest(
  `${ID}--default`,
  "picks a range from a named control, and the page's chart follows",
  async (page) => {
    const group = page.getByRole("radiogroup", { name: "Period" });
    await expect(group).toBeVisible();
    await expect(group.getByRole("radio")).toHaveCount(3);
    await expect(group.getByRole("radio", { name: "7 days" })).toBeChecked();
    await expect(page.getByRole("img", { name: "Revenue by day, 7d" })).toBeVisible();

    await group.getByText("30 days").click();
    await expect(group.getByRole("radio", { name: "30 days" })).toBeChecked();
    await expect(page.getByRole("img", { name: "Revenue by day, 30d" })).toBeVisible();
    await expect(page.getByRole("img", { name: "Revenue by day, 7d" })).toHaveCount(0);
  },
);

storyTest(`${ID}--default`, "moves the range with the arrow keys", async (page) => {
  test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
  const group = page.getByRole("radiogroup", { name: "Period" });
  await page.keyboard.press("Tab");
  await expect(group.getByRole("radio", { name: "7 days" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(group.getByRole("radio", { name: "30 days" })).toBeChecked();
  await expect(page.getByRole("img", { name: "Revenue by day, 30d" })).toBeVisible();
  // Then the page's action, and its footer link.
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Export revenue" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "View all reports" })).toBeFocused();
});

storyTest(
  `${ID}--default`,
  "colours a change by whether it is good news, and says its direction in a hidden word",
  async (page) => {
    const stats = page.locator(".block-dashboard-panel__stats > li");
    await expect(stats).toHaveCount(3);
    await expect(stats.locator(".stat__label")).toHaveText(["Revenue", "Refunds", "Orders"]);
    await expect(stats.locator(".stat__value")).toHaveText(["$48,200", "$1,140", "1,284"]);
    await expect(stats.locator(".stat__delta")).toHaveText([
      "Up, +12%",
      "Up, +3%",
      "No change, 0%",
    ]);
    const tags = stats.locator(".stat__delta");
    await expect(tags.nth(0)).toHaveClass(/tag--success/);
    // Refunds went up, which is bad news: the error colour, under the same arrow.
    await expect(tags.nth(1)).toHaveClass(/tag--error/);
    await expect(tags.nth(2)).toHaveClass(/tag--neutral/);
    await expect(tags.locator("svg")).toHaveCount(3);
    const hidden = await stats
      .locator(".stat__sr")
      .first()
      .evaluate((el) => {
        const r = el.getBoundingClientRect();
        return r.width <= 1 && r.height <= 1;
      });
    expect(hidden).toBe(true);
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    `${ID}--default`,
    `sets the controls beside the heading from 30rem of its own width, and under it narrower (${dir})`,
    async (page) => {
      const measure = () =>
        page.locator('[data-testid="panel-default"]').evaluate((root) => {
          const rect = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
          const header = rect(".block-dashboard-panel__header");
          const heading = rect(".block-dashboard-panel__heading");
          const controls = rect(".block-dashboard-panel__controls");
          const style = getComputedStyle(root.querySelector(".block-dashboard-panel__header")!);
          const pad = Number.parseFloat(style.paddingInlineStart);
          return {
            width: root.getBoundingClientRect().width,
            beside: Math.abs(heading.top - controls.top) < 1,
            under: controls.top >= heading.bottom,
            controlsAtEnd: Math.round(header.right - pad - controls.right),
            controlsAtStart: Math.round(controls.left - header.left - pad),
            headingAtStart: Math.round(heading.left - header.left - pad),
            headingAtEnd: Math.round(header.right - pad - heading.right),
          };
        });
      const wide = await measure();
      expect(wide.width).toBe(720);
      expect(wide.beside).toBe(true);
      expect(Math.abs(dir === "ltr" ? wide.controlsAtEnd : wide.controlsAtStart)).toBe(0);
      expect(Math.abs(dir === "ltr" ? wide.headingAtStart : wide.headingAtEnd)).toBe(0);

      await resize(page, 440);
      const narrow = await measure();
      expect(narrow.width).toBeLessThan(480);
      expect(narrow.under).toBe(true);
      expect(Math.abs(dir === "ltr" ? narrow.controlsAtStart : narrow.controlsAtEnd)).toBe(0);
    },
    { dir },
  );
}

storyTest(
  `${ID}--default`,
  "fits a narrow window without the page scrolling sideways",
  async (page) => {
    await resize(page, 360);
    const fits = await page.locator('[data-testid="panel-default"]').evaluate((root) => {
      const card = root.querySelector(".card")!.getBoundingClientRect();
      return {
        pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
        inside: [...root.querySelectorAll("h3, p, .segmented, .stat, button, a")].every((el) => {
          const r = el.getBoundingClientRect();
          return r.left >= card.left - 0.5 && r.right <= card.right + 0.5;
        }),
      };
    });
    expect(fits).toEqual({ pageOverflow: false, inside: true });
  },
);

storyTest(
  `${ID}--loading`,
  "marks the body busy, with a skeleton in place of the children",
  async (page) => {
    const panel = page.getByRole("region", { name: "Revenue" });
    await expect(panel).toHaveClass(/block-dashboard-panel--loading/);
    const body = panel.locator(".block-dashboard-panel__body");
    await expect(body).toHaveAttribute("aria-busy", "true");
    await expect(panel.getByRole("img")).toHaveCount(0);
    const skeleton = body.locator(":scope > .skeleton");
    await expect(skeleton).toHaveCount(1);
    await expect(skeleton).toHaveAttribute("aria-hidden", "true");
    const size = await skeleton.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const b = el.parentElement!.getBoundingClientRect();
      const pad = Number.parseFloat(getComputedStyle(el.parentElement!).paddingInlineStart);
      return { height: r.height, fills: Math.abs(r.width - (b.width - pad * 2)) < 1 };
    });
    expect(size.height).toBe(240);
    expect(size.fills).toBe(true);
    // The range stays usable while the body loads.
    await expect(page.getByRole("radiogroup", { name: "Period" })).toBeVisible();
  },
);

storyTest(`${ID}--empty`, "draws the page's empty state in place of the children", async (page) => {
  const panel = page.getByRole("region", { name: "Revenue" });
  await expect(panel).toHaveClass(/block-dashboard-panel--empty/);
  const body = panel.locator(".block-dashboard-panel__body");
  await expect(body).not.toHaveAttribute("aria-busy", /.*/);
  await expect(body.getByRole("heading", { level: 4 })).toHaveText("No sales in this period");
  await expect(panel.getByRole("img")).toHaveCount(0);
});

storyTest(`${ID}--failed`, "draws the page's error in place of the children", async (page) => {
  const panel = page.getByRole("region", { name: "Revenue" });
  await expect(panel).toHaveClass(/block-dashboard-panel--error/);
  await expect(panel.locator(".block-dashboard-panel__body").getByRole("alert")).toContainText(
    "Couldn't load revenue",
  );
  await expect(panel.getByRole("img")).toHaveCount(0);
  await expect(panel.getByRole("button", { name: "Try again" })).toBeVisible();
  // No range was given: the header holds the actions alone.
  await expect(panel.locator(".block-dashboard-panel__range")).toHaveCount(0);
});

storyTest(
  `${ID}--table`,
  "runs a table to the card's edges, under a padded header and over a ruled footer",
  async (page) => {
    const panel = page.getByRole("region", { name: "Top products" });
    await expect(panel.getByRole("heading", { level: 2 })).toHaveText("Top products");
    const edges = await panel.evaluate((root) => {
      const card = root.querySelector(".card")!;
      const box = card.getBoundingClientRect();
      const border = Number.parseFloat(getComputedStyle(card).borderInlineStartWidth);
      const table = root.querySelector("table")!.getBoundingClientRect();
      const title = root.querySelector(".block-dashboard-panel__title")!.getBoundingClientRect();
      const footer = root.querySelector(".block-dashboard-panel__footer")!;
      return {
        tableStart: Math.round(table.left - box.left - border),
        tableEnd: Math.round(box.right - border - table.right),
        titleStart: Math.round(title.left - box.left - border),
        rule: Number.parseFloat(getComputedStyle(footer).borderBlockStartWidth),
        footerUnder: footer.getBoundingClientRect().top >= table.bottom,
      };
    });
    expect(Math.abs(edges.tableStart)).toBe(0);
    expect(Math.abs(edges.tableEnd)).toBe(0);
    expect(edges.titleStart).toBe(20);
    expect(edges.rule).toBe(1);
    expect(edges.footerUnder).toBe(true);
  },
);

storyTest(`${ID}--table`, "folds the range into a select named by its label", async (page) => {
  const trigger = page.getByRole("combobox", { name: "Period" });
  await expect(trigger).toBeVisible();
  await expect(trigger).toContainText("30 days");
  await trigger.click();
  const options = page.getByRole("option");
  await expect(options).toHaveText(["7 days", "30 days", "12 months"]);
  await page.getByRole("option", { name: "12 months" }).click();
  await expect(trigger).toContainText("12 months");
  await expect(page.getByRole("listbox")).toBeHidden();
});
