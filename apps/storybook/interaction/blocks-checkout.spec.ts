import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * Checkout: what a screenshot of it can't show. Where the order sits as the
 * section narrows, what a submit does when a control is wrong and when none
 * is, and what the caller's `status` changes.
 */

async function resize(page: Page, width: number, height = 900) {
  await page.setViewportSize({ width, height });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

const box = async (locator: Locator) => (await locator.boundingBox())!;
const pageFits = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

async function fill(scope: Locator) {
  await scope.getByLabel("Email").fill("rowan@example.com");
  await scope.getByLabel("First name").fill("Rowan");
  await scope.getByLabel("Last name").fill("Hale");
  await scope.getByLabel("Address").fill("14 Larch Lane");
  await scope.getByLabel("City").fill("Portland");
  await scope.getByLabel("Postal code").fill("97201");
}

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-checkout--default",
    `${dir}: sets the order beside the form from md, and over it below`,
    async (page) => {
      await resize(page, 1280);
      const form = page.locator(".block-checkout__form");
      const summary = page.locator(".block-checkout__summary");
      let f = await box(form);
      let s = await box(summary);
      if (dir === "rtl") expect(s.x + s.width).toBeLessThanOrEqual(f.x);
      else expect(f.x + f.width).toBeLessThanOrEqual(s.x);
      expect(Math.abs(f.y - s.y)).toBeLessThan(1);
      expect(f.width).toBeGreaterThan(s.width);
      // Two half-width fields share a row; nothing is wider than the form.
      const given = await box(page.locator('[data-checkout-field="given"]'));
      const family = await box(page.locator('[data-checkout-field="family"]'));
      expect(Math.abs(given.y - family.y)).toBeLessThan(1);
      expect(Math.abs(given.width - family.width)).toBeLessThan(1);
      for (const control of await form.locator(".field__control, .selection-card").all()) {
        const c = await box(control);
        expect(c.x).toBeGreaterThanOrEqual(f.x - 0.5);
        expect(c.x + c.width).toBeLessThanOrEqual(f.x + f.width + 0.5);
      }
      expect(await pageFits(page)).toBe(true);

      await resize(page, 800);
      f = await box(form);
      s = await box(summary);
      expect(Math.abs(f.y - s.y)).toBeLessThan(1);
      expect(await pageFits(page)).toBe(true);

      for (const width of [700, 340]) {
        await resize(page, width);
        f = await box(form);
        s = await box(summary);
        // The order is read before it is paid for.
        expect(f.y, String(width)).toBeGreaterThanOrEqual(s.y + s.height);
        expect(Math.abs(f.x - s.x), String(width)).toBeLessThan(1);
        expect(await pageFits(page), String(width)).toBe(true);
      }
      // At a phone's width each field has its own row.
      const narrowGiven = await box(page.locator('[data-checkout-field="given"]'));
      const narrowFamily = await box(page.locator('[data-checkout-field="family"]'));
      expect(narrowFamily.y).toBeGreaterThanOrEqual(narrowGiven.y + narrowGiven.height);
    },
    { dir },
  );
}

storyTest(
  "components-blocks-checkout--default",
  "the order stays in view while the form scrolls beside it",
  async (page) => {
    await resize(page, 1280, 600);
    const summary = page.locator(".block-checkout__summary");
    await page.getByRole("button", { name: "Pay $125.28" }).scrollIntoViewIfNeeded();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
    const stuck = await box(summary);
    expect(stuck.y).toBeGreaterThanOrEqual(0);
    expect(stuck.y).toBeLessThan(60);
  },
);

storyTest(
  "components-blocks-checkout--default",
  "each section is a group named by its legend, and a choice's price is part of its name",
  async (page) => {
    const section = page.getByRole("region", { name: "Checkout" });
    await expect(section.getByRole("heading", { level: 1, name: "Checkout" })).toBeVisible();
    for (const name of ["Contact", "Shipping address", "Delivery", "Payment"]) {
      await expect(section.getByRole("group", { name, exact: true })).toBeVisible();
    }
    // The space under a legend is its own padding, so every engine draws it:
    // the fields start where the legend's box ends, and its text ends well above.
    const legendEl = section.locator("legend").nth(1);
    const legend = await box(legendEl);
    const fields = await box(section.locator(".block-checkout__fields").nth(1));
    expect(Math.abs(fields.y - (legend.y + legend.height))).toBeLessThan(1);
    const space = await legendEl.evaluate((el) => parseFloat(getComputedStyle(el).paddingBottom));
    expect(space).toBeGreaterThanOrEqual(12);
    expect(legend.height - space).toBeGreaterThan(16);

    const delivery = section.getByRole("group", { name: "Delivery", exact: true });
    await expect(delivery.getByRole("radio", { name: "Standard, Free" })).not.toBeChecked();
    await expect(
      delivery.getByRole("radio", { name: "Express, $9.00" }),
    ).toHaveAccessibleDescription("Next working day");
    await expect(delivery.getByRole("radio", { name: "Collect from the studio" })).toBeVisible();

    const order = section.getByRole("group", { name: "Order summary" });
    await expect(order.getByRole("heading", { level: 2, name: "Order summary" })).toBeVisible();
    await expect(order.getByText("Quantity: 2")).toBeVisible();
    // No controls in the order: it is read, not edited.
    await expect(order.locator("input, button, select")).toHaveCount(0);
    // The autofill tokens are the fields' own.
    await expect(section.getByLabel("Postal code")).toHaveAttribute(
      "autocomplete",
      "shipping postal-code",
    );

    const results = await new AxeBuilder({ page }).include(".block-checkout").analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  },
);

storyTest(
  "components-blocks-checkout--default",
  "a submit with errors says what is wrong under each control and moves focus to the first",
  async (page) => {
    const section = page.getByRole("region", { name: "Checkout" });
    const email = section.getByLabel("Email");
    await email.fill("rowan");
    await section.getByRole("button", { name: "Pay $125.28" }).click();

    await expect(email).toHaveAttribute("aria-invalid", "true");
    await expect(email).toBeFocused();
    await expect(email).toHaveAccessibleDescription("Enter a valid email address.");
    await expect(section.getByLabel("First name")).toHaveAccessibleDescription(
      "This field is required.",
    );
    await expect(section.getByRole("radiogroup")).toHaveAccessibleDescription("Choose an option.");
    // The country has a default, so it is not wrong.
    await expect(section.getByRole("combobox", { name: "Country" })).not.toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expect(section.locator(".block-checkout__alert")).toHaveCount(0);

    const results = await new AxeBuilder({ page }).include(".block-checkout").analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);

    // Each message leaves as its control changes.
    await email.fill("rowan@example.com");
    await expect(email).not.toHaveAttribute("aria-invalid", "true");
    await expect(section.getByLabel("First name")).toHaveAttribute("aria-invalid", "true");
    await section.getByText("Express, $9.00").click();
    await expect(section.locator(".selection-card-group__error")).toHaveCount(0);
  },
);

storyTest(
  "components-blocks-checkout--default",
  "with the fields filled in, focus goes to the first radio when no delivery is chosen",
  async (page) => {
    const section = page.getByRole("region", { name: "Checkout" });
    await fill(section);
    await section.getByRole("button", { name: "Pay $125.28" }).click();
    await expect(section.getByRole("radio", { name: "Standard, Free" })).toBeFocused();
    await expect(section.locator(".selection-card-group__error")).toHaveText("Choose an option.");
    // An arrow key from there chooses, as in any radio group.
    await page.keyboard.press("ArrowDown");
    await expect(section.getByRole("radio", { name: "Express, $9.00" })).toBeChecked();
    await expect(section.locator(".selection-card-group__error")).toHaveCount(0);
  },
);

storyTest(
  "components-blocks-checkout--default",
  "Enter sends a valid form: the button loads, the fields stay editable, and a failure keeps what was typed",
  async (page) => {
    const section = page.getByRole("region", { name: "Checkout" });
    await fill(section);
    await section.getByText("Standard, Free").click();
    await section.getByLabel("Postal code").press("Enter");

    const button = section.getByRole("button", { name: "Pay $125.28" });
    await expect(button).toHaveAttribute("aria-busy", "true");
    await expect(section.getByLabel("Email")).toBeEnabled();
    await expect(section.getByRole("radio", { name: "Express, $9.00" })).toBeEnabled();

    // The story plays a declined payment.
    const alert = section.locator(".block-checkout__alert").getByRole("alert");
    await expect(alert).toContainText("Your payment did not go through");
    await expect(button).not.toHaveAttribute("aria-busy", "true");
    await expect(section.getByLabel("Email")).toHaveValue("rowan@example.com");
    await expect(section.getByRole("radio", { name: "Standard, Free" })).toBeChecked();
    // The alert sits over the button that was pressed.
    const a = await box(section.locator(".block-checkout__alert"));
    const b = await box(button);
    expect(a.y + a.height).toBeLessThanOrEqual(b.y);
    expect(b.y - (a.y + a.height)).toBeLessThan(80);
  },
);

storyTest(
  "components-blocks-checkout--stacked",
  "is one column held to a reading width, the order over the form",
  async (page) => {
    await resize(page, 1280);
    const summary = await box(page.locator(".block-checkout__summary"));
    const form = await box(page.locator(".block-checkout__form"));
    expect(form.y).toBeGreaterThanOrEqual(summary.y + summary.height);
    expect(Math.abs(form.x - summary.x)).toBeLessThan(1);
    expect(summary.width).toBeLessThanOrEqual(640);
    // A default value chooses the delivery from the start.
    await expect(page.getByRole("radio", { name: "Standard, Free" })).toBeChecked();
    await expect(page.locator(".block-checkout__summary-note")).toHaveText(
      "Gift wrap is free on this order.",
    );
    await resize(page, 340);
    expect(await pageFits(page)).toBe(true);
  },
);

storyTest(
  "components-blocks-checkout--failed",
  "a caller's error shows under its field with the alert, and leaves when the field changes",
  async (page) => {
    const section = page.getByRole("region", { name: "Checkout" });
    const postcode = section.getByLabel("Postal code");
    await expect(postcode).toHaveValue("9720");
    await expect(postcode).toHaveAccessibleDescription("We do not recognise this postal code.");
    await expect(section.getByRole("alert")).toContainText("Your payment did not go through");
    // Shown from the start, so nothing took focus.
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
    await postcode.fill("97201");
    await expect(postcode).not.toHaveAttribute("aria-invalid", "true");
    // The old price in the order is read in words.
    await expect(section.locator(".block-checkout__money s")).toHaveText("Was $80.00$80.00");
  },
);

storyTest(
  "components-blocks-checkout--inverse",
  "an inverse section draws its fields, its cards and its order in the other mode",
  async (page) => {
    const section = page.locator('[data-testid="checkout-inverse"]');
    expect(await section.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
    const input = section.getByLabel("Email");
    expect(await input.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
    await expect(section.getByRole("radio", { name: "Express, $9.00" })).toBeChecked();
  },
);
