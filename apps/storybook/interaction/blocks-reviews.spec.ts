import { expect, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * Reviews: what a screenshot cannot show. Every rating is said in words while
 * its stars stay out of the accessibility tree and the tab order; each row of
 * the spread is a named meter whose bar is its share; the summary sits beside
 * the list from md, in either direction, and stays in view as the list scrolls.
 */

async function resize(page: Page, width: number, height = 900) {
  await page.setViewportSize({ width, height });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

const boxes = (page: Page, testid: string) =>
  page.locator(`[data-testid="${testid}"]`).evaluate((el) => {
    const box = (sel: string) => {
      const r = el.querySelector(sel)!.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width };
    };
    return {
      summary: box(".block-reviews__summary"),
      score: box(".block-reviews__score"),
      distribution: box(".block-reviews__distribution"),
      main: box(".block-reviews__main"),
      body: box(".block-reviews__body"),
      section: box(".block-section__inner"),
      pageFits: document.documentElement.scrollWidth <= innerWidth,
    };
  });

storyTest(
  "components-blocks-reviews--default",
  "says each rating in words, and keeps its stars from a screen reader and the keyboard",
  async (page) => {
    const section = page.getByRole("region", { name: "What customers say" });
    await expect(section).toBeVisible();
    // The average, then each review's, written out once.
    await expect(section.locator(".block-reviews__sr")).toHaveText([
      "4.6 out of 5 stars",
      "5 out of 5 stars",
      "4 out of 5 stars",
      "3.5 out of 5 stars",
      "5 out of 5 stars",
    ]);
    // The stars are RatingGroup's, hidden and inert, so no radio is exposed or focusable.
    await expect(section.getByRole("radio")).toHaveCount(0);
    await expect(section.getByRole("radiogroup")).toHaveCount(0);
    const stars = section.locator(".block-reviews__stars");
    await expect(stars).toHaveCount(5);
    expect(
      await stars.evaluateAll((els) =>
        els.every((el) => el.hasAttribute("inert") && el.getAttribute("aria-hidden") === "true"),
      ),
    ).toBe(true);
    // 4.6 fills four and a half: the fifth star shows its half overlay.
    const average = stars.first();
    await expect(average.locator(".rating-group__item[data-highlighted]")).toHaveCount(5);
    await expect(
      average.locator(".rating-group__item[data-half] .rating-group__half"),
    ).toBeVisible();
    // The big figure is for the eye alone.
    await expect(section.locator(".block-reviews__average")).toHaveText("4.6");
    await expect(section.locator(".block-reviews__average")).toHaveAttribute("aria-hidden", "true");

    // Tab from the top reaches the action and the footer, and never a star.
    await page.locator("body").click({ position: { x: 1, y: 1 } });
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press("Tab");
      seen.push(
        await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          return el?.closest(".block-reviews__stars") ? "star" : (el?.textContent?.trim() ?? "");
        }),
      );
    }
    expect(seen).not.toContain("star");
  },
);

storyTest(
  "components-blocks-reviews--default",
  "draws each score's share as a named meter, with its label before and its count after",
  async (page) => {
    await resize(page, 1280);
    const section = page.getByRole("region", { name: "What customers say" });
    const meters = section.getByRole("meter");
    await expect(meters).toHaveCount(5);
    for (const [index, [name, share]] of (
      [
        ["5 stars", "67"],
        ["4 stars", "22"],
        ["3 stars", "7"],
        ["2 stars", "2"],
        ["1 stars", "2"],
      ] as const
    ).entries()) {
      await expect(meters.nth(index)).toHaveAccessibleName(name);
      await expect(meters.nth(index)).toHaveAttribute("aria-valuenow", share);
    }
    // The bar is as long as the share, and the three columns line up down the rows.
    const rows = await section.locator(".block-reviews__row").evaluateAll((items) =>
      items.map((li) => {
        const box = (sel: string) => li.querySelector(sel)!.getBoundingClientRect();
        const track = box(".meter__track");
        return {
          fill: Math.round((box(".meter__indicator").width / track.width) * 100),
          label: Math.round(box(".block-reviews__row-label").left),
          track: Math.round(track.left),
          trackEnd: Math.round(track.right),
          count: Math.round(box(".block-reviews__row-count").right),
        };
      }),
    );
    expect(rows.map((row) => row.fill)).toEqual([67, 22, 7, 2, 2]);
    for (const key of ["label", "track", "trackEnd", "count"] as const)
      expect(new Set(rows.map((row) => row[key])).size, key).toBe(1);
    await expect(section.locator(".block-reviews__row-count")).toHaveText([
      "86",
      "28",
      "9",
      "3",
      "2",
    ]);
  },
);

storyTest(
  "components-blocks-reviews--default",
  "holds a stacked block to a reading column, centred, with the bars beside the score from sm",
  async (page) => {
    await resize(page, 1280);
    const wide = await boxes(page, "reviews-stacked");
    expect(wide.pageFits).toBe(true);
    expect(Math.round(wide.body.width)).toBe(768);
    // Centred under the centred heading.
    const left = wide.body.left - wide.section.left;
    const right = wide.section.right - wide.body.right;
    expect(Math.abs(left - right)).toBeLessThan(40);
    expect(wide.body.left).toBeGreaterThan(wide.section.left + 100);
    // The bars sit beside the score, and the list under both.
    expect(wide.distribution.left).toBeGreaterThan(wide.score.right);
    expect(wide.distribution.top).toBeLessThan(wide.score.bottom);
    expect(wide.main.top).toBeGreaterThanOrEqual(wide.summary.bottom);

    // On a phone the bars drop under the score, and nothing overflows.
    await resize(page, 390);
    const narrow = await boxes(page, "reviews-stacked");
    expect(narrow.distribution.top).toBeGreaterThanOrEqual(narrow.score.bottom);
    expect(narrow.pageFits).toBe(true);
    await resize(page, 320);
    expect((await boxes(page, "reviews-stacked")).pageFits).toBe(true);
  },
);

storyTest(
  "components-blocks-reviews--default",
  "lists each review as an article with its author, date and a heading under the section's",
  async (page) => {
    const section = page.getByRole("region", { name: "What customers say" });
    const articles = section.getByRole("article");
    await expect(articles).toHaveCount(4);
    await expect(section.getByRole("heading", { level: 3 })).toHaveText([
      "Fits our theme without a fight",
      "The same markup in four frameworks",
      "Good, with a few gaps",
    ]);
    const first = articles.first();
    await expect(first.locator(".avatar-label__name")).toHaveText("Rowan Hale");
    await expect(first.locator("time")).toHaveAttribute("datetime", "2026-03-03");
    await expect(first.locator(".tag")).toHaveText("Verified");
    // The badge sits at the end of the author's row.
    const row = await first.locator(".block-review__header").evaluate((el) => {
      const outer = el.getBoundingClientRect();
      const tag = el.querySelector(".tag")!.getBoundingClientRect();
      const author = el.querySelector(".avatar-label")!.getBoundingClientRect();
      return {
        end: Math.abs(Math.round(outer.right - tag.right)),
        start: Math.abs(Math.round(author.left - outer.left)),
      };
    });
    expect(row).toEqual({ end: 0, start: 0 });
    // The action and the footer are the caller's own links.
    await expect(section.getByRole("link", { name: "Write a review" })).toBeVisible();
    await expect(section.getByRole("link", { name: "Show more reviews" })).toBeVisible();
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-reviews--split",
    `${dir}: sets the summary beside the list from md, at the start, and stacks them narrower`,
    async (page) => {
      await resize(page, 1280);
      const wide = await boxes(page, "reviews-split");
      expect(wide.pageFits).toBe(true);
      expect(Math.round(wide.summary.top)).toBe(Math.round(wide.main.top));
      expect(wide.main.width).toBeGreaterThan(wide.summary.width);
      if (dir === "ltr") expect(wide.summary.right).toBeLessThan(wide.main.left);
      else expect(wide.summary.left).toBeGreaterThan(wide.main.right);
      // In the narrow column the bars go under the score.
      expect(wide.distribution.top).toBeGreaterThanOrEqual(wide.score.bottom);

      await resize(page, 600);
      const narrow = await boxes(page, "reviews-split");
      expect(narrow.main.top).toBeGreaterThanOrEqual(narrow.summary.bottom);
      expect(narrow.pageFits).toBe(true);
    },
    { dir },
  );
}

storyTest(
  "components-blocks-reviews--split",
  "keeps the summary in view as the list scrolls past it",
  async (page) => {
    // A window shorter than the list, so the page scrolls.
    await resize(page, 1280, 500);
    const summary = page.locator('[data-testid="reviews-split"] .block-reviews__summary');
    expect(await summary.evaluate((el) => getComputedStyle(el).position)).toBe("sticky");
    const before = await summary.evaluate((el) => el.getBoundingClientRect().top);
    await page.evaluate(() => window.scrollTo(0, 350));
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
    const after = await summary.evaluate((el) => el.getBoundingClientRect().top);
    expect(before - after).toBeLessThan(350);
    expect(after).toBeGreaterThanOrEqual(0);

    // Below md it is in the flow again.
    await resize(page, 600, 500);
    expect(await summary.evaluate((el) => getComputedStyle(el).position)).toBe("static");
  },
);

storyTest(
  "components-blocks-reviews--list-only",
  "shows the list alone with no summary, readable on an inverse band",
  async (page) => {
    const section = page.getByRole("region", { name: "Recent reviews" });
    await expect(section).toHaveAttribute("data-tone", "inverse");
    await expect(section.locator(".block-reviews__summary")).toHaveCount(0);
    await expect(section.getByRole("meter")).toHaveCount(0);
    await expect(section.getByRole("article")).toHaveCount(3);
    const colours = await section.evaluate((el) => {
      const body = el.querySelector(".block-review__body")!;
      return { text: getComputedStyle(body).color, surface: getComputedStyle(el).backgroundColor };
    });
    const lum = (rgb: string) => {
      const [r, g, b] = rgb.match(/[\d.]+/g)!.map(Number) as [number, number, number];
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    expect(lum(colours.text)).toBeGreaterThan(lum(colours.surface));
  },
);

storyTest(
  "components-blocks-reviews--empty",
  "shows empty bars and the caller's words in place of the list",
  async (page) => {
    const section = page.getByRole("region", { name: "Reviews" });
    await expect(section.locator(".block-reviews__sr")).toHaveText("0.0 out of 5 stars");
    await expect(section.locator(".rating-group__item[data-highlighted]")).toHaveCount(0);
    const meters = section.getByRole("meter");
    await expect(meters).toHaveCount(5);
    expect(
      await meters.evaluateAll((els) => els.map((el) => el.getAttribute("aria-valuenow"))),
    ).toEqual(["0", "0", "0", "0", "0"]);
    await expect(section.getByRole("list")).toHaveCount(1); // the spread, not a list of reviews
    await expect(section.getByRole("article")).toHaveCount(0);
    await expect(section.locator(".block-reviews__empty")).toHaveText(
      "Be the first to say how it went.",
    );
  },
);
