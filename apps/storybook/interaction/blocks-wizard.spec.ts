import { expect, test, type Locator, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * Wizard: what a screenshot cannot show.
 *
 * - The forward button, and Enter in a field, ask `validateStep` and move only
 *   when it passes; Back never asks.
 * - After each change focus is on the new step's title, and a polite live
 *   region says which step it is.
 * - A linear indicator goes back and never forwards; a free one goes anywhere.
 * - `sidebar` sets the indicator beside the form on a wide section and above
 *   it on a phone, where the indicator keeps its numbers and hides its titles.
 * - Right to left, the indicator keeps to the start edge and the buttons to the end.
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

const stepTitle = (page: Page) => page.locator(".block-wizard__step-title");
const step = (page: Page, name: string | RegExp) => page.getByRole("tab", { name });
const forward = (page: Page) => page.locator(".block-wizard__buttons button[type='submit']");
const back = (page: Page) => page.getByRole("button", { name: "Back" });

async function fillAccount(page: Page) {
  await page.getByLabel("Work email").fill("vinny@example.com");
  await page.getByLabel("Full name").fill("Vinny Rossi");
}

storyTest(
  "components-blocks-wizard--default",
  "the forward button stays put until the step's fields pass, then moves and says so",
  async (page) => {
    const status = page.getByRole("status");
    await expect(status).toHaveText("");
    await expect(back(page)).toHaveCount(0);

    await forward(page).click();
    await expect(stepTitle(page)).toHaveText("Your account");
    await expect(page.getByText("Enter your work email.")).toBeVisible();
    await expect(status).toHaveText("");

    await fillAccount(page);
    await forward(page).click();
    await expect(stepTitle(page)).toHaveText("Your workspace");
    await expect(stepTitle(page)).toBeFocused();
    await expect(status).toHaveText("Step 2 of 3: Your workspace");
    await expect(step(page, /Your workspace/)).toHaveAttribute("aria-selected", "true");
    // Only the current step's fields are in the document.
    await expect(page.getByLabel("Work email")).toHaveCount(0);
    await expect(page.getByLabel("Workspace name")).toBeVisible();
  },
);

storyTest(
  "components-blocks-wizard--default",
  "Enter in a field is the forward button, and the last step completes",
  async (page) => {
    await fillAccount(page);
    await page.getByLabel("Full name").press("Enter");
    await expect(stepTitle(page)).toHaveText("Your workspace");

    await page.getByLabel("Workspace name").fill("Field notes");
    await page.getByLabel("Workspace name").press("Enter");
    await expect(stepTitle(page)).toHaveText("Review");
    await expect(forward(page)).toHaveText("Create workspace");
    await expect(page.getByText("vinny@example.com")).toBeVisible();

    await forward(page).click();
    await expect(page.getByTestId("wizard-done")).toBeVisible();
    await expect(stepTitle(page)).toHaveText("Review");
  },
);

storyTest(
  "components-blocks-wizard--default",
  "Back never asks, and the answers a caller holds are there on the way back",
  async (page) => {
    await fillAccount(page);
    await forward(page).click();
    await expect(stepTitle(page)).toHaveText("Your workspace");
    // The workspace has no name, which would stop the way forwards.
    await back(page).click();
    await expect(stepTitle(page)).toHaveText("Your account");
    await expect(stepTitle(page)).toBeFocused();
    await expect(page.getByRole("status")).toHaveText("Step 1 of 3: Your account");
    await expect(page.getByLabel("Work email")).toHaveValue("vinny@example.com");
    await expect(back(page)).toHaveCount(0);
  },
);

storyTest(
  "components-blocks-wizard--sidebar",
  "a linear indicator goes back to an earlier step and never jumps ahead",
  async (page) => {
    await expect(stepTitle(page)).toHaveText("Invite your team");
    const review = step(page, "Review");
    await expect(review).toHaveAttribute("aria-disabled", "true");
    await expect(step(page, /Your account/)).not.toHaveAttribute("aria-disabled", "true");
    // Not `click()`: Playwright waits out `aria-disabled`, and the point is what a press does.
    await review.dispatchEvent("click");
    await expect(stepTitle(page)).toHaveText("Invite your team");

    await step(page, /Your account/).click();
    await expect(stepTitle(page)).toHaveText("Your account");
    await expect(stepTitle(page)).toBeFocused();
    await expect(step(page, /Your workspace/)).toHaveAttribute("aria-disabled", "true");
  },
);

storyTest(
  "components-blocks-wizard--sidebar",
  "an optional step says so in the indicator, and the footer slot sits beside the buttons",
  async (page) => {
    await resize(page, WIDE);
    await expect(step(page, /Invite your team/)).toContainText("Optional");
    const exit = await box(page.getByRole("button", { name: "Save and exit" }));
    const buttons = await box(page.locator(".block-wizard__buttons"));
    expect(exit.x + exit.width).toBeLessThanOrEqual(buttons.x);
    expect(Math.abs(exit.y + exit.height / 2 - (buttons.y + buttons.height / 2))).toBeLessThan(2);
  },
);

storyTest(
  "components-blocks-wizard--any-order",
  "a free indicator jumps ahead and back",
  async (page) => {
    await expect(stepTitle(page)).toHaveText("Your workspace");
    await expect(page.locator(".steps__trigger[aria-disabled]")).toHaveCount(0);
    await step(page, "Review").click();
    await expect(stepTitle(page)).toHaveText("Review");
    await expect(page.getByRole("status")).toHaveText("Step 4 of 4: Review");
    await expect(forward(page)).toHaveText("Save changes");
    await step(page, /Your account/).click();
    await expect(stepTitle(page)).toHaveText("Your account");
  },
);

storyTest(
  "components-blocks-wizard--any-order",
  "the tab order runs through the indicator, the fields, then the buttons",
  async (page) => {
    // See WEBKIT_TAB_ORDER: Safari's default tab order skips buttons.
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    await step(page, "Review").focus();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Workspace name")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Web address")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(back(page)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(forward(page)).toBeFocused();
  },
);

storyTest(
  "components-blocks-wizard--sidebar",
  "the indicator sits beside the form on a wide section and above it on a phone",
  async (page) => {
    await resize(page, WIDE);
    let steps = await box(page.locator(".block-wizard__steps"));
    let form = await box(page.locator(".block-wizard__form"));
    expect(steps.x + steps.width).toBeLessThanOrEqual(form.x);
    // Down the side: each step under the one before.
    const ys = await page
      .locator(".steps__trigger")
      .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().y)));
    expect([...ys].sort((a, b) => a - b)).toEqual(ys);
    expect(new Set(ys).size).toBe(4);
    await expect(page.locator(".steps__title").first()).toBeVisible();

    await resize(page, NARROW);
    steps = await box(page.locator(".block-wizard__steps"));
    form = await box(page.locator(".block-wizard__form"));
    expect(form.y).toBeGreaterThanOrEqual(steps.y + steps.height);
    // Across the top, numbers only: the titles are clipped to a pixel, and still named.
    const rows = await page
      .locator(".steps__trigger")
      .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().y)));
    expect(new Set(rows).size).toBe(1);
    const title = await box(page.locator(".steps__text").first());
    expect(title.width).toBeLessThanOrEqual(1);
    await expect(step(page, /Your account/)).toHaveCount(1);
    // The page never scrolls sideways.
    const sizes = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(sizes.scroll).toBeLessThanOrEqual(sizes.client);
  },
);

storyTest(
  "components-blocks-wizard--last-step",
  "a wide indicator keeps every title on one line, and no rule trails off the last step",
  async (page) => {
    await resize(page, WIDE);
    const heights = await page
      .locator(".steps__title")
      .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().height)));
    expect(new Set(heights).size).toBe(1);
    await expect(page.locator(".steps__item:last-child .steps__separator")).toBeHidden();
    // Centred: the form's middle is the section's.
    const section = await box(page.locator('[data-testid="wizard-last"]'));
    const form = await box(page.locator(".block-wizard__form"));
    expect(Math.abs(form.x + form.width / 2 - (section.x + section.width / 2))).toBeLessThan(1);
  },
);

storyTest(
  "components-blocks-wizard--inverse",
  "an inverse section draws its indicator, fields and buttons in the other mode",
  async (page) => {
    const section = page.locator('[data-testid="wizard-inverse"]');
    expect(await section.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
    const field = page.getByLabel("Workspace name");
    expect(await field.evaluate((el) => getComputedStyle(el).colorScheme)).toBe("dark");
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-wizard--sidebar",
    `${dir}: the indicator keeps to the start edge and the buttons to the end`,
    async (page) => {
      await resize(page, WIDE);
      const steps = await box(page.locator(".block-wizard__steps"));
      const form = await box(page.locator(".block-wizard__form"));
      const buttons = await box(page.locator(".block-wizard__buttons"));
      if (dir === "rtl") {
        expect(form.x + form.width).toBeLessThanOrEqual(steps.x);
        expect(Math.abs(buttons.x - form.x)).toBeLessThan(1);
      } else {
        expect(steps.x + steps.width).toBeLessThanOrEqual(form.x);
        expect(Math.abs(buttons.x + buttons.width - (form.x + form.width))).toBeLessThan(1);
      }
    },
    { dir },
  );
}
