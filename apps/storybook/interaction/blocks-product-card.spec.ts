import { expect, test, type Locator, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * ProductCard: what a screenshot cannot show.
 *
 * - A product is one link, its title, stretched over the whole card: a click
 *   on the picture follows it.
 * - The add button sits above that link: a click on it adds, and goes nowhere.
 *   It is described by the product's title, and a sold-out product's is
 *   disabled under its own label.
 * - The stars are a picture; the rating and a reduced price are read in words.
 * - A row keeps its picture at the card's start at every width, on either
 *   edge by direction, and the page never scrolls sideways.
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

async function noSidewaysScroll(page: Page) {
  const sizes = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(sizes.scroll).toBeLessThanOrEqual(sizes.client);
}

storyTest(
  "components-blocks-productcard--default",
  "a product is an article titled by a heading, and one link: a click on its picture follows it",
  async (page) => {
    await expect(page.getByRole("article")).toHaveCount(3);
    await expect(page.getByRole("heading", { level: 3 })).toHaveText([
      "Arc desk lamp",
      "Dot grid notebook",
      "Wool throw",
    ]);
    const first = page.getByRole("article").first();
    await expect(first.getByRole("link")).toHaveCount(1);
    await expect(page.getByRole("link", { name: "Arc desk lamp" })).toHaveAttribute(
      "href",
      "#desk-lamp",
    );
    // The picture's middle, well away from the title: the link is stretched over it.
    const media = await box(first.locator(".block-product-card__media"));
    await page.mouse.click(media.x + media.width / 2, media.y + media.height / 2);
    await expect(page).toHaveURL(/#desk-lamp$/);
  },
);

storyTest(
  "components-blocks-productcard--default",
  "the add button sits above the card's link, is described by the title, and a sold-out one is disabled",
  async (page) => {
    const first = page.getByRole("article").first();
    const add = first.getByRole("button", { name: "Add to cart" });
    await expect(add).toHaveAccessibleDescription("Arc desk lamp");
    const before = page.url();
    await add.click();
    expect(page.url()).toBe(before);
    // Nothing covers it: the element at its centre is the button itself.
    const hit = await add.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return el === top || el.contains(top);
    });
    expect(hit).toBe(true);

    const sold = page.getByRole("article").nth(2).getByRole("button", { name: "Sold out" });
    await expect(sold).toBeDisabled();
    await expect(sold).toHaveAccessibleDescription("Wool throw");
    await expect(page.getByRole("button", { name: "Add to cart" })).toHaveCount(2);
  },
);

storyTest(
  "components-blocks-productcard--default",
  "the stars are a picture, and the rating and a reduced price are read in words",
  async (page) => {
    const first = page.getByRole("article").first();
    const stars = first.locator(".block-product-card__stars");
    await expect(stars).toHaveAttribute("aria-hidden", "true");
    expect(await stars.evaluate((el) => (el as HTMLElement).inert)).toBe(true);
    await expect(first.locator(".block-product-card__rating")).toHaveText(
      /4\.6 out of 5 stars.*128.*Reviews: 128/,
    );
    await expect(first.locator(".block-product-card__price")).toHaveText("Now $84.00Was $105.00");
    // The words take no room: the amount and the struck price are all that show.
    const words = first.locator(".block-product-card__price .block-product-card__sr");
    await expect(words).toHaveCount(2);
    for (const word of await words.all()) expect((await box(word)).width).toBeLessThanOrEqual(1);
    expect(
      await first
        .locator("s.block-product-card__compare")
        .evaluate((el) => getComputedStyle(el).textDecorationLine),
    ).toBe("line-through");
    // A plain price has no hidden words.
    await expect(page.getByRole("article").nth(1).locator(".block-product-card__price")).toHaveText(
      "$16.00",
    );
  },
);

storyTest(
  "components-blocks-productcard--default",
  "a card is two tab stops, its link then its button, and the link's ring goes round the card",
  async (page) => {
    // See WEBKIT_TAB_ORDER: Safari's default tab order skips links.
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    const first = page.getByRole("article").first();
    const link = first.locator(".block-product-card__link");
    await page.keyboard.press("Tab");
    await expect(link).toBeFocused();
    const ring = await link.evaluate((el) => {
      const after = getComputedStyle(el, "::after");
      const card = el.closest(".block-product-card")!.getBoundingClientRect();
      return { style: after.outlineStyle, width: parseFloat(after.width), card: card.width };
    });
    expect(ring.style).toBe("solid");
    expect(Math.abs(ring.width - ring.card)).toBeLessThan(1);
    await page.keyboard.press("Tab");
    await expect(first.getByRole("button", { name: "Add to cart" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator(".block-product-card__link").nth(1)).toBeFocused();
  },
);

storyTest(
  "components-blocks-productcard--default",
  "with an image the badges sit on its corner, and the cards of a row share a height",
  async (page) => {
    await resize(page, WIDE);
    const first = page.getByRole("article").first();
    const media = await box(first.locator(".block-product-card__media"));
    const badges = await box(first.locator(".block-product-card__badges"));
    expect(badges.x).toBeGreaterThan(media.x);
    expect(badges.y).toBeGreaterThan(media.y);
    expect(badges.y + badges.height).toBeLessThan(media.y + media.height);
    // Square, as asked.
    expect(Math.abs(media.width - media.height)).toBeLessThan(1);

    const heights = await page
      .locator(".block-product-card")
      .evaluateAll((cards) => cards.map((card) => Math.round(card.getBoundingClientRect().height)));
    expect(new Set(heights).size).toBe(1);
    // The buttons line up at the cards' feet.
    const tops = await page
      .locator(".block-product-card__add")
      .evaluateAll((buttons) => buttons.map((b) => Math.round(b.getBoundingClientRect().y)));
    expect(new Set(tops).size).toBe(1);

    await resize(page, NARROW);
    await noSidewaysScroll(page);
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-productcard--row",
    `${dir}: a row keeps the picture at the card's start, on a wide section and on a phone`,
    async (page) => {
      for (const width of [WIDE, NARROW]) {
        await resize(page, width);
        const card = page.locator(".block-product-card").first();
        const media = await box(card.locator(".block-product-card__media"));
        const body = await box(card.locator(".block-product-card__body"));
        if (dir === "rtl") expect(body.x + body.width).toBeLessThanOrEqual(media.x + 1);
        else expect(media.x + media.width).toBeLessThanOrEqual(body.x + 1);
        // The picture fills its side of the card, and stays a thumbnail.
        expect(Math.abs(media.height - body.height)).toBeLessThan(1);
        expect(media.width).toBeLessThanOrEqual(192 + 1);
        expect(media.width).toBeLessThan(body.width);
        await noSidewaysScroll(page);
      }
    },
    { dir },
  );
}

storyTest(
  "components-blocks-productcard--actions",
  "the actions slot sits beside the add button, and a pending button is busy, not disabled",
  async (page) => {
    const cards = page.getByRole("article");
    const add = cards.nth(0).getByRole("button", { name: "Add to cart" });
    const save = cards.nth(0).getByRole("button", { name: "Save Arc desk lamp" });
    const a = await box(add);
    const s = await box(save);
    expect(Math.abs(a.y + a.height / 2 - (s.y + s.height / 2))).toBeLessThan(1);
    expect(s.x).toBeGreaterThanOrEqual(a.x + a.width);
    // The slot's button is above the stretched link too.
    const before = page.url();
    await save.click();
    expect(page.url()).toBe(before);

    const pending = cards.nth(1).locator(".block-product-card__add");
    await expect(pending).toHaveAttribute("aria-busy", "true");
    await expect(pending).toHaveAttribute("aria-disabled", "true");
    // Focusable still: `disabled` would drop focus the moment the request starts.
    expect(await pending.evaluate((el) => (el as HTMLButtonElement).disabled)).toBe(false);
    await expect(pending.locator(".spinner")).toBeVisible();
  },
);

storyTest(
  "components-blocks-productcard--text-only",
  "a product with no href is not a link, and without an image its badges lead the text",
  async (page) => {
    await expect(page.getByRole("article")).toHaveCount(2);
    await expect(page.getByRole("link")).toHaveCount(0);
    await expect(page.getByRole("button")).toHaveCount(0);
    await expect(page.locator(".block-product-card__media")).toHaveCount(0);
    const first = page.getByRole("article").first();
    const badges = await box(first.locator(".block-product-card__badges"));
    const title = await box(first.locator(".block-product-card__title"));
    expect(badges.y + badges.height).toBeLessThanOrEqual(title.y);
    expect(
      await first
        .locator(".block-product-card__badges")
        .evaluate((el) => getComputedStyle(el).position),
    ).toBe("static");
  },
);

storyTest(
  "components-blocks-productcard--inverse",
  "on an inverse section the cards are drawn in the other mode",
  async (page) => {
    const section = page.locator('[data-testid="product-card-inverse"]');
    expect(await section.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
    const card = page.locator(".block-product-card__card").first();
    expect(await card.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
  },
);
