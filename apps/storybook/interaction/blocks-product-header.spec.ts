import { expect, type Locator, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * ProductHeader: what a screenshot cannot show.
 *
 * - The gallery sits beside the text from 45rem, on the side `mediaPosition`
 *   names, and above it when narrow, whichever side that is.
 * - A thumbnail moves the carousel, and the carousel's own buttons move the
 *   thumbnail marked as shown.
 * - Each kind of option is a radio group or a Select that a keyboard works,
 *   and an unavailable value can't be chosen.
 * - The buy box is a form: Enter in the quantity field adds to the cart.
 * - The price and the rating are read in words.
 */

async function resize(page: Page, width: number, height = 900) {
  await page.setViewportSize({ width, height });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

async function box(locator: Locator) {
  const b = await locator.boundingBox();
  if (!b) throw new Error("not laid out");
  return b;
}

const media = (page: Page) => page.locator(".block-product-header__media");
const info = (page: Page) => page.locator(".block-product-header__info");
const fits = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const thumbs = (page: Page) => page.locator(".block-product-header__thumb-button");
const slide = (page: Page, index: number) =>
  page.locator(`.block-product-header__carousel [data-part="item"][data-index="${index}"]`);

storyTest(
  "components-blocks-productheader--default",
  "the gallery sits beside the text when wide and over it when narrow",
  async (page) => {
    await resize(page, 1280);
    const wideMedia = await box(media(page));
    const wideInfo = await box(info(page));
    expect(wideMedia.x + wideMedia.width).toBeLessThanOrEqual(wideInfo.x);
    expect(Math.abs(wideMedia.y - wideInfo.y)).toBeLessThan(2);
    expect(Math.abs(wideMedia.width - wideInfo.width)).toBeLessThan(2);

    for (const width of [390, 340]) {
      await resize(page, width);
      const narrowMedia = await box(media(page));
      const narrowInfo = await box(info(page));
      expect(narrowMedia.y + narrowMedia.height).toBeLessThanOrEqual(narrowInfo.y);
      expect(Math.abs(narrowMedia.x - narrowInfo.x)).toBeLessThan(2);
      expect(await fits(page)).toBe(true);
    }
  },
);

storyTest(
  "components-blocks-productheader--sale",
  "media-end puts the gallery at the end when wide, and still on top when narrow",
  async (page) => {
    await resize(page, 1280);
    const wideMedia = await box(media(page));
    const wideInfo = await box(info(page));
    expect(wideInfo.x + wideInfo.width).toBeLessThanOrEqual(wideMedia.x);

    await resize(page, 390);
    const narrowMedia = await box(media(page));
    const narrowInfo = await box(info(page));
    expect(narrowMedia.y + narrowMedia.height).toBeLessThanOrEqual(narrowInfo.y);
  },
);

storyTest(
  "components-blocks-productheader--default",
  "a thumbnail shows its picture, and the carousel's buttons move the thumbnail shown",
  async (page) => {
    const gallery = page.getByRole("region", { name: "Product images" });
    await expect(gallery).toBeVisible();
    await expect(thumbs(page)).toHaveCount(4);
    await expect(thumbs(page).nth(0)).toHaveAttribute("aria-current", "true");
    await expect(slide(page, 0)).toHaveAttribute("data-inview", "");

    await page.getByRole("button", { name: "Show image 3 of 4" }).click();
    await expect(thumbs(page).nth(2)).toHaveAttribute("aria-current", "true");
    await expect(thumbs(page).nth(0)).not.toHaveAttribute("aria-current", "true");
    await expect(slide(page, 2)).toHaveAttribute("data-inview", "");

    await gallery.locator('[data-part="next-trigger"]').click();
    await expect(thumbs(page).nth(3)).toHaveAttribute("aria-current", "true");
    await expect(slide(page, 3)).toHaveAttribute("data-inview", "");
  },
);

storyTest(
  "components-blocks-productheader--default",
  "the size buttons are a radio group; an unavailable size can't be chosen",
  async (page) => {
    const sizes = page.getByRole("radiogroup", { name: "Size" });
    await expect(sizes.getByRole("radio", { name: "Medium" })).toBeChecked();
    await sizes.getByText("Large", { exact: true }).click();
    const large = sizes.getByRole("radio", { name: "Large", exact: true });
    await expect(large).toBeChecked();
    await expect(sizes.getByRole("radio", { name: "Extra large" })).toBeDisabled();
    // Safari doesn't focus what it clicks, so the keys start from a focus given by hand.
    await large.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(sizes.getByRole("radio", { name: "Medium" })).toBeChecked();
  },
);

storyTest(
  "components-blocks-productheader--default",
  "the swatches are radios named by their labels, moved by the arrow keys",
  async (page) => {
    const glazes = page.getByRole("radiogroup", { name: "Glaze" });
    const moss = glazes.getByRole("radio", { name: "Moss" });
    await expect(moss).toBeChecked();
    await expect(glazes.getByRole("radio", { name: "Sand" })).toBeDisabled();
    await moss.focus();
    await page.keyboard.press("ArrowRight");
    await expect(glazes.getByRole("radio", { name: "Clay" })).toBeChecked();
    await expect(page.locator(".block-product-header__option-value")).toHaveText("Clay");
    await page.keyboard.press("ArrowRight");
    await expect(glazes.getByRole("radio", { name: "Slate" })).toBeChecked();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect(moss).toBeChecked();
    await expect(page.locator(".block-product-header__option-value")).toHaveText("Moss");
  },
);

storyTest(
  "components-blocks-productheader--default",
  "the price and the rating are read in words; the rating links to the reviews",
  async (page) => {
    const rating = page.getByRole("link", { name: /4\.6 out of 5 stars/ });
    await expect(rating).toHaveAttribute("href", "#reviews");
    await expect(rating).toContainText("Reviews: 128");
    // The stars are a picture: nothing in them takes focus.
    await expect(page.locator(".block-product-header__stars")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    await expect(page.getByRole("heading", { level: 1, name: "Ridge planter" })).toBeVisible();
  },
);

storyTest(
  "components-blocks-productheader--sale",
  "a reduced price says Now and Was, and the quantity stops at maxQuantity",
  async (page) => {
    const price = page.locator(".block-product-header__price");
    await expect(price.locator(".block-product-header__amount")).toHaveText("Now $24.00$24.00");
    await expect(price.locator("s")).toHaveText("Was $32.00$32.00");
    await expect(price.locator("s")).toHaveCSS("text-decoration-line", "line-through");

    const quantity = page.getByRole("spinbutton", { name: "Quantity" });
    await expect(quantity).toHaveValue("1");
    await expect(page.getByRole("button", { name: "Decrease" })).toBeDisabled();
    await page.getByRole("button", { name: "Increase" }).click();
    await expect(quantity).toHaveValue("2");
    await quantity.fill("9");
    await quantity.blur();
    await expect(quantity).toHaveValue("3");
  },
);

storyTest(
  "components-blocks-productheader--controlled",
  "the caller's price follows the selection, and Enter in the quantity adds to the cart",
  async (page) => {
    const amount = page.locator(".block-product-header__amount");
    await expect(amount).toHaveText("$24.00");
    await page
      .getByRole("radiogroup", { name: "Size" })
      .getByText("Large", { exact: true })
      .click();
    await expect(amount).toHaveText("$44.00");

    const quantity = page.getByRole("spinbutton", { name: "Quantity" });
    await quantity.fill("3");
    await quantity.press("Enter");
    const add = page.locator(".block-product-header__add");
    await expect(add).toHaveAttribute("aria-busy", "true");
    await expect(page.getByTestId("added")).toHaveText("Added 3: l, moss");
    await expect(add).not.toHaveAttribute("aria-busy", "true");

    // The button does the same.
    // A pointer lands on the swatch, which its radio covers.
    await page.locator(".block-product-header__swatch").nth(1).click();
    await expect(page.getByRole("radio", { name: "Clay" })).toBeChecked();
    await add.click();
    await expect(page.getByTestId("added")).toHaveText("Added 3: l, clay");
  },
);

storyTest(
  "components-blocks-productheader--unavailable",
  "an unavailable product disables its buy box and says why; one picture has no carousel",
  async (page) => {
    await expect(page.getByRole("button", { name: "Sold out" })).toBeDisabled();
    await expect(page.getByRole("spinbutton", { name: "Quantity" })).toBeDisabled();
    for (const radio of await page
      .getByRole("radiogroup", { name: "Glaze" })
      .getByRole("radio")
      .all()) {
      await expect(radio).toBeDisabled();
    }
    await expect(page.getByRole("button", { name: "Tell me when it is back" })).toBeEnabled();
    await expect(page.locator(".block-product-header__carousel")).toHaveCount(0);
    await expect(page.locator(".block-product-header__thumbs")).toHaveCount(0);
    await expect(
      page.getByRole("img", { name: "A green planter with two leaves on a shelf" }),
    ).toBeVisible();
  },
);

storyTest(
  "components-blocks-productheader--inverse",
  "an inverse section takes the other mode for its text and its swatch rings",
  async (page) => {
    const section = page.getByTestId("product-header-inverse");
    await expect(section).toHaveAttribute("data-tone", "inverse");
    const colours = await section.evaluate((el) => {
      const lum = (value: string) => {
        const [r = 0, g = 0, b = 0] = (value.match(/[\d.]+/g) ?? []).map(Number);
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      return {
        surface: lum(getComputedStyle(el).backgroundColor),
        title: lum(getComputedStyle(el.querySelector("h1")!).color),
        amount: lum(getComputedStyle(el.querySelector(".block-product-header__amount")!).color),
      };
    });
    expect(colours.surface).toBeLessThan(80);
    expect(colours.title).toBeGreaterThan(180);
    expect(colours.amount).toBeGreaterThan(180);
  },
);
