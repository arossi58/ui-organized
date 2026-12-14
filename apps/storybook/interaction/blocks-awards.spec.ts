import { expect, test, type Locator, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * Awards: what a screenshot cannot show. The grid's columns step with the
 * section's width and centre a short row, a linked award is one link that a
 * click anywhere on the award follows, its focus ring goes round the award,
 * and a list's year sits at the end edge in either direction.
 */

async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

/** An Awards grid right now: its rows, the most in a row, whether the last row is centred, and the badge's height. */
const rows = (page: Page, testid: string) =>
  page.locator(`[data-testid="${testid}"]`).evaluate((el) => {
    const list = el.querySelector(".block-awards__list")!.getBoundingClientRect();
    const cells = [...el.querySelectorAll(".block-awards__item")].map((li) =>
      li.getBoundingClientRect(),
    );
    const byTop = new Map<number, DOMRect[]>();
    for (const r of cells)
      byTop.set(Math.round(r.top), [...(byTop.get(Math.round(r.top)) ?? []), r]);
    const last = [...byTop.values()].at(-1)!;
    const left = Math.min(...last.map((r) => r.left)) - list.left;
    const right = list.right - Math.max(...last.map((r) => r.right));
    return {
      rows: byTop.size,
      perRow: Math.max(...[...byTop.values()].map((row) => row.length)),
      lastRow: Math.abs(left - right) < 2 ? "centred" : left < right ? "start" : "end",
      badge: Math.round(
        el.querySelector(".block-awards__logo svg")!.getBoundingClientRect().height,
      ),
      pageFits: document.documentElement.scrollWidth <= innerWidth,
    };
  });

/** How far `inner` sits from `outer`'s start and end edges, in `dir`. */
async function inlineGaps(inner: Locator, outer: Locator, dir: "ltr" | "rtl") {
  const a = await inner.boundingBox();
  const b = await outer.boundingBox();
  if (!a || !b) throw new Error("not laid out");
  const left = a.x - b.x;
  const right = b.x + b.width - (a.x + a.width);
  return dir === "rtl" ? { start: right, end: left } : { start: left, end: right };
}

storyTest(
  "components-blocks-awards--default",
  "sets five badges in a row, then rows of three and two with the short one centred",
  async (page) => {
    await resize(page, 1280);
    expect(await rows(page, "awards-grid")).toEqual({
      rows: 1,
      perRow: 5,
      lastRow: "centred",
      badge: 64,
      pageFits: true,
    });
    await resize(page, 600);
    expect(await rows(page, "awards-grid")).toMatchObject({
      rows: 2,
      perRow: 3,
      lastRow: "centred",
    });
    await resize(page, 390);
    expect(await rows(page, "awards-grid")).toMatchObject({ rows: 3, perRow: 2, pageFits: true });

    const section = page.getByRole("region", { name: "Award-winning, five times over" });
    await expect(section.getByRole("listitem")).toHaveCount(5);
    // The badges are decoration beside the words that say what they show.
    await expect(section.locator(".block-awards__logo").first()).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    await expect(section.getByRole("link")).toHaveCount(0);
  },
);

storyTest(
  "components-blocks-awards--linked",
  "starts a short row at the edge, each award one link named by its title",
  async (page) => {
    await resize(page, 1280);
    expect(await rows(page, "awards-linked")).toMatchObject({
      rows: 2,
      perRow: 3,
      lastRow: "start",
    });
    const section = page.locator('[data-testid="awards-linked"]');
    await expect(section).toHaveAttribute("data-tone", "inverse");
    // One link an award, named by its title alone.
    await expect(section.getByRole("link")).toHaveCount(5);
    await expect(
      section.getByRole("link", { name: "Design of the year", exact: true }),
    ).toHaveAttribute("href", "#award-2");
  },
);

storyTest(
  "components-blocks-awards--linked",
  "rings the whole award when its link takes focus from the keyboard",
  async (page) => {
    // See WEBKIT_TAB_ORDER: Safari's default tab order skips links.
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    const section = page.locator('[data-testid="awards-linked"]');
    const link = section.getByRole("link", { name: "Design of the year", exact: true });
    await section.getByRole("link", { name: "Best developer tool" }).focus();
    await page.keyboard.press("Tab");
    await expect(link).toBeFocused();
    const ring = await link.evaluate((el) => {
      const after = getComputedStyle(el, "::after");
      return {
        own: getComputedStyle(el).outlineStyle,
        after: after.outlineStyle,
        // Placed over the whole award, which it is positioned against.
        covers:
          after.position === "absolute" &&
          getComputedStyle(el.closest("li")!).position === "relative" &&
          [after.top, after.right, after.bottom, after.left].every((v) => parseFloat(v) <= 0),
      };
    });
    expect(ring).toEqual({ own: "none", after: "solid", covers: true });
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-awards--list",
    `${dir}: gives each award a row, the badge at the start and the year at the end, and a click anywhere follows its link`,
    async (page) => {
      await resize(page, 1280);
      const row = page.locator('[data-testid="awards-list"] .block-awards__item').first();
      const logo = await inlineGaps(row.locator(".block-awards__logo"), row, dir);
      expect(logo.start).toBeLessThan(1);
      const year = await inlineGaps(row.locator(".block-awards__year"), row, dir);
      expect(year.end).toBeLessThan(1);
      // The titles line up, badge or not.
      const starts = await page
        .locator('[data-testid="awards-list"] .block-awards__title')
        .evaluateAll(
          (els, rtl) =>
            els.map((el) => Math.round(el.getBoundingClientRect()[rtl ? "right" : "left"])),
          dir === "rtl",
        );
      expect(new Set(starts).size).toBe(1);

      // The issuer is not part of the link, but a click on it follows the link.
      // Playwright's own click refuses an element another covers, which is
      // the point here: click where the issuer is drawn.
      const issuer = (await row.locator(".block-awards__issuer").boundingBox())!;
      await page.mouse.click(issuer.x + issuer.width / 2, issuer.y + issuer.height / 2);
      await expect.poll(() => page.evaluate(() => location.hash)).toBe("#award-1");
      await resize(page, 390);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    },
    { dir },
  );
}
