import { expect, type Locator, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * FeatureTabs: what a screenshot cannot show.
 *
 * - Choosing a tab or an accordion item swaps the panel and its picture.
 * - The accordion always keeps one item open.
 * - The text sits beside the picture from 45rem and stacks under it below,
 *   following the section's width; the accordion moves each picture into its
 *   own panel there.
 * - A row of tabs too long for the screen scrolls, never the page.
 * - Right to left, the picture keeps to the end edge it was given.
 */

const NARROW = 390;
const WIDE = 1280;

/** Resize, then wait a frame so container queries have re-evaluated. */
async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

async function box(locator: Locator) {
  const b = await locator.boundingBox();
  if (!b) throw new Error("not laid out");
  return b;
}

/** The panel Ark has open, and its two halves. */
function openPanel(page: Page) {
  const panel = page.locator('.tabs__panel[data-state="open"]');
  return {
    panel,
    text: panel.locator(".block-feature-tabs__text"),
    media: panel.locator(".block-feature-tabs__media"),
  };
}

storyTest(
  "components-blocks-featuretabs--default",
  "a click on a tab shows its panel, and the arrow keys move between tabs",
  async (page) => {
    const tabs = page.getByRole("tab");
    await expect(tabs).toHaveCount(3);
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
    await expect(openPanel(page).panel.getByRole("heading", { level: 3 })).toHaveText(
      "Numbers you can act on",
    );

    await tabs.nth(1).click();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await expect(openPanel(page).panel.getByRole("heading", { level: 3 })).toHaveText(
      "Everything that needs doing, in one list",
    );
    await expect(openPanel(page).panel.getByRole("img")).toHaveAttribute(
      "alt",
      "A list of four tasks, each with an owner",
    );

    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(2)).toBeFocused();
    await expect(tabs.nth(2)).toHaveAttribute("aria-selected", "true");
    await expect(openPanel(page).panel.getByRole("link")).toHaveText("Browse the file view");
  },
);

storyTest(
  "components-blocks-featuretabs--default",
  "the text sits beside its picture from 45rem, and above it below",
  async (page) => {
    await resize(page, WIDE);
    const { text, media } = openPanel(page);
    let t = await box(text);
    let m = await box(media);
    expect(m.x).toBeGreaterThanOrEqual(t.x + t.width);
    // Side by side: their vertical spans overlap.
    expect(m.y).toBeLessThan(t.y + t.height);

    await resize(page, NARROW);
    t = await box(text);
    m = await box(media);
    expect(m.y).toBeGreaterThanOrEqual(t.y + t.height);
    expect(Math.abs(m.x - t.x)).toBeLessThan(1);
  },
);

storyTest(
  "components-blocks-featuretabs--media-start",
  "mediaPosition start puts the picture first, beside the text and above it",
  async (page) => {
    await expect(page.getByRole("tab", { name: "Tasks" })).toHaveAttribute("aria-selected", "true");
    await resize(page, WIDE);
    const { text, media } = openPanel(page);
    let t = await box(text);
    let m = await box(media);
    expect(m.x + m.width).toBeLessThanOrEqual(t.x);

    await resize(page, NARROW);
    t = await box(text);
    m = await box(media);
    expect(m.y + m.height).toBeLessThanOrEqual(t.y);
  },
);

storyTest(
  "components-blocks-featuretabs--media-start",
  "the centred row of tabs sits in the middle of the section",
  async (page) => {
    await resize(page, WIDE);
    const list = await box(page.locator(".tabs__list"));
    const first = await box(page.getByRole("tab").first());
    const last = await box(page.getByRole("tab").last());
    const before = first.x - list.x;
    const after = list.x + list.width - (last.x + last.width);
    expect(Math.abs(before - after)).toBeLessThan(2);
  },
);

storyTest(
  "components-blocks-featuretabs--many-tabs",
  "on a narrow screen the row of tabs scrolls, and the page does not",
  async (page) => {
    await resize(page, NARROW);
    const list = page.locator(".tabs__list");
    const sizes = await list.evaluate((el) => ({
      scroll: el.scrollWidth,
      client: el.clientWidth,
      overflow: getComputedStyle(el).overflowX,
    }));
    expect(sizes.overflow).toBe("auto");
    expect(sizes.scroll).toBeGreaterThan(sizes.client);
    const page_ = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(page_.scroll).toBeLessThanOrEqual(page_.client);

    // The last tab is still reachable: focusing it scrolls it into view.
    const last = page.getByRole("tab", { name: "Exports" });
    await last.focus();
    await page.keyboard.press("Enter");
    await expect(last).toHaveAttribute("aria-selected", "true");
    await expect(last).toBeInViewport();
  },
);

storyTest(
  "components-blocks-featuretabs--accordion",
  "one item is always open, and the open one's picture sits beside the list",
  async (page) => {
    await resize(page, WIDE);
    const triggers = page.locator(".accordion__trigger");
    const aside = page.locator(".block-feature-tabs__aside");
    await expect(triggers).toHaveCount(3);
    await expect(triggers.first()).toHaveAttribute("aria-expanded", "true");
    await expect(aside.getByRole("img")).toHaveAttribute(
      "alt",
      "A chart of revenue rising over a month",
    );

    // Clicking the open item leaves it open: there is always a picture to show.
    await triggers.first().click();
    await expect(triggers.first()).toHaveAttribute("aria-expanded", "true");

    // Opening another closes the first, and swaps the picture.
    await triggers.nth(2).click();
    await expect(triggers.nth(2)).toHaveAttribute("aria-expanded", "true");
    await expect(triggers.first()).toHaveAttribute("aria-expanded", "false");
    await expect(aside.getByRole("img")).toHaveAttribute("alt", "A grid of six files");

    const list = await box(page.locator(".block-feature-tabs__accordion"));
    const media = await box(aside);
    expect(media.x).toBeGreaterThanOrEqual(list.x + list.width);
    // The panel's own copy of the picture is hidden while the aside shows it.
    await expect(page.locator(".accordion__content .block-feature-tabs__media")).toHaveCount(3);
    for (const copy of await page.locator(".accordion__content .block-feature-tabs__media").all()) {
      await expect(copy).toBeHidden();
    }
  },
);

storyTest(
  "components-blocks-featuretabs--accordion",
  "below 45rem each picture shows in its own panel, and the side one hides",
  async (page) => {
    await resize(page, NARROW);
    await expect(page.locator(".block-feature-tabs__aside")).toBeHidden();
    const panel = page.locator('.accordion__item[data-state="open"]');
    const media = panel.locator(".block-feature-tabs__media");
    await expect(media).toBeVisible();
    const description = await box(panel.locator(".block-feature-tabs__description"));
    const picture = await box(media);
    expect(picture.y).toBeGreaterThanOrEqual(description.y + description.height);
    // It fills the panel's width, as the side column's copy fills that column.
    const column = await box(panel.locator(".block-feature-tabs__panel"));
    expect(Math.abs(picture.width - column.width)).toBeLessThan(1);
  },
);

storyTest(
  "components-blocks-featuretabs--accordion",
  "the keyboard opens an item from its trigger",
  async (page) => {
    const triggers = page.locator(".accordion__trigger");
    await triggers.first().focus();
    await page.keyboard.press("ArrowDown");
    await expect(triggers.nth(1)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(triggers.nth(1)).toHaveAttribute("aria-expanded", "true");
    await expect(triggers.first()).toHaveAttribute("aria-expanded", "false");
  },
);

storyTest(
  "components-blocks-featuretabs--inverse",
  "an inverse section draws its accordion in the other mode",
  async (page) => {
    const section = page.locator('[data-testid="feature-tabs-inverse"]');
    expect(await section.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
    const open = page.locator('.accordion__trigger[aria-expanded="true"]');
    await expect(open).toContainText("Files");
    // Light text on the dark band: the trigger takes the section's content colour.
    const [trigger, content] = await Promise.all([
      open.evaluate((el) => getComputedStyle(el).color),
      section.evaluate((el) => getComputedStyle(el).color),
    ]);
    expect(trigger).toBe(content);
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-featuretabs--default",
    `${dir}: the first tab and the text sit at the start edge, the picture at the end`,
    async (page) => {
      await resize(page, WIDE);
      const list = await box(page.locator(".tabs__list"));
      const first = await box(page.getByRole("tab").first());
      const { text, media } = openPanel(page);
      const t = await box(text);
      const m = await box(media);
      if (dir === "rtl") {
        expect(list.x + list.width - (first.x + first.width)).toBeLessThan(first.x - list.x);
        expect(m.x + m.width).toBeLessThanOrEqual(t.x);
      } else {
        expect(first.x - list.x).toBeLessThan(list.x + list.width - (first.x + first.width));
        expect(m.x).toBeGreaterThanOrEqual(t.x + t.width);
      }
    },
    { dir },
  );

  storyTest(
    "components-blocks-featuretabs--accordion",
    `${dir}: the accordion keeps to the start edge and the picture to the end`,
    async (page) => {
      await resize(page, WIDE);
      const list = await box(page.locator(".block-feature-tabs__accordion"));
      const media = await box(page.locator(".block-feature-tabs__aside"));
      if (dir === "rtl") expect(media.x + media.width).toBeLessThanOrEqual(list.x);
      else expect(media.x).toBeGreaterThanOrEqual(list.x + list.width);
    },
    { dir },
  );
}
