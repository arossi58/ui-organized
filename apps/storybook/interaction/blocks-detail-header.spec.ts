import { expect, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * DetailHeader: what a screenshot cannot show.
 *
 * - The title is the page's heading and comes first; the trail is a
 *   navigation landmark whose last step is the current page.
 * - `split` sets the media beside the text from 45rem, at the end or the
 *   start, mirrored right to left, and under the text narrower.
 * - `cover` fills its panel with the media and sets the text at its foot in
 *   the dark mode's colours, each at AA contrast even over a white image.
 * - The countdown runs once the page has a clock.
 */

const NARROW = 390;
const WIDE = 1280;

async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

/** Where the text and the media sit, relative to each other. */
const arrangement = (page: Page, testId: string) =>
  page.locator(`[data-testid="${testId}"]`).evaluate((root) => {
    const box = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
    const body = box(".block-detail-header__body");
    const media = box(".block-detail-header__media");
    const layout = root.querySelector(".block-detail-header__layout")!;
    return {
      mediaAfter: media.left >= body.right,
      mediaBefore: media.right <= body.left,
      mediaUnder: media.top >= body.bottom,
      equal: Math.abs(media.width - body.width) <= 1,
      textFirst: layout.firstElementChild!.classList.contains("block-detail-header__body"),
      pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
    };
  });

storyTest(
  "components-blocks-detailheader--default",
  "is the page's heading under a trail whose last step is the current page",
  async (page) => {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Laying out against the container",
    );
    const trail = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(trail.getByRole("link")).toHaveText(["Home", "Blog"]);
    await expect(trail.locator('[aria-current="page"]')).toHaveText(
      "Laying out against the container",
    );
    await expect(page.locator(".block-detail-header__tags .tag")).toHaveText(["Guides", "Layout"]);
    const time = page.locator("time.block-detail-header__date");
    await expect(time).toHaveText("3 March 2026");
    await expect(time).toHaveAttribute("datetime", "2026-03-03");
  },
);

storyTest(
  "components-blocks-detailheader--default",
  "puts the cover under the text, and fits a narrow window",
  async (page) => {
    for (const width of [WIDE, NARROW]) {
      await resize(page, width);
      const layout = await arrangement(page, "detail-header");
      expect(layout.mediaUnder, String(width)).toBe(true);
      expect(layout.pageOverflow, String(width)).toBe(false);
    }
    // The byline wraps rather than squeezing: the date drops under the author.
    const byline = await page.locator(".block-detail-header__byline").evaluate((el) => {
      const row = el.getBoundingClientRect();
      return [...el.children].every((child) => {
        const r = child.getBoundingClientRect();
        return r.left >= row.left - 1 && r.right <= row.right + 1;
      });
    });
    expect(byline).toBe(true);
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-detailheader--split",
    `sets the media beside the text at the end from md, and under it narrower (${dir})`,
    async (page) => {
      await resize(page, WIDE);
      const wide = await arrangement(page, "detail-header-split");
      expect(dir === "ltr" ? wide.mediaAfter : wide.mediaBefore).toBe(true);
      expect(wide.equal).toBe(true);
      expect(wide.textFirst).toBe(true);

      await resize(page, NARROW);
      const narrow = await arrangement(page, "detail-header-split");
      expect(narrow.mediaUnder).toBe(true);
      expect(narrow.pageOverflow).toBe(false);
    },
    { dir },
  );

  storyTest(
    "components-blocks-detailheader--split-media-start",
    `sets the media at the start, the text still first in the document (${dir})`,
    async (page) => {
      await resize(page, WIDE);
      const wide = await arrangement(page, "detail-header-split-start");
      expect(dir === "ltr" ? wide.mediaBefore : wide.mediaAfter).toBe(true);
      expect(wide.textFirst).toBe(true);
      // Narrow, the media goes back under the text.
      await resize(page, NARROW);
      expect((await arrangement(page, "detail-header-split-start")).mediaUnder).toBe(true);
    },
    { dir },
  );
}

storyTest(
  "components-blocks-detailheader--split",
  "draws the facts in a row, each value under its label, a linked value set as the rest",
  async (page) => {
    const facts = await page.locator('[data-testid="detail-header-split"]').evaluate((root) => {
      const items = [...root.querySelectorAll(".description-list__item")];
      const size = (el: Element) => getComputedStyle(el).fontSize;
      return {
        terms: items.map((item) => item.querySelector("dt")!.textContent),
        oneRow: new Set(items.map((item) => Math.round(item.getBoundingClientRect().top))).size,
        stacked: items.every(
          (item) =>
            item.querySelector("dd")!.getBoundingClientRect().top >=
            item.querySelector("dt")!.getBoundingClientRect().bottom - 1,
        ),
        linkSize: size(root.querySelector("dd a")!),
        valueSize: size(root.querySelectorAll("dd")[1]!),
      };
    });
    expect(facts.terms).toEqual(["Client", "Year", "Role"]);
    expect(facts.oneRow).toBe(1);
    expect(facts.stacked).toBe(true);
    expect(facts.linkSize).toBe(facts.valueSize);
    await expect(page.getByRole("link", { name: "Ottermill" })).toHaveAttribute(
      "href",
      "#ottermill",
    );
  },
);

// ── cover ───────────────────────────────────────────────────────────────────

const COVER = '[data-testid="detail-header-cover"]';

storyTest(
  "components-blocks-detailheader--cover",
  "fills its panel with the media and sets the text at its foot",
  async (page) => {
    for (const width of [WIDE, NARROW]) {
      await resize(page, width);
      const cover = await page.locator(COVER).evaluate((root) => {
        const box = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
        const panel = box(".block-detail-header__layout");
        const media = box(".block-detail-header__media");
        const image = box(".block-detail-header__media img");
        const body = box(".block-detail-header__body");
        const title = box(".section-header__title");
        return {
          mediaFills:
            Math.abs(media.width - panel.width) <= 1 && Math.abs(media.height - panel.height) <= 1,
          imageFills:
            Math.abs(image.width - panel.width) <= 1 && Math.abs(image.height - panel.height) <= 1,
          fit: getComputedStyle(root.querySelector(".block-detail-header__media img")!).objectFit,
          atFoot: Math.abs(body.bottom - panel.bottom) <= 1,
          // The first line of text sits below the scrim's fade.
          clearOfFade: title.top - body.top >= 64,
          panelHeight: Math.round(panel.height),
          pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
        };
      });
      expect(cover, String(width)).toMatchObject({
        mediaFills: true,
        imageFills: true,
        fit: "cover",
        atFoot: true,
        clearOfFade: true,
        pageOverflow: false,
      });
      expect(cover.panelHeight, String(width)).toBeGreaterThanOrEqual(width === WIDE ? 640 : 384);
    }
  },
);

storyTest(
  "components-blocks-detailheader--cover",
  "sets its text in the dark mode's colours, at AA contrast over a white image",
  async (page) => {
    const report = await page.locator(COVER).evaluate((root) => {
      const body = root.querySelector<HTMLElement>(".block-detail-header__body")!;
      // A colour as the browser resolves it, whatever space it was written in.
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      const rgba = (colour: string) => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = colour;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
        return { r: r!, g: g!, b: b!, a: a! / 255 };
      };
      const luminance = ({ r, g, b }: { r: number; g: number; b: number }) => {
        const [R, G, B] = [r, g, b].map((v) => {
          const c = v / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * R! + 0.7152 * G! + 0.0722 * B!;
      };
      // The scrim over the worst image there is for light text: pure white.
      const probe = document.createElement("span");
      probe.style.backgroundColor = "var(--color-surface-curtain)";
      body.appendChild(probe);
      const curtain = rgba(getComputedStyle(probe).backgroundColor);
      probe.remove();
      const over = (v: number) => Math.round(v * curtain.a + 255 * (1 - curtain.a));
      const backdrop = luminance({ r: over(curtain.r), g: over(curtain.g), b: over(curtain.b) });
      const contrast = (selector: string) => {
        const el = root.querySelector(selector);
        if (!el) throw new Error(`no ${selector}`);
        const text = luminance(rgba(getComputedStyle(el).color));
        return (Math.max(text, backdrop) + 0.05) / (Math.min(text, backdrop) + 0.05);
      };
      return {
        theme: body.getAttribute("data-theme"),
        scheme: getComputedStyle(body).colorScheme,
        pageScheme: getComputedStyle(document.documentElement).colorScheme,
        contrast: {
          title: contrast(".section-header__title"),
          description: contrast(".section-header__description"),
          crumb: contrast(".breadcrumb__link"),
          current: contrast(".breadcrumb__current"),
          term: contrast(".description-list__term"),
          value: contrast(".description-list__details"),
          timer: contrast(".timer__value"),
        },
      };
    });
    expect(report.theme).toBe("dark");
    expect(report.scheme).toBe("dark");
    expect(report.pageScheme).toBe("light");
    for (const [part, ratio] of Object.entries(report.contrast)) {
      expect(ratio, part).toBeGreaterThanOrEqual(4.5);
    }
  },
);

storyTest(
  "components-blocks-detailheader--cover",
  "runs a Timer in place of its placeholder, over the actions",
  async (page) => {
    const root = page.locator(COVER);
    await expect(root.getByRole("timer")).toHaveCount(1);
    await expect(root.locator(".block-detail-header__placeholder")).toHaveCount(0);
    await expect(root.locator(".timer__value")).toHaveText(["02", "06", "30"]);
    await expect(root.getByRole("button", { name: "Register" })).toBeVisible();
    const order = await root.evaluate((el) => {
      const top = (selector: string) => el.querySelector(selector)!.getBoundingClientRect().top;
      return top(".block-detail-header__countdown") < top(".block-detail-header__actions");
    });
    expect(order).toBe(true);
  },
);

// ── centred, inverse ────────────────────────────────────────────────────────

storyTest(
  "components-blocks-detailheader--centered",
  "centres every row of its text, and takes the page's other mode when inverse",
  async (page) => {
    const root = page.locator('[data-testid="detail-header-centered"]');
    await expect(root).toHaveAttribute("data-tone", "inverse");
    for (const width of [WIDE, NARROW]) {
      await resize(page, width);
      const layout = await root.evaluate((el) => {
        const column = el.querySelector(".block-section__inner")!.getBoundingClientRect();
        const centre = (column.left + column.right) / 2;
        const off = (selector: string) => {
          const r = el.querySelector(selector)!.getBoundingClientRect();
          return Math.abs((r.left + r.right) / 2 - centre);
        };
        return {
          scheme: getComputedStyle(el).colorScheme,
          off: Math.max(
            off(".breadcrumb__list"),
            off(".block-detail-header__tags"),
            off(".section-header__title"),
            off(".block-detail-header__byline"),
            off(".block-detail-header__actions"),
          ),
          // No cover here: the text keeps the section's own colours.
          theme: el.querySelector(".block-detail-header__body")!.getAttribute("data-theme"),
          pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
        };
      });
      expect(layout.scheme, String(width)).toBe("dark");
      expect(layout.off, String(width)).toBeLessThanOrEqual(1);
      expect(layout.theme).toBeNull();
      expect(layout.pageOverflow, String(width)).toBe(false);
    }
  },
);
