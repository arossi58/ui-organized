import { expect, test, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * Locations: what a screenshot cannot show. The list sits beside the map from
 * md and stacks below it, on the side `mapPosition` names in either direction;
 * the map stays in view as the list scrolls; a selectable name is a toggle
 * that moves the story's own pin; and the grid steps with the section.
 */

async function resize(page: Page, width: number, height = 900) {
  await page.setViewportSize({ width, height });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

/** Where the list and the map's frame are, and whether the page fits its window. */
const layout = (page: Page, testid: string) =>
  page.locator(`[data-testid="${testid}"]`).evaluate((el) => {
    const box = (sel: string) => {
      const r = el.querySelector(sel)!.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width };
    };
    return {
      list: box(".block-locations__list"),
      map: box(".block-locations__map"),
      pageFits: document.documentElement.scrollWidth <= innerWidth,
    };
  });

/** The places' cards right now: how many rows, the most in a row, and whether a row shares one height. */
const rows = (page: Page, testid: string) =>
  page.locator(`[data-testid="${testid}"]`).evaluate((el) => {
    const cells = [...el.querySelectorAll(".block-locations__list > li")].map((li) =>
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

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-locations--default",
    `${dir}: sets the list beside the map from md, the map at the end and the wider side, and stacks them narrower`,
    async (page) => {
      await resize(page, 1280);
      const wide = await layout(page, "locations-split");
      expect(wide.pageFits).toBe(true);
      expect(Math.round(wide.map.top)).toBe(Math.round(wide.list.top));
      expect(wide.map.width).toBeGreaterThan(wide.list.width);
      if (dir === "ltr") expect(wide.map.left).toBeGreaterThan(wide.list.right);
      else expect(wide.map.right).toBeLessThan(wide.list.left);

      // Below md the two stack in the same order: the list, then the map.
      await resize(page, 600);
      const narrow = await layout(page, "locations-split");
      expect(narrow.map.top).toBeGreaterThanOrEqual(narrow.list.bottom);
      expect(Math.round(narrow.map.width)).toBe(Math.round(narrow.list.width));
      await resize(page, 340);
      expect((await layout(page, "locations-split")).pageFits).toBe(true);
    },
    { dir },
  );
}

storyTest(
  "components-blocks-locations--default",
  "names the section, the places and the map, and fills the map's frame",
  async (page) => {
    const section = page.getByRole("region", { name: "Where to find us" });
    await expect(section).toBeVisible();
    await expect(section.getByRole("listitem")).toHaveCount(3);
    await expect(section.getByRole("heading", { level: 3 })).toHaveText([
      "Harbour studio",
      "Old Town office",
      "Hillside workshop",
    ]);
    // Not selectable: no buttons, and the names are plain headings.
    await expect(section.getByRole("button")).toHaveCount(0);
    // A detail with an href is a link; the action is one too.
    await expect(section.getByRole("link", { name: "+1 555 010 0142" })).toHaveAttribute(
      "href",
      "tel:+15550100142",
    );
    await expect(section.getByRole("link", { name: "Get directions" })).toHaveCount(3);

    // The frame is a group named "Map", and what is in it fills it.
    const frame = section.getByRole("group", { name: "Map" });
    const filled = await frame.evaluate((el) => {
      const outer = el.getBoundingClientRect();
      const inner = el.firstElementChild!.getBoundingClientRect();
      const style = getComputedStyle(el);
      return {
        // The frame's border is 1px a side.
        width: Math.round(outer.width - inner.width),
        height: Math.round(outer.height - inner.height),
        rounded: parseFloat(style.borderTopLeftRadius) > 0,
        clipped: style.overflow,
      };
    });
    expect(filled).toEqual({ width: 2, height: 2, rounded: true, clipped: "hidden" });
  },
);

storyTest(
  "components-blocks-locations--default",
  "keeps the map in view as a long list scrolls past it",
  async (page) => {
    // A window shorter than the list, so the page scrolls.
    await resize(page, 1280, 500);
    const frame = page.locator('[data-testid="locations-split"] .block-locations__map');
    expect(await frame.evaluate((el) => getComputedStyle(el).position)).toBe("sticky");
    const before = await frame.evaluate((el) => el.getBoundingClientRect().top);
    await page.evaluate(() => window.scrollTo(0, 400));
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
    const after = await frame.evaluate((el) => el.getBoundingClientRect().top);
    // It has not gone up with the page: it holds near the top of the window.
    expect(before - after).toBeLessThan(400);
    expect(after).toBeGreaterThanOrEqual(0);
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-locations--selectable",
    `${dir}: puts the map at the start, first in the page and in the tab order`,
    async (page) => {
      await resize(page, 1280);
      const wide = await layout(page, "locations-selectable");
      if (dir === "ltr") expect(wide.map.right).toBeLessThan(wide.list.left);
      else expect(wide.map.left).toBeGreaterThan(wide.list.right);
      expect(wide.map.width).toBeGreaterThan(wide.list.width);
      // Below md it comes first, as it does in the markup.
      await resize(page, 600);
      const narrow = await layout(page, "locations-selectable");
      expect(narrow.list.top).toBeGreaterThanOrEqual(narrow.map.bottom);
    },
    { dir },
  );
}

storyTest(
  "components-blocks-locations--selectable",
  "selects a place from its name, by pointer and by keyboard, and marks it",
  async (page) => {
    const section = page.getByRole("region", { name: "Pick a place" });
    await expect(section.getByRole("group", { name: "Map of the three places" })).toBeVisible();
    const names = section.getByRole("button");
    await expect(names).toHaveText(["Harbour studio", "Old Town office", "Hillside workshop"]);
    // The story starts on the second place.
    const pressed = () =>
      names.evaluateAll((buttons) => buttons.map((b) => b.getAttribute("aria-pressed")));
    expect(await pressed()).toEqual(["false", "true", "false"]);
    const selected = section.locator(".block-location--selected");
    await expect(selected).toHaveCount(1);
    await expect(selected).toContainText("Old Town office");
    // The selected card is ringed in the colour of its name.
    const ring = await selected.locator(".block-location__card").evaluate((el) => {
      const style = getComputedStyle(el);
      return { shadow: style.boxShadow, border: style.borderTopColor };
    });
    expect(ring.shadow).not.toBe("none");
    expect(
      await names
        .nth(1)
        .evaluate((el, border) => getComputedStyle(el).color === border, ring.border),
    ).toBe(true);
    // The list doesn't shift when the selection moves: the ring is drawn inside.
    const tops = () =>
      section
        .locator(".block-location")
        .evaluateAll((items) => items.map((li) => Math.round(li.getBoundingClientRect().top)));
    const before = await tops();

    await names.nth(0).click();
    expect(await pressed()).toEqual(["true", "false", "false"]);
    await expect(selected).toContainText("Harbour studio");
    expect(await tops()).toEqual(before);
    // The story's own map followed: its large pin is the first place's.
    await expect(section.locator("svg circle[r='20']")).toHaveCount(1);

    // Enter and Space press a name, as on any button; focus stays on it.
    await names.nth(2).focus();
    await page.keyboard.press("Enter");
    expect(await pressed()).toEqual(["false", "false", "true"]);
    await expect(names.nth(2)).toBeFocused();
    await names.nth(1).focus();
    await page.keyboard.press("Space");
    expect(await pressed()).toEqual(["false", "true", "false"]);
  },
);

storyTest(
  "components-blocks-locations--selectable",
  "tabs from a place's name to its links, with a ring on the name",
  async (page) => {
    // See WEBKIT_TAB_ORDER: Safari's default tab order skips links.
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    const section = page.getByRole("region", { name: "Pick a place" });
    const first = section.getByRole("button", { name: "Harbour studio" });
    await first.focus();
    await expect(first).toBeFocused();
    expect(await first.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("solid");
    await page.keyboard.press("Tab");
    await expect(section.getByRole("link", { name: "+1 555 010 0142" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(section.getByRole("link", { name: "Get directions" }).first()).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(section.getByRole("button", { name: "Old Town office" })).toBeFocused();
  },
);

storyTest(
  "components-blocks-locations--stacked",
  "puts the map above a grid of places, three across, then two, then one, their links at the foot",
  async (page) => {
    await resize(page, 1280);
    const wide = await layout(page, "locations-stacked");
    expect(wide.list.top).toBeGreaterThanOrEqual(wide.map.bottom);
    expect(Math.round(wide.map.width)).toBe(Math.round(wide.list.width));
    expect(await rows(page, "locations-stacked")).toEqual({
      rows: 1,
      perRow: 3,
      evenHeights: true,
      pageFits: true,
    });
    // The actions line up at the cards' foot, whatever is above them.
    const feet = await page
      .locator('[data-testid="locations-stacked"] .block-location__action')
      .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().bottom)));
    expect(new Set(feet).size).toBe(1);

    await resize(page, 600);
    expect(await rows(page, "locations-stacked")).toMatchObject({ rows: 2, perRow: 2 });
    await resize(page, 390);
    expect(await rows(page, "locations-stacked")).toMatchObject({
      rows: 3,
      perRow: 1,
      pageFits: true,
    });
  },
);

storyTest(
  "components-blocks-locations--no-map",
  "is a grid of places across the full width with no map, on an inverse band",
  async (page) => {
    await resize(page, 1280);
    const section = page.getByRole("region", { name: "Our offices" });
    await expect(section).toHaveAttribute("data-tone", "inverse");
    await expect(section.getByRole("group")).toHaveCount(0);
    // Four places: two across, so no row is left with one.
    expect(await rows(page, "locations-no-map")).toEqual({
      rows: 2,
      perRow: 2,
      evenHeights: true,
      pageFits: true,
    });
    // The inverse band flips the text with the surface.
    const colours = await section.evaluate((el) => {
      const name = el.querySelector(".block-location__name")!;
      return { text: getComputedStyle(name).color, surface: getComputedStyle(el).backgroundColor };
    });
    expect(colours.text).not.toBe(colours.surface);
    const lum = (rgb: string) => {
      const [r, g, b] = rgb.match(/[\d.]+/g)!.map(Number) as [number, number, number];
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    expect(lum(colours.text)).toBeGreaterThan(lum(colours.surface));
    await resize(page, 390);
    expect(await rows(page, "locations-no-map")).toMatchObject({
      rows: 4,
      perRow: 1,
      pageFits: true,
    });
  },
);
