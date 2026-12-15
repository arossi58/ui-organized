import { expect, test, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * CookieConsent: what a static screenshot cannot show.
 *
 * - The banner is a region that leaves the page usable, and positions nothing
 *   itself. Reject and accept are the same size and colour, side by side.
 * - Each of the three saves hands back the right choices and closes the block.
 * - Customize opens the switches in a dialog; closing it without saving
 *   returns to the banner, focus on the customize button.
 * - The dialog variant can't be dismissed: only a choice closes it.
 * - Narrow, the banner stacks its text over buttons that fill the row.
 */

const BANNER = "components-blocks-cookieconsent--default";
const DIALOG = "components-blocks-cookieconsent--dialog";

async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

const banner = (page: Page) => page.getByRole("region", { name: "Cookie consent" });
const saved = (page: Page, id: string) => page.locator(`[data-testid="${id}-saved"]`);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    BANNER,
    `sets its buttons beside the text, reject and accept alike at the end edge (${dir})`,
    async (page) => {
      const layout = await page.locator('[data-testid="consent-banner"]').evaluate((root) => {
        const box = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
        const [reject, accept] = [
          ...root.querySelectorAll<HTMLElement>(".block-cookie-consent__choices > button"),
        ];
        const r = reject!.getBoundingClientRect();
        const a = accept!.getBoundingClientRect();
        const strip = root.getBoundingClientRect();
        const style = (el: HTMLElement) => {
          const s = getComputedStyle(el);
          return [s.backgroundColor, s.color, s.fontSize, s.fontWeight, s.borderColor].join("|");
        };
        return {
          beside:
            Math.abs(
              box(".block-cookie-consent__text").top - box(".block-cookie-consent__actions").top,
            ) < 40,
          textBeforeActions:
            box(".block-cookie-consent__text").left < box(".block-cookie-consent__actions").left,
          sameSize: Math.abs(r.width - a.width) < 0.5 && r.height === a.height,
          sameLook: style(reject!) === style(accept!),
          sameRow: r.top === a.top,
          rejectFirst: r.left < a.left,
          acceptAtEnd: Math.round(Math.min(strip.right - a.right, a.left - strip.left)),
          position: getComputedStyle(root).position,
        };
      });
      expect(layout.beside).toBe(true);
      expect(layout.textBeforeActions).toBe(dir === "ltr");
      expect(layout.sameSize).toBe(true);
      expect(layout.sameLook).toBe(true);
      expect(layout.sameRow).toBe(true);
      expect(layout.rejectFirst).toBe(dir === "ltr");
      // The panel's padding, and its border.
      expect(layout.acceptAtEnd).toBe(17);
      // Pinned by the story's own CSS, as a page would pin it.
      expect(layout.position).toBe("absolute");
    },
    { dir },
  );
}

storyTest(BANNER, "positions nothing itself, and is raised off the page", async (page) => {
  const style = await page.locator('[data-testid="consent-banner"]').evaluate((el) => {
    const own = el.style.position;
    el.style.position = "";
    const s = getComputedStyle(el);
    const result = { position: s.position, shadow: s.boxShadow !== "none", radius: s.borderRadius };
    el.style.position = own;
    return result;
  });
  expect(style).toEqual({ position: "static", shadow: true, radius: "12px" });
});

storyTest(BANNER, "leaves the page behind it usable", async (page) => {
  await expect(banner(page)).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const hidden = await page.evaluate(
    () => document.querySelector("#storybook-root")!.closest("[aria-hidden='true']") != null,
  );
  expect(hidden).toBe(false);
  // A control of the page's own still takes a click.
  await page.getByRole("button", { name: "Cookie settings" }).click();
  await expect(banner(page)).toBeVisible();
});

storyTest(BANNER, "accept allows every category, and closes the banner", async (page) => {
  await banner(page).getByRole("button", { name: "Accept all" }).click();
  await expect(banner(page)).toHaveCount(0);
  await expect(saved(page, "consent-banner")).toHaveText(
    "Saved with accept: Necessary, Analytics, Marketing",
  );
});

storyTest(BANNER, "reject keeps only what is required, and closes the banner", async (page) => {
  await banner(page).getByRole("button", { name: "Reject all" }).click();
  await expect(banner(page)).toHaveCount(0);
  await expect(saved(page, "consent-banner")).toHaveText("Saved with reject: Necessary");
});

storyTest(
  BANNER,
  "customize opens the switches in a dialog, and save keeps them as set",
  async (page) => {
    await banner(page).getByRole("button", { name: "Customize" }).click();
    const dialog = page.getByRole("dialog", { name: "Cookie preferences" });
    await expect(dialog).toBeVisible();

    // A required category is on and can't be turned off; the rest start off.
    const necessary = dialog.getByRole("checkbox", { name: "Necessary" });
    await expect(necessary).toBeChecked();
    await expect(necessary).toBeDisabled();
    await expect(dialog.getByRole("checkbox", { name: "Analytics" })).not.toBeChecked();
    await expect(dialog.getByRole("checkbox", { name: "Marketing" })).not.toBeChecked();
    await expect(dialog.getByText("Count visits and show us which pages are read")).toBeVisible();

    // The whole row is the switch's label.
    await dialog.getByText("Analytics", { exact: true }).click();
    await expect(dialog.getByRole("checkbox", { name: "Analytics" })).toBeChecked();

    await dialog.getByRole("button", { name: "Save choices" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(banner(page)).toHaveCount(0);
    await expect(saved(page, "consent-banner")).toHaveText("Saved with save: Necessary, Analytics");
  },
);

storyTest(
  BANNER,
  "closing the preferences without saving returns to the banner, focus on customize",
  async (page) => {
    const customize = banner(page).getByRole("button", { name: "Customize" });
    await customize.click();
    const dialog = page.getByRole("dialog", { name: "Cookie preferences" });
    await expect(dialog).toBeVisible();
    await dialog.getByText("Marketing", { exact: true }).click();
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(banner(page)).toBeVisible();
    await expect(customize).toBeFocused();
    await expect(saved(page, "consent-banner")).toHaveText("No choice saved yet.");

    // The switches are as they were left.
    await customize.click();
    await expect(dialog.getByRole("checkbox", { name: "Marketing" })).toBeChecked();
    // Escape closes it too, back onto the same button.
    await expect(dialog.locator(":focus")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(customize).toBeFocused();
  },
);

storyTest(BANNER, "is worked from the keyboard, customize before the two answers", async (page) => {
  test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
  const region = banner(page);
  await page.getByRole("button", { name: "Cookie settings" }).focus();
  await page.keyboard.press("Tab");
  await expect(region.getByRole("link", { name: "cookie policy" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(region.getByRole("button", { name: "Customize" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(region.getByRole("button", { name: "Reject all" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(region.getByRole("button", { name: "Accept all" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(region).toHaveCount(0);
  await expect(saved(page, "consent-banner")).toHaveText("Saved with reject: Necessary");
});

storyTest(BANNER, "comes back with the choices last saved", async (page) => {
  await banner(page).getByRole("button", { name: "Accept all" }).click();
  await expect(banner(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Cookie settings" }).click();
  await banner(page).getByRole("button", { name: "Customize" }).click();
  const dialog = page.getByRole("dialog", { name: "Cookie preferences" });
  await expect(dialog.getByRole("checkbox", { name: "Analytics" })).toBeChecked();
  await expect(dialog.getByRole("checkbox", { name: "Marketing" })).toBeChecked();
});

storyTest(
  BANNER,
  "stacks its text over buttons that fill the row in a narrow window",
  async (page) => {
    await resize(page, 360);
    const fits = await page.locator('[data-testid="consent-banner"]').evaluate((root) => {
      const strip = root.getBoundingClientRect();
      const box = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
      const [reject, accept] = [
        ...root.querySelectorAll(".block-cookie-consent__choices > button"),
      ].map((b) => b.getBoundingClientRect());
      const inner = strip.width - 2 * 17;
      return {
        pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
        inside: [...root.querySelectorAll("button, p, .block-cookie-consent__message")].every(
          (el) => {
            const r = el.getBoundingClientRect();
            return r.left >= strip.left - 1 && r.right <= strip.right + 1;
          },
        ),
        actionsUnder:
          box(".block-cookie-consent__actions").top >= box(".block-cookie-consent__text").bottom,
        customizeFills: Math.abs(box(".block-cookie-consent__more").width - inner) < 1,
        sameRow: reject!.top === accept!.top,
        sameWidth: Math.abs(reject!.width - accept!.width) < 0.5,
        choicesFill: Math.abs(accept!.right - reject!.left - inner) < 1,
      };
    });
    expect(fits).toEqual({
      pageOverflow: false,
      inside: true,
      actionsUnder: true,
      customizeFills: true,
      sameRow: true,
      sameWidth: true,
      choicesFill: true,
    });
  },
);

storyTest(
  "components-blocks-cookieconsent--required-only",
  "has no customize button when nothing is optional",
  async (page) => {
    const region = banner(page);
    await expect(region.getByRole("button")).toHaveText(["Decline", "OK"]);
    await region.getByRole("button", { name: "Decline" }).click();
    await expect(region).toHaveCount(0);
    await expect(saved(page, "consent-required")).toHaveText("Saved with reject: Necessary");
  },
);

// ── dialog ──────────────────────────────────────────────────────────────────

storyTest(
  DIALOG,
  "is a modal dialog named by its title, with the switches and three buttons in it",
  async (page) => {
    const dialog = page.getByRole("dialog", { name: "Your privacy" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await expect(dialog.getByRole("button")).toHaveText([
      "Save choices",
      "Reject all",
      "Accept all",
    ]);
    await expect(dialog.getByRole("checkbox")).toHaveCount(3);
    // No close button, and the page behind it is hidden from assistive technology.
    await expect(dialog.getByRole("button", { name: "Close" })).toHaveCount(0);
    await expect(page.locator("#storybook-root")).toHaveAttribute("aria-hidden", "true");

    const alike = await dialog.locator(".block-cookie-consent__choices").evaluate((choices) => {
      const [reject, accept] = [...choices.querySelectorAll<HTMLElement>("button")];
      const r = reject!.getBoundingClientRect();
      const a = accept!.getBoundingClientRect();
      return (
        Math.abs(r.width - a.width) < 0.5 &&
        r.height === a.height &&
        getComputedStyle(reject!).backgroundColor === getComputedStyle(accept!).backgroundColor
      );
    });
    expect(alike).toBe(true);
  },
);

storyTest(
  DIALOG,
  "can't be dismissed by Escape or a click outside: only a choice closes it",
  async (page) => {
    const dialog = page.getByRole("dialog", { name: "Your privacy" });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(":focus")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await page.mouse.click(8, 8);
    // Long enough for a close to have happened, had one been coming.
    await page.waitForTimeout(300);
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("data-state", "open");
    await expect(saved(page, "consent-dialog")).toHaveText("No choice saved yet.");

    await dialog.getByText("Analytics", { exact: true }).click();
    await dialog.getByRole("button", { name: "Save choices" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(saved(page, "consent-dialog")).toHaveText("Saved with save: Necessary, Analytics");
  },
);

storyTest(DIALOG, "keeps focus inside it", async (page) => {
  test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
  const dialog = page.getByRole("dialog", { name: "Your privacy" });
  await expect(dialog.locator(":focus")).toHaveCount(1);
  // The policy link, two switches, three buttons, and round again.
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    await expect(dialog.locator(":focus")).toHaveCount(1);
  }
});

storyTest(DIALOG, "fits a narrow window, its buttons wrapping", async (page) => {
  await resize(page, 360);
  const dialog = page.getByRole("dialog", { name: "Your privacy" });
  await expect(dialog).toBeVisible();
  const fits = await dialog.evaluate((popup) => {
    const inner = popup.querySelector(".block-cookie-consent")!.getBoundingClientRect();
    return {
      pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
      inside: [...popup.querySelectorAll("button, .switch, p")].every((el) => {
        const r = el.getBoundingClientRect();
        return r.left >= inner.left - 1 && r.right <= inner.right + 1;
      }),
    };
  });
  expect(fits).toEqual({ pageOverflow: false, inside: true });
});
