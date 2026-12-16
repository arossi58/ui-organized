import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * AuthForm: what a screenshot of it can't show. Where the card and the media
 * sit as the section narrows, what a submit does when a field is wrong and
 * when none is, where focus goes when the caller reports the result, and a
 * code that submits itself.
 */

const SIGN_IN = "components-app-blocks-authform--default";

async function resize(page: Page, width: number, height = 900) {
  await page.setViewportSize({ width, height });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

/** Wait out the colour transitions, so a contrast check reads where they end. */
const settled = (page: Page) =>
  page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null))).then(() => null),
  );

const box = async (locator: Locator) => (await locator.boundingBox())!;
const pageFits = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const focused = (locator: Locator) => locator.evaluate((el) => el === document.activeElement);
const centre = (b: { x: number; width: number }) => b.x + b.width / 2;

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    SIGN_IN,
    `${dir}: centres a card no wider than a form reads at, with the field link on the label's line`,
    async (page) => {
      for (const width of [1280, 700, 340]) {
        await resize(page, width);
        const panel = await box(page.locator(".block-auth-form__panel"));
        expect(Math.abs(centre(panel) - width / 2)).toBeLessThan(1);
        expect(panel.width).toBeLessThanOrEqual(432);
        expect(panel.x).toBeGreaterThanOrEqual(0);

        // The link is on the label's line, at the far end of the control, and
        // clear of the label.
        const cell = page.locator('[data-auth-field="password"]');
        const label = await box(cell.locator(".field__label"));
        const control = await box(cell.locator(".field__control"));
        const link = await box(cell.locator(".block-auth-form__field-link a"));
        expect(link.y + link.height).toBeLessThanOrEqual(control.y + 0.5);
        expect(Math.abs(link.y + link.height / 2 - (label.y + label.height / 2))).toBeLessThan(4);
        if (dir === "rtl") {
          expect(Math.abs(link.x - control.x)).toBeLessThan(1);
          expect(link.x + link.width).toBeLessThanOrEqual(label.x);
        } else {
          expect(Math.abs(link.x + link.width - (control.x + control.width))).toBeLessThan(1);
          expect(label.x + label.width).toBeLessThanOrEqual(link.x);
        }

        // Every control and the button are as wide as the form.
        const form = await box(page.locator(".block-auth-form__form"));
        for (const each of await page
          .locator(".block-auth-form__form .field__control, .block-auth-form__submit .btn")
          .all()) {
          const c = await box(each);
          expect(Math.abs(c.x - form.x)).toBeLessThan(1);
          expect(Math.abs(c.width - form.width)).toBeLessThan(1);
        }
        expect(await pageFits(page)).toBe(true);
      }
    },
    { dir },
  );
}

storyTest(
  SIGN_IN,
  "the field link follows the password in the document, so Tab doesn't pass through it",
  async (page) => {
    const order = await page.evaluate(() => {
      const cell = document.querySelector('[data-auth-field="password"]')!;
      const control = cell.querySelector(".field__control")!;
      const link = cell.querySelector(".block-auth-form__field-link a")!;
      return control.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING;
    });
    expect(order).toBeTruthy();
  },
);

storyTest(
  SIGN_IN,
  "a submit with errors says what is wrong under each field and moves focus to the first",
  async (page) => {
    const section = page.getByRole("region", { name: "Sign in to your account" });
    const email = section.getByLabel("Email");
    const password = section.getByLabel("Password", { exact: true });
    await email.fill("vinny");
    await section.getByRole("button", { name: "Sign in" }).click();

    await expect(email).toHaveAttribute("aria-invalid", "true");
    await expect(email).toBeFocused();
    await expect(email).toHaveAccessibleDescription("Enter a valid email address.");
    await expect(password).toHaveAccessibleDescription("This field is required.");
    await expect(section.locator(".block-auth-form__alert")).toHaveCount(0);
    await settled(page);

    const results = await new AxeBuilder({ page }).include(".block-auth-form").analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);

    // Each message leaves as its field changes.
    await email.fill("vinny@example.com");
    await expect(email).not.toHaveAttribute("aria-invalid", "true");
    await expect(password).toHaveAttribute("aria-invalid", "true");
  },
);

storyTest(
  SIGN_IN,
  "Enter sends a valid form: it loads, then the message takes the form's place and focus",
  async (page) => {
    const section = page.getByRole("region", { name: "Sign in to your account" });
    await section.getByLabel("Email").fill("vinny@example.com");
    await section.getByLabel("Password", { exact: true }).fill("a long passphrase");
    await section.getByText("Keep me signed in").click();
    await expect(section.getByRole("checkbox", { name: "Keep me signed in" })).toBeChecked();
    await section.getByLabel("Password", { exact: true }).press("Enter");

    const button = section.getByRole("button", { name: "Sign in" });
    await expect(button).toHaveAttribute("aria-busy", "true");
    await expect(section.getByLabel("Email")).toBeDisabled();

    const result = section.locator(".block-auth-form__result");
    await expect(result).toHaveAttribute("role", "status");
    await expect(result).toContainText("You are signed in");
    await expect.poll(() => focused(result)).toBe(true);
    await expect(section.locator("form")).toHaveCount(0);
    // The way on stays under the message.
    await expect(section.getByRole("link", { name: "Create an account" })).toBeVisible();
  },
);

storyTest(SIGN_IN, "a failed request raises an alert and keeps what was typed", async (page) => {
  const section = page.getByRole("region", { name: "Sign in to your account" });
  await section.getByLabel("Email").fill("fail@example.com");
  await section.getByLabel("Password", { exact: true }).fill("not the password");
  await section.getByRole("button", { name: "Sign in" }).click();
  await expect(section.getByRole("alert")).toContainText("do not match an account");
  await expect(section.getByLabel("Email")).toHaveValue("fail@example.com");
  await expect(section.getByLabel("Password", { exact: true })).toHaveValue("not the password");
  await expect(section.getByLabel("Email")).toBeEnabled();
});

storyTest(SIGN_IN, "the password's own button shows and hides what was typed", async (page) => {
  const password = page.getByLabel("Password", { exact: true });
  await password.fill("a long passphrase");
  await expect(password).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(password).toHaveAttribute("type", "password");
});

storyTest(
  "components-app-blocks-authform--sign-up",
  "draws the caller's judgement of the password as it is typed, named with its word",
  async (page) => {
    const password = page.getByLabel("Password", { exact: true });
    await expect(page.getByRole("meter")).toHaveCount(0);
    await password.fill("abcdef");
    const meter = page.getByRole("meter", { name: "Password strength: Fair" });
    await expect(meter).toHaveAttribute("aria-valuenow", "2");
    await expect(meter).toHaveAttribute("aria-valuemax", "4");
    const fair = await box(meter.locator(".meter__indicator"));
    await expect(page.locator(".block-auth-form__strength-label")).toHaveText("Fair");

    await password.fill("abcdefghijkl");
    const strong = page.getByRole("meter", { name: "Password strength: Strong" });
    await expect(strong).toHaveAttribute("aria-valuenow", "4");
    await expect
      .poll(async () => (await box(strong.locator(".meter__indicator"))).width)
      .toBeGreaterThan(fair.width);
    // Under the password, and no wider than it.
    const control = await box(page.locator('[data-auth-field="password"] .field__control'));
    const strength = await box(page.locator(".block-auth-form__strength"));
    expect(strength.y).toBeGreaterThanOrEqual(control.y + control.height);
    expect(strength.width).toBeLessThanOrEqual(control.width + 0.5);
  },
);

storyTest(
  "components-app-blocks-authform--reset-password",
  "holds the new password to its length and the second to the first",
  async (page) => {
    const first = page.getByLabel("New password", { exact: true });
    const second = page.getByLabel("Confirm password");
    await first.fill("short");
    await second.fill("shorter");
    await page.getByRole("button", { name: "Save password" }).click();
    await expect(first).toBeFocused();
    await expect(first).toHaveAccessibleDescription("Use 8 or more characters.");
    await expect(second).toHaveAccessibleDescription("The passwords do not match.");

    await first.fill("long enough now");
    await second.fill("long enough now");
    await page.getByRole("button", { name: "Save password" }).click();
    await expect(page.locator(".block-auth-form__result")).toContainText(
      "Your password is changed",
    );
  },
);

storyTest(
  "components-app-blocks-authform--verify",
  "a code submits itself when its last box is filled",
  async (page) => {
    const boxes = page.locator('[data-auth-field="code"] .pin-input__cell');
    await expect(boxes).toHaveCount(6);
    await expect(boxes.first()).toHaveAttribute("autocomplete", "one-time-code");
    await boxes.first().click();
    await page.keyboard.type("12345");
    await expect(page.locator(".block-auth-form__result")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Verify" })).not.toHaveAttribute(
      "aria-busy",
      "true",
    );
    await page.keyboard.type("6");
    const result = page.locator(".block-auth-form__result");
    await expect(result).toContainText("Your address is confirmed");
    await expect.poll(() => focused(result)).toBe(true);
  },
);

storyTest(
  "components-app-blocks-authform--verify",
  "an unfinished code is refused with an alert, and focus goes to its first box",
  async (page) => {
    const boxes = page.locator('[data-auth-field="code"] .pin-input__cell');
    await boxes.first().click();
    await page.keyboard.type("123");
    await page.getByRole("button", { name: "Verify" }).click();
    const error = page.locator('[data-auth-field="code"] .field-error');
    await expect(error).toHaveText("Enter the whole code.");
    await expect(error).toHaveAttribute("role", "alert");
    await expect(boxes.first()).toBeFocused();
    await expect(boxes.first()).toHaveAttribute("aria-invalid", "true");

    await settled(page);
    const results = await new AxeBuilder({ page }).include(".block-auth-form").analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);

    // The second action sits under the boxes, and is not the form's submit.
    const again = page.getByRole("button", { name: "Send a new code" });
    await expect(again).toHaveAttribute("type", "button");
    const last = await box(boxes.last());
    expect((await box(again)).y).toBeGreaterThanOrEqual(last.y + last.height);
  },
);

storyTest(
  "components-app-blocks-authform--verify",
  "a refused code raises the alert and is kept",
  async (page) => {
    const boxes = page.locator('[data-auth-field="code"] .pin-input__cell');
    await boxes.first().click();
    await page.keyboard.type("000000");
    await expect(page.locator(".block-auth-form__alert").getByRole("alert")).toContainText(
      "That code is not right",
    );
    await expect(boxes.first()).toHaveValue("0");
    await expect(boxes.last()).toHaveValue("0");
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-app-blocks-authform--split",
    `${dir}: sets the media beside the form from md, and draws none below it`,
    async (page) => {
      await resize(page, 1280);
      const main = page.locator(".block-auth-form__main");
      const media = page.locator(".block-auth-form__media");
      let a = await box(main);
      const b = await box(media);
      if (dir === "rtl") expect(b.x + b.width).toBeLessThanOrEqual(a.x);
      else expect(a.x + a.width).toBeLessThanOrEqual(b.x);
      expect(Math.abs(a.width - b.width)).toBeLessThan(1);
      // The picture fills its panel, and the panel is as tall as the form's column.
      expect(Math.abs(a.height - b.height)).toBeLessThan(1);
      const img = await box(media.locator("img"));
      expect(Math.abs(img.width - b.width)).toBeLessThan(1);
      expect(Math.abs(img.height - b.height)).toBeLessThan(1);
      // No card around a form that has a panel beside it.
      await expect(page.locator(".block-auth-form__panel.card")).toHaveCount(0);
      expect(await pageFits(page)).toBe(true);

      for (const width of [700, 340]) {
        await resize(page, width);
        await expect(media).toBeHidden();
        a = await box(main);
        expect(a.x).toBeGreaterThanOrEqual(0);
        expect(a.x + a.width).toBeLessThanOrEqual(width);
        expect(await pageFits(page)).toBe(true);
      }
    },
    { dir },
  );
}

storyTest(
  "components-app-blocks-authform--split-media-start",
  "mediaPosition start puts the media before the form",
  async (page) => {
    await resize(page, 1280);
    const main = await box(page.locator(".block-auth-form__main"));
    const media = await box(page.locator(".block-auth-form__media"));
    expect(media.x + media.width).toBeLessThanOrEqual(main.x);
  },
);

storyTest(
  "components-app-blocks-authform--fill",
  "fill makes the section as tall as the window, with the card in its middle",
  async (page) => {
    await resize(page, 1280, 1000);
    const section = await box(page.locator('[data-testid="auth-fill"]'));
    expect(section.height).toBeGreaterThanOrEqual(1000);
    const panel = await box(page.locator(".block-auth-form__panel"));
    expect(Math.abs(panel.y + panel.height / 2 - (section.y + section.height / 2))).toBeLessThan(1);

    // A window shorter than the card: the card is whole, and clear of the edges.
    await resize(page, 1280, 320);
    const tall = await box(page.locator('[data-testid="auth-fill"]'));
    const card = await box(page.locator(".block-auth-form__panel"));
    expect(card.y).toBeGreaterThanOrEqual(tall.y + 31.5);
    expect(card.y + card.height).toBeLessThanOrEqual(tall.y + tall.height - 31.5);
  },
);

storyTest(
  "components-app-blocks-authform--inverse",
  "an inverse section draws its card and its fields in the other mode",
  async (page) => {
    const section = page.locator('[data-testid="auth-inverse"]');
    expect(await section.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
    const input = section.getByLabel("Email");
    expect(await input.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
    // The divider's word is read: a labelled divider is not a separator.
    await expect(section.locator(".block-auth-form__providers .divider")).toHaveText("or");
    await expect(section.getByRole("separator")).toHaveCount(0);
  },
);
