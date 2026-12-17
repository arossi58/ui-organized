import { expect, test, type Locator, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * Team: what a screenshot cannot show. The columns step with the section's
 * width, a list's row lines up its parts from md, a wall names each avatar in
 * a tooltip and only the linked ones take focus, and right to left mirrors it.
 */

async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

/** A Team's cells right now: how many rows, the most in a row, and whether each row shares one height. */
const rows = (page: Page, testid: string) =>
  page.locator(`[data-testid="${testid}"]`).evaluate((el) => {
    const cells = [...el.querySelectorAll(".block-team__list > li")].map((li) =>
      li.getBoundingClientRect(),
    );
    const byTop = new Map<number, DOMRect[]>();
    for (const r of cells)
      byTop.set(Math.round(r.top), [...(byTop.get(Math.round(r.top)) ?? []), r]);
    return {
      rows: byTop.size,
      perRow: Math.max(...[...byTop.values()].map((row) => row.length)),
      evenHeights: [...byTop.values()].every(
        (row) => Math.max(...row.map((r) => r.height)) - Math.min(...row.map((r) => r.height)) < 1,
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
  "components-blocks-team--default",
  "sets eight faces four across, then three, then two, each a large avatar over the name",
  async (page) => {
    await resize(page, 1280);
    expect(await rows(page, "team-grid")).toEqual({
      rows: 2,
      perRow: 4,
      evenHeights: true,
      pageFits: true,
    });
    await resize(page, 600);
    expect(await rows(page, "team-grid")).toMatchObject({ rows: 3, perRow: 3, pageFits: true });
    await resize(page, 390);
    expect(await rows(page, "team-grid")).toMatchObject({ rows: 4, perRow: 2, pageFits: true });

    const section = page.getByRole("region", { name: "The people behind it" });
    await expect(section).toBeVisible();
    await expect(section.getByRole("listitem")).toHaveCount(8);
    // The avatar is 96px, centred over the name, and hidden: the name says it.
    const first = section.locator(".block-team__item").first();
    const avatar = first.locator(".block-team__avatar");
    expect(await avatar.evaluate((el) => el.getBoundingClientRect().width)).toBe(96);
    await expect(avatar).toHaveAttribute("aria-hidden", "true");
    const gaps = await inlineGaps(avatar, first, "ltr");
    expect(Math.abs(gaps.start - gaps.end)).toBeLessThan(1);
    // A grid has no links to tab to.
    await expect(section.getByRole("link")).toHaveCount(0);
  },
);

storyTest(
  "components-blocks-team--cards",
  "sets cards three across with their links at the foot, two narrower, one on a phone",
  async (page) => {
    await resize(page, 1280);
    expect(await rows(page, "team-cards")).toEqual({
      rows: 2,
      perRow: 3,
      evenHeights: true,
      pageFits: true,
    });
    // The links of a row line up at the cards' foot, whatever the bio's length.
    const linkTops = await page
      .locator('[data-testid="team-cards"] .block-team__item:not(.block-team__item--invite)')
      .evaluateAll((items) =>
        items
          .slice(0, 3)
          .map((li) =>
            Math.round(li.querySelector(".block-team__links")!.getBoundingClientRect().bottom),
          ),
      );
    expect(new Set(linkTops).size).toBe(1);
    await resize(page, 600);
    expect(await rows(page, "team-cards")).toMatchObject({ rows: 3, perRow: 2 });
    await resize(page, 390);
    expect(await rows(page, "team-cards")).toMatchObject({ rows: 6, perRow: 1, pageFits: true });

    // Each icon link is named for where it goes; the invite is the last card.
    const section = page.locator('[data-testid="team-cards"]');
    await expect(section.getByRole("link", { name: "Email Vinny Rossi" })).toHaveAttribute(
      "href",
      "#email-vinny-rossi",
    );
    await expect(section.locator(".block-team__links a")).toHaveCount(10);
    await expect(section.locator(".block-team__item").last()).toContainText("We're hiring");
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-team--list",
    `${dir}: sets who they are, the bio and the links side by side from md, the links at the end, and stacks them narrower`,
    async (page) => {
      const parts = () =>
        page
          .locator('[data-testid="team-list"] .block-team__item')
          .first()
          .evaluate((li) => {
            const box = (sel: string) => li.querySelector(sel)!.getBoundingClientRect();
            return {
              person: box(".block-team__person"),
              bio: box(".block-team__bio"),
              links: box(".block-team__links"),
            };
          });
      await resize(page, 1280);
      const wide = await parts();
      expect(Math.round(wide.bio.top)).toBe(Math.round(wide.person.top));
      if (dir === "ltr") {
        expect(wide.bio.left).toBeGreaterThan(wide.person.right);
        expect(wide.links.left).toBeGreaterThan(wide.bio.right);
      } else {
        expect(wide.bio.right).toBeLessThan(wide.person.left);
        expect(wide.links.right).toBeLessThan(wide.bio.left);
      }
      // The links sit at the row's end edge.
      const row = page.locator('[data-testid="team-list"] .block-team__item').first();
      const gaps = await inlineGaps(row.locator(".block-team__links"), row, dir);
      expect(gaps.end).toBeLessThan(1);

      await resize(page, 600);
      const narrow = await parts();
      expect(narrow.bio.top).toBeGreaterThanOrEqual(narrow.person.bottom);
      expect(narrow.links.top).toBeGreaterThanOrEqual(narrow.bio.bottom);
      // Who they are wraps rather than trailing off.
      await resize(page, 340);
      const clipped = await page
        .locator('[data-testid="team-list"] :is(.avatar-label__name, .avatar-label__description)')
        .evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth + 1).length);
      expect(clipped).toBe(0);
    },
    { dir },
  );
}

storyTest(
  "components-blocks-team--wall",
  "names each avatar, and a hovered one in a tooltip, whether it is a link or a picture",
  async (page) => {
    const section = page.getByRole("region", { name: "Sixteen people, four time zones" });
    await expect(section).toHaveAttribute("data-tone", "inverse");
    // Every avatar is named; the first eight are links to a profile.
    await expect(section.getByRole("link", { name: "Vinny Rossi" })).toHaveAttribute(
      "href",
      "#vinny-rossi",
    );
    await expect(section.locator(".block-team__wall-link")).toHaveCount(8);
    await expect(section.getByRole("img", { name: "Patsy Parisi" })).toBeVisible();

    const tip = page.locator('[data-scope="tooltip"][data-part="content"][data-state="open"]');
    for (const [role, name] of [
      ["img", "Patsy Parisi"],
      ["link", "Silvio Dante"],
    ] as const) {
      await section.getByRole(role, { name }).hover();
      await expect(tip).toHaveText(name);
      await page.mouse.move(0, 0);
      await expect(tip).toHaveCount(0);
    }
  },
);

storyTest(
  "components-blocks-team--wall",
  "tabs only to the linked avatars, each ringed in a circle and named in a tooltip",
  async (page) => {
    // See WEBKIT_TAB_ORDER: Safari's default tab order skips links.
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    const section = page.getByRole("region", { name: "Sixteen people, four time zones" });
    const tip = page.locator('[data-scope="tooltip"][data-part="content"][data-state="open"]');

    // Focus opens the avatar's tooltip, which describes it.
    const vinny = section.getByRole("link", { name: "Vinny Rossi" });
    await vinny.focus();
    await expect(tip).toHaveText("Vinny Rossi");
    await expect(vinny).toHaveAttribute("aria-describedby", (await tip.getAttribute("id"))!);
    // Tab moves to the next avatar. (Not asserting the tooltip on this hop:
    // in Firefox the library's Tooltip opens only every other one of a row of
    // adjacent triggers as focus moves between them.)
    await page.keyboard.press("Tab");
    const silvio = section.getByRole("link", { name: "Silvio Dante" });
    await expect(silvio).toBeFocused();
    // The ring is a circle round the avatar.
    expect(await silvio.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("solid");
    expect(await silvio.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)).toBe("9999px");
    // Past the last linked avatar, Tab skips the pictures and lands on the invite.
    await section.getByRole("link", { name: "Meadow Soprano" }).focus();
    await page.keyboard.press("Tab");
    await expect(section.getByRole("link", { name: "Join us" })).toBeFocused();
  },
);

storyTest(
  "components-blocks-team--wall",
  "packs the avatars as tight as they fit, rows centred, with the page never scrolling sideways",
  async (page) => {
    const packing = () =>
      page.locator('[data-testid="team-wall"]').evaluate((el) => {
        const list = el.querySelector(".block-team__list")!.getBoundingClientRect();
        const cells = [...el.querySelectorAll(".block-team__item")].map((li) =>
          li.getBoundingClientRect(),
        );
        const tops = [...new Set(cells.map((r) => Math.round(r.top)))];
        const firstRow = cells.filter((r) => Math.round(r.top) === tops[0]);
        const left = Math.min(...firstRow.map((r) => r.left)) - list.left;
        const right = list.right - Math.max(...firstRow.map((r) => r.right));
        return {
          rows: tops.length,
          centred: Math.abs(left - right) < 2,
          pageFits: document.documentElement.scrollWidth <= innerWidth,
        };
      });
    await resize(page, 1280);
    expect(await packing()).toEqual({ rows: 2, centred: true, pageFits: true });
    await resize(page, 390);
    const narrow = await packing();
    expect(narrow.rows).toBeGreaterThan(2);
    expect(narrow).toMatchObject({ centred: true, pageFits: true });
  },
);
