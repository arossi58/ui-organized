import { expect, test, type Locator, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * Events: what a screenshot cannot show.
 *
 * - The date block is hidden from a screen reader; the whole date is one
 *   `<time>` with its machine value.
 * - An event with a link is one link named by its title. A click anywhere on
 *   the event follows it, except on the action, which stays its own button.
 * - A list sets the date block at the start and the action at the end on a
 *   wide section, in either direction, and stacks the action on a phone.
 * - Cards step with the section's width, and the date block sits over the
 *   picture's start corner.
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

/** How many distinct columns the list's items fall into. */
async function columns(page: Page) {
  const xs = await page
    .locator(".block-events__list > li")
    .evaluateAll((items) => items.map((li) => Math.round(li.getBoundingClientRect().x)));
  return new Set(xs).size;
}

const fits = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

storyTest(
  "components-blocks-events--default",
  "the events are a list of articles, each date read from one time element",
  async (page) => {
    const section = page.getByRole("region", { name: "Coming up" });
    await expect(section.getByRole("article")).toHaveCount(3);
    await expect(section.getByRole("heading", { level: 3 })).toHaveText([
      "Open studio evening",
      "Theming from tokens",
      "Accessible tables in practice",
    ]);
    const first = section.getByRole("article").first();
    await expect(first.locator(".block-event__date")).toHaveAttribute("aria-hidden", "true");
    const time = first.locator("time");
    await expect(time).toHaveText("14 March 2026, 18:00");
    await expect(time).toHaveAttribute("datetime", "2026-03-14T18:00");
    await expect(first.locator(".block-event__fact--location")).toHaveText("Lisbon studio");
  },
);

storyTest(
  "components-blocks-events--default",
  "an event is one link and its action another, in that order, and one without an action has one stop",
  async (page) => {
    const title = page.getByRole("link", { name: "Open studio evening", exact: true });
    await expect(title).toHaveAttribute("href", "#open-studio");
    const first = page.getByRole("article").first();
    await expect(first.getByRole("link")).toHaveCount(2);
    await expect(page.getByRole("article").nth(2).getByRole("link")).toHaveCount(1);

    // See WEBKIT_TAB_ORDER: Safari's default tab order skips links.
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    await title.focus();
    const ring = await title.evaluate((el) => {
      const after = getComputedStyle(el, "::after");
      return {
        after: after.position,
        covers:
          getComputedStyle(el.closest("article")!).position === "relative" &&
          [after.top, after.bottom].every((v) => parseFloat(v) === 0),
      };
    });
    expect(ring).toEqual({ after: "absolute", covers: true });
    await page.keyboard.press("Tab");
    await expect(first.getByRole("link", { name: "Register" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Theming from tokens" })).toBeFocused();
  },
);

storyTest(
  "components-blocks-events--default",
  "a click anywhere on an event follows its link, and a click on the action follows the action",
  async (page) => {
    await resize(page, WIDE);
    const first = page.getByRole("article").first();
    // The description is not part of the link, but a click on it follows the
    // link. Click where it is drawn: Playwright's own click refuses an element
    // another covers.
    const text = await box(first.locator(".block-event__description"));
    await page.mouse.click(text.x + text.width / 2, text.y + text.height / 2);
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#open-studio");

    const action = await box(first.locator(".block-event__action a"));
    await page.mouse.click(action.x + action.width / 2, action.y + action.height / 2);
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#register-open-studio");
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-events--default",
    `${dir}: a row runs date block, details, action when wide, and stacks the action on a phone`,
    async (page) => {
      await resize(page, WIDE);
      const row = page.locator(".block-event").first();
      const whole = await box(row);
      const date = await box(row.locator(".block-event__date"));
      const body = await box(row.locator(".block-event__body"));
      const action = await box(row.locator(".block-event__action"));
      if (dir === "rtl") {
        expect(Math.abs(date.x + date.width - (whole.x + whole.width))).toBeLessThan(1);
        expect(body.x + body.width).toBeLessThanOrEqual(date.x);
        expect(action.x + action.width).toBeLessThanOrEqual(body.x);
        expect(Math.abs(action.x - whole.x)).toBeLessThan(1);
      } else {
        expect(Math.abs(date.x - whole.x)).toBeLessThan(1);
        expect(body.x).toBeGreaterThanOrEqual(date.x + date.width);
        expect(action.x).toBeGreaterThanOrEqual(body.x + body.width);
        expect(Math.abs(action.x + action.width - (whole.x + whole.width))).toBeLessThan(1);
      }

      await resize(page, NARROW);
      const narrowBody = await box(row.locator(".block-event__body"));
      const narrowDate = await box(row.locator(".block-event__date"));
      const narrowAction = await box(row.locator(".block-event__action a"));
      // The date block stays beside the details; the action drops under them,
      // on the details' own edge.
      expect(Math.abs(narrowDate.y - narrowBody.y)).toBeLessThan(1);
      expect(narrowAction.y).toBeGreaterThanOrEqual(narrowBody.y + narrowBody.height);
      if (dir === "rtl")
        expect(
          Math.abs(narrowAction.x + narrowAction.width - (narrowBody.x + narrowBody.width)),
        ).toBeLessThan(1);
      else expect(Math.abs(narrowAction.x - narrowBody.x)).toBeLessThan(1);
      expect(await fits(page)).toBe(true);
    },
    { dir },
  );
}

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-events--cards",
    `${dir}: cards hold three columns, one on a phone, the date block over the picture's start corner`,
    async (page) => {
      await resize(page, WIDE);
      expect(await columns(page)).toBe(3);
      const card = page.locator(".block-event__card").first();
      const image = await box(card.locator(".block-event__image"));
      const date = await box(card.locator(".block-event__date"));
      // Inside the picture, 16px from its top and its start edge.
      expect(Math.round(date.y - image.y)).toBe(16);
      const inset =
        dir === "rtl" ? image.x + image.width - (date.x + date.width) : date.x - image.x;
      expect(Math.round(inset)).toBe(16);
      // Every card is one height, and the cards without an action still fill it.
      const heights = await page
        .locator(".block-event__card")
        .evaluateAll((cards) => cards.map((el) => Math.round(el.getBoundingClientRect().height)));
      expect(new Set(heights).size).toBe(1);

      await resize(page, NARROW);
      expect(await columns(page)).toBe(1);
      expect(await fits(page)).toBe(true);
    },
    { dir },
  );
}

storyTest(
  "components-blocks-events--cards",
  "a card is one link, and its action is still its own",
  async (page) => {
    await resize(page, WIDE);
    const card = page.getByRole("article").nth(1);
    const image = await box(card.locator(".block-event__image"));
    await page.mouse.click(image.x + image.width / 2, image.y + image.height / 2);
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#theming");
    const action = await box(card.locator(".block-event__action a"));
    await page.mouse.click(action.x + action.width / 2, action.y + action.height / 2);
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#register-theming");
  },
);

storyTest(
  "components-blocks-events--cards-without-images",
  "without pictures the date block stands in the card, two across",
  async (page) => {
    await resize(page, WIDE);
    expect(await columns(page)).toBe(2);
    await expect(page.locator(".block-event__image")).toHaveCount(0);
    const card = page.locator(".block-event__card").first();
    const date = await box(card.locator(".block-event__date"));
    const body = await box(card.locator(".block-event__body"));
    expect(date.y + date.height).toBeLessThanOrEqual(body.y + 1);
  },
);

storyTest(
  "components-blocks-events--no-events",
  "an empty calendar shows noEvents and no list",
  async (page) => {
    await expect(page.getByRole("list")).toHaveCount(0);
    await expect(page.getByText("Nothing planned yet")).toBeVisible();
  },
);

storyTest(
  "components-blocks-events--inverse",
  "an inverse section draws its cards and date blocks in the other mode",
  async (page) => {
    const section = page.locator('[data-testid="events-inverse"]');
    expect(await section.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
    const card = section.locator(".block-event__card").first();
    expect(await card.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
  },
);
