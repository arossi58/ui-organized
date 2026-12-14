import { expect, test, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";
import { openStory } from "../shared/story";

/**
 * PageLoader: what a static screenshot cannot show.
 *
 * - Its indicator is a status with a name, in the middle of its area (a
 *   spinner) or along its top edge (a bar).
 * - Round children it lies over them, and they are dimmed, busy and inert:
 *   nothing in them takes focus or a click. When the load ends they are as
 *   they were, the same elements.
 * - `fill` covers the window.
 * - With a delay, a fast load never shows the indicator and a slow one does.
 * - The bar holds still for a reader who prefers less motion.
 */

const box = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return {
      left: r.left,
      top: r.top,
      right: r.right,
      bottom: r.bottom,
      width: r.width,
      height: r.height,
    };
  });

storyTest(
  "components-blocks-pageloader--default",
  "shows a status named Loading, its spinner in the middle of the area",
  async (page) => {
    const status = page.getByRole("status", { name: "Loading" });
    await expect(status).toBeVisible();
    await expect(page.getByRole("status")).toHaveCount(1);
    const area = await box(page, '[data-testid="page-loader-default"]');
    const spinner = await box(page, '[data-testid="page-loader-default"] .spinner');
    // At least 12rem tall, with nothing to fill.
    expect(area.height).toBe(192);
    expect(spinner.width).toBe(40);
    expect(Math.abs(spinner.left + 20 - (area.left + area.width / 2))).toBeLessThanOrEqual(1);
    expect(Math.abs(spinner.top + 20 - (area.top + area.height / 2))).toBeLessThanOrEqual(1);
  },
);

storyTest(
  "components-blocks-pageloader--with-label",
  "shows its label under the spinner, as the status's own text",
  async (page) => {
    const status = page.getByRole("status");
    await expect(status).toHaveText("Loading posts");
    await expect(status).not.toHaveAttribute("aria-label", /.*/);
    const spinner = await box(page, '[data-testid="page-loader-label"] .spinner');
    const label = await box(page, '[data-testid="page-loader-label"] .block-page-loader__label');
    expect(label.top).toBeGreaterThanOrEqual(spinner.bottom);
    expect(
      Math.abs(label.left + label.width / 2 - (spinner.left + spinner.width / 2)),
    ).toBeLessThanOrEqual(1);
  },
);

storyTest(
  "components-blocks-pageloader--bar",
  "draws a bar along the top edge of its area, hidden inside the named status",
  async (page) => {
    await expect(page.getByRole("status", { name: "Loading" })).toBeVisible();
    // The Progress is decoration here: no second, unnamed progressbar to read.
    await expect(page.getByRole("progressbar")).toHaveCount(0);
    const area = await box(page, '[data-testid="page-loader-bar"]');
    const track = await box(page, '[data-testid="page-loader-bar"] .progress__track');
    expect(Math.round(track.top - area.top)).toBe(0);
    expect(Math.round(track.width)).toBe(Math.round(area.width));
    expect(track.height).toBe(4);
  },
);

storyTest(
  "components-blocks-pageloader--bar",
  "holds the bar still for a reader who prefers less motion",
  async (page) => {
    const animation = () =>
      page
        .locator('[data-testid="page-loader-bar"] .progress__indicator')
        .evaluate((el) => getComputedStyle(el).animationName);
    expect(await animation()).not.toBe("none");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openStory(page, "components-blocks-pageloader--bar");
    expect(await animation()).toBe("none");
  },
);

storyTest(
  "components-blocks-pageloader--wrapping",
  "lies over its children, dimmed, busy and inert, and leaves them as they were",
  async (page) => {
    const loader = page.locator('[data-testid="page-loader-wrapping"]');
    const content = loader.locator(".block-page-loader__content");
    const status = loader.getByRole("status", { name: "Loading posts" });
    await expect(status).toBeVisible();
    await expect(content).toHaveAttribute("aria-busy", "true");
    expect(await content.evaluate((el) => (el as HTMLElement).inert)).toBe(true);
    await expect.poll(() => content.evaluate((el) => getComputedStyle(el).opacity)).toBe("0.4");
    // The indicator covers the children's box, the spinner in its middle.
    const area = await box(page, '[data-testid="page-loader-wrapping"]');
    const over = await box(
      page,
      '[data-testid="page-loader-wrapping"] .block-page-loader__indicator',
    );
    expect(Math.round(over.width)).toBe(Math.round(area.width));
    expect(Math.round(over.height)).toBe(Math.round(area.height));
    // Mark the content, to see that the same elements survive the load.
    await content.evaluate((el) => ((el.firstElementChild as HTMLElement).dataset.mark = "kept"));

    await page.getByRole("button", { name: "Finish loading" }).click();
    await expect(loader.getByRole("status")).toHaveCount(0);
    await expect(content).not.toHaveAttribute("aria-busy", /.*/);
    expect(await content.evaluate((el) => (el as HTMLElement).inert)).toBe(false);
    await expect.poll(() => content.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    await expect(content.locator('[data-mark="kept"]')).toHaveCount(1);
    await expect(loader).not.toHaveClass(/block-page-loader--active/);

    await page.getByRole("button", { name: "Load again" }).click();
    await expect(status).toBeVisible();
    await expect(content.locator('[data-mark="kept"]')).toHaveCount(1);
  },
);

storyTest(
  "components-blocks-pageloader--wrapping",
  "keeps the keyboard out of its children while they load",
  async (page) => {
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    const toggle = page.getByRole("button", { name: /Finish loading|Load again/ });
    const link = page.locator('[data-testid="page-loader-wrapping"] a', { hasText: "All posts" });
    const focusInLoader = () =>
      page.evaluate(() => document.activeElement?.closest(".block-page-loader") != null);
    await page.keyboard.press("Tab");
    await expect(toggle).toBeFocused();
    // Inert: Tab passes the link by, and it can't be given focus either.
    await page.keyboard.press("Tab");
    expect(await focusInLoader()).toBe(false);
    await link.evaluate((el: HTMLElement) => el.focus());
    expect(await focusInLoader()).toBe(false);

    await toggle.click();
    await expect(page.getByRole("status")).toHaveCount(0);
    await toggle.focus();
    await page.keyboard.press("Tab");
    await expect(link).toBeFocused();
  },
);

storyTest(
  "components-blocks-pageloader--wrapping-bar",
  "sets a bar over its children's top edge, and no taller than the bar",
  async (page) => {
    const area = await box(page, '[data-testid="page-loader-wrapping-bar"]');
    const over = await box(
      page,
      '[data-testid="page-loader-wrapping-bar"] .block-page-loader__indicator',
    );
    expect(Math.round(over.top - area.top)).toBe(0);
    expect(Math.round(over.width)).toBe(Math.round(area.width));
    expect(over.height).toBe(4);
  },
);

storyTest(
  "components-blocks-pageloader--fill",
  "covers the window, over the page underneath",
  async (page) => {
    // The story's frame stands in for the window: a transformed box holds a
    // fixed child, so the loader's box is the frame's inside its border.
    const frame = await box(page, '[data-testid="page-loader-window"]');
    const loader = await box(page, '[data-testid="page-loader-fill"]');
    expect(
      await page
        .locator('[data-testid="page-loader-fill"]')
        .evaluate((el) => getComputedStyle(el).position),
    ).toBe("fixed");
    expect(Math.round(loader.width)).toBe(Math.round(frame.width - 2));
    expect(Math.round(loader.height)).toBe(Math.round(frame.height - 2));
    // Opaque, and on top: the page's text is not what a click there reaches.
    const hit = await page.evaluate(() => {
      const text = document.querySelector('[data-testid="page-loader-window"] > p')!;
      const r = text.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + 5, r.top + r.height / 2)!;
      return top.closest('[data-testid="page-loader-fill"]') != null;
    });
    expect(hit).toBe(true);
    await expect(page.getByRole("status")).toHaveText("Loading the page");
  },
);

storyTest(
  "components-blocks-pageloader--delayed",
  "never shows for a load shorter than its delay, and shows for a longer one",
  async (page) => {
    const loader = page.locator('[data-testid="page-loader-delayed"]');
    await expect(loader.getByRole("status")).toHaveCount(0);
    // Count every status that is ever added, however briefly.
    await page.evaluate(() => {
      const seen = { count: 0 };
      (window as unknown as { loaderSeen: typeof seen }).loaderSeen = seen;
      new MutationObserver((records) => {
        for (const record of records)
          for (const node of record.addedNodes)
            if (node instanceof Element && node.matches('[role="status"]')) seen.count++;
      }).observe(document.querySelector('[data-testid="page-loader-delayed"]')!, {
        childList: true,
      });
    });
    const seen = () =>
      page.evaluate(
        () => (window as unknown as { loaderSeen: { count: number } }).loaderSeen.count,
      );

    await page.getByRole("button", { name: "A fast load" }).click();
    // Past the load (150ms) and the delay (400ms) both.
    await page.waitForTimeout(700);
    expect(await seen()).toBe(0);
    await expect(loader.locator(".block-page-loader__content")).not.toHaveAttribute(
      "aria-busy",
      /.*/,
    );

    await page.getByRole("button", { name: "A slow load" }).click();
    await expect(loader.getByRole("status", { name: "Loading" })).toBeVisible();
    await expect(loader.locator(".block-page-loader__content")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    await expect(loader.getByRole("status")).toHaveCount(0);
    expect(await seen()).toBe(1);
  },
);
