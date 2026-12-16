import { expect, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * ActivityFeed: what a static screenshot cannot show.
 *
 * - It is a section named by its title; the unread count sits beside the
 *   heading, out of its name, and says what the number means.
 * - Each item's sentence is the link, stretched over the row.
 * - Marking all read clears the dots and the count, and focus that left with
 *   the button lands on the first item.
 * - Items as buttons report which one was opened.
 * - The header row splits from 30rem of the feed's own width, either direction.
 * - Loading, the body is busy.
 */

async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

const ID = "components-app-blocks-activityfeed";

storyTest(
  `${ID}--default`,
  "is a section named by its title, with day groups named by theirs",
  async (page) => {
    const feed = page.getByRole("region", { name: "Activity", exact: true });
    await expect(feed).toHaveAttribute("data-testid", "feed-default");
    await expect(feed.getByRole("heading", { level: 2 })).toHaveText("Activity");
    await expect(feed.locator(".block-activity-feed__count")).toContainText("Unread: 2");
    await expect(page.getByRole("region", { name: "Today" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Yesterday" }).getByRole("listitem")).toHaveCount(
      2,
    );
    await expect(feed.locator("time").first()).toHaveAttribute("datetime", "2026-12-13T10:50");
  },
);

storyTest(
  `${ID}--default`,
  "makes the whole row the link's target, named by the sentence alone",
  async (page) => {
    const link = page.getByRole("link", {
      name: "Bobby Baccalieri commented on the spring catalogue",
    });
    await expect(link).toHaveAttribute("href", "#catalogue");
    const row = link.locator("xpath=ancestor::li[1]");
    const box = (await row.boundingBox())!;
    // The bottom-left corner of the row is still the link.
    const hit = await page.evaluate(
      ([x, y]) => document.elementFromPoint(x!, y!)?.closest("a")?.getAttribute("href") ?? null,
      [box.x + 8, box.y + box.height - 6],
    );
    expect(hit).toBe("#catalogue");
  },
);

storyTest(
  `${ID}--default`,
  "marks all read: the dots and count go, and focus moves to the first item",
  async (page) => {
    const feed = page.getByRole("region", { name: "Activity", exact: true });
    await expect(feed.locator(".block-activity-feed__unread")).toHaveCount(2);
    const button = feed.getByRole("button", { name: "Mark all as read" });
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(feed.locator(".block-activity-feed__unread")).toHaveCount(0);
    await expect(feed.locator(".block-activity-feed__count")).toHaveCount(0);
    await expect(button).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Vinny Rossi closed order 1042" })).toBeFocused();
  },
);

storyTest(
  `${ID}--notifications`,
  "reports the item a button opened, and the page marks it read",
  async (page) => {
    const item = page.getByRole("button", { name: "Vinny Rossi closed order 1042" });
    await item.click();
    await expect(page.getByTestId("opened")).toHaveText("Opened a1");
    await expect(page.locator(".block-activity-feed__unread")).toHaveCount(1);
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    `${ID}--default`,
    `${dir}: puts the actions at the heading's far end from 30rem, and under it narrower`,
    async (page) => {
      await resize(page, 1000);
      const title = (await page.locator(".block-activity-feed__heading").boundingBox())!;
      const actions = (await page.locator(".block-activity-feed__actions").boundingBox())!;
      expect(Math.abs(title.y - actions.y)).toBeLessThan(12);
      if (dir === "rtl") expect(actions.x + actions.width).toBeLessThanOrEqual(title.x);
      else expect(title.x + title.width).toBeLessThanOrEqual(actions.x);
      await resize(page, 360);
      const t = (await page.locator(".block-activity-feed__heading").boundingBox())!;
      const a = (await page.locator(".block-activity-feed__actions").boundingBox())!;
      expect(a.y).toBeGreaterThanOrEqual(t.y + t.height - 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    },
    { dir },
  );
}

storyTest(
  `${ID}--timeline`,
  "draws a rail of markers, the line between them and none after the last",
  async (page) => {
    const items = page.locator(".block-activity-feed__item");
    await expect(items).toHaveCount(5);
    await expect(page.locator(".block-activity-feed__link")).toHaveCount(0);
    const line = (i: number) =>
      items.nth(i).evaluate((el) => getComputedStyle(el, "::before").display !== "none");
    expect(await line(0)).toBe(true);
    expect(await line(4)).toBe(false);
  },
);

storyTest(
  `${ID}--loading`,
  "marks the body busy and draws skeleton rows under what is there",
  async (page) => {
    await expect(page.locator(".block-activity-feed__body")).toHaveAttribute("aria-busy", "true");
    await expect(page.locator(".block-activity-feed__skeleton")).toHaveCount(3);
    await expect(page.locator(".block-activity-feed__item")).toHaveCount(3);
  },
);

storyTest(`${ID}--empty`, "shows the page's empty state in place of the list", async (page) => {
  await expect(page.getByRole("heading", { name: "You're all caught up" })).toBeVisible();
  await expect(page.locator(".block-activity-feed ul")).toHaveCount(0);
});
