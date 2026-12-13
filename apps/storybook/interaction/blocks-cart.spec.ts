import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";
import { expectFocusWithin, storyTest } from "../shared/interaction";

/**
 * Cart: what a screenshot of it can't show. Where the sums sit as the section
 * narrows, what a new quantity and a removal report and where focus goes after
 * one, and the same cart in a drawer that is only there while open.
 */

async function resize(page: Page, width: number, height = 900) {
  await page.setViewportSize({ width, height });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

const box = async (locator: Locator) => (await locator.boundingBox())!;
const pageFits = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const line = (scope: Page | Locator, id: string) => scope.locator(`[data-cart-line="${id}"]`);
const total = (scope: Page | Locator) =>
  scope.locator(".block-order-summary__row--total .block-order-summary__value");

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-cart--default",
    `${dir}: sets the sums beside the lines from lg, and under them below it`,
    async (page) => {
      await resize(page, 1280);
      const main = page.locator(".block-cart__main");
      const aside = page.locator(".block-cart__aside");
      let a = await box(main);
      let b = await box(aside);
      if (dir === "rtl") expect(b.x + b.width).toBeLessThanOrEqual(a.x);
      else expect(a.x + a.width).toBeLessThanOrEqual(b.x);
      expect(Math.abs(a.y - b.y)).toBeLessThan(1);
      expect(await pageFits(page)).toBe(true);

      // A line is one row from md: the controls level with the title, the unit
      // price in a column of its own.
      const first = line(page, "meadow");
      const title = await box(first.locator(".block-cart__title"));
      let controls = await box(first.locator(".block-cart__controls"));
      expect(controls.y).toBeLessThan(title.y + title.height);
      await expect(first.locator(".block-cart__unit")).toBeVisible();
      // Every line's controls start on one edge.
      const edges = await Promise.all(
        (await page.locator(".block-cart__controls").all()).map(async (el) =>
          Math.round(dir === "rtl" ? (await box(el)).x + (await box(el)).width : (await box(el)).x),
        ),
      );
      expect(new Set(edges).size).toBe(1);

      for (const width of [800, 700, 340]) {
        await resize(page, width);
        a = await box(main);
        b = await box(aside);
        expect(b.y, String(width)).toBeGreaterThanOrEqual(a.y + a.height);
        expect(Math.abs(a.x - b.x), String(width)).toBeLessThan(1);
        expect(await pageFits(page), String(width)).toBe(true);
      }
      // Below md the controls sit under the text, and one column holds the money.
      const text = await box(first.locator(".block-cart__text"));
      controls = await box(first.locator(".block-cart__controls"));
      expect(controls.y).toBeGreaterThanOrEqual(text.y + text.height);
      await expect(first.locator(".block-cart__unit")).toBeHidden();
      await expect(first.locator(".block-cart__money")).toHaveText("$48.00");
      // Nothing in a line is wider than the list.
      const list = await box(page.locator(".block-cart__lines"));
      for (const part of await first.locator("> *").all()) {
        if (!(await part.isVisible())) continue;
        const p = await box(part);
        expect(p.x).toBeGreaterThanOrEqual(list.x - 0.5);
        expect(p.x + p.width).toBeLessThanOrEqual(list.x + list.width + 0.5);
      }
    },
    { dir },
  );
}

storyTest(
  "components-blocks-cart--default",
  "names each line's controls by the line, and reports a new quantity for the caller to apply",
  async (page) => {
    const section = page.getByRole("region", { name: "Your cart" });
    const quantity = section.getByRole("spinbutton", { name: "Quantity: Meadow print" });
    await expect(quantity).toHaveValue("2");
    await expect(quantity).toHaveAttribute("aria-valuemin", "1");
    await expect(section.getByRole("button", { name: "Remove Meadow print" })).toBeVisible();
    await expect(section.getByRole("heading", { level: 3, name: "Meadow print" })).toBeVisible();

    // The story plays the caller: it sets the quantity and redoes the sums.
    await line(section, "meadow").getByRole("button", { name: "Increase" }).click();
    await expect(quantity).toHaveValue("3");
    await expect(line(section, "meadow").locator(".block-cart__money")).toHaveText("$72.00");
    await expect(total(section)).toHaveText("$152.00");
    await expect(section.getByRole("status")).toHaveText("Meadow print: quantity 3");

    // Typed, too. The lowest is 1: zero is not a removal.
    await quantity.fill("1");
    await expect(line(section, "meadow").locator(".block-cart__money")).toHaveText("$24.00");
    await expect(line(section, "meadow").getByRole("button", { name: "Decrease" })).toBeDisabled();
    await quantity.fill("0");
    await expect(line(section, "meadow").locator(".block-cart__money")).toHaveText("$24.00");
    await quantity.blur();
    await expect(quantity).toHaveValue("1");
    await expect(section.locator('[data-cart-line="meadow"]')).toHaveCount(1);

    // A line with a most stops there.
    const coast = section.getByRole("spinbutton", { name: "Quantity: Coast print" });
    await expect(coast).toHaveAttribute("aria-valuemax", "3");

    const results = await new AxeBuilder({ page }).include(".block-cart").analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  },
);

storyTest(
  "components-blocks-cart--default",
  "a cleared quantity comes back when focus leaves the field",
  async (page) => {
    const quantity = page.getByRole("spinbutton", { name: "Quantity: Coast print" });
    await quantity.fill("");
    await expect(quantity).toHaveValue("");
    await quantity.blur();
    await expect(quantity).toHaveValue("1");
    await expect(line(page, "coast").locator(".block-cart__money")).toHaveText("$68.00");
  },
);

storyTest(
  "components-blocks-cart--default",
  "after a removal focus moves to the next line's remove button, then to the empty state",
  async (page) => {
    const section = page.getByRole("region", { name: "Your cart" });
    await section.getByRole("button", { name: "Remove Meadow print" }).click();
    await expect(line(section, "meadow")).toHaveCount(0);
    await expect(section.getByRole("button", { name: "Remove Coast print" })).toBeFocused();
    await expect(section.getByRole("status")).toHaveText("Meadow print removed");
    await expect(total(section)).toHaveText("$86.95");

    // The last line's removal goes to the one before it.
    await section.getByRole("button", { name: "Remove Dusk postcard set" }).click();
    await expect(section.getByRole("button", { name: "Remove Coast print" })).toBeFocused();

    // The only line's goes to the empty state's first control.
    await page.keyboard.press("Enter");
    await expect(section.locator(".block-cart__lines")).toHaveCount(0);
    await expect(section.locator(".block-cart__aside")).toHaveCount(0);
    await expect(section.getByRole("button", { name: "Browse the prints" })).toBeFocused();
    await expect(section.getByText("Your cart is empty")).toBeVisible();
  },
);

storyTest(
  "components-blocks-cart--unit-prices",
  "without a total the money column holds the price, a reduced one read in words",
  async (page) => {
    const first = line(page, "meadow");
    await expect(first.locator(".block-cart__unit")).toHaveCount(0);
    const money = first.locator(".block-cart__money");
    await expect(money.locator("s")).toHaveText("Was $30.00");
    await expect(money.locator(".block-product__amount")).toHaveText("Now $24.00");
    // The words are for a screen reader: a pixel each.
    const words = await box(money.locator(".block-product__sr").first());
    expect(words.width).toBeLessThanOrEqual(1);
    // The old price sits over the price, though it follows it in the document,
    // so every line's controls line up.
    const old = await box(money.locator("s"));
    const now = await box(money.locator(".block-product__amount"));
    expect(old.y + old.height).toBeLessThanOrEqual(now.y + 1);
    await resize(page, 1280);
    const edges = await Promise.all(
      (await page.locator(".block-cart__controls").all()).map(async (el) =>
        Math.round((await box(el)).x),
      ),
    );
    expect(new Set(edges).size).toBe(1);
  },
);

storyTest(
  "components-blocks-cart--with-note",
  "the checkout and the way back are links when they have somewhere to go",
  async (page) => {
    const section = page.getByRole("region", { name: "Your cart" });
    await expect(section.getByRole("link", { name: "Checkout" })).toHaveAttribute(
      "href",
      "#checkout",
    );
    await expect(section.getByRole("link", { name: "Keep shopping" })).toHaveAttribute(
      "href",
      "#shop",
    );
    // Each button is as wide as the sums over it.
    const sums = await box(section.locator(".block-order-summary"));
    const checkout = await box(section.getByRole("link", { name: "Checkout" }));
    expect(Math.abs(sums.width - checkout.width)).toBeLessThan(1);
    await expect(section.locator(".block-cart__note-slot")).toHaveText(
      "Spend $100 or more and shipping is free.",
    );
  },
);

storyTest(
  "components-blocks-cart--inverse",
  "an inverse section draws its fields and its sums in the other mode",
  async (page) => {
    const section = page.locator('[data-testid="cart-inverse"]');
    expect(await section.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
    const input = section.getByRole("spinbutton").first();
    expect(await input.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
  },
);

storyTest(
  "components-blocks-cart--drawer",
  "renders no cart until its button is pressed, then a named dialog holding it",
  async (page) => {
    await expect(page.locator(".block-cart")).toHaveCount(0);
    const trigger = page.getByRole("button", { name: "Open cart" });
    await expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Your cart" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await expect(dialog).toHaveAccessibleDescription("Three items");
    await expectFocusWithin(page, ".block-cart--drawer");
    await expect(dialog.getByRole("heading", { level: 2, name: "Your cart" })).toBeVisible();
    await expect(dialog.getByRole("heading", { level: 3 })).toHaveCount(3);

    // The lines scroll and the sums stay in view, inside the panel.
    const popup = await box(dialog);
    const main = await box(dialog.locator(".block-cart__main"));
    const aside = await box(dialog.locator(".block-cart__aside"));
    expect(aside.y).toBeGreaterThanOrEqual(main.y + main.height - 0.5);
    expect(aside.y + aside.height).toBeLessThanOrEqual(popup.y + popup.height + 0.5);
    // A drawer keeps the narrow line at any width: one column for money.
    await expect(dialog.locator(".block-cart__unit").first()).toBeHidden();

    const results = await new AxeBuilder({ page }).include(".block-cart--drawer").analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  },
);

storyTest(
  "components-blocks-cart--drawer",
  "works as the page does, and Escape closes it onto its button",
  async (page) => {
    const trigger = page.getByRole("button", { name: "Open cart" });
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Your cart" });
    await expectFocusWithin(page, ".block-cart--drawer");

    await line(dialog, "coast").getByRole("button", { name: "Increase" }).click();
    await expect(total(dialog)).toHaveText("$196.00");
    await dialog.getByRole("button", { name: "Remove Meadow print" }).click();
    await expect(dialog.getByRole("button", { name: "Remove Coast print" })).toBeFocused();
    await expect(dialog.getByRole("status")).toHaveText("Meadow print removed");

    await page.keyboard.press("Escape");
    await expect(page.locator(".block-cart")).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");

    // The cart is the caller's, so it is as it was left.
    await trigger.click();
    await expect(dialog.locator("[data-cart-line]")).toHaveCount(2);
    // The way back to the shop is a button here, and closes the drawer.
    await expectFocusWithin(page, ".block-cart--drawer");
    await dialog.getByRole("button", { name: "Keep shopping" }).click();
    await expect(page.locator(".block-cart")).toHaveCount(0);
    await expect(trigger).toBeFocused();
  },
);

storyTest(
  "components-blocks-cart--drawer",
  "fits a phone, and scrolls as a whole when the screen is too short for both parts",
  async (page) => {
    await resize(page, 390, 480);
    await page.getByRole("button", { name: "Open cart" }).click();
    const dialog = page.getByRole("dialog", { name: "Your cart" });
    await expectFocusWithin(page, ".block-cart--drawer");
    const popup = await box(dialog);
    expect(popup.width).toBeLessThanOrEqual(390.5);
    expect(await pageFits(page)).toBe(true);
    // The lines keep a readable height, so the panel itself scrolls to the button.
    const main = await box(dialog.locator(".block-cart__main"));
    expect(main.height).toBeGreaterThanOrEqual(127);
    const checkout = dialog.getByRole("button", { name: "Checkout" });
    await checkout.scrollIntoViewIfNeeded();
    await expect(checkout).toBeInViewport();
  },
);
