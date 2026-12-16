import { expect, test, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * Blocks: what a static screenshot cannot show.
 *
 * - An inverse section takes the page's other mode, in light and in dark, and
 *   keeps the site's brand while it does.
 * - The layout follows the section's width, not the window's: the Grid's
 *   columns and the Section's padding step at the container breakpoints.
 */

const INVERSE = '[data-testid="inverse-section"]';
const TOKENS = [
  "--color-surface-primary",
  "--color-content-primary",
  "--color-interactive-primary-default",
  "--color-interactive-tertiary-default",
] as const;

/** Each token as `selector` resolves it, plus its color-scheme. */
function tokensOf(page: Page, selector: string) {
  return page.locator(selector).evaluate((el, tokens) => {
    const style = getComputedStyle(el);
    return {
      scheme: style.colorScheme,
      ...Object.fromEntries(tokens.map((t) => [t, style.getPropertyValue(t).trim()])),
    };
  }, TOKENS);
}

/**
 * The tokens an island of `mode` resolves to on this page. A `data-theme`
 * element matches its mode block directly, and the brand sheet's island arm, so
 * it is the reference an inverse section of that mode must equal.
 */
function island(page: Page, mode: "light" | "dark") {
  return page.evaluate(
    ([m, tokens]) => {
      const probe = document.createElement("div");
      probe.setAttribute("data-theme", m);
      document.body.appendChild(probe);
      const style = getComputedStyle(probe);
      const out = Object.fromEntries(tokens.map((t) => [t, style.getPropertyValue(t).trim()]));
      probe.remove();
      return out;
    },
    [mode, TOKENS] as const,
  );
}

async function setPageMode(page: Page, mode: "light" | "dark") {
  await page.evaluate((m) => document.documentElement.setAttribute("data-theme", m), mode);
}

storyTest(
  "components-blocks-section--inverse",
  "takes the dark mode on a light page",
  async (page) => {
    const inverse = await tokensOf(page, INVERSE);
    const dark = await island(page, "dark");
    expect(inverse.scheme).toBe("dark");
    for (const token of TOKENS) expect(inverse[token], token).toBe(dark[token]);
    // And it actually differs from the page around it.
    const page_ = await tokensOf(page, "html");
    expect(inverse["--color-surface-primary"]).not.toBe(page_["--color-surface-primary"]);
  },
);

storyTest(
  "components-blocks-section--inverse",
  "takes the light mode on a dark page",
  async (page) => {
    await setPageMode(page, "dark");
    const inverse = await tokensOf(page, INVERSE);
    const light = await island(page, "light");
    expect(inverse.scheme).toBe("light");
    for (const token of TOKENS) expect(inverse[token], token).toBe(light[token]);
  },
);

storyTest(
  "components-blocks-section--inverse",
  "paints its own surface and text, and its components follow",
  async (page) => {
    const [section, button, expected] = await Promise.all([
      page.locator(INVERSE).evaluate((el) => {
        const s = getComputedStyle(el);
        return { bg: s.backgroundColor, color: s.color };
      }),
      page
        .locator('[data-testid="inverse-button"]')
        .evaluate((el) => getComputedStyle(el).backgroundColor),
      page.evaluate(() => {
        const probe = document.createElement("div");
        probe.setAttribute("data-theme", "dark");
        probe.style.cssText =
          "background: var(--color-surface-primary); color: var(--color-content-primary); border-color: var(--color-interactive-primary-default); border-style: solid;";
        document.body.appendChild(probe);
        const s = getComputedStyle(probe);
        const out = { bg: s.backgroundColor, color: s.color, primary: s.borderTopColor };
        probe.remove();
        return out;
      }),
    ]);
    expect(section.bg).toBe(expected.bg);
    expect(section.color).toBe(expected.color);
    expect(button).toBe(expected.primary);
  },
);

storyTest(
  "components-blocks-section--inverse",
  "keeps the site's brand inside, in the other mode",
  async (page) => {
    // The marketing site shares its brand with Storybook through storage.
    await page.evaluate(() =>
      localStorage.setItem("ui-org-site-theme", JSON.stringify({ mode: "light", brand: "purple" })),
    );
    await page.reload();
    await page.locator(INVERSE).waitFor();
    await page.waitForFunction(
      () => document.documentElement.getAttribute("data-theme") === "light",
    );
    const sheetDark = await page.evaluate(() => {
      const css = document.getElementById("site-brand")?.textContent ?? "";
      // The dark block's own selector list starts with the dark page; the light
      // block's names the dark page too, for its inverse sections, so match
      // the start of the list.
      const start = css.indexOf(':root[data-theme="dark"], :root [data-theme="dark"]');
      const block = css.slice(start, css.indexOf("}", start));
      return /--color-interactive-tertiary-default:\s*([^;]+);/.exec(block)?.[1]?.trim();
    });
    expect(sheetDark, "the brand sheet's dark tertiary").toBeTruthy();
    // Purple's, not the shipped orange's: the brand reached the sheet.
    expect(sheetDark).not.toBe(
      (await island(page, "light"))["--color-interactive-tertiary-default"],
    );
    const inverse = await tokensOf(page, INVERSE);
    expect(inverse["--color-interactive-tertiary-default"]).toBe(sheetDark);
    await page.evaluate(() => localStorage.removeItem("ui-org-site-theme"));
  },
);

/** How many columns a grid lays out right now. */
const columnsOf = (page: Page, columns: number) =>
  page
    .locator(`[data-testid="grid-${columns}"]`)
    .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").filter(Boolean).length);

async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

storyTest(
  "components-blocks-section--grid-columns",
  "steps its columns with the section's width",
  async (page) => {
    // Content width at each viewport: the window less the gutters (20px each
    // side below 45rem, 32px from it), capped at 72.5rem.
    const expected: [number, Record<number, number>][] = [
      [1280, { 1: 1, 2: 2, 3: 3, 4: 4 }], // 1160px content: past lg
      [800, { 1: 1, 2: 2, 3: 3, 4: 2 }], // 736px: past md, short of lg
      [600, { 1: 1, 2: 1, 3: 2, 4: 2 }], // 560px: past sm, short of md
      [390, { 1: 1, 2: 1, 3: 1, 4: 1 }], // 350px: short of sm
      [340, { 1: 1, 2: 1, 3: 1, 4: 1 }],
    ];
    for (const [width, byColumns] of expected) {
      await resize(page, width);
      for (const [columns, count] of Object.entries(byColumns)) {
        expect(await columnsOf(page, Number(columns)), `${width}px, columns=${columns}`).toBe(
          count,
        );
      }
    }
  },
);

storyTest(
  "components-blocks-section--default",
  "grows its padding and gutter from the md breakpoint",
  async (page) => {
    const inner = page.locator(".block-section__inner").first();
    const box = () =>
      inner.evaluate((el) => {
        const s = getComputedStyle(el);
        return { block: s.paddingTop, inline: s.paddingLeft };
      });
    await resize(page, 1280);
    expect(await box()).toEqual({ block: "64px", inline: "32px" });
    await resize(page, 390);
    expect(await box()).toEqual({ block: "48px", inline: "20px" });
  },
);

storyTest(
  "components-blocks-section--tones",
  "paints no surface for tone none, so the page shows through",
  async (page) => {
    const look = (testid: string) =>
      page.locator(`[data-testid="${testid}"]`).evaluate((el) => {
        const s = getComputedStyle(el);
        return { background: s.backgroundColor, image: s.backgroundImage, color: s.color };
      });
    const none = await look("tone-none");
    expect(none.background).toBe("rgba(0, 0, 0, 0)");
    expect(none.image).toBe("none");
    // The page's lattice is what shows, and the text keeps the default tone's colour.
    expect((await look("tone-none-page")).image).toContain("radial-gradient");
    const plain = await look("tone-default");
    expect(plain.background).not.toBe("rgba(0, 0, 0, 0)");
    expect(none.color).toBe(plain.color);
  },
);

storyTest(
  "components-blocks-section--theme-hooks",
  "keeps viewport units live inside a section with a fluid gutter",
  async (page) => {
    // Chromium froze every `vw` size inside a Section at its first value once
    // the column's gutter was in vw and its padding came from an @container
    // rule. Firefox and WebKit never did; the padding is a clamp now.
    await resize(page, 1280);
    await page.evaluate(() => {
      const section = document.querySelector<HTMLElement>('[data-testid="hooks-page"]')!;
      section.style.setProperty("--block-gutter", "4vw");
      const probe = document.createElement("span");
      probe.dataset.testid = "vw-probe";
      probe.style.fontSize = "5vw";
      section.querySelector(".block-section__inner")!.append(probe);
    });
    const probe = page.locator('[data-testid="vw-probe"]');
    const size = () => probe.evaluate((el) => getComputedStyle(el).fontSize);
    expect(await size()).toBe("64px");
    await resize(page, 600);
    expect(await size()).toBe("30px");
    await resize(page, 1000);
    expect(await size()).toBe("50px");
  },
);

storyTest(
  "components-blocks-section--theme-hooks",
  "takes the page's hooks at every width, and a section's own over the page's",
  async (page) => {
    const boxOf = (selector: string) =>
      page.locator(selector).evaluate((el) => {
        const s = getComputedStyle(el);
        return {
          top: s.paddingTop,
          bottom: s.paddingBottom,
          gutter: s.paddingLeft,
          content: el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight),
        };
      });
    const inner = (testid: string) => boxOf(`[data-testid="${testid}"] > .block-section__inner`);
    for (const width of [1280, 390]) {
      await resize(page, width);
      // No step at md: a hook holds at every width. The column caps at 50rem.
      const content = Math.min(800, width - 96);
      expect(await inner("hooks-page"), `${width}`).toEqual({
        top: "24px",
        bottom: "72px",
        gutter: "48px",
        content,
      });
      expect(await inner("hooks-own"), `${width}`).toEqual({
        top: "32px",
        bottom: "32px",
        gutter: "48px",
        content,
      });
      const container = await boxOf('[data-testid="hooks-container"]');
      expect({ gutter: container.gutter, content: container.content }, `${width}`).toEqual({
        gutter: "48px",
        content,
      });
    }
  },
);

storyTest(
  "components-blocks-section--container-only",
  "steps a bare Container's gutter with the space it sits in, as a Section's",
  async (page) => {
    // The Container's own host, and a Section's markup in a host of its own:
    // both hosts are set to each width, so the step is pinned to the pixel.
    const gutters = await page.evaluate(() => {
      const container = document.querySelector<HTMLElement>(".block-container")!;
      const host = container.parentElement!;
      const sectionHost = document.createElement("div");
      sectionHost.innerHTML =
        '<section class="block-section block-section--padding-md"><div class="block-container block-section__inner"></div></section>';
      host.after(sectionHost);
      const inner = sectionHost.querySelector<HTMLElement>(".block-section__inner")!;
      return [390, 719, 720, 1000].map((width) => {
        host.style.width = sectionHost.style.width = `${width}px`;
        return {
          width,
          container: getComputedStyle(container).paddingLeft,
          section: getComputedStyle(inner).paddingLeft,
          // The section's padding takes the same step, by the same means.
          padding: getComputedStyle(inner).paddingTop,
        };
      });
    });
    expect(gutters).toEqual([
      { width: 390, container: "20px", section: "20px", padding: "48px" },
      { width: 719, container: "20px", section: "20px", padding: "48px" },
      { width: 720, container: "32px", section: "32px", padding: "64px" },
      { width: 1000, container: "32px", section: "32px", padding: "64px" },
    ]);
  },
);

storyTest(
  "components-blocks-section--container-only",
  "adds no gutter to a Container inside another, and keeps a Section's",
  async (page) => {
    // Neither nesting is in a story, so build both inside the story's Container.
    await page.evaluate(() => {
      document
        .querySelector(".block-container")!
        .insertAdjacentHTML(
          "beforeend",
          '<div class="block-container block-container--sm" data-testid="nested"></div>' +
            '<section class="block-section"><div class="block-container block-section__inner" data-testid="nested-section"></div></section>',
        );
    });
    const gutter = (testid: string) =>
      page.locator(`[data-testid="${testid}"]`).evaluate((el) => getComputedStyle(el).paddingLeft);
    for (const [width, section] of [
      [1280, "32px"], // the outer column's content is 960px wide (md)
      [390, "20px"], // and 350px here
    ] as const) {
      await resize(page, width);
      expect(await gutter("nested"), `${width}px, nested Container`).toBe("0px");
      expect(await gutter("nested-section"), `${width}px, Section in a Container`).toBe(section);
    }
  },
);

/** A SplitSection's layout right now: its columns, where the media sits, and its title's size. */
const splitLayout = (page: Page, testid: string) =>
  page.locator(`[data-testid="${testid}"]`).evaluate((el) => {
    const layout = el.querySelector(".block-split__layout")!;
    const body = el.querySelector(".block-split__body")!.getBoundingClientRect();
    const media = el.querySelector(".block-split__media")!.getBoundingClientRect();
    const where =
      media.bottom <= body.top + 1
        ? "above"
        : media.top >= body.bottom - 1
          ? "below"
          : media.left >= body.right - 1
            ? "after"
            : media.right <= body.left + 1
              ? "before"
              : "overlapping";
    return {
      columns: getComputedStyle(layout).gridTemplateColumns.split(" ").filter(Boolean).length,
      media: where,
      first: layout.firstElementChild!.className,
      title: getComputedStyle(el.querySelector(".section-header__title")!).fontSize,
    };
  });

storyTest(
  "components-blocks-splitsection--default",
  "sits beside its text from 45rem, under it below",
  async (page) => {
    // 1280: two 548px columns, so the lg title has room for its display size.
    await resize(page, 1280);
    expect(await splitLayout(page, "split-end")).toEqual({
      columns: 2,
      media: "after",
      first: "block-split__body",
      title: "40px",
    });
    // 800: still two columns, but each is 344px, and the title steps down
    // with its column, not with the section.
    await resize(page, 800);
    expect(await splitLayout(page, "split-end")).toMatchObject({ columns: 2, title: "32px" });
    // 600: one column, the text first.
    await resize(page, 600);
    expect(await splitLayout(page, "split-end")).toMatchObject({ columns: 1, media: "below" });
  },
);

storyTest(
  "components-blocks-splitsection--media-start",
  "draws the media first on a wide section, keeping the text first in the document",
  async (page) => {
    await resize(page, 1280);
    expect(await splitLayout(page, "split-start")).toMatchObject({
      columns: 2,
      media: "before",
      first: "block-split__body",
    });
    await resize(page, 600);
    expect(await splitLayout(page, "split-start")).toMatchObject({ columns: 1, media: "below" });
  },
);

storyTest(
  "components-blocks-splitsection--media-top",
  "keeps the media above the text at every width",
  async (page) => {
    for (const width of [1280, 390]) {
      await resize(page, width);
      expect(await splitLayout(page, "split-top"), `${width}px`).toMatchObject({
        columns: 1,
        media: "above",
        first: "block-split__media",
      });
    }
  },
);

/**
 * A Hero's layout right now: where the media sits against the text, the
 * title's size, and whether the text is centred on the section.
 */
const heroLayout = (page: Page, testid: string) =>
  page.locator(`[data-testid="${testid}"]`).evaluate((el) => {
    const inner = el.querySelector(".block-section__inner")!.getBoundingClientRect();
    const bodyEl = el.querySelector(".block-hero__body")!;
    const body = bodyEl.getBoundingClientRect();
    const media = el.querySelector(".block-hero__media")?.getBoundingClientRect();
    const where = !media
      ? "none"
      : media.top >= body.bottom - 1
        ? "below"
        : media.left >= body.right - 1
          ? "after"
          : "overlapping";
    const centre = (r: DOMRect) => (r.left + r.right) / 2;
    return {
      media: where,
      title: getComputedStyle(el.querySelector(".block-hero__title")!).fontSize,
      centred:
        getComputedStyle(bodyEl).textAlign === "center" &&
        Math.abs(centre(body) - centre(inner)) < 1,
    };
  });

storyTest(
  "components-blocks-hero--default",
  "centres its text over the media, its title stepping with the section",
  async (page) => {
    // 1160px of content at 1280 (past lg), 560 at 600 (past sm), 350 at 390.
    for (const [width, title] of [
      [1280, "64px"],
      [600, "48px"],
      [390, "40px"],
    ] as const) {
      await resize(page, width);
      expect(await heroLayout(page, "hero-center"), `${width}px`).toEqual({
        media: "below",
        title,
        centred: true,
      });
    }
  },
);

storyTest(
  "components-blocks-hero--align-start",
  "puts the media beside its text from 45rem, the title stepping with its column",
  async (page) => {
    // 1280: two 548px columns, so the title is display-large, not xlarge.
    await resize(page, 1280);
    expect(await heroLayout(page, "hero-start")).toEqual({
      media: "after",
      title: "48px",
      centred: false,
    });
    // 800: two 344px columns, short of the sm step.
    await resize(page, 800);
    expect(await heroLayout(page, "hero-start")).toMatchObject({ media: "after", title: "40px" });
    // 600: one column, the text first, and the full 560px for the title.
    await resize(page, 600);
    expect(await heroLayout(page, "hero-start")).toMatchObject({ media: "below", title: "48px" });
  },
);

/**
 * A bento grid right now: its column count, the columns each item covers, and
 * whether the tall item reaches down beside the next row.
 */
const bentoCells = (page: Page) =>
  page.locator('[data-testid="features-bento"] ul').evaluate((ul) => {
    const style = getComputedStyle(ul);
    const tracks = style.gridTemplateColumns.split(" ").filter(Boolean).map(parseFloat);
    const gap = parseFloat(style.columnGap);
    const cells = [...ul.children].map((li) => li.getBoundingClientRect());
    return {
      columns: tracks.length,
      spans: cells.map((r) => Math.round((r.width + gap) / (tracks[0]! + gap))),
      // The second item spans two rows when it ends level with the fourth.
      tall: Math.abs(cells[1]!.bottom - cells[3]!.bottom) < 1 && cells[1]!.top < cells[3]!.top,
    };
  });

storyTest(
  "components-blocks-featuregrid--bento",
  "spans its cards only where the grid has the columns for them",
  async (page) => {
    for (const [width, expected] of [
      // 1160px of content: three columns, every span and the row span.
      [1280, { columns: 3, spans: [2, 1, 1, 1, 3], tall: true }],
      // 736px: three columns, but row spans wait for lg.
      [800, { columns: 3, spans: [2, 1, 1, 1, 3], tall: false }],
      // 560px: two columns, so the three-wide card is clamped to two.
      [600, { columns: 2, spans: [2, 1, 1, 1, 2], tall: false }],
      [390, { columns: 1, spans: [1, 1, 1, 1, 1], tall: false }],
    ] as const) {
      await resize(page, width);
      expect(await bentoCells(page), `${width}px`).toEqual(expected);
    }
  },
);

storyTest(
  "components-blocks-featuregrid--cards",
  "gives a row of cards one height, with their links level at the foot",
  async (page) => {
    await resize(page, 1280);
    const rows = await page.locator('[data-testid="features-cards"] ul').evaluate((ul) =>
      [...ul.querySelectorAll(".block-feature__card")].map((card) => ({
        height: Math.round(card.getBoundingClientRect().height),
        link: Math.round(
          card.querySelector(".block-feature__action")!.getBoundingClientRect().bottom,
        ),
      })),
    );
    expect(rows).toHaveLength(3);
    expect(new Set(rows.map((r) => r.height)).size).toBe(1);
    expect(new Set(rows.map((r) => r.link)).size).toBe(1);
  },
);

/** How many columns a Metrics list shows right now. */
const metricColumns = (page: Page, testid: string) =>
  page
    .locator(`[data-testid="${testid}"] .block-metrics__list`)
    .evaluate((ul) => getComputedStyle(ul).gridTemplateColumns.split(" ").filter(Boolean).length);

storyTest(
  "components-blocks-metrics--default",
  "goes two across from sm and shows every column from md, a step ahead of Grid",
  async (page) => {
    for (const [width, columns] of [
      // 1160px of content (lg): four.
      [1280, 4],
      // 736px (md): already four, where a four-column Grid still shows two.
      [800, 4],
      // 560px (sm): two.
      [600, 2],
      // 350px: one.
      [390, 1],
    ] as const) {
      await resize(page, width);
      expect(await metricColumns(page, "metrics-plain"), `${width}px`).toBe(columns);
    }
  },
);

storyTest(
  "components-blocks-metrics--centered",
  "gives three numbers three columns from md, and centres each on its cell",
  async (page) => {
    await resize(page, 600);
    expect(await metricColumns(page, "metrics-center")).toBe(2);
    await resize(page, 800);
    expect(await metricColumns(page, "metrics-center")).toBe(3);
    const offsets = await page.locator('[data-testid="metrics-center"] ul').evaluate((ul) =>
      [...ul.children].flatMap((li) => {
        const cell = li.getBoundingClientRect();
        const mid = cell.left + cell.width / 2;
        return [".stat__label", ".stat__value"].map((part) => {
          const r = li.querySelector(part)!;
          const range = document.createRange();
          range.selectNodeContents(r);
          const text = range.getBoundingClientRect();
          return Math.round(Math.abs(text.left + text.width / 2 - mid));
        });
      }),
    );
    for (const offset of offsets) expect(offset).toBeLessThanOrEqual(1);
  },
);

storyTest(
  "components-blocks-metrics--cards",
  "gives a row of number cards one height",
  async (page) => {
    await resize(page, 1280);
    const heights = await page
      .locator('[data-testid="metrics-cards"] ul')
      .evaluate((ul) =>
        [...ul.querySelectorAll(".stat.card")].map((card) =>
          Math.round(card.getBoundingClientRect().height),
        ),
      );
    expect(heights).toHaveLength(3);
    expect(new Set(heights).size).toBe(1);
  },
);

/**
 * A CallToAction's layout right now: where its aside sits against the heading,
 * the form's width, and how far the actions sit from the panel's centre and
 * its end edge.
 */
const ctaLayout = (page: Page, testid: string) =>
  page.locator(`[data-testid="${testid}"]`).evaluate((el) => {
    const panelEl = el.querySelector(".block-cta__panel")!;
    const panel = panelEl.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(panelEl).paddingInlineEnd);
    const header = el.querySelector(".section-header")!.getBoundingClientRect();
    const aside = el.querySelector(".block-cta__aside")!.getBoundingClientRect();
    const actions = el.querySelector(".block-cta__actions");
    const row = actions ? [...actions.children].map((c) => c.getBoundingClientRect()) : [];
    const left = Math.min(...row.map((r) => r.left));
    const right = Math.max(...row.map((r) => r.right));
    return {
      aside:
        aside.top >= header.bottom - 1
          ? "below"
          : aside.left >= header.right - 1
            ? "after"
            : "overlapping",
      form: Math.round(el.querySelector(".block-cta__form")?.getBoundingClientRect().width ?? 0),
      fromCentre: row.length
        ? Math.round(Math.abs((left + right) / 2 - (panel.left + panel.right) / 2))
        : null,
      fromEnd: row.length ? Math.round(panel.right - pad - right) : null,
      fromStart: Math.round(aside.left - header.left),
    };
  });

storyTest(
  "components-blocks-calltoaction--default",
  "centres its actions under the heading at every width",
  async (page) => {
    for (const width of [1280, 390]) {
      await resize(page, width);
      const layout = await ctaLayout(page, "cta-center");
      expect(layout.aside, `${width}px`).toBe("below");
      expect(layout.fromCentre, `${width}px`).toBeLessThanOrEqual(1);
    }
  },
);

storyTest(
  "components-blocks-calltoaction--newsletter",
  "puts its form beside the heading from 45rem, and under it narrower",
  async (page) => {
    // 1160px of content: beside, 24rem wide, at the end of the row.
    await resize(page, 1280);
    const wide = await ctaLayout(page, "cta-newsletter");
    expect(wide.aside).toBe("after");
    expect(wide.form).toBe(384);
    // 560px: under the heading, at its start edge, still 24rem.
    await resize(page, 600);
    const mid = await ctaLayout(page, "cta-newsletter");
    expect(mid).toMatchObject({ aside: "below", form: 384, fromStart: 0 });
    // 350px: the column's full width.
    await resize(page, 390);
    expect(await ctaLayout(page, "cta-newsletter")).toMatchObject({ aside: "below", form: 350 });
  },
);

storyTest(
  "components-blocks-calltoaction--card",
  "sets its content in a tinted panel, with the actions at the end of the row",
  async (page) => {
    await resize(page, 1280);
    const surfaces = await page.locator('[data-testid="cta-card"]').evaluate((el) => {
      const panel = getComputedStyle(el.querySelector(".block-cta__panel")!);
      return {
        section: getComputedStyle(el).backgroundColor,
        panel: panel.backgroundColor,
        radius: panel.borderTopLeftRadius,
        padding: panel.paddingTop,
      };
    });
    expect(surfaces.panel).not.toBe(surfaces.section);
    expect(surfaces).toMatchObject({ radius: "16px", padding: "48px" });
    const wide = await ctaLayout(page, "cta-card");
    expect(wide.aside).toBe("after");
    expect(wide.fromEnd).toBeLessThanOrEqual(1);
    // Narrow: the actions under the heading, and a smaller inset.
    await resize(page, 390);
    expect((await ctaLayout(page, "cta-card")).aside).toBe("below");
    expect(
      await page
        .locator('[data-testid="cta-card"] .block-cta__panel')
        .evaluate((el) => getComputedStyle(el).paddingTop),
    ).toBe("32px");
  },
);

/**
 * An FAQ's layout right now: where the questions sit against the heading,
 * their width, how far their centre is from the heading's, and their tops.
 */
const faqLayout = (page: Page, testid: string) =>
  page.locator(`[data-testid="${testid}"]`).evaluate((el) => {
    const intro = el.querySelector(".block-faq__intro")!.getBoundingClientRect();
    const body = el.querySelector(".block-faq__body")!.getBoundingClientRect();
    return {
      body:
        body.top >= intro.bottom - 1
          ? "below"
          : body.left >= intro.right - 1
            ? "after"
            : "overlapping",
      intro: Math.round(intro.width),
      width: Math.round(body.width),
      fromCentre: Math.round(
        Math.abs((body.left + body.right) / 2 - (intro.left + intro.right) / 2),
      ),
      topsApart: Math.round(Math.abs(body.top - intro.top)),
    };
  });

/** Whether each question in an FAQ is open, in order. */
const faqOpen = (page: Page, testid: string) =>
  page
    .locator(`[data-testid="${testid}"] .block-faq__list h3 > button`)
    .evaluateAll((buttons) => buttons.map((b) => b.getAttribute("aria-expanded") === "true"));

storyTest(
  "components-blocks-faq--default",
  "centres its questions under the heading at a reading width, and opens each on a click",
  async (page) => {
    // 1160px of content: the questions held to 48rem, on the heading's axis.
    await resize(page, 1280);
    expect(await faqLayout(page, "faq-stacked")).toMatchObject({
      body: "below",
      width: 768,
      fromCentre: 0,
    });
    // 350px: the column's full width.
    await resize(page, 390);
    expect(await faqLayout(page, "faq-stacked")).toMatchObject({ body: "below", width: 350 });

    // Several open at once, each answer shown under its question.
    expect(await faqOpen(page, "faq-stacked")).toEqual([true, false, false, false, false]);
    const question = page.getByRole("button", { name: "How do I cancel?" });
    await question.click();
    expect(await faqOpen(page, "faq-stacked")).toEqual([true, false, true, false, false]);
    await expect(page.getByText("Open Settings, then Billing")).toBeVisible();
    // Each question is a level 3 heading, under the section's level 2.
    await expect(page.getByRole("heading", { level: 3, name: "How do I cancel?" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Frequently asked questions" })).toBeVisible();
  },
);

storyTest(
  "components-blocks-faq--split",
  "puts the heading beside its questions from 45rem, one answer open at a time",
  async (page) => {
    // 1160px: a third for the heading and two for the questions, tops aligned.
    await resize(page, 1280);
    const wide = await faqLayout(page, "faq-split");
    expect(wide).toMatchObject({ body: "after", topsApart: 0 });
    expect(wide.width / wide.intro).toBeCloseTo(2, 1);
    // Between 45 and 60rem: two fifths for the heading, so it still has room.
    await resize(page, 880);
    const mid = await faqLayout(page, "faq-split");
    expect(mid).toMatchObject({ body: "after", topsApart: 0 });
    expect(mid.width / mid.intro).toBeCloseTo(1.5, 1);
    // 560px: under the heading, at the column's full width.
    await resize(page, 600);
    expect(await faqLayout(page, "faq-split")).toMatchObject({ body: "below", width: 560 });

    // On the subtle band, each question's card is filled, and stands apart.
    const surfaces = await page.locator('[data-testid="faq-split"]').evaluate((el) => ({
      section: getComputedStyle(el).backgroundColor,
      card: getComputedStyle(el.querySelector(".accordion__item")!).backgroundColor,
    }));
    expect(surfaces.card).toMatch(/^rgb\(/);
    expect(surfaces.card).not.toBe(surfaces.section);

    expect(await faqOpen(page, "faq-split")).toEqual([false, true, false, false, false]);
    await page.getByRole("button", { name: "How do I cancel?" }).click();
    expect(await faqOpen(page, "faq-split")).toEqual([false, false, true, false, false]);
  },
);

/** A LogoCloud's logos right now: how many rows, the most in a row, and how far the rows' centre is from the title's. */
const logoRows = (page: Page, testid: string) =>
  page.locator(`[data-testid="${testid}"]`).evaluate((el) => {
    const marks = [...el.querySelectorAll(".block-logo-cloud__item")].map((li) =>
      li.getBoundingClientRect(),
    );
    const rows = new Map<number, DOMRect[]>();
    for (const r of marks) rows.set(Math.round(r.top), [...(rows.get(Math.round(r.top)) ?? []), r]);
    const first = [...rows.values()][0]!;
    const title = el.querySelector(".block-logo-cloud__title")?.getBoundingClientRect();
    const left = Math.min(...first.map((r) => r.left));
    const right = Math.max(...first.map((r) => r.right));
    return {
      rows: rows.size,
      perRow: Math.max(...[...rows.values()].map((row) => row.length)),
      fromCentre: title
        ? Math.round(Math.abs((left + right) / 2 - (title.left + title.right) / 2))
        : null,
      height: Math.round(
        el.querySelector(".block-logo-cloud__logo svg")!.getBoundingClientRect().height,
      ),
    };
  });

storyTest(
  "components-blocks-logocloud--default",
  "sets six logos in a row under the title, then in rows of three and two",
  async (page) => {
    await resize(page, 1280);
    expect(await logoRows(page, "logos-grid")).toEqual({
      rows: 1,
      perRow: 6,
      fromCentre: 0,
      height: 32,
    });
    await resize(page, 600);
    expect(await logoRows(page, "logos-grid")).toMatchObject({ rows: 2, perRow: 3 });
    await resize(page, 390);
    expect(await logoRows(page, "logos-grid")).toMatchObject({ rows: 3, perRow: 2 });
    // Each logo is a picture named for the reader, and the title names the section.
    await expect(page.getByRole("img", { name: "Quillworks" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Trusted by 4,000 teams" })).toBeVisible();
  },
);

storyTest(
  "components-blocks-logocloud--marquee",
  "scrolls its logos beside the title from 45rem, fading into the band, and pauses on hover",
  async (page) => {
    const layout = () =>
      page.locator('[data-testid="logos-marquee"]').evaluate((el) => {
        const title = el.querySelector(".block-logo-cloud__title")!.getBoundingClientRect();
        const marquee = el.querySelector(".block-logo-cloud__marquee")!;
        const box = marquee.getBoundingClientRect();
        return {
          marquee:
            box.top >= title.bottom - 1
              ? "below"
              : box.left >= title.right - 1
                ? "after"
                : "overlapping",
          // The custom property resolves to the colour itself; read it back as rgb.
          edge: (() => {
            const probe = document.createElement("span");
            probe.style.color = getComputedStyle(marquee)
              .getPropertyValue("--marquee-edge-color")
              .trim();
            el.append(probe);
            const rgb = getComputedStyle(probe).color;
            probe.remove();
            return rgb;
          })(),
          band: getComputedStyle(el).backgroundColor,
          paused: marquee.hasAttribute("data-paused"),
        };
      });
    await resize(page, 1280);
    const wide = await layout();
    expect(wide).toMatchObject({ marquee: "after", paused: false });
    expect(wide.edge).toBe(wide.band);
    await resize(page, 600);
    expect((await layout()).marquee).toBe("below");

    await page.locator('[data-testid="logos-marquee"] .block-logo-cloud__marquee').hover();
    expect((await layout()).paused).toBe(true);
    // Nothing in a marquee is a link, and its one button is the Marquee's own.
    await expect(page.locator('[data-testid="logos-marquee"] a')).toHaveCount(0);
    await expect(
      page.locator('[data-testid="logos-marquee"]').getByRole("button", { name: "Pause marquee" }),
    ).toBeVisible();
  },
);

storyTest(
  "components-blocks-logocloud--linked",
  "lays eight linked logos out in two rows of four, each named by its logo",
  async (page) => {
    await resize(page, 1280);
    expect(await logoRows(page, "logos-linked")).toMatchObject({ rows: 2, perRow: 4 });
    const link = page.getByRole("link", { name: "Ottermill" });
    await expect(link).toHaveAttribute("href", "#ottermill");
    await expect(page.locator('[data-testid="logos-linked"] a')).toHaveCount(8);
  },
);

/** A Testimonials block's cards right now: how many rows, the most in a row, and whether each row shares one height. */
const quoteRows = (page: Page, testid: string) =>
  page.locator(`[data-testid="${testid}"]`).evaluate((el) => {
    // The cards in view: inside the section's column, not a slide or a copy off to the side.
    const inner = el.querySelector(".block-section__inner")!.getBoundingClientRect();
    const cards = [...el.querySelectorAll(".block-testimonials__card")]
      .map((card) => card.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.left >= inner.left - 1 && r.right <= inner.right + 1);
    const rows = new Map<number, DOMRect[]>();
    for (const r of cards) rows.set(Math.round(r.top), [...(rows.get(Math.round(r.top)) ?? []), r]);
    return {
      rows: rows.size,
      perRow: Math.max(...[...rows.values()].map((row) => row.length)),
      evenHeights: [...rows.values()].every(
        (row) => Math.max(...row.map((r) => r.height)) - Math.min(...row.map((r) => r.height)) < 1,
      ),
      pageFits: document.documentElement.scrollWidth <= innerWidth,
    };
  });

storyTest(
  "components-blocks-testimonials--default",
  "sets six quotes in cards three across, then two, then one, each a figure with its rating in words",
  async (page) => {
    await resize(page, 1280);
    expect(await quoteRows(page, "testimonials-grid")).toEqual({
      rows: 2,
      perRow: 3,
      evenHeights: true,
      pageFits: true,
    });
    await resize(page, 900);
    expect(await quoteRows(page, "testimonials-grid")).toMatchObject({ rows: 3, perRow: 2 });
    await resize(page, 600);
    expect(await quoteRows(page, "testimonials-grid")).toMatchObject({ rows: 6, perRow: 1 });

    const section = page.getByRole("region", { name: "Loved by product teams" });
    await expect(section).toBeVisible();
    await expect(section.getByRole("figure")).toHaveCount(6);
    // The stars are hidden from a screen reader, which hears the rating in words.
    await expect(section.getByText("Rated 4 out of 5")).toHaveCount(2);
    await expect(section.locator(".block-testimonial__stars").first()).toHaveAttribute(
      "aria-hidden",
      "true",
    );

    // Who said it wraps at the narrowest, rather than trailing off.
    await resize(page, 340);
    const clipped = await section
      .locator(".block-testimonial__author :is(.avatar-label__name, .avatar-label__description)")
      .evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth + 1).length);
    expect(clipped).toBe(0);
  },
);

storyTest(
  "components-blocks-testimonials--carousel",
  "shows two quotes to a slide side by side, stacked when narrow, and pages to the next two",
  async (page) => {
    await resize(page, 1280);
    expect(await quoteRows(page, "testimonials-carousel")).toEqual({
      rows: 1,
      perRow: 2,
      evenHeights: true,
      // A slide off to the side, its rating's hidden words included, stays inside the carousel.
      pageFits: true,
    });
    const carousel = page.getByRole("region", { name: "Customer reviews" });
    await expect(carousel).toBeVisible();
    await expect(carousel.getByText("Vinny Rossi")).toBeInViewport();
    await carousel.getByRole("button", { name: /next/i }).click();
    await expect(carousel.getByText("Tony Soprano")).toBeInViewport();
    await expect(carousel.getByText("Vinny Rossi")).not.toBeInViewport();

    await resize(page, 600);
    expect(await quoteRows(page, "testimonials-carousel")).toMatchObject({
      perRow: 1,
      pageFits: true,
    });
  },
);

storyTest(
  "components-blocks-testimonials--marquee",
  "scrolls its cards until the Marquee's button pauses them, fading into the band",
  async (page) => {
    const marquee = page.locator(
      '[data-testid="testimonials-marquee"] .block-testimonials__marquee',
    );
    const state = () =>
      page.locator('[data-testid="testimonials-marquee"]').evaluate((el) => {
        const marquee = el.querySelector(".block-testimonials__marquee")!;
        const probe = document.createElement("span");
        probe.style.color = getComputedStyle(marquee)
          .getPropertyValue("--marquee-edge-color")
          .trim();
        el.append(probe);
        const edge = getComputedStyle(probe).color;
        probe.remove();
        return {
          playState: getComputedStyle(el.querySelector(".marquee__content")!).animationPlayState,
          edge,
          band: getComputedStyle(el).backgroundColor,
          hoverPaused: marquee.hasAttribute("data-paused"),
        };
      });
    await resize(page, 1280);
    const moving = await state();
    expect(moving.playState).toBe("running");
    expect(moving.edge).toBe(moving.band);

    // From the keyboard: the same button, still focused under its new name.
    const pause = page.getByRole("button", { name: "Pause testimonials" });
    await pause.focus();
    await pause.press("Enter");
    expect((await state()).playState).toBe("paused");
    await expect(marquee).toHaveAttribute("data-paused", "");
    const play = page.getByRole("button", { name: "Play testimonials" });
    await expect(play).toBeFocused();
    await play.press("Space");
    expect((await state()).playState).toBe("running");
    // And by pointer.
    await page.getByRole("button", { name: "Pause testimonials" }).click();
    expect((await state()).playState).toBe("paused");
    // Play beats the hover it took to press it: the cards move under the pointer.
    await page.getByRole("button", { name: "Play testimonials" }).click();
    expect((await state()).playState).toBe("running");

    await page.mouse.move(0, 0);
    await marquee.hover();
    expect((await state()).hoverPaused).toBe(true);
  },
);

storyTest(
  "components-blocks-testimonials--marquee",
  "wraps the marquee into rows with nothing to pause for readers who prefer less motion",
  async (page) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await resize(page, 900);
    await expect(page.getByRole("button", { name: "Pause testimonials" })).toBeHidden();
    const layout = await page.locator('[data-testid="testimonials-marquee"]').evaluate((el) => {
      const inner = el.querySelector(".block-section__inner")!.getBoundingClientRect();
      const cards = [...el.querySelectorAll(".block-testimonials__card")].filter(
        (card) => getComputedStyle(card).visibility !== "hidden",
      );
      return {
        shown: cards.length,
        inside: cards.every((card) => {
          const r = card.getBoundingClientRect();
          return r.left >= inner.left - 1 && r.right <= inner.right + 1;
        }),
      };
    });
    // The one set of six, every card inside the column: no copies, nothing cut off.
    expect(layout).toEqual({ shown: 6, inside: true });
  },
);

storyTest(
  "components-blocks-testimonials--featured",
  "sets one quote large and centred under its logo and rating, with no card",
  async (page) => {
    await resize(page, 1280);
    const featured = await page.locator('[data-testid="testimonials-featured"]').evaluate((el) => {
      const inner = el.querySelector(".block-section__inner")!.getBoundingClientRect();
      const figure = el.querySelector("figure")!;
      const box = figure.getBoundingClientRect();
      const order = [...figure.children].map((c) => c.className.split(" ")[0]);
      return {
        fromCentre: Math.round(
          Math.abs((box.left + box.right) / 2 - (inner.left + inner.right) / 2),
        ),
        width: Math.round(box.width),
        cards: el.querySelectorAll(".card").length,
        quoteSize: parseFloat(getComputedStyle(figure.querySelector("blockquote")!).fontSize),
        order,
      };
    });
    expect(featured).toMatchObject({ fromCentre: 0, width: 768, cards: 0 });
    expect(featured.quoteSize).toBeGreaterThan(20);
    expect(featured.order).toEqual([
      "block-testimonial__logo",
      "block-testimonial__rating",
      "block-testimonial__quote",
      "block-testimonial__author",
    ]);
    await expect(page.getByRole("region", { name: "Testimonial" })).toBeVisible();
  },
);

/** A ComparisonTable's scroller and table, measured. */
const comparisonOf = (page: Page, testid: string) =>
  page.locator(`[data-testid="${testid}"]`).evaluate((section) => {
    const scroller = section.querySelector<HTMLElement>(".block-comparison__scroller")!;
    const table = scroller.querySelector("table")!;
    const box = (el: Element) => el.getBoundingClientRect();
    const plans = [...table.querySelectorAll('th[scope="col"]')].map((th) => box(th));
    const buttons = [...table.querySelectorAll(".block-comparison__action a")].map((a) => box(a));
    const bg = (el: Element) => getComputedStyle(el).backgroundColor;
    return {
      scrolls: scroller.scrollWidth > scroller.clientWidth,
      pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
      tableWidth: Math.round(box(table).width),
      scrollerWidth: scroller.clientWidth,
      planWidths: plans.map((r) => Math.round(r.width)),
      buttonTops: [...new Set(buttons.map((r) => Math.round(r.top)))],
      band: bg(section),
      held: [
        ...new Set([...table.querySelectorAll(".block-comparison__corner, th[scope=row]")].map(bg)),
      ],
      tint: [...new Set([...table.querySelectorAll("[class*='--highlighted']")].map(bg))],
    };
  });

storyTest(
  "components-blocks-comparisontable--default",
  "fills the column with a plan a column, its buttons level and one column tinted",
  async (page) => {
    await resize(page, 1280);
    const table = await comparisonOf(page, "comparison-default");
    expect(table).toMatchObject({
      scrolls: false,
      pageOverflow: false,
      buttonTops: [expect.any(Number)],
    });
    expect(table.tableWidth).toBe(table.scrollerWidth);
    // The plans share the width the features leave, evenly.
    expect(Math.max(...table.planWidths) - Math.min(...table.planWidths)).toBeLessThanOrEqual(1);
    // The held column paints the band, and the highlighted column one tint.
    expect(table.held).toEqual([table.band]);
    expect(table.tint).toHaveLength(1);
    expect(table.tint[0]).not.toBe(table.band);

    // A table a screen reader can walk: its name, its plans and its features.
    const grid = page.getByRole("table", { name: "Compare plans" });
    await expect(grid).toBeVisible();
    await expect(page.getByRole("group", { name: "Compare plans" })).toBeVisible();
    await expect(grid.getByRole("columnheader")).toHaveText([/^Starter/, /^Team/, /^Studio/]);
    await expect(grid.getByRole("rowheader", { name: /^Shared libraries/ })).toBeVisible();
    await expect(grid.getByRole("cell", { name: "Not included", exact: true })).toHaveCount(6);
    await expect(grid.getByRole("cell", { name: "Included", exact: true })).toHaveCount(8);
  },
);

storyTest(
  "components-blocks-comparisontable--default",
  "scrolls sideways when narrow, from the keyboard too, holding the features in view",
  async (page) => {
    await resize(page, 390);
    const narrow = await comparisonOf(page, "comparison-default");
    expect(narrow).toMatchObject({ scrolls: true, pageOverflow: false });

    // The group is the first stop, and the arrow keys scroll it.
    const region = page.getByRole("group", { name: "Compare plans" });
    await page.keyboard.press("Tab");
    await expect(region).toBeFocused();
    if (page.context().browser()?.browserType().name() !== "webkit") {
      // See WEBKIT_FOCUS_VISIBLE.
      expect(await region.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("solid");
    }
    // WebKit lets the first press after Tab go by, so press until it moves.
    await expect
      .poll(async () => {
        await page.keyboard.press("ArrowRight");
        return region.evaluate((el) => el.scrollLeft);
      })
      .toBeGreaterThan(0);
    await region.evaluate((el) => (el.scrollLeft = el.scrollWidth));

    // Scrolled to the end, each feature still starts at the group's edge,
    // and the values slide under it.
    const held = await region.evaluate((el) => {
      const edge = el.getBoundingClientRect().left;
      const row = el.querySelector("tr.block-comparison__row")!;
      const feature = row.querySelector("th")!.getBoundingClientRect();
      const first = row.querySelector("td")!.getBoundingClientRect();
      return {
        offset: Math.round(feature.left - edge),
        under: first.left < feature.right,
        scrolled: el.scrollLeft > 0,
      };
    });
    expect(held).toEqual({ offset: 0, under: true, scrolled: true });
  },
);

storyTest(
  "components-blocks-comparisontable--subtle",
  "paints the subtle band under its held column, and the tint as the page's surface",
  async (page) => {
    await resize(page, 900);
    const table = await comparisonOf(page, "comparison-subtle");
    expect(table.held).toEqual([table.band]);
    expect(table.tint).toHaveLength(1);
    expect(table.tint[0]).not.toBe(table.band);
    await expect(page.getByRole("link", { name: "Questions about billing?" })).toBeVisible();
  },
);

storyTest(
  "components-blocks-comparisontable--inverse",
  "takes the inverse band's colours, and scrolls four plans when narrow",
  async (page) => {
    await resize(page, 1280);
    const wide = await comparisonOf(page, "comparison-inverse");
    expect(wide).toMatchObject({ scrolls: false, pageOverflow: false });
    expect(wide.planWidths).toHaveLength(4);
    expect(wide.held).toEqual([wide.band]);
    // No descriptions and no buttons: the names alone make the header.
    await expect(page.locator('[data-testid="comparison-inverse"] thead tr')).toHaveCount(1);
    await resize(page, 600);
    expect(await comparisonOf(page, "comparison-inverse")).toMatchObject({
      scrolls: true,
      pageOverflow: false,
    });
  },
);

/** A Prose block measured: each child's size and the space above it, and its inline parts. */
const proseOf = (page: Page, testid: string) =>
  page.locator(`[data-testid="${testid}"]`).evaluate((prose) => {
    const px = (value: string) => parseFloat(value);
    const kids = [...prose.children].map((el) => {
      const style = getComputedStyle(el);
      const box = el.getBoundingClientRect();
      return {
        tag: el.tagName.toLowerCase(),
        size: px(style.fontSize),
        space: px(style.marginTop),
        inside:
          box.left >= prose.getBoundingClientRect().left - 0.5 &&
          box.right <= prose.getBoundingClientRect().right + 0.5,
      };
    });
    const link = prose.querySelector("p a:not([class])");
    const code = prose.querySelector("p code");
    return {
      tag: prose.tagName.toLowerCase(),
      // As wide as its column's content box.
      fills:
        Math.abs(
          prose.getBoundingClientRect().width -
            (prose.parentElement!.clientWidth -
              px(getComputedStyle(prose.parentElement!).paddingLeft) -
              px(getComputedStyle(prose.parentElement!).paddingRight)),
        ) < 1,
      pageOverflow: document.documentElement.scrollWidth > innerWidth,
      kids,
      text: getComputedStyle(prose).color,
      link: link && {
        color: getComputedStyle(link).color,
        underline: getComputedStyle(link).textDecorationLine,
      },
      code: code && getComputedStyle(code).backgroundColor,
    };
  });

/** The space above the first child of `tag` that follows one of `after`. */
const spaceOf = (kids: { tag: string; space: number }[], tag: string, after?: string): number => {
  const i = kids.findIndex(
    (kid, n) => n > 0 && kid.tag === tag && (!after || kids[n - 1].tag === after),
  );
  expect(i, `${after ?? "anything"} + ${tag}`).toBeGreaterThan(0);
  return kids[i].space;
};

for (const width of [1280, 390]) {
  storyTest(
    "components-blocks-prose--default",
    `steps its headings above the text and spaces its parts at ${width}`,
    async (page) => {
      await resize(page, width);
      const prose = await proseOf(page, "prose-default");
      expect(prose).toMatchObject({ tag: "div", fills: true, pageOverflow: false });
      expect(prose.kids.every((kid) => kid.inside)).toBe(true);

      // The headings step down from h2, each above the text.
      const size = (tag: string) => prose.kids.find((kid) => kid.tag === tag)!.size;
      expect(size("h2")).toBeGreaterThan(size("h3"));
      expect(size("h3")).toBeGreaterThan(size("p"));
      expect(size("h4")).toBeGreaterThanOrEqual(size("p"));

      // More room before a heading than between paragraphs, and less after one;
      // more around anything that isn't running text.
      expect(prose.kids[0].space).toBe(0);
      const flow = spaceOf(prose.kids, "ul", "p");
      expect(spaceOf(prose.kids, "h2", "blockquote")).toBeGreaterThan(flow);
      expect(spaceOf(prose.kids, "p", "h2")).toBeLessThan(flow);
      for (const tag of ["blockquote", "pre", "figure", "hr"]) {
        expect(spaceOf(prose.kids, tag), tag).toBeGreaterThan(flow);
      }

      // A link is underlined and coloured; inline code is tinted.
      expect(prose.link).toMatchObject({ underline: "underline" });
      expect(prose.link!.color).not.toBe(prose.text);
      expect(prose.code).not.toBe("rgba(0, 0, 0, 0)");

      // A link shows a ring when focused.
      const link = page.getByRole("link", { name: "the upgrade guide" });
      await link.focus();
      expect(await link.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("solid");
    },
  );
}

storyTest(
  "components-blocks-prose--large",
  "is an article in larger type, with more room between its parts",
  async (page) => {
    await resize(page, 1280);
    await expect(page.getByRole("article")).toBeVisible();
    const large = await proseOf(page, "prose-large");
    // The same text at md, measured on the same element.
    await page
      .locator('[data-testid="prose-large"]')
      .evaluate((el) => el.classList.replace("block-prose--lg", "block-prose--md"));
    const medium = await proseOf(page, "prose-large");
    for (const tag of ["p", "h2", "h3", "h4"]) {
      const at = (kids: typeof large.kids) => kids.find((kid) => kid.tag === tag)!.size;
      expect(at(large.kids), tag).toBeGreaterThan(at(medium.kids));
    }
    expect(spaceOf(large.kids, "ul", "p")).toBeGreaterThan(spaceOf(medium.kids, "ul", "p"));
    expect(spaceOf(large.kids, "h2", "blockquote")).toBeGreaterThan(
      spaceOf(medium.kids, "h2", "blockquote"),
    );
  },
);

storyTest(
  "components-blocks-prose--with-components",
  "leaves a component its own look, and gives it room",
  async (page) => {
    await resize(page, 1280);
    const prose = await proseOf(page, "prose-components");
    // The Alert gets more room than one paragraph leaves the next.
    const flow = await page
      .locator('[data-testid="prose-components"]')
      .evaluate((el) => parseFloat(getComputedStyle(el).getPropertyValue("--block-prose-flow")));
    expect(flow).toBeGreaterThan(0);
    expect(spaceOf(prose.kids, "div", "p")).toBeGreaterThan(flow);
    expect(spaceOf(prose.kids, "p", "div")).toBeGreaterThan(flow);
    // A link Button in a sentence isn't restyled as a link: no underline at rest.
    const button = page.getByRole("link", { name: "pick one from the list" });
    expect(await button.evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe("none");
  },
);

storyTest("components-blocks-prose--inverse", "takes the inverse band's colours", async (page) => {
  await resize(page, 1280);
  const band = await page
    .locator('[data-tone="inverse"]')
    .first()
    .evaluate((el) => ({
      text: getComputedStyle(el).color,
      surface: getComputedStyle(el).backgroundColor,
    }));
  const prose = await proseOf(page, "prose-inverse");
  expect(prose.text).toBe(band.text);
  expect(prose.link!.color).not.toBe(prose.text);
  expect(prose.code).not.toBe("rgba(0, 0, 0, 0)");
  expect(prose.code).not.toBe(band.surface);
});

/** Each tier's box in a Pricing list, relative to the list. */
const tierBoxes = (page: Page, testid: string) =>
  page.locator(`[data-testid="${testid}"] .block-pricing__tiers`).evaluate((ul) => {
    const list = ul.getBoundingClientRect();
    return [...ul.children].map((li) => {
      const r = li.getBoundingClientRect();
      return {
        left: Math.round(r.left - list.left),
        top: Math.round(r.top - list.top),
        width: Math.round(r.width),
      };
    });
  });

const rowsOf = (boxes: { top: number }[]) => new Set(boxes.map((b) => b.top)).size;

storyTest(
  "components-blocks-pricing--default",
  "keeps three plans in one column until all three fit side by side",
  async (page) => {
    await resize(page, 1280);
    expect(rowsOf(await tierBoxes(page, "pricing-default"))).toBe(1);
    // 736px of content: three across.
    await resize(page, 800);
    expect(rowsOf(await tierBoxes(page, "pricing-default"))).toBe(1);
    // 560px: Grid would show two and leave one alone; one column, 32rem wide and centred.
    await resize(page, 600);
    const mid = await tierBoxes(page, "pricing-default");
    expect(rowsOf(mid)).toBe(3);
    expect(mid.map((b) => b.width)).toEqual([512, 512, 512]);
    expect(mid.map((b) => b.left)).toEqual([24, 24, 24]);
    // 350px: the full column.
    await resize(page, 390);
    const narrow = await tierBoxes(page, "pricing-default");
    expect(narrow.map((b) => [b.left, b.width])).toEqual([
      [0, 350],
      [0, 350],
      [0, 350],
    ]);
  },
);

storyTest(
  "components-blocks-pricing--four-plans",
  "puts four plans in a row, two by two, then one",
  async (page) => {
    for (const [width, rows] of [
      [1280, 1],
      [800, 2],
      [390, 4],
    ] as const) {
      await resize(page, width);
      expect(rowsOf(await tierBoxes(page, "pricing-four")), `${width}px`).toBe(rows);
    }
  },
);

storyTest(
  "components-blocks-pricing--default",
  "gives a row of plans one height, with their buttons level at the foot",
  async (page) => {
    await resize(page, 1280);
    const cards = await page
      .locator('[data-testid="pricing-default"] .block-pricing__card')
      .evaluateAll((els) =>
        els.map((card) => {
          const action = card.querySelector<HTMLElement>(".block-pricing__action")!;
          const button = action.firstElementChild!.getBoundingClientRect();
          // The action holds the card's inline padding, so the button fills its
          // content box rather than its border box.
          const style = getComputedStyle(action);
          const content =
            action.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
          return {
            height: Math.round(card.getBoundingClientRect().height),
            button: Math.round(button.bottom),
            stretched: Math.round(button.width) === Math.round(content),
          };
        }),
      );
    expect(new Set(cards.map((c) => c.height)).size).toBe(1);
    expect(new Set(cards.map((c) => c.button)).size).toBe(1);
    expect(cards.every((c) => c.stretched)).toBe(true);
  },
);

/** Where each part of each plan starts and ends, relative to the tier list. */
const tierParts = (page: Page, testid: string) =>
  page.locator(`[data-testid="${testid}"] .block-pricing__tiers`).evaluate((ul) => {
    const top = ul.getBoundingClientRect().top;
    const y = (el: Element | null, edge: "top" | "bottom" = "top") =>
      el ? Math.round(el.getBoundingClientRect()[edge] - top) : null;
    return [...ul.querySelectorAll(".block-pricing__card")].map((card) => ({
      cardTop: y(card),
      cardBottom: y(card, "bottom"),
      descriptionHeight: Math.round(
        card.querySelector(".block-pricing__description")!.getBoundingClientRect().height,
      ),
      descriptionBottom: y(card.querySelector(".block-pricing__description"), "bottom"),
      price: y(card.querySelector(".block-pricing__price")),
      divider: y(
        card.querySelector(".block-pricing__features .divider, .block-pricing__features hr"),
      ),
      button: y(card.querySelector(".block-pricing__action > *")),
    }));
  });

storyTest(
  "components-blocks-pricing--default",
  "lines up the plans' prices, dividers and buttons when their descriptions wrap differently",
  async (page) => {
    const block = page.locator('[data-testid="pricing-default"]');
    for (const width of [1280, 1024]) {
      await resize(page, width);
      for (const period of ["Monthly", "Yearly"]) {
        await block.getByRole("radiogroup", { name: "Billing period" }).getByText(period).click();
        const parts = await tierParts(page, "pricing-default");
        const at = `${width}px, ${period}`;
        // The case this is for: at 1024px one plan's description runs a line
        // longer than another's. (At 1280px every engine fits each on one line,
        // and at 800px every one wraps.)
        if (width === 1024) {
          expect(new Set(parts.map((p) => p.descriptionHeight)).size, at).toBeGreaterThan(1);
        }
        for (const key of ["price", "divider", "button"] as const) {
          expect(new Set(parts.map((p) => p[key])).size, `${at}: ${key}`).toBe(1);
        }
        // The longest description keeps the usual 24px above the price.
        const longest = parts.reduce((a, b) => (b.descriptionHeight > a.descriptionHeight ? b : a));
        expect(longest.price! - longest.descriptionBottom!, at).toBe(24);
      }
    }
  },
);

storyTest(
  "components-blocks-pricing--default",
  "keeps stacked plans 24px apart, with their parts spaced as before",
  async (page) => {
    await resize(page, 390);
    const parts = await tierParts(page, "pricing-default");
    for (let i = 1; i < parts.length; i++) {
      expect(parts[i]!.cardTop! - parts[i - 1]!.cardBottom!, `gap above plan ${i + 1}`).toBe(24);
    }
    for (const p of parts) expect(p.price! - p.descriptionBottom!).toBe(24);
  },
);

storyTest(
  "components-blocks-pricing--default",
  "gives a part no plan has no row, so it leaves no gap",
  async (page) => {
    await resize(page, 1280);
    // No story has plans without features, so take them out of this one. Nothing
    // re-renders afterwards, so React never meets the missing nodes.
    await page.evaluate(() =>
      document
        .querySelectorAll('[data-testid="pricing-default"] .block-pricing__features')
        .forEach((el) => el.remove()),
    );
    const gaps = await page
      .locator('[data-testid="pricing-default"] .block-pricing__card')
      .evaluateAll((cards) =>
        cards.map((card) => {
          const price = card.querySelector(".block-pricing__price")!.getBoundingClientRect();
          const action = card.querySelector(".block-pricing__action")!.getBoundingClientRect();
          return Math.round(action.top - price.bottom);
        }),
      );
    expect(gaps).toEqual([24, 24, 24]);
  },
);

storyTest(
  "components-blocks-pricing--default",
  "switches every price with the period, by pointer and by keyboard",
  async (page) => {
    const block = page.locator('[data-testid="pricing-default"]');
    const amounts = () => block.locator(".block-pricing__amount").allTextContents();
    const badge = block.locator(".block-pricing__period .tag");
    expect(await amounts()).toEqual(["$0", "$24", "$80"]);
    await expect(badge).toHaveCount(0);

    await block.getByRole("radiogroup", { name: "Billing period" }).getByText("Yearly").click();
    await expect.poll(amounts).toEqual(["$0", "$19", "$64"]);
    await expect(badge).toHaveText("Save 20%");
    await expect(block.locator(".block-pricing__note").nth(1)).toHaveText("$228 billed yearly");

    await block.locator(".block-pricing__period input[value='year']").focus();
    await page.keyboard.press("ArrowLeft");
    await expect.poll(amounts).toEqual(["$0", "$24", "$80"]);
    await expect(badge).toHaveCount(0);
  },
);

/** Where a Footer's parts sit, relative to its inner column. */
const footerLayout = (page: Page, testid: string) =>
  page.locator(`[data-testid="${testid}"] .block-section__inner`).evaluate((inner) => {
    const box = (selector: string) => {
      const el = inner.querySelector(selector);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const o = inner.getBoundingClientRect();
      return {
        left: Math.round(r.left - o.left),
        top: Math.round(r.top - o.top),
        right: Math.round(o.right - r.right),
        middle: Math.round(r.top + r.height / 2 - o.top),
      };
    };
    const columns = [...inner.querySelectorAll(".block-footer__column")].map((c) =>
      Math.round(c.getBoundingClientRect().top - inner.getBoundingClientRect().top),
    );
    return {
      brand: box(".block-footer__brand"),
      logo: box(".block-footer__logo"),
      legalLinks: box(".block-footer__legal-links"),
      nav: box(".block-footer__nav"),
      links: box(".block-footer__links"),
      legal: box(".block-footer__legal"),
      social: box(".block-footer__social"),
      // How many rows the columns fill.
      columnRows: new Set(columns).size,
    };
  });

storyTest(
  "components-blocks-footer--default",
  "sets the nav beside the brand from md, and the legal row on one line",
  async (page) => {
    for (const width of [1280, 800]) {
      await resize(page, width);
      const wide = await footerLayout(page, "footer-default");
      expect(wide.nav!.top, `${width}px`).toBe(wide.brand!.top);
      expect(wide.nav!.left, `${width}px`).toBeGreaterThan(wide.brand!.left);
      expect(wide.columnRows, `${width}px`).toBe(1);
      // Copyright at the start and the contact links at the end of one row.
      expect(wide.legal!.left, `${width}px`).toBe(wide.brand!.left);
      expect(Math.abs(wide.social!.middle - wide.legal!.middle), `${width}px`).toBeLessThanOrEqual(
        1,
      );
      expect(wide.social!.right, `${width}px`).toBe(wide.nav!.right);
    }

    // 350px of content: the nav under the brand, two columns to a row.
    await resize(page, 390);
    const narrow = await footerLayout(page, "footer-default");
    expect(narrow.nav!.left).toBe(narrow.brand!.left);
    expect(narrow.nav!.top).toBeGreaterThan(narrow.brand!.top);
    expect(narrow.columnRows).toBe(2);
    expect(narrow.social!.left).toBe(narrow.legal!.left);
    expect(narrow.social!.top).toBeGreaterThan(narrow.legal!.top);
  },
);

storyTest(
  "components-blocks-footer--default",
  "is the page's footer landmark, with its links in a nav under headings",
  async (page) => {
    const footer = page.getByRole("contentinfo");
    await expect(footer).toHaveCount(1);
    const nav = footer.getByRole("navigation", { name: "Footer" });
    await expect(nav.getByRole("heading", { level: 2 })).toHaveText([
      "Product",
      "Resources",
      "Company",
    ]);
    await expect(nav.getByRole("link")).toHaveCount(9);
    // The legal links sit outside the nav.
    await expect(nav.getByRole("link", { name: "Privacy" })).toHaveCount(0);
    await expect(footer.getByRole("link", { name: "Privacy" })).toHaveCount(1);
  },
);

storyTest(
  "components-blocks-footer--default",
  "tabs through the form, the columns, the legal links and the contact links in reading order",
  async (page) => {
    // See WEBKIT_TAB_ORDER: Safari's default tab order skips links.
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    const footer = page.getByRole("contentinfo");
    await footer.getByRole("textbox", { name: "Get the monthly update" }).focus();
    const order: string[] = [];
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press("Tab");
      order.push(
        await page.evaluate(
          () =>
            document.activeElement?.getAttribute("aria-label") ??
            document.activeElement?.textContent?.trim() ??
            "",
        ),
      );
    }
    expect(order).toEqual([
      "Subscribe",
      "Features",
      "Pricing",
      "Changelog",
      "Documentation",
      "Guides",
      "Status",
      "About",
      "Careers",
      "Contact",
      "Privacy",
      "Terms",
      "Email us",
      "Call us",
    ]);
  },
);

storyTest(
  "components-blocks-footer--simple",
  "keeps one row of links level with the brand, and wraps them under it when narrow",
  async (page) => {
    await resize(page, 1280);
    const wide = await footerLayout(page, "footer-simple");
    expect(Math.abs(wide.links!.middle - wide.logo!.middle)).toBeLessThanOrEqual(1);
    // The links end at the column's end edge, as the brand starts at its start.
    expect(wide.nav!.right).toBe(wide.brand!.left);

    await resize(page, 390);
    const narrow = await footerLayout(page, "footer-simple");
    expect(narrow.nav!.left).toBe(narrow.brand!.left);
    expect(narrow.nav!.top).toBeGreaterThan(narrow.brand!.top);
  },
);

storyTest(
  "components-blocks-footer--inline",
  "keeps every part on one row spread across it, and wraps in order when narrow",
  async (page) => {
    await resize(page, 1280);
    const wide = await footerLayout(page, "footer-inline");
    // One row: every part centred on the brand's line, the brand at the start
    // and the legal links at the end. Both insets are the column's gutter.
    for (const part of ["links", "legal", "legalLinks"] as const) {
      expect(Math.abs(wide[part]!.middle - wide.logo!.middle), part).toBeLessThanOrEqual(1);
    }
    expect(wide.legalLinks!.right).toBe(wide.logo!.left);
    expect(wide.nav!.left).toBeGreaterThan(wide.logo!.left);
    expect(wide.legal!.left).toBeGreaterThan(wide.nav!.left);
    // No rule between rows: there is no bottom row.
    await expect(page.locator('[data-testid="footer-inline"] .block-footer__bottom')).toHaveCount(
      0,
    );

    // 350px of content: it wraps, keeping the reading order.
    await resize(page, 390);
    const narrow = await footerLayout(page, "footer-inline");
    expect(narrow.legal!.middle).toBeGreaterThan(narrow.logo!.middle);
    // On the legal line's row or a later one. Parts of different heights share
    // a row centred, so compare middles, not tops.
    expect(narrow.legalLinks!.middle).toBeGreaterThanOrEqual(narrow.legal!.middle - 1);
  },
);

/** The bar's menu, its actions and its menu button: which of them are shown. */
const barShown = (page: Page, testid: string) =>
  page.getByTestId(testid).evaluate((header) => {
    const shown = (selector: string) => {
      const el = header.querySelector(selector);
      return el != null && el.getClientRects().length > 0;
    };
    return {
      menu: shown(".block-header-nav__menu"),
      actions: shown(".block-header-nav__actions"),
      toggle: shown(".block-header-nav__toggle"),
    };
  });

storyTest(
  "components-blocks-headernav--default",
  "is the page's banner, with one nav named Main at every width",
  async (page) => {
    await resize(page, 1280);
    await expect(page.getByRole("banner")).toHaveCount(1);
    expect(await barShown(page, "header-nav-default")).toEqual({
      menu: true,
      actions: true,
      toggle: false,
    });
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav).toHaveCount(1);
    await expect(nav.getByRole("button")).toHaveText(["Product", "Resources"]);
    await expect(nav.getByRole("link", { name: "Pricing" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    // Folded, the bar's nav leaves the tree, and the sheet's joins it once open.
    await resize(page, 390);
    expect(await barShown(page, "header-nav-default")).toEqual({
      menu: false,
      actions: false,
      toggle: true,
    });
    await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
    await page.getByRole("button", { name: "Open navigation" }).click();
    const sheet = page.getByRole("dialog", { name: "Menu" });
    await expect(sheet).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(1);
    await expect(sheet.getByRole("navigation", { name: "Main" })).toHaveCount(1);
  },
);

storyTest(
  "components-blocks-headernav--default",
  "opens a panel over the section after it",
  async (page) => {
    await resize(page, 1280);
    await page.getByRole("button", { name: "Product" }).click();
    const panel = page.locator(".navigation-menu__content[data-state='open']");
    await expect(panel).toBeVisible();
    await expect(panel.getByRole("link")).toHaveCount(4);
    // Every block section is its own stacking context; without the header's
    // z-index the next section would paint over the panel's lower half.
    const hit = await panel.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const section = document.querySelector("section");
      const top = document.elementFromPoint(r.left + r.width / 2, r.bottom - 8);
      return {
        overSection: r.bottom > section!.getBoundingClientRect().top,
        inPanel: el.contains(top),
      };
    });
    expect(hit).toEqual({ overSection: true, inPanel: true });
  },
);

storyTest(
  "components-blocks-headernav--default",
  "opens the sheet when narrow, with groups as sections, and closes it when a link is followed",
  async (page) => {
    await resize(page, 390);
    const toggle = page.getByRole("button", { name: "Open navigation" });
    await toggle.click();
    const sheet = page.getByRole("dialog", { name: "Menu" });
    await expect(sheet).toBeVisible();
    // The actions came with the links.
    await expect(sheet.getByRole("link", { name: "Get started" })).toBeVisible();
    // A group opens in place, and its trigger leaves the sheet open.
    await sheet.getByRole("button", { name: "Product" }).click();
    const reports = sheet.getByRole("link", { name: "Reports" });
    await expect(reports).toBeVisible();
    await expect(sheet).toBeVisible();
    await reports.click();
    await expect(sheet).toBeHidden();
    expect(await page.evaluate(() => location.hash)).toBe("#reports");
  },
);

storyTest(
  "components-blocks-headernav--default",
  "closes the sheet on Escape and returns focus to the menu button",
  async (page) => {
    await resize(page, 390);
    const toggle = page.getByRole("button", { name: "Open navigation" });
    await toggle.click();
    const sheet = page.getByRole("dialog", { name: "Menu" });
    await expect(sheet).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(toggle).toBeFocused();
  },
);

storyTest(
  "components-blocks-headernav--default",
  "closes an open sheet when the bar grows past the breakpoint",
  async (page) => {
    await resize(page, 390);
    await page.getByRole("button", { name: "Open navigation" }).click();
    const sheet = page.getByRole("dialog", { name: "Menu" });
    await expect(sheet).toBeVisible();
    await resize(page, 1280);
    await expect(sheet).toBeHidden();
    await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(1);
  },
);

storyTest(
  "components-blocks-headernav--default",
  "tabs from the brand through the bar's links to the actions",
  async (page) => {
    // See WEBKIT_TAB_ORDER: Safari's default tab order skips links.
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    await resize(page, 1280);
    await page.getByRole("link", { name: "UI Organized" }).focus();
    const order: string[] = [];
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab");
      order.push(await page.evaluate(() => document.activeElement?.textContent?.trim() ?? ""));
    }
    expect(order).toEqual(["Product", "Resources", "Pricing", "About", "Sign in", "Get started"]);
  },
);

storyTest(
  "components-blocks-headernav--sticky",
  "stays at the top of the page as it scrolls, and folds below lg",
  async (page) => {
    // 900 wide gives a 52rem column: past md, short of lg.
    await resize(page, 900);
    expect(await barShown(page, "header-nav-sticky")).toEqual({
      menu: false,
      actions: false,
      toggle: true,
    });
    await page.evaluate(() => window.scrollTo(0, 400));
    const header = page.getByTestId("header-nav-sticky");
    await expect.poll(() => header.evaluate((el) => el.getBoundingClientRect().top)).toBe(0);
    await resize(page, 1280);
    expect(await barShown(page, "header-nav-sticky")).toEqual({
      menu: true,
      actions: true,
      toggle: false,
    });
  },
);
