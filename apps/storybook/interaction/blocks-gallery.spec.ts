import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";
import { expectFocusWithin, storyTest } from "../shared/interaction";

/**
 * Gallery: what a screenshot of it can't show. Its columns step with the
 * section's width, a masonry keeps each picture's shape, and the lightbox is
 * only painted once a picture is pressed: there, the arrow keys move through
 * the pictures, and closing it leaves focus on the picture it closed on.
 */

async function resize(page: Page, width: number, height = 900) {
  await page.setViewportSize({ width, height });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

/** A grid's or masonry's pictures right now: how many columns and rows, and how each is shaped. */
const layout = (page: Page, testid: string) =>
  page.locator(`[data-testid="${testid}"]`).evaluate((el) => {
    const images = [...el.querySelectorAll<HTMLImageElement>(".block-gallery__image")];
    const rects = images.map((img) => img.getBoundingClientRect());
    const columns = new Set(rects.map((r) => Math.round(r.left))).size;
    const rows = new Set(rects.map((r) => Math.round(r.top))).size;
    return {
      columns,
      rows,
      // Width over height, to two places, as drawn and as the picture is.
      shapes: images.map((img, i) => ({
        drawn: Math.round((rects[i]!.width / rects[i]!.height) * 100) / 100,
        own:
          Math.round(
            (Number(img.getAttribute("width")) / Number(img.getAttribute("height"))) * 100,
          ) / 100,
      })),
      pageFits: document.documentElement.scrollWidth <= innerWidth,
    };
  });

storyTest(
  "components-blocks-gallery--default",
  "crops six pictures to 4:3, three across, then two, each a figure with its caption",
  async (page) => {
    await resize(page, 1280);
    const wide = await layout(page, "gallery-grid");
    expect(wide).toMatchObject({ columns: 3, rows: 2, pageFits: true });
    for (const { drawn } of wide.shapes) expect(drawn).toBeCloseTo(4 / 3, 1);
    await resize(page, 900);
    expect(await layout(page, "gallery-grid")).toMatchObject({ columns: 3, rows: 2 });
    await resize(page, 600);
    expect(await layout(page, "gallery-grid")).toMatchObject({ columns: 2, rows: 3 });
    await resize(page, 340);
    expect(await layout(page, "gallery-grid")).toMatchObject({
      columns: 2,
      rows: 3,
      pageFits: true,
    });

    const section = page.getByRole("region", { name: "A year in the hills" });
    await expect(section.getByRole("list")).toHaveCount(1);
    await expect(section.getByRole("listitem")).toHaveCount(6);
    await expect(section.getByRole("figure")).toHaveCount(6);
    await expect(
      section.getByRole("img", { name: "Hills under a pale pink dawn sky" }),
    ).toBeVisible();
    await expect(section.getByText("First light")).toBeVisible();
    // Without a lightbox there is nothing to press.
    await expect(section.getByRole("button")).toHaveCount(0);
  },
);

storyTest(
  "components-blocks-gallery--masonry",
  "keeps each picture's own shape, in four columns, then three, then two",
  async (page) => {
    await resize(page, 1280);
    const wide = await layout(page, "gallery-masonry");
    expect(wide.columns).toBe(4);
    expect(wide.pageFits).toBe(true);
    for (const { drawn, own } of wide.shapes) expect(drawn).toBeCloseTo(own, 1);
    await resize(page, 900);
    expect((await layout(page, "gallery-masonry")).columns).toBe(3);
    await resize(page, 600);
    expect((await layout(page, "gallery-masonry")).columns).toBe(2);

    // No picture is split across two columns: each caption sits right under its picture.
    const split = await page.locator('[data-testid="gallery-masonry"]').evaluate(
      (el) =>
        [...el.querySelectorAll(".block-gallery__figure")].filter((figure) => {
          const img = figure.querySelector("img")!.getBoundingClientRect();
          const caption = figure.querySelector("figcaption")!.getBoundingClientRect();
          return Math.abs(img.left - caption.left) > 1 || caption.top < img.bottom;
        }).length,
    );
    expect(split).toBe(0);
  },
);

storyTest(
  "components-blocks-gallery--carousel",
  "shows one picture at a time, with only the showing one's button in the tab order",
  async (page) => {
    await resize(page, 1280);
    const carousel = page.getByRole("region", { name: "Pictures of the hills" });
    await expect(carousel).toBeVisible();
    const first = carousel.getByRole("button", { name: "Hills under a pale pink dawn sky" });
    await expect(first).toBeInViewport();
    await expect(first).not.toHaveAttribute("tabindex", "-1");
    await carousel.getByRole("button", { name: "Next slide" }).click();
    const second = page.locator(".block-gallery__open").nth(1);
    await expect(second).toBeInViewport();
    await expect(second).not.toHaveAttribute("tabindex");
    await expect(page.locator(".block-gallery__open").first()).toHaveAttribute("tabindex", "-1");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  },
);

/** The lightbox's slide that is showing, by index. */
const showing = (page: Page) =>
  page
    .getByRole("dialog", { name: "Image viewer" })
    .locator(".carousel__indicator[data-current]")
    .getAttribute("data-index");

/**
 * Whether an element is drawn whole inside the window. Measured, not
 * `toBeInViewport`: WebKit rounds the carousel's clip, so a caption flush with
 * the bottom of its slide reads as 98% visible there.
 */
const fitsWindow = (locator: Locator) =>
  locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return (
      r.width > 0 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
    );
  });

async function openLightbox(page: Page, name: string) {
  const button = page.getByRole("button", { name });
  await button.click();
  const dialog = page.getByRole("dialog", { name: "Image viewer" });
  await expect(dialog).toBeVisible();
  // Escape and the arrows are heard from inside the dialog once focus is there.
  await expectFocusWithin(page, ".block-gallery__lightbox");
  return dialog;
}

storyTest(
  "components-blocks-gallery--lightbox",
  "renders no dialog until a picture is pressed, then opens at that picture",
  async (page) => {
    await resize(page, 1280, 800);
    await expect(page.locator(".block-gallery__lightbox")).toHaveCount(0);
    const button = page.getByRole("button", { name: "Green hills under a soft sun" });
    await expect(button).toHaveAttribute("aria-haspopup", "dialog");
    const dialog = await openLightbox(page, "Green hills under a soft sun");
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(await showing(page)).toBe("2");
    const slide = dialog.locator("[data-part='item'][data-index='2']");
    await expect(slide).toHaveAttribute("data-inview", "");
    // The whole picture and its caption fit in the window.
    const view = slide.locator(".block-gallery__view");
    expect(await fitsWindow(view.locator("img"))).toBe(true);
    expect(await fitsWindow(view.getByText("The meadow"))).toBe(true);
  },
);

storyTest(
  "components-blocks-gallery--lightbox",
  "moves through the pictures with the arrow keys, Home and End, and stops at the ends",
  async (page) => {
    await resize(page, 1280, 800);
    const dialog = await openLightbox(page, "Green hills under a soft sun");
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => showing(page)).toBe("3");
    await expect(dialog.locator("[data-part='item'][data-index='3']")).toHaveAttribute(
      "data-inview",
      "",
    );
    await page.keyboard.press("ArrowLeft");
    await expect.poll(() => showing(page)).toBe("2");
    await page.keyboard.press("End");
    await expect.poll(() => showing(page)).toBe("7");
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => showing(page)).toBe("7");
    await page.keyboard.press("Home");
    await expect.poll(() => showing(page)).toBe("0");
  },
);

storyTest(
  "components-blocks-gallery--lightbox",
  "closes with Escape onto the button of the picture it moved to, and leaves no dialog behind",
  async (page) => {
    await resize(page, 1280, 800);
    await openLightbox(page, "Green hills under a soft sun");
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => showing(page)).toBe("3");
    await page.keyboard.press("Escape");
    await expect(page.locator(".block-gallery__lightbox")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Violet hills at dusk" })).toBeFocused();
  },
);

storyTest(
  "components-blocks-gallery--lightbox",
  "closes from its close button onto the picture its next button moved to",
  async (page) => {
    await resize(page, 1280, 800);
    const dialog = await openLightbox(page, "Hills under a pale pink dawn sky");
    await dialog.getByRole("button", { name: "Next slide" }).click();
    await dialog.getByRole("button", { name: "Next slide" }).click();
    await expect.poll(() => showing(page)).toBe("2");
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(page.locator(".block-gallery__lightbox")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Green hills under a soft sun" })).toBeFocused();
  },
);

storyTest(
  "components-blocks-gallery--lightbox",
  "fits the picture and its caption on a phone",
  async (page) => {
    await resize(page, 390, 844);
    const dialog = await openLightbox(page, "Blue ridges under a clear sky");
    const box = await dialog.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const img = el
        .querySelector("[data-part='item'][data-index='1'] img")!
        .getBoundingClientRect();
      return {
        inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight,
        img: img.left >= r.left && img.right <= r.right && img.bottom <= innerHeight,
      };
    });
    expect(box).toEqual({ inside: true, img: true });
    expect(await fitsWindow(dialog.getByText("Midday"))).toBe(true);
  },
);

storyTest(
  "components-blocks-gallery--carousel",
  "leaves the carousel on the picture the lightbox closed on, with focus on its button",
  async (page) => {
    await resize(page, 1280, 800);
    await openLightbox(page, "Hills under a pale pink dawn sky");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => showing(page)).toBe("2");
    await page.keyboard.press("Escape");
    const button = page.getByRole("button", { name: "Green hills under a soft sun" });
    await expect(button).toBeFocused();
    await expect(button).not.toHaveAttribute("tabindex");
    const slide = page.locator(
      "[data-testid='gallery-carousel'] [data-part='item'][data-index='2']",
    );
    await expect(slide).toHaveAttribute("data-inview", "");
    await expect(button).toBeInViewport();
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-blocks-gallery--masonry",
    `${dir}: the heading and the first column start at the line's start edge`,
    async (page) => {
      await resize(page, 1280);
      const edges = await page.locator('[data-testid="gallery-masonry"]').evaluate((el) => {
        const inner = el.querySelector(".block-section__inner")!.getBoundingClientRect();
        const title = el.querySelector(".section-header__title span")!.getBoundingClientRect();
        const first = el.querySelector(".block-gallery__image")!.getBoundingClientRect();
        return {
          title: { left: title.left - inner.left, right: inner.right - title.right },
          first: { left: first.left - inner.left, right: inner.right - first.right },
        };
      });
      const start = (gap: { left: number; right: number }) =>
        dir === "rtl" ? gap.right : gap.left;
      const end = (gap: { left: number; right: number }) => (dir === "rtl" ? gap.left : gap.right);
      expect(start(edges.title)).toBeLessThan(end(edges.title));
      expect(start(edges.first)).toBeLessThan(end(edges.first));
    },
    { dir },
  );

  storyTest(
    "components-blocks-gallery--lightbox",
    `${dir}: the arrow that points along the line moves to the next picture`,
    async (page) => {
      await resize(page, 1280, 800);
      const dialog = await openLightbox(page, "Green hills under a soft sun");
      await expect(dialog).toHaveAttribute("dir", dir);
      await page.keyboard.press(dir === "rtl" ? "ArrowLeft" : "ArrowRight");
      await expect.poll(() => showing(page)).toBe("3");
      await expect(dialog.locator("[data-part='item'][data-index='3']")).toHaveAttribute(
        "data-inview",
        "",
      );
      await page.keyboard.press("Escape");
      await expect(page.getByRole("button", { name: "Violet hills at dusk" })).toBeFocused();
    },
    { dir },
  );
}

storyTest(
  "components-blocks-gallery--lightbox",
  "leans a picture in under the pointer, except for readers who prefer less motion",
  async (page) => {
    await resize(page, 1280, 800);
    const image = page.locator(".block-gallery__open .block-gallery__image").first();
    const scale = () => image.evaluate((el) => getComputedStyle(el).transform);
    await page.locator(".block-gallery__open").first().hover();
    await expect.poll(scale).not.toBe("none");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect.poll(scale).toBe("none");
  },
);

// The a11y gate audits each story as it loads, so the lightbox, which only
// exists once a picture is pressed, is audited here.
for (const story of ["lightbox", "carousel"] as const) {
  storyTest(
    `components-blocks-gallery--${story}`,
    "passes axe with the lightbox open",
    async (page) => {
      await resize(page, 1280, 800);
      // The carousel shows its first picture, so that is the one to press.
      await openLightbox(
        page,
        story === "carousel" ? "Hills under a pale pink dawn sky" : "Green hills under a soft sun",
      );
      const { violations } = await new AxeBuilder({ page })
        .disableRules([
          "region",
          "landmark-one-main",
          "page-has-heading-one",
          "html-has-lang",
          "document-title",
          "bypass",
        ])
        .analyze();
      expect(
        violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
      ).toEqual([]);
    },
  );
}
