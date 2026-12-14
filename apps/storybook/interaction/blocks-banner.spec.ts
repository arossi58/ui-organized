import { expect, test, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * Banner: what a static screenshot cannot show.
 *
 * - It is a region a screen reader can find by name, and its dismiss button
 *   hides it, by pointer or keyboard.
 * - A bar centres its content on the strip beside the dismiss button, which
 *   sits at the end edge in either direction.
 * - The countdown runs, and swaps the message when it ends.
 * - On the brand fill the link, the timer and the dismiss button take the
 *   fill's label colour; an inverse banner takes the page's other mode.
 * - A card sets its countdown and link beside the text from 45rem, under it
 *   narrower.
 */

async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-banner--default",
    `centres its content on the strip, the dismiss button at the end edge (${dir})`,
    async (page) => {
      const layout = await page.locator('[data-testid="banner-bar"]').evaluate((root) => {
        const strip = root.getBoundingClientRect();
        const content = root.querySelector(".block-banner__content")!;
        const items = [...content.children].map((c) => c.getBoundingClientRect());
        const left = Math.min(...items.map((r) => r.left));
        const right = Math.max(...items.map((r) => r.right));
        const dismiss = root.querySelector(".block-banner__dismiss")!.getBoundingClientRect();
        return {
          offCentre: Math.abs((left + right) / 2 - (strip.left + strip.right) / 2),
          dismissLeft: Math.round(dismiss.left - strip.left),
          dismissRight: Math.round(strip.right - dismiss.right),
          linkAfterText:
            content.querySelector(".block-banner__action")!.getBoundingClientRect().left >
            content.querySelector(".block-banner__text")!.getBoundingClientRect().left,
        };
      });
      expect(layout.offCentre).toBeLessThanOrEqual(1);
      // The page's gutter: 32px once the strip is 45rem wide.
      expect(dir === "ltr" ? layout.dismissRight : layout.dismissLeft).toBe(32);
      expect(layout.linkAfterText).toBe(dir === "ltr");
    },
    { dir },
  );
}

storyTest(
  "components-blocks-banner--default",
  "is a region named Announcement that its dismiss button hides",
  async (page) => {
    const region = page.getByRole("region", { name: "Announcement" });
    await expect(region).toBeVisible();
    await region.getByRole("button", { name: "Dismiss" }).click();
    await expect(region).toHaveCount(0);
  },
);

storyTest(
  "components-blocks-banner--default",
  "is dismissed from the keyboard, after its link",
  async (page) => {
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    const region = page.getByRole("region", { name: "Announcement" });
    await page.keyboard.press("Tab");
    await expect(region.getByRole("link", { name: "See what's new" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(region.getByRole("button", { name: "Dismiss" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(region).toHaveCount(0);
  },
);

storyTest(
  "components-blocks-banner--default",
  "wraps rather than overflowing a narrow window, the link under the text",
  async (page) => {
    await resize(page, 360);
    const fits = await page.locator('[data-testid="banner-bar"]').evaluate((root) => {
      const strip = root.getBoundingClientRect();
      const box = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
      const gutter = Math.round(box(".block-banner__content").left - strip.left);
      return {
        pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
        inside: [...root.querySelectorAll(".block-banner__content > *")].every((el) => {
          const r = el.getBoundingClientRect();
          return r.left >= strip.left - 1 && r.right <= strip.right + 1;
        }),
        // Narrower than 30rem, the bar starts at the edge rather than centring.
        gutter,
        linkUnder: box(".block-banner__action").top >= box(".block-banner__text").bottom,
      };
    });
    expect(fits).toEqual({ pageOverflow: false, inside: true, gutter: 20, linkUnder: true });
  },
);

storyTest(
  "components-blocks-banner--floating",
  "keeps the icon beside the text however narrow, on its first line",
  async (page) => {
    await resize(page, 360);
    const layout = await page.locator('[data-testid="banner-floating"]').evaluate((root) => {
      const box = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
      const icon = box(".block-banner__icon");
      const text = box(".block-banner__message");
      return {
        // On the sentence's first line, at its start.
        beside: Math.abs(icon.left - text.left) <= 1 && icon.top - text.top < 21,
        lines: Math.round(text.height / 21),
      };
    });
    expect(layout.beside).toBe(true);
    expect(layout.lines).toBeGreaterThan(1);
  },
);

// ── countdown ───────────────────────────────────────────────────────────────

const COUNTDOWN = '[data-testid="banner-countdown"]';

storyTest(
  "components-blocks-banner--countdown",
  "runs a Timer in place of its placeholder, in the brand fill's label colour",
  async (page) => {
    const state = await page.locator(COUNTDOWN).evaluate((root) => {
      const colour = (selector: string) => getComputedStyle(root.querySelector(selector)!).color;
      return {
        placeholder: root.querySelector(".block-banner__placeholder") != null,
        timers: root.querySelectorAll("[role=timer]").length,
        values: [...root.querySelectorAll(".timer__value")].map((v) => v.textContent),
        root: getComputedStyle(root).color,
        link: colour(".block-banner__action a"),
        value: colour(".timer__value"),
        separator: colour(".timer__separator"),
        dismiss: colour(".block-banner__dismiss"),
        background: getComputedStyle(root).backgroundColor,
      };
    });
    expect(state.placeholder).toBe(false);
    expect(state.timers).toBe(1);
    expect(state.values).toEqual(["02", "06", "30"]);
    for (const part of ["link", "value", "separator", "dismiss"] as const) {
      expect(state[part], part).toBe(state.root);
    }
    // The fill is the brand colour, and its label colour differs from it.
    expect(state.background).not.toBe("rgba(0, 0, 0, 0)");
    expect(state.root).not.toBe(state.background);
  },
);

storyTest(
  "components-blocks-banner--countdown",
  "swaps its message when the countdown ends",
  async (page) => {
    const region = page.getByRole("region", { name: "Announcement" });
    await expect(region.getByRole("timer")).toHaveCount(1);
    // The rest of the two and a half days, at once.
    await page.clock.install();
    await page.clock.fastForward(72 * 60 * 60 * 1000);
    await page.clock.runFor(1000);
    await expect(region.getByText("Early access has closed.")).toBeVisible();
    await expect(region.getByRole("timer")).toHaveCount(0);
    await expect(region.getByRole("link")).toHaveCount(0);
  },
);

// ── tones and variants ──────────────────────────────────────────────────────

storyTest(
  "components-blocks-banner--tones",
  "takes the page's other mode when inverse, and keeps its own on the brand fill",
  async (page) => {
    const tones = await page.locator('[data-testid="banner-tones"]').evaluate((list) =>
      [...list.querySelectorAll<HTMLElement>(".block-banner")].map((el) => ({
        name: el.getAttribute("aria-label"),
        tone: el.getAttribute("data-tone"),
        scheme: getComputedStyle(el).colorScheme,
      })),
    );
    expect(tones.map((t) => t.name)).toEqual([
      "Announcement, default",
      "Announcement, subtle",
      "Announcement, inverse",
      "Announcement, none",
      "Announcement, brand",
    ]);
    expect(tones[2]).toMatchObject({ tone: "inverse", scheme: "dark" });
    expect(tones[4]!.tone).toBeNull();
  },
);

storyTest(
  "components-blocks-banner--floating",
  "is raised off the page but positions nothing itself",
  async (page) => {
    const style = await page.locator('[data-testid="banner-floating"]').evaluate((el) => {
      const s = getComputedStyle(el);
      return { position: s.position, shadow: s.boxShadow !== "none", radius: s.borderRadius };
    });
    expect(style.position).toBe("static");
    expect(style.shadow).toBe(true);
    expect(style.radius).not.toBe("0px");
  },
);

storyTest(
  "components-blocks-banner--card",
  "sets its countdown and link beside the text from md, under it narrower",
  async (page) => {
    const layout = () =>
      page.locator('[data-testid="banner-card"]').evaluate((root) => {
        const box = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
        const text = box(".block-banner__text");
        const countdown = box(".block-banner__countdown");
        const action = box(".block-banner__action");
        return {
          beside: countdown.left >= text.right && action.left >= countdown.right,
          below: countdown.top >= text.bottom && action.top >= countdown.bottom,
          heading: root.querySelector("h2")?.textContent,
        };
      });
    await resize(page, 1280);
    expect(await layout()).toEqual({
      beside: true,
      below: false,
      heading: "Office hours this week",
    });
    await resize(page, 390);
    expect(await layout()).toMatchObject({ beside: false, below: true });
  },
);
