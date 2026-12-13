import { expect, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * Changelog: what a static screenshot cannot show.
 *
 * - The rail follows the section's width: the version in a column at the start
 *   beside a line and a dot from 45rem, a heading line above the release
 *   narrower. Both follow the page's direction.
 * - The rail's version stays in view while its release scrolls past.
 * - A version links to its own release, and the address lands on it.
 * - A change's link is named for its change.
 * - Ungrouped lines start their text at one edge, whatever the Tag's width.
 */

async function resize(page: Page, width: number, height = 900) {
  await page.setViewportSize({ width, height });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

/** Where each release's version, body and dot sit, relative to the list. */
function layoutOf(page: Page, testid: string) {
  return page.locator(`[data-testid="${testid}"]`).evaluate((section) => {
    const list = section.querySelector("ol")!.getBoundingClientRect();
    return {
      pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
      listWidth: Math.round(list.width),
      releases: [...section.querySelectorAll("ol > li")].map((li) => {
        const meta = li.querySelector(".block-changelog__meta")!.getBoundingClientRect();
        const body = li.querySelector(".block-changelog__body")!.getBoundingClientRect();
        const dot = getComputedStyle(li, "::after");
        const line = getComputedStyle(li, "::before");
        return {
          // How far the version and the body sit from each of the list's edges.
          metaLeft: Math.abs(Math.round(meta.left - list.left)),
          metaRight: Math.abs(Math.round(list.right - meta.right)),
          bodyLeft: Math.abs(Math.round(body.left - list.left)),
          bodyRight: Math.abs(Math.round(list.right - body.right)),
          stacked: body.top >= meta.bottom,
          sticky: getComputedStyle(li.querySelector(".block-changelog__meta")!).position,
          dot: dot.content !== "none" ? dot.width : null,
          line: line.content !== "none" && line.display !== "none" ? line.width : null,
        };
      }),
    };
  });
}

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-changelog--default",
    `sets the version in a rail at the start from md, and over the release narrower (${dir})`,
    async (page) => {
      await resize(page, 1280);
      const wide = await layoutOf(page, "changelog-rail");
      expect(wide.releases).toHaveLength(4);
      for (const release of wide.releases) {
        const start = dir === "ltr" ? release.metaLeft : release.metaRight;
        const body = dir === "ltr" ? release.bodyLeft : release.bodyRight;
        expect(start).toBe(0);
        // The rail (10rem) and the gap the line runs down (48px).
        expect(body).toBe(208);
        expect(release.stacked).toBe(false);
        expect(release.sticky).toBe("sticky");
        expect(release.dot).toBe("12px");
      }
      // A stretch of line from each dot to the next, and none after the last.
      expect(wide.releases.map((r) => r.line)).toEqual(["2px", "2px", "2px", null]);
      expect(wide.pageOverflow).toBe(false);

      await resize(page, 390);
      const narrow = await layoutOf(page, "changelog-rail");
      for (const release of narrow.releases) {
        expect(release.stacked).toBe(true);
        expect(release.sticky).toBe("static");
        expect(release.dot).toBeNull();
        expect(release.line).toBeNull();
        expect(dir === "ltr" ? release.bodyLeft : release.bodyRight).toBe(0);
      }
      expect(narrow.pageOverflow).toBe(false);
    },
    { dir },
  );

  storyTest(
    "components-blocks-changelog--list",
    `sets the date at the end of the version's line (${dir})`,
    async (page) => {
      const line = await page.locator('[data-testid="changelog-list"]').evaluate((section) => {
        const meta = section.querySelector(".block-changelog__meta")!;
        const box = meta.getBoundingClientRect();
        const version = meta.querySelector("h3")!.getBoundingClientRect();
        const date = meta.querySelector("time")!.getBoundingClientRect();
        return {
          versionStart: Math.abs(Math.round(version.left - box.left)),
          versionEnd: Math.abs(Math.round(box.right - version.right)),
          dateStart: Math.abs(Math.round(date.left - box.left)),
          dateEnd: Math.abs(Math.round(box.right - date.right)),
          oneLine: Math.abs(version.top + version.height / 2 - (date.top + date.height / 2)) < 2,
        };
      });
      expect(dir === "ltr" ? line.versionStart : line.versionEnd).toBe(0);
      expect(dir === "ltr" ? line.dateEnd : line.dateStart).toBe(0);
      expect(line.oneLine).toBe(true);
    },
    { dir },
  );
}

storyTest(
  "components-blocks-changelog--default",
  "keeps the version in view while its release scrolls past",
  async (page) => {
    await resize(page, 1280, 400);
    const first = page.locator('[data-testid="changelog-rail"] ol > li').first();
    const state = await first.evaluate(async (li) => {
      const article = li.querySelector("article")!;
      const meta = li.querySelector(".block-changelog__meta")!;
      // The release's top 150px above the window's.
      window.scrollTo(0, article.getBoundingClientRect().top + window.scrollY + 150);
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      return {
        articleTop: Math.round(article.getBoundingClientRect().top),
        metaTop: Math.round(meta.getBoundingClientRect().top),
        articleBottom: article.getBoundingClientRect().bottom,
        metaBottom: meta.getBoundingClientRect().bottom,
      };
    });
    expect(state.articleTop).toBe(-150);
    // Held 24px under the window's top edge, and inside its own release.
    expect(state.metaTop).toBe(24);
    expect(state.metaBottom).toBeLessThanOrEqual(state.articleBottom);
  },
);

storyTest(
  "components-blocks-changelog--default",
  "links each version to its own release, and lands on it",
  async (page) => {
    await resize(page, 1280, 400);
    const version = page.getByRole("heading", { level: 3, name: "3.1.2" });
    const link = version.getByRole("link", { name: "3.1.2" });
    await expect(link).toHaveAttribute("href", "#3.1.2");
    await link.click();
    await expect(page).toHaveURL(/#3\.1\.2$/);
    const target = page.locator("article:target");
    await expect(target).toHaveId("3.1.2");
    // Scrolled to, clear of the window's edge by its scroll margin.
    await expect
      .poll(() => target.evaluate((el) => Math.round(el.getBoundingClientRect().top)))
      .toBe(24);
  },
);

storyTest(
  "components-blocks-changelog--default",
  "names a change's link for its change, and puts the releases in an ordered list of articles",
  async (page) => {
    const section = page.getByRole("region", { name: "Changelog" });
    await expect(section.locator("ol > li > article")).toHaveCount(4);
    const link = section.getByRole("link", { name: "View change: Line, bar and area charts." });
    await expect(link).toHaveAttribute("href", "#pull-412");
    await expect(section.getByRole("link", { name: /^View change: / })).toHaveCount(2);
    const time = section.locator("time").first();
    await expect(time).toHaveAttribute("datetime", "2025-05-12");
    await expect(time).toHaveText("12 May 2025");
    // A 24px target that leaves its line no taller than its neighbours'.
    const sizes = await section
      .locator(".block-changelog__groups")
      .first()
      .evaluate((groups) => {
        const lines = [...groups.querySelectorAll(".block-changelog__change")];
        const link = groups.querySelector(".block-changelog__change-link")!.getBoundingClientRect();
        return {
          heights: [...new Set(lines.map((li) => Math.round(li.getBoundingClientRect().height)))],
          link: [Math.round(link.width), Math.round(link.height)],
        };
      });
    expect(sizes.heights).toHaveLength(1);
    expect(sizes.link).toEqual([24, 24]);
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-changelog--ungrouped",
    `starts every line's text at one edge, after the widest Tag (${dir})`,
    async (page) => {
      const lines = await page
        .locator('[data-testid="changelog-ungrouped"] .block-changelog__changes--flat')
        .last()
        .evaluate((list, rtl) => {
          const box = list.getBoundingClientRect();
          // `+ 0` turns the -0 that rounding a tiny negative gives into 0.
          const edge = (r: DOMRect) =>
            Math.round(rtl ? box.right - r.right : r.left - box.left) + 0;
          return [...list.querySelectorAll(":scope > li")].map((li) => {
            const tag = li.querySelector(".block-changelog__kind")?.getBoundingClientRect();
            const text = li.querySelector(".block-changelog__change-main")!.getBoundingClientRect();
            return { tag: tag ? edge(tag) : null, text: edge(text), tagWidth: tag?.width ?? 0 };
          });
        }, dir === "rtl");
      // "Improved", "Removed", and a line with no kind.
      expect(lines.map((l) => l.tag)).toEqual([0, 0, null]);
      const starts = new Set(lines.map((l) => l.text));
      expect(starts.size).toBe(1);
      const widest = Math.max(...lines.map((l) => l.tagWidth));
      expect([...starts][0]).toBe(Math.round(widest + 12));
    },
    { dir },
  );
}

storyTest(
  "components-blocks-changelog--ungrouped",
  "takes the caller's words for the kinds",
  async (page) => {
    const tags = page.locator('[data-testid="changelog-ungrouped"] .block-changelog__kind');
    await expect(tags).toHaveText([
      "New",
      "New",
      "Improved",
      "Fixed",
      "Fixed",
      "Improved",
      "Removed",
    ]);
  },
);

storyTest(
  "components-blocks-changelog--with-content",
  "takes the page's other mode on an inverse band, its prose and footer in place",
  async (page) => {
    const section = page.locator('[data-testid="changelog-content"]');
    await expect(section).toHaveAttribute("data-tone", "inverse");
    const colours = await section.evaluate((el) => {
      const luminance = (colour: string) => {
        const [r, g, b] = colour.match(/[\d.]+/g)!.map(Number) as [number, number, number];
        return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      };
      return {
        surface: luminance(getComputedStyle(el).backgroundColor),
        version: luminance(getComputedStyle(el.querySelector(".block-changelog__version")!).color),
        summary: luminance(getComputedStyle(el.querySelector(".block-changelog__summary")!).color),
      };
    });
    expect(colours.surface).toBeLessThan(0.3);
    expect(colours.version).toBeGreaterThan(0.8);
    expect(colours.summary).toBeGreaterThan(0.5);
    await expect(
      section
        .locator(".block-changelog__content")
        .getByRole("heading", { name: "Moving from 2.x" }),
    ).toBeVisible();
    await expect(
      section
        .locator(".block-changelog__footer")
        .getByRole("link", { name: "Releases before 3.0" }),
    ).toBeVisible();
  },
);
