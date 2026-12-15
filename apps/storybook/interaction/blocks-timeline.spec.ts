import { expect, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";
import { openStory } from "../shared/story";

/**
 * Timeline: what a static screenshot cannot show.
 *
 * - The line and the entries follow the section's width: alternating sides
 *   and running across from 45rem, one column narrower.
 * - Both follow the page's direction.
 * - A horizontal row too wide for the column scrolls, from the keyboard too.
 * - The reveal hides only what is below the fold, only after mount, never an
 *   entry already on screen, and nothing for a reader who prefers less motion.
 */

async function resize(page: Page, width: number, height = 900) {
  await page.setViewportSize({ width, height });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

/** Where each entry's marker and body sit, relative to the list. */
function layoutOf(page: Page, testid: string) {
  return page.locator(`[data-testid="${testid}"]`).evaluate((section) => {
    const list = section.querySelector("ol")!.getBoundingClientRect();
    const scroller = section.querySelector<HTMLElement>(".block-timeline__scroller");
    return {
      scrolls: scroller ? scroller.scrollWidth > scroller.clientWidth : false,
      pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
      entries: [...section.querySelectorAll("li")].map((li) => {
        const marker = li.querySelector(".block-timeline__marker")!.getBoundingClientRect();
        const body = li.querySelector(".block-timeline__body")!.getBoundingClientRect();
        return {
          top: Math.round(li.getBoundingClientRect().top),
          markerCentre: Math.round(marker.left + marker.width / 2 - list.left),
          listWidth: Math.round(list.width),
          // Which side of its marker the entry's text is on.
          side: body.left >= marker.right - 1 ? "after-left" : "before-left",
        };
      }),
    };
  });
}

for (const dir of ["ltr", "rtl"] as const) {
  // Text after the marker in reading order: to its right in ltr, its left in rtl.
  const after = dir === "ltr" ? "after-left" : "before-left";

  storyTest(
    "components-blocks-timeline--default",
    `runs down the column, each entry beside its marker on the line (${dir})`,
    async (page) => {
      const layout = await layoutOf(page, "timeline-default");
      expect(layout.entries).toHaveLength(6);
      const centres = new Set(layout.entries.map((e) => e.markerCentre));
      // Every marker on the one line, at the list's start edge.
      expect(centres.size).toBe(1);
      const centre = [...centres][0]!;
      const width = layout.entries[0]!.listWidth;
      expect(dir === "ltr" ? centre : width - centre).toBe(16);
      expect(layout.entries.every((e) => e.side === after)).toBe(true);
      // One under another.
      const tops = layout.entries.map((e) => e.top);
      expect(tops).toEqual([...tops].sort((a, b) => a - b));

      // The connector runs from one marker towards the next, on the line.
      const connector = await page
        .locator('[data-testid="timeline-default"] li')
        .first()
        .evaluate((li) => {
          const line = getComputedStyle(li, "::before");
          const marker = li.querySelector(".block-timeline__marker")!.getBoundingClientRect();
          return { width: line.width, shown: line.display !== "none", marker: marker.width };
        });
      expect(connector).toEqual({ width: "2px", shown: true, marker: 32 });
      const last = await page
        .locator('[data-testid="timeline-default"] li')
        .last()
        .evaluate((li) => getComputedStyle(li, "::before").display);
      expect(last).toBe("none");
    },
    { dir },
  );

  storyTest(
    "components-blocks-timeline--alternate",
    `alternates sides of a centred line from md, one column narrower (${dir})`,
    async (page) => {
      await resize(page, 1280);
      const wide = await layoutOf(page, "timeline-alternate");
      for (const entry of wide.entries) {
        expect(Math.abs(entry.markerCentre - entry.listWidth / 2)).toBeLessThanOrEqual(1);
      }
      // The first at the start, then turn and turn about.
      const before = dir === "ltr" ? "before-left" : "after-left";
      expect(wide.entries.map((e) => e.side)).toEqual([
        before,
        after,
        before,
        after,
        before,
        after,
      ]);

      await resize(page, 390);
      const narrow = await layoutOf(page, "timeline-alternate");
      expect(new Set(narrow.entries.map((e) => e.markerCentre)).size).toBe(1);
      expect(narrow.entries.every((e) => e.side === after)).toBe(true);
      expect(narrow.pageOverflow).toBe(false);
    },
    { dir },
  );

  storyTest(
    "components-blocks-timeline--horizontal",
    `lays the entries along a row from md, in reading order, and down the column narrower (${dir})`,
    async (page) => {
      await resize(page, 1280);
      const wide = await layoutOf(page, "timeline-horizontal");
      expect(new Set(wide.entries.map((e) => e.top)).size).toBe(1);
      const centres = wide.entries.map((e) => e.markerCentre);
      const ordered = [...centres].sort((a, b) => (dir === "ltr" ? a - b : b - a));
      expect(centres).toEqual(ordered);
      expect(wide.scrolls).toBe(true);
      expect(wide.pageOverflow).toBe(false);

      await resize(page, 390);
      const narrow = await layoutOf(page, "timeline-horizontal");
      const tops = narrow.entries.map((e) => e.top);
      expect(new Set(tops).size).toBe(6);
      expect(new Set(narrow.entries.map((e) => e.markerCentre)).size).toBe(1);
      expect(narrow.scrolls).toBe(false);
      expect(narrow.pageOverflow).toBe(false);
    },
    { dir },
  );
}

storyTest(
  "components-blocks-timeline--horizontal",
  "scrolls its row from the keyboard, in a group named by the title",
  async (page) => {
    await resize(page, 1280);
    const group = page.getByRole("group", { name: "The road so far" });
    await page.keyboard.press("Tab");
    await expect(group).toBeFocused();
    if (page.context().browser()?.browserType().name() !== "webkit") {
      // See WEBKIT_FOCUS_VISIBLE.
      expect(await group.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("solid");
    }
    // WebKit lets the first press after Tab go by, so press until it moves.
    await expect
      .poll(async () => {
        await page.keyboard.press("ArrowRight");
        return group.evaluate((el) => el.scrollLeft);
      })
      .toBeGreaterThan(0);
  },
);

// ── reveal ──────────────────────────────────────────────────────────────────

const REVEAL = '[data-testid="timeline-reveal"]';

/** Each entry: marked seen, and how opaque it is now. */
function revealOf(page: Page) {
  return page.locator(REVEAL).evaluate((section) => ({
    revealing: section.querySelector("ol")!.hasAttribute("data-revealing"),
    entries: [...section.querySelectorAll("li")].map((li) => ({
      revealed: li.hasAttribute("data-revealed"),
      opacity: Number(getComputedStyle(li).opacity),
      inView: li.getBoundingClientRect().top < window.innerHeight,
    })),
  }));
}

storyTest(
  "components-blocks-timeline--reveal",
  "shows what is on screen at once, and the rest as it scrolls into view",
  async (page) => {
    // Short enough that the last entries start below the fold.
    await page.setViewportSize({ width: 1280, height: 600 });
    await openStory(page, "components-blocks-timeline--reveal");
    const start = await revealOf(page);
    expect(start.revealing).toBe(true);
    for (const entry of start.entries) {
      expect(entry.revealed).toBe(entry.inView);
      expect(entry.opacity).toBe(entry.inView ? 1 : 0);
    }
    expect(start.entries.filter((e) => !e.revealed).length).toBeGreaterThan(0);

    const last = page.locator(`${REVEAL} li`).last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toHaveAttribute("data-revealed", "");
    await expect.poll(() => last.evaluate((li) => getComputedStyle(li).opacity)).toBe("1");
  },
);

storyTest(
  "components-blocks-timeline--reveal",
  "never hides an entry already on screen, even for a moment",
  async (page) => {
    // Record every attribute change on the timeline from the first paint, in
    // order: an entry in view must be marked seen before the list starts
    // hiding the unseen ones.
    await page.addInitScript(() => {
      const log: string[] = [];
      (window as unknown as { revealLog: string[] }).revealLog = log;
      new MutationObserver((records) => {
        for (const record of records) {
          const el = record.target as Element;
          if (record.attributeName === "data-revealing" && el.tagName === "OL") log.push("list");
          if (record.attributeName === "data-revealed" && el.tagName === "LI") {
            const index = [...el.parentElement!.children].indexOf(el);
            log.push(`entry-${index}`);
          }
        }
      }).observe(document, {
        subtree: true,
        attributes: true,
        attributeFilter: ["data-revealing", "data-revealed"],
      });
    });
    await openStory(page, "components-blocks-timeline--reveal");
    const log = await page.evaluate(() => (window as unknown as { revealLog: string[] }).revealLog);
    expect(log[0]).toBe("entry-0");
    expect(log.indexOf("entry-0")).toBeLessThan(log.indexOf("list"));
  },
);

storyTest(
  "components-blocks-timeline--reveal",
  "hides nothing for a reader who prefers less motion",
  async (page) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1280, height: 600 });
    await openStory(page, "components-blocks-timeline--reveal");
    const state = await revealOf(page);
    expect(state.revealing).toBe(false);
    expect(state.entries.every((e) => e.opacity === 1)).toBe(true);
  },
);
