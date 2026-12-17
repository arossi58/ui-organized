import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";
import { expectFocusWithin, storyTest } from "../shared/interaction";

/**
 * Contact: what a screenshot of it can't show. Where the form sits as the
 * section narrows, what a submit does when a field is wrong and when none is,
 * where focus goes when the caller reports the result, and the same form in a
 * dialog that is only there while open.
 */

async function resize(page: Page, width: number, height = 900) {
  await page.setViewportSize({ width, height });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

const box = async (locator: Locator) => (await locator.boundingBox())!;
const pageFits = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const focused = (locator: Locator) => locator.evaluate((el) => el === document.activeElement);

async function fill(scope: Locator, message = "Could you tell me more?") {
  await scope.getByLabel("Name").fill("  Vinny Rossi ");
  await scope.getByLabel("Email").fill("vinny@example.com");
  await scope.getByLabel("Message").fill(message);
}

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-contact--default",
    `${dir}: sets the intro beside the form from md, and stacks them below it, form last`,
    async (page) => {
      await resize(page, 1280);
      const intro = page.locator(".block-contact__intro");
      const panel = page.locator(".block-contact__panel");
      let a = await box(intro);
      let b = await box(panel);
      if (dir === "rtl") expect(b.x + b.width).toBeLessThanOrEqual(a.x);
      else expect(a.x + a.width).toBeLessThanOrEqual(b.x);
      expect(Math.abs(a.y - b.y)).toBeLessThan(1);
      // Two half-width fields share a row; nothing is wider than the form.
      const name = await box(page.locator('[data-contact-field="name"]'));
      const email = await box(page.locator('[data-contact-field="email"]'));
      expect(Math.abs(name.y - email.y)).toBeLessThan(1);
      expect(Math.abs(name.width - email.width)).toBeLessThan(1);
      const form = await box(page.locator(".block-contact__form"));
      for (const control of await page.locator(".block-contact__form .field__control").all()) {
        const c = await box(control);
        expect(c.x).toBeGreaterThanOrEqual(form.x - 0.5);
        expect(c.x + c.width).toBeLessThanOrEqual(form.x + form.width + 0.5);
      }
      expect(await pageFits(page)).toBe(true);

      await resize(page, 800);
      a = await box(intro);
      b = await box(panel);
      expect(Math.abs(a.y - b.y)).toBeLessThan(1);

      for (const width of [700, 340]) {
        await resize(page, width);
        a = await box(intro);
        b = await box(panel);
        expect(b.y).toBeGreaterThanOrEqual(a.y + a.height);
        expect(Math.abs(a.x - b.x)).toBeLessThan(1);
        expect(await pageFits(page)).toBe(true);
      }
      // At a phone's width each field has its own row.
      const narrowName = await box(page.locator('[data-contact-field="name"]'));
      const narrowEmail = await box(page.locator('[data-contact-field="email"]'));
      expect(narrowEmail.y).toBeGreaterThanOrEqual(narrowName.y + narrowName.height);
    },
    { dir },
  );
}

storyTest(
  "components-blocks-contact--default",
  "a submit with errors says what is wrong under each field and moves focus to the first",
  async (page) => {
    const section = page.getByRole("region", { name: "Talk to the team" });
    const name = section.getByLabel("Name");
    const email = section.getByLabel("Email");
    await email.fill("vinny");
    await section.getByRole("button", { name: "Send message" }).click();

    await expect(name).toHaveAttribute("aria-invalid", "true");
    await expect(name).toBeFocused();
    await expect(name).toHaveAccessibleDescription("This field is required.");
    await expect(email).toHaveAccessibleDescription("Enter a valid email address.");
    await expect(section.getByLabel("Message")).toHaveAttribute("aria-invalid", "true");
    // Not required, so not wrong.
    await expect(section.getByRole("combobox", { name: "Team size" })).not.toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expect(section.locator(".block-contact__alert")).toHaveCount(0);

    const results = await new AxeBuilder({ page }).include(".block-contact").analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);

    // Each message leaves as its field changes.
    await name.fill("R");
    await expect(name).not.toHaveAttribute("aria-invalid", "true");
    await expect(email).toHaveAttribute("aria-invalid", "true");
  },
);

storyTest(
  "components-blocks-contact--default",
  "Enter sends a valid form: it loads, then resets with focus on the message that says so",
  async (page) => {
    const section = page.getByRole("region", { name: "Talk to the team" });
    await section.getByText("Support", { exact: true }).click();
    await fill(section);
    await section.getByLabel("Email").press("Enter");

    const button = section.getByRole("button", { name: "Send message" });
    await expect(button).toHaveAttribute("aria-busy", "true");
    await expect(section.getByLabel("Name")).toBeDisabled();
    await expect(section.getByLabel("Message")).toBeDisabled();

    const status = section.locator(".block-contact__alert");
    await expect(status).toHaveAttribute("role", "status");
    await expect(status).toContainText("Message sent");
    await expect.poll(() => focused(status)).toBe(true);
    await expect(button).not.toHaveAttribute("aria-busy", "true");
    await expect(section.getByLabel("Name")).toBeEnabled();
    await expect(section.getByLabel("Name")).toHaveValue("");
    await expect(section.getByLabel("Message")).toHaveValue("");
    // The topic goes back to the first too.
    await expect(section.getByRole("radio", { name: "Sales" })).toBeChecked();
  },
);

storyTest(
  "components-blocks-contact--default",
  "a failed send raises an alert and keeps what was typed",
  async (page) => {
    const section = page.getByRole("region", { name: "Talk to the team" });
    await fill(section, "Please fail this one.");
    await section.getByRole("button", { name: "Send message" }).click();
    const alert = section.getByRole("alert");
    await expect(alert).toContainText("Your message was not sent");
    await expect(section.locator(".block-contact__alert")).not.toHaveAttribute("role", "status");
    await expect(section.getByLabel("Name")).toHaveValue("  Vinny Rossi ");
    await expect(section.getByLabel("Message")).toHaveValue("Please fail this one.");
    await expect(section.getByLabel("Message")).toBeEnabled();
  },
);

storyTest(
  "components-blocks-contact--default",
  "the honeypot is on the page and out of reach",
  async (page) => {
    const trap = page.locator(".block-contact__trap");
    await expect(trap).toHaveAttribute("aria-hidden", "true");
    const input = trap.locator("input");
    await expect(input).toHaveAttribute("tabindex", "-1");
    await expect(input).toHaveAttribute("autocomplete", "off");
    const size = await box(trap);
    expect(size.width).toBeLessThanOrEqual(1);
    expect(size.height).toBeLessThanOrEqual(1);
    await expect(page.getByRole("textbox")).toHaveCount(3);
  },
);

storyTest(
  "components-blocks-contact--stacked",
  "centres one column: heading, form, then the methods in a row under it",
  async (page) => {
    await resize(page, 1280);
    const centre = (b: { x: number; width: number }) => b.x + b.width / 2;
    const header = await box(page.locator(".section-header"));
    const panel = await box(page.locator(".block-contact__panel"));
    const methods = await box(page.locator(".block-contact__methods"));
    expect(Math.abs(centre(panel) - 640)).toBeLessThan(1);
    expect(Math.abs(centre(methods) - 640)).toBeLessThan(1);
    expect(panel.width).toBeLessThanOrEqual(576);
    expect(panel.y).toBeGreaterThanOrEqual(header.y + header.height);
    expect(methods.y).toBeGreaterThanOrEqual(panel.y + panel.height);
    const [first, second] = await page.locator(".block-contact__method").all();
    expect(Math.abs((await box(first!)).y - (await box(second!)).y)).toBeLessThan(1);

    await resize(page, 340);
    const [one, two] = await page.locator(".block-contact__method").all();
    expect((await box(two!)).y).toBeGreaterThanOrEqual(
      (await box(one!)).y + (await box(one!)).height,
    );
    expect(await pageFits(page)).toBe(true);
  },
);

storyTest(
  "components-blocks-contact--cards",
  "sets the methods in a row of cards of one height over the form, and one a row on a phone",
  async (page) => {
    await resize(page, 1280);
    const cards = page.locator(".block-contact__card");
    await expect(cards).toHaveCount(3);
    const wide = await Promise.all((await cards.all()).map(box));
    expect(new Set(wide.map((b) => Math.round(b.y))).size).toBe(1);
    expect(new Set(wide.map((b) => Math.round(b.height))).size).toBe(1);
    const panel = await box(page.locator(".block-contact__panel"));
    expect(panel.y).toBeGreaterThanOrEqual(wide[0]!.y + wide[0]!.height);
    // Each method is a heading under the section's.
    await expect(page.getByRole("heading", { level: 3, name: "Email" })).toBeVisible();

    await resize(page, 340);
    const narrow = await Promise.all((await cards.all()).map(box));
    expect(new Set(narrow.map((b) => Math.round(b.x))).size).toBe(1);
    expect(await pageFits(page)).toBe(true);
  },
);

storyTest(
  "components-blocks-contact--inverse",
  "an inverse section draws its fields and its methods in the other mode",
  async (page) => {
    const section = page.locator('[data-testid="contact-inverse"]');
    expect(await section.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
    const input = section.getByLabel("Name");
    expect(await input.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
  },
);

storyTest(
  "components-blocks-contact--in-dialog",
  "renders no dialog until its button is pressed, then a named one holding the form",
  async (page) => {
    await expect(page.locator(".block-contact-dialog")).toHaveCount(0);
    await expect(page.locator("form")).toHaveCount(0);
    const trigger = page.getByRole("button", { name: "Contact sales" });
    await expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Contact sales" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await expect(dialog).toHaveAccessibleDescription(
      "Tell us about your team, and we will be in touch.",
    );
    await expectFocusWithin(page, ".block-contact-dialog");
    // Nothing in it is wider than it.
    const popup = await box(dialog);
    for (const control of await dialog.locator(".field__control").all()) {
      const c = await box(control);
      expect(c.x + c.width).toBeLessThanOrEqual(popup.x + popup.width);
    }
    const results = await new AxeBuilder({ page }).include(".block-contact-dialog").analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  },
);

storyTest(
  "components-blocks-contact--in-dialog",
  "validates and sends as the section does, and stays open until it is closed",
  async (page) => {
    const trigger = page.getByRole("button", { name: "Contact sales" });
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Contact sales" });
    await expectFocusWithin(page, ".block-contact-dialog");

    await dialog.getByRole("button", { name: "Send message" }).click();
    await expect(dialog.getByLabel("Name")).toBeFocused();
    await expect(dialog.getByLabel("Name")).toHaveAccessibleDescription("This field is required.");

    await fill(dialog);
    await dialog.getByRole("button", { name: "Send message" }).click();
    const status = dialog.locator(".block-contact__alert");
    await expect(status).toContainText("Message sent");
    await expect.poll(() => focused(status)).toBe(true);
    // Sent, and still open: closing it is the caller's, or the reader's.
    await expect(dialog).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.locator(".block-contact-dialog")).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  },
);
