import { expect, test, type Locator, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * BlogPosts: what a screenshot cannot show.
 *
 * - The grid's columns follow the section's width, and the page never scrolls
 *   sideways.
 * - A post is one link, its title, and the link covers the whole card: a click
 *   on the picture follows it, and each card is a single tab stop.
 * - A list's rows and a featured post put the picture beside the text on a
 *   wide section and over it on a phone.
 * - A date is a `<time>` with its machine form.
 * - Right to left, a row's picture moves to the other edge.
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

/** How many distinct columns the list's posts fall into. */
async function columns(page: Page) {
  const xs = await page
    .locator(".block-blog-posts__list > li")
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

storyTest(
  "components-blocks-blogposts--default",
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
  "components-blocks-blogposts--default",
  "the posts are a list of articles, each titled by a heading under the section's",
  async (page) => {
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Notes from the team");
    await expect(page.getByRole("listitem").filter({ has: page.getByRole("article") })).toHaveCount(
      6,
    );
    await expect(page.getByRole("heading", { level: 3 })).toHaveCount(6);
    const time = page.locator("time").first();
    await expect(time).toHaveText("3 March 2026");
    await expect(time).toHaveAttribute("datetime", "2026-03-03");
  },
);

storyTest(
  "components-blocks-blogposts--default",
  "a post is one link, its title, and a click on its picture follows it",
  async (page) => {
    const first = page.getByRole("article").first();
    await expect(first.getByRole("link")).toHaveCount(1);
    const link = page.getByRole("link", { name: "What a year of weekly releases taught us" });
    await expect(link).toHaveAttribute("href", "#weekly-releases");
    // The picture's corner, well away from the title: the link is stretched over it.
    await first.click({ position: { x: 24, y: 24 } });
    await expect(page).toHaveURL(/#weekly-releases$/);
  },
);

storyTest(
  "components-blocks-blogposts--default",
  "each card is one tab stop, and its focus ring goes round the whole card",
  async (page) => {
    // See WEBKIT_TAB_ORDER: Safari's default tab order skips links.
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    const links = page.locator(".block-entry__link");
    await page.keyboard.press("Tab");
    await expect(links.nth(0)).toBeFocused();
    const ring = await links.nth(0).evaluate((el) => {
      const after = getComputedStyle(el, "::after");
      const card = el.closest(".block-entry")!.getBoundingClientRect();
      return { style: after.outlineStyle, width: parseFloat(after.width), card: card.width };
    });
    expect(ring.style).toBe("solid");
    expect(Math.abs(ring.width - ring.card)).toBeLessThan(1);
    await page.keyboard.press("Tab");
    await expect(links.nth(1)).toBeFocused();
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-blogposts--list",
    `${dir}: a row puts the picture at the start on a wide section, and over the text on a phone`,
    async (page) => {
      await resize(page, WIDE);
      expect(await columns(page)).toBe(1);
      const entry = page.locator(".block-entry").first();
      let media = await box(entry.locator(".block-entry__media"));
      let body = await box(entry.locator(".block-entry__body"));
      if (dir === "rtl") expect(body.x + body.width).toBeLessThanOrEqual(media.x + 1);
      else expect(media.x + media.width).toBeLessThanOrEqual(body.x + 1);
      // The picture fills its side of the card.
      expect(Math.abs(media.height - body.height)).toBeLessThan(1);

      await resize(page, NARROW);
      media = await box(entry.locator(".block-entry__media"));
      body = await box(entry.locator(".block-entry__body"));
      expect(media.y + media.height).toBeLessThanOrEqual(body.y + 1);
      expect(Math.abs(media.width - body.width)).toBeLessThan(1);
      await noSidewaysScroll(page);
    },
    { dir },
  );
}

storyTest(
  "components-blocks-blogposts--featured",
  "the first post takes a row of its own, its picture beside its text, over two columns",
  async (page) => {
    await resize(page, WIDE);
    const list = await box(page.locator(".block-blog-posts__list"));
    const items = page.locator(".block-blog-posts__list > li");
    const first = await box(items.nth(0));
    expect(Math.abs(first.width - list.width)).toBeLessThan(1);
    const second = await box(items.nth(1));
    const third = await box(items.nth(2));
    expect(second.y).toBeGreaterThanOrEqual(first.y + first.height);
    expect(Math.abs(second.y - third.y)).toBeLessThan(1);
    expect(third.x).toBeGreaterThan(second.x);

    const feature = items.nth(0);
    const media = await box(feature.locator(".block-entry__media"));
    const body = await box(feature.locator(".block-entry__body"));
    expect(media.x + media.width).toBeLessThanOrEqual(body.x + 1);
    expect(Math.abs(media.width - body.width)).toBeLessThan(2);

    await resize(page, NARROW);
    const stackedMedia = await box(feature.locator(".block-entry__media"));
    const stackedBody = await box(feature.locator(".block-entry__body"));
    expect(stackedMedia.y + stackedMedia.height).toBeLessThanOrEqual(stackedBody.y + 1);
  },
);

storyTest(
  "components-blocks-blogposts--text-only",
  "a post with no href is not a link, and takes no focus",
  async (page) => {
    await expect(page.getByRole("article")).toHaveCount(4);
    await expect(page.getByRole("link")).toHaveCount(0);
    await expect(page.locator(".block-entry__media")).toHaveCount(0);
  },
);

storyTest(
  "components-blocks-blogposts--no-posts",
  "an empty block shows noPosts in place of the list",
  async (page) => {
    await expect(page.locator(".block-blog-posts__list")).toHaveCount(0);
    await expect(page.getByText("Nothing published yet")).toBeVisible();
  },
);

storyTest(
  "components-blocks-blogposts--inverse",
  "an inverse section draws its cards in the other mode",
  async (page) => {
    const section = page.locator('[data-testid="blog-posts-inverse"]');
    expect(await section.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
    const card = page.locator(".block-entry__card").first();
    expect(await card.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
  },
);
