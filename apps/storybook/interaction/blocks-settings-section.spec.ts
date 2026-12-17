import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * SettingsSection: what a screenshot of it can't show. Where the heading sits
 * as the section itself narrows, what the footer says and allows as the caller
 * moves `status`, and what saving from the keyboard does.
 */

const DEFAULT = "components-app-blocks-settingssection--default";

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

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    DEFAULT,
    `${dir}: sets the heading beside the controls once the section is 45rem wide, and above them narrower`,
    async (page) => {
      await resize(page, 1280);
      const header = page.locator(".block-settings-section__header");
      const main = page.locator(".block-settings-section__main");
      let h = await box(header);
      let m = await box(main);
      if (dir === "rtl") expect(m.x + m.width).toBeLessThanOrEqual(h.x);
      else expect(h.x + h.width).toBeLessThanOrEqual(m.x);
      expect(Math.abs(h.y - m.y)).toBeLessThan(1);
      // The controls have the wider column.
      expect(m.width).toBeGreaterThan(h.width * 1.8);
      // Nothing is wider than its column: the textarea included.
      for (const control of await main.locator(".field__control, textarea").all()) {
        const c = await box(control);
        expect(c.x).toBeGreaterThanOrEqual(m.x - 0.5);
        expect(c.x + c.width).toBeLessThanOrEqual(m.x + m.width + 0.5);
      }
      // The buttons end the footer.
      const save = await box(page.getByRole("button", { name: "Save changes" }));
      if (dir === "rtl") expect(Math.abs(save.x - m.x)).toBeLessThan(1);
      else expect(Math.abs(save.x + save.width - (m.x + m.width))).toBeLessThan(1);
      expect(await pageFits(page)).toBe(true);

      // The story's frame pads the page by 2rem a side: 784px of window is a
      // section of exactly 45rem, and one pixel less is under it.
      await resize(page, 784);
      h = await box(header);
      m = await box(main);
      expect(Math.abs(h.y - m.y)).toBeLessThan(1);

      for (const width of [783, 340]) {
        await resize(page, width);
        h = await box(header);
        m = await box(main);
        expect(m.y).toBeGreaterThanOrEqual(h.y + h.height);
        expect(Math.abs(h.x - m.x)).toBeLessThan(1);
        expect(Math.abs(h.width - m.width)).toBeLessThan(1);
        expect(await pageFits(page)).toBe(true);
      }
    },
    { dir },
  );
}

storyTest(
  DEFAULT,
  "the footer follows the caller's status: nothing to save, unsaved, saving, saved",
  async (page) => {
    const section = page.getByRole("region", { name: "Profile" });
    const save = section.getByRole("button", { name: "Save changes" });
    const cancel = section.getByRole("button", { name: "Cancel" });
    const status = section.getByRole("status");
    await expect(save).toBeDisabled();
    await expect(cancel).toBeDisabled();
    // There from the start, and empty: a line is news when it arrives.
    await expect(status).toHaveText("");
    await expect(section.getByRole("alert")).toHaveText("");

    await section.getByLabel("Full name").fill("Vinny Rossi-Soprano");
    await expect(status).toHaveText("You have unsaved changes.");
    await expect(save).toBeEnabled();
    await expect(cancel).toBeEnabled();

    // The buttons fade from disabled to enabled: read the colours they end on.
    await settled(page);
    const results = await new AxeBuilder({ page }).include(".block-settings-section").analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);

    // From the keyboard: Safari doesn't focus a button it is clicked on.
    await save.focus();
    await page.keyboard.press("Enter");
    // Busy, not disabled: the button keeps its focus.
    await expect(save).toHaveAttribute("aria-busy", "true");
    await expect(save).toBeFocused();
    await expect(cancel).toBeDisabled();
    await expect(status).toHaveText("");

    await expect(status).toHaveText("Your changes are saved.");
    await expect(save).not.toHaveAttribute("aria-busy", "true");
    await expect(save).toBeEnabled();
    await expect(save).toBeFocused();
    await expect(cancel).toBeDisabled();
  },
);

storyTest(DEFAULT, "Enter in a field saves, through the section's form", async (page) => {
  const section = page.getByRole("region", { name: "Profile" });
  const name = section.getByLabel("Full name");
  await name.fill("Vinny Rossi-Soprano");
  await name.press("Enter");
  await expect(section.getByRole("button", { name: "Save changes" })).toHaveAttribute(
    "aria-busy",
    "true",
  );
  await expect(section.getByRole("status")).toHaveText("Your changes are saved.");
});

storyTest(DEFAULT, "a failed save is said at once, and can be tried again", async (page) => {
  const section = page.getByRole("region", { name: "Profile" });
  await section.getByLabel("Full name").fill("Fail this one");
  await section.getByRole("button", { name: "Save changes" }).click();
  const alert = section.getByRole("alert");
  await expect(alert).toHaveText("We could not save your changes. Try again.");
  await expect(section.getByRole("status")).toHaveText("");
  await expect(section.getByRole("button", { name: "Save changes" })).toBeEnabled();
  await expect(section.getByRole("button", { name: "Cancel" })).toBeEnabled();
  // What was typed stays: the controls are the caller's.
  await expect(section.getByLabel("Full name")).toHaveValue("Fail this one");
});

storyTest(DEFAULT, "reset hands the values back to the caller", async (page) => {
  const section = page.getByRole("region", { name: "Profile" });
  await section.getByLabel("Full name").fill("Someone else");
  await section.getByRole("button", { name: "Cancel" }).click();
  await expect(section.getByLabel("Full name")).toHaveValue("Vinny Rossi");
  await expect(section.getByRole("status")).toHaveText("");
  await expect(section.getByRole("button", { name: "Save changes" })).toBeDisabled();
});

storyTest(
  "components-app-blocks-settingssection--in-card",
  "a card holds the same layout, and steps by its own width",
  async (page) => {
    await resize(page, 1280);
    const section = page.locator('[data-testid="settings-card"]');
    const card = section.locator(".block-settings-section__layout");
    await expect(card).toHaveClass(/\bcard\b/);
    let h = await box(section.locator(".block-settings-section__header"));
    let m = await box(section.locator(".block-settings-section__main"));
    expect(h.x + h.width).toBeLessThanOrEqual(m.x);
    const c = await box(card);
    expect(h.x - c.x).toBeGreaterThanOrEqual(24);
    expect(c.x + c.width - (m.x + m.width)).toBeGreaterThanOrEqual(24);

    await resize(page, 340);
    h = await box(section.locator(".block-settings-section__header"));
    m = await box(section.locator(".block-settings-section__main"));
    expect(m.y).toBeGreaterThanOrEqual(h.y + h.height);
    expect(await pageFits(page)).toBe(true);
  },
);

storyTest(
  "components-app-blocks-settingssection--stacked",
  "stacked keeps the heading above the controls at any width, its actions beside it",
  async (page) => {
    await resize(page, 1280);
    const section = page.locator('[data-testid="settings-stacked"]');
    const h = await box(section.locator(".block-settings-section__header"));
    const m = await box(section.locator(".block-settings-section__main"));
    expect(m.y).toBeGreaterThanOrEqual(h.y + h.height);
    expect(Math.abs(h.width - m.width)).toBeLessThan(1);
    const heading = await box(section.locator(".block-settings-section__heading"));
    const actions = await box(section.locator(".block-settings-section__actions"));
    expect(heading.x + heading.width).toBeLessThanOrEqual(actions.x);
    expect(Math.abs(actions.x + actions.width - (h.x + h.width))).toBeLessThan(1);

    // The caller's note starts the footer, over the status line, and the buttons end it.
    const note = await box(section.locator(".block-settings-section__footer-content"));
    const status = await box(section.getByRole("status"));
    const buttons = await box(section.locator(".block-settings-section__buttons"));
    expect(status.y).toBeGreaterThanOrEqual(note.y + note.height);
    expect(note.x + note.width).toBeLessThanOrEqual(buttons.x);

    // On a phone the actions go under the heading, and the buttons under the note.
    await resize(page, 340);
    const narrowHeading = await box(section.locator(".block-settings-section__heading"));
    const narrowActions = await box(section.locator(".block-settings-section__actions"));
    expect(narrowActions.y).toBeGreaterThanOrEqual(narrowHeading.y + narrowHeading.height);
    const narrowNote = await box(section.locator(".block-settings-section__note"));
    const narrowButtons = await box(section.locator(".block-settings-section__buttons"));
    expect(narrowButtons.y).toBeGreaterThanOrEqual(narrowNote.y + narrowNote.height);
    expect(await pageFits(page)).toBe(true);
  },
);

storyTest(
  "components-app-blocks-settingssection--statuses",
  "an empty status line takes no room, and an error is in the error colour",
  async (page) => {
    const saving = page.locator('[data-testid="settings-saving"]');
    for (const line of await saving.locator(".block-settings-section__status").all()) {
      expect((await box(line)).height).toBe(0);
    }
    const failed = page.locator('[data-testid="settings-error"]');
    const colours = await failed.evaluate((el) => {
      const colour = (selector: string) => getComputedStyle(el.querySelector(selector)!).color;
      return {
        error: colour(".block-settings-section__status--error"),
        text: colour(".block-settings-section__description"),
      };
    });
    expect(colours.error).not.toBe(colours.text);
    await expect(failed.getByRole("alert")).toHaveText(
      "We could not save your changes. Try again.",
    );
  },
);

storyTest(
  "components-app-blocks-settingssection--danger",
  "a danger section is a card in the error colour with the caller's action and no save footer",
  async (page) => {
    const section = page.getByRole("region", { name: "Delete this workspace" });
    await expect(section.getByRole("button")).toHaveCount(1);
    await expect(section.getByRole("button", { name: "Delete workspace" })).toBeVisible();
    await expect(section.locator("[role=status], [role=alert]")).toHaveCount(0);
    const borders = await page.evaluate(() => {
      const danger = document.querySelector(".block-settings-section--danger .card")!;
      const probe = document.createElement("div");
      probe.style.border = "1px solid var(--color-border-primary)";
      document.body.append(probe);
      const plain = getComputedStyle(probe).borderTopColor;
      probe.remove();
      return { danger: getComputedStyle(danger).borderTopColor, plain };
    });
    expect(borders.danger).not.toBe(borders.plain);
  },
);
