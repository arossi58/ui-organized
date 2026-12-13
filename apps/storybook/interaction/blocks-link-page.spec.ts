import { expect, test, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * LinkPage: what a static screenshot cannot show.
 *
 * - It fills the window and centres its column in it; without `fill` it is as
 *   tall as its content.
 * - The column is 26rem at its widest and the window's width, less the gutter,
 *   on a phone. Every link is the column's width.
 * - It is a page: one main landmark, an h1, a navigation of links, and a
 *   named list of social links, each named by its label.
 * - The keyboard walks the links in order, then the socials.
 * - A link's icon sits before its text in either direction.
 */

async function resize(page: Page, width: number, height = 800) {
  await page.setViewportSize({ width, height });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

function layoutOf(page: Page, testid: string) {
  return page.locator(`[data-testid="${testid}"]`).evaluate((root) => {
    const box = root.getBoundingClientRect();
    const inner = root.querySelector(".block-link-page__inner")!.getBoundingClientRect();
    const links = [...root.querySelectorAll(".block-link-page__link")].map((el) =>
      el.getBoundingClientRect(),
    );
    return {
      pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
      height: Math.round(box.height),
      window: window.innerHeight,
      columnWidth: Math.round(inner.width),
      // How far the column's centre is from the root's, each way.
      offCentreX: Math.abs(inner.left + inner.width / 2 - (box.left + box.width / 2)),
      offCentreY: Math.abs(inner.top + inner.height / 2 - (box.top + box.height / 2)),
      linkWidths: [...new Set(links.map((r) => Math.round(r.width)))],
      linkHeights: links.map((r) => Math.round(r.height)),
      stacked: links.every((r, i) => i === 0 || r.top >= links[i - 1]!.bottom),
    };
  });
}

storyTest(
  "components-blocks-linkpage--default",
  "fills the window and centres a 26rem column in it, every link the column's width",
  async (page) => {
    await resize(page, 1280, 800);
    const layout = await layoutOf(page, "link-page-default");
    expect(layout.height).toBe(800);
    expect(layout.columnWidth).toBe(416);
    expect(layout.offCentreX).toBeLessThanOrEqual(1);
    expect(layout.offCentreY).toBeLessThanOrEqual(1);
    expect(layout.linkWidths).toEqual([416]);
    expect(layout.stacked).toBe(true);
    // A link with a line under its label is taller than one without; none is squashed.
    expect(layout.linkHeights[1]!).toBeGreaterThan(layout.linkHeights[0]!);
    expect(Math.min(...layout.linkHeights)).toBeGreaterThanOrEqual(48);

    // Taller than the window, it grows rather than clipping.
    await resize(page, 1280, 300);
    const short = await layoutOf(page, "link-page-default");
    expect(short.height).toBeGreaterThan(300);
  },
);

storyTest(
  "components-blocks-linkpage--default",
  "takes the window's width, less the gutter, on a phone",
  async (page) => {
    await resize(page, 390, 800);
    const layout = await layoutOf(page, "link-page-default");
    expect(layout.pageOverflow).toBe(false);
    expect(layout.columnWidth).toBe(350);
    expect(layout.linkWidths).toEqual([350]);
  },
);

storyTest(
  "components-blocks-linkpage--links-only",
  "is as tall as its content without fill",
  async (page) => {
    const layout = await layoutOf(page, "link-page-links");
    expect(layout.height).toBeLessThan(layout.window);
    expect(layout.offCentreX).toBeLessThanOrEqual(1);
    await expect(page.locator('[data-testid="link-page-links"] ul')).toHaveCount(1);
  },
);

storyTest(
  "components-blocks-linkpage--default",
  "is a page: a main landmark, an h1, a navigation of links and a named list of socials",
  async (page) => {
    const main = page.getByRole("main");
    await expect(main).toHaveCount(1);
    await expect(main.getByRole("heading", { level: 1, name: "UI Organized" })).toBeVisible();
    const nav = main.getByRole("navigation", { name: "Links" });
    await expect(nav.getByRole("listitem")).toHaveCount(4);
    await expect(nav.getByRole("link")).toHaveCount(4);
    // The description is part of the link's name, after its label.
    await expect(
      nav.getByRole("link", { name: "Theme Builder Pick a colour and a type scale, then export" }),
    ).toHaveAttribute("href", "#builder");
    const socials = main.getByRole("list", { name: "Social profiles" });
    await expect(socials.getByRole("link")).toHaveCount(3);
    await expect(socials.getByRole("link", { name: "Email" })).toHaveAttribute("href", "#email");
    // The avatar repeats the name beside it, so it is hidden.
    await expect(main.locator(".avatar")).toHaveAttribute("aria-hidden", "true");
  },
);

storyTest(
  "components-blocks-linkpage--default",
  "walks the links in order from the keyboard, then the socials",
  async (page) => {
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    const names = [
      "Read the docs",
      /^Theme Builder/,
      "Browse the components",
      "What's new",
      "Email",
      "Community",
      "Source",
    ];
    for (const name of names) {
      await page.keyboard.press("Tab");
      const link = page.getByRole("link", { name });
      await expect(link).toBeFocused();
      expect(await link.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("solid");
    }
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-linkpage--default",
    `sets a link's icon before its text, the two centred together (${dir})`,
    async (page) => {
      const link = await page
        .locator('[data-testid="link-page-default"] .block-link-page__link')
        .nth(1)
        .evaluate((el) => {
          const box = el.getBoundingClientRect();
          const icon = el.querySelector(".icon")!.getBoundingClientRect();
          const text = el.querySelector(".block-link-page__text")!.getBoundingClientRect();
          const left = Math.min(icon.left, text.left);
          const right = Math.max(icon.right, text.right);
          return {
            iconFirst: icon.right <= text.left,
            iconLast: icon.left >= text.right,
            offCentre: Math.abs((left + right) / 2 - (box.left + box.width / 2)),
            labelOverDetail:
              el.querySelector(".block-link-page__label")!.getBoundingClientRect().bottom <=
              el.querySelector(".block-link-page__detail")!.getBoundingClientRect().top + 1,
          };
        });
      expect(dir === "ltr" ? link.iconFirst : link.iconLast).toBe(true);
      expect(link.offCentre).toBeLessThanOrEqual(1);
      expect(link.labelOverDetail).toBe(true);
    },
    { dir },
  );
}

storyTest(
  "components-blocks-linkpage--inverse",
  "takes the page's other mode, and draws a social without an icon as a text link",
  async (page) => {
    const root = page.locator('[data-testid="link-page-inverse"]');
    await expect(root).toHaveAttribute("data-tone", "inverse");
    const colours = await root.evaluate((el) => {
      const luminance = (colour: string) => {
        const [r, g, b] = colour.match(/[\d.]+/g)!.map(Number) as [number, number, number];
        return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      };
      return {
        surface: luminance(getComputedStyle(el).backgroundColor),
        name: luminance(getComputedStyle(el.querySelector(".block-link-page__name")!).color),
      };
    });
    expect(colours.surface).toBeLessThan(0.3);
    expect(colours.name).toBeGreaterThan(0.8);
    const socials = root.getByRole("list", { name: "Social profiles" });
    await expect(socials.getByRole("link", { name: "Newsletter" })).toHaveText("Newsletter");
    await expect(socials.getByRole("link", { name: "Email" })).toHaveText("");
  },
);
