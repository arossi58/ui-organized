import { expect, test, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * StatusPage: what a static screenshot cannot show.
 *
 * - The title is the page's h1 and names the section; the code is hidden from
 *   a screen reader.
 * - An error is announced as an alert and a success as a status.
 * - Centred, it is one column of at most 40rem on the page's axis; split, the
 *   media sits beside the text from 45rem and under it narrower, on the end
 *   side in either direction.
 * - An inverse page takes the page's other mode.
 */

async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

storyTest(
  "components-blocks-statuspage--default",
  "is a section named by its h1, the code hidden from a screen reader",
  async (page) => {
    const section = page.getByRole("region", { name: "Page not found" });
    await expect(section).toBeVisible();
    await expect(section.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    const code = section.locator(".block-status-page__code");
    await expect(code).toHaveText("404");
    await expect(code).toHaveAttribute("aria-hidden", "true");
    // The icon is decoration too.
    await expect(section.locator(".featured-icon")).toHaveAttribute("aria-hidden", "true");
    await expect(section.locator(".featured-icon svg")).toHaveCount(1);
    await expect(section.getByRole("link")).toHaveText(["Back to home", "Read the docs"]);
  },
);

storyTest(
  "components-blocks-statuspage--default",
  "centres one column of at most 40rem, the first action primary",
  async (page) => {
    const layout = await page.locator('[data-testid="status-not-found"]').evaluate((root) => {
      const body = root.querySelector(".block-status-page__body")!.getBoundingClientRect();
      const centre = (el: Element) => {
        const r = el.getBoundingClientRect();
        return (r.left + r.right) / 2;
      };
      const mid = centre(root);
      const [first, second] = [...root.querySelectorAll(".block-status-page__actions > a")];
      const code = root.querySelector(".block-status-page__code")!.getBoundingClientRect();
      const title = root.querySelector(".section-header__title")!.getBoundingClientRect();
      return {
        width: body.width,
        offCentre: Math.max(
          ...[
            ".block-status-page__body",
            ".featured-icon",
            ".block-status-page__code",
            ".section-header__title",
            ".block-status-page__actions",
          ].map((selector) => Math.abs(centre(root.querySelector(selector)!) - mid)),
        ),
        order: code.bottom <= title.top,
        first: first!.className,
        second: second!.className,
      };
    });
    expect(layout.width).toBe(640);
    expect(layout.offCentre).toBeLessThanOrEqual(1);
    expect(layout.order).toBe(true);
    expect(layout.first).toContain("btn--primary");
    expect(layout.second).toContain("btn--secondary");
  },
);

storyTest(
  "components-blocks-statuspage--default",
  "reaches its actions from the keyboard, in order",
  async (page) => {
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Back to home" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Read the docs" })).toBeFocused();
  },
);

storyTest(
  "components-blocks-statuspage--default",
  "steps the code down and wraps its actions in a narrow window",
  async (page) => {
    const size = () =>
      page
        .locator(".block-status-page__code")
        .evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize));
    const wide = await size();
    await resize(page, 360);
    expect(await size()).toBeLessThan(wide);
    const fits = await page.locator('[data-testid="status-not-found"]').evaluate((root) => {
      const strip = root.getBoundingClientRect();
      return {
        pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
        inside: [...root.querySelectorAll("a, h1, p")].every((el) => {
          const r = el.getBoundingClientRect();
          return r.left >= strip.left + 19 && r.right <= strip.right - 19;
        }),
      };
    });
    expect(fits).toEqual({ pageOverflow: false, inside: true });
  },
);

storyTest(
  "components-blocks-statuspage--server-error",
  "announces an error as an alert, with what the page adds under its actions",
  async (page) => {
    const alert = page.getByRole("alert");
    await expect(alert).toHaveCount(1);
    await expect(alert.getByRole("heading", { level: 1 })).toHaveText("Something went wrong");
    await expect(alert).toHaveAttribute("data-testid", "status-error");
    const under = await alert.evaluate((root) => {
      const content = root.querySelector(".block-status-page__content")!.getBoundingClientRect();
      const actions = root.querySelector(".block-status-page__actions")!.getBoundingClientRect();
      return content.top >= actions.bottom;
    });
    expect(under).toBe(true);
    await expect(alert.locator(".block-status-page__content")).toHaveText("Request req_8f2c41");
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-statuspage--success",
    `announces a success as a status, its text at the start edge (${dir})`,
    async (page) => {
      const status = page.getByRole("status");
      await expect(status).toHaveCount(1);
      await expect(status).toHaveAttribute("data-testid", "status-success");
      const edges = await status.evaluate((root) => {
        const column = root.querySelector(".block-section__inner")!;
        const pad = Number.parseFloat(getComputedStyle(column).paddingInlineStart);
        const box = column.getBoundingClientRect();
        return [
          ".featured-icon",
          ".section-header__title span",
          ".block-status-page__actions > a",
        ].map((selector) => {
          const r = root.querySelector(selector)!.getBoundingClientRect();
          return {
            left: Math.round(r.left - box.left - pad),
            right: Math.round(box.right - pad - r.right),
          };
        });
      });
      for (const edge of edges) expect(Math.abs(dir === "ltr" ? edge.left : edge.right)).toBe(0);
    },
    { dir },
  );

  storyTest(
    "components-blocks-statuspage--split",
    `sets the media beside the text from 45rem, at the end side, and under it narrower (${dir})`,
    async (page) => {
      const measure = () =>
        page.locator('[data-testid="status-split"]').evaluate((root) => {
          const body = root.querySelector(".block-status-page__body")!.getBoundingClientRect();
          const media = root.querySelector(".block-status-page__media")!.getBoundingClientRect();
          return {
            beside: Math.abs((body.top + body.bottom) / 2 - (media.top + media.bottom) / 2) < 2,
            mediaAfter: media.left >= body.right,
            mediaBefore: media.right <= body.left,
            under: media.top >= body.bottom,
            equal: Math.abs(body.width - media.width) < 1,
          };
        });
      const wide = await measure();
      expect(wide.beside).toBe(true);
      expect(wide.equal).toBe(true);
      expect(dir === "ltr" ? wide.mediaAfter : wide.mediaBefore).toBe(true);

      await resize(page, 700);
      const narrow = await measure();
      expect(narrow.under).toBe(true);
      expect(narrow.equal).toBe(true);
    },
    { dir },
  );
}

storyTest(
  "components-blocks-statuspage--split",
  "has no role of its own when the page is only down for maintenance",
  async (page) => {
    const section = page.locator('[data-testid="status-split"]');
    await expect(section).not.toHaveAttribute("role", /.*/);
    await expect(page.getByRole("region", { name: "Back in a few minutes" })).toBeVisible();
  },
);

storyTest(
  "components-blocks-statuspage--inverse",
  "takes the page's other mode, and holds what the page puts under its actions",
  async (page) => {
    const section = page.locator('[data-testid="status-inverse"]');
    const tone = await section.evaluate((el) => {
      const luminance = (colour: string) => {
        const [r, g, b] = colour.match(/[\d.]+/g)!.map(Number);
        return (0.2126 * r! + 0.7152 * g! + 0.0722 * b!) / 255;
      };
      return {
        tone: el.getAttribute("data-tone"),
        scheme: getComputedStyle(el).colorScheme,
        surface: luminance(getComputedStyle(el).backgroundColor),
        title: luminance(getComputedStyle(el.querySelector(".section-header__title")!).color),
      };
    });
    expect(tone.tone).toBe("inverse");
    expect(tone.scheme).toBe("dark");
    expect(tone.surface).toBeLessThan(0.3);
    expect(tone.title).toBeGreaterThan(0.7);
    await expect(section.getByRole("searchbox", { name: "Search the site" })).toBeVisible();
  },
);
