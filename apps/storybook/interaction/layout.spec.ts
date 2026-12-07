import { expect, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * Layout components: what a static screenshot cannot show.
 *
 * - SectionHeader's type hooks reach every part at every size, and a header
 *   no hook reaches keeps exactly its text classes' type.
 */

const typeOf = (page: Page, testid: string) =>
  page.locator(`[data-testid="${testid}"]`).evaluate((root) => {
    const look = (part: string) => {
      const s = getComputedStyle(root.querySelector(`.section-header__${part}`)!);
      return {
        family: s.fontFamily,
        size: s.fontSize,
        weight: s.fontWeight,
        leading: s.lineHeight,
        color: s.color,
      };
    };
    // The same text class on a bare element: what the part looks like unhooked.
    const bare = (part: string) => {
      const el = root.querySelector(`.section-header__${part}`)!;
      const probe = document.createElement("span");
      probe.className = [...el.classList].filter((c) => c.startsWith("text-")).join(" ");
      document.body.append(probe);
      const s = getComputedStyle(probe);
      const type = {
        family: s.fontFamily,
        size: s.fontSize,
        weight: s.fontWeight,
        leading: s.lineHeight,
      };
      probe.remove();
      return type;
    };
    return {
      eyebrow: look("eyebrow"),
      title: look("title"),
      description: look("description"),
      bare: { eyebrow: bare("eyebrow"), title: bare("title"), description: bare("description") },
    };
  });

const colorOf = (page: Page, token: string) =>
  page.evaluate((token) => {
    const probe = document.createElement("span");
    probe.style.color = `var(${token})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, token);

storyTest(
  "components-layout-pageheader--type-hooks",
  "gives every part the page's hooks at every size",
  async (page) => {
    const primary = await colorOf(page, "--color-interactive-primary-default");
    const secondary = await colorOf(page, "--color-content-secondary");
    for (const size of ["sm", "md", "lg"]) {
      const type = await typeOf(page, `hooked-${size}`);
      expect(type.title, size).toEqual({
        family: "Georgia, serif",
        size: "40px",
        weight: "400",
        leading: "44px",
        color: primary,
      });
      expect({ size: type.eyebrow.size, color: type.eyebrow.color }, size).toEqual({
        size: "12px",
        color: secondary,
      });
      expect({ size: type.description.size, leading: type.description.leading }, size).toEqual({
        size: "18px",
        leading: "28px",
      });
      // A property no hook sets keeps the size's own value.
      expect(type.eyebrow.family, size).toBe(type.bare.eyebrow.family);
      expect(type.description.weight, size).toBe(type.bare.description.weight);
    }
  },
);

storyTest(
  "components-layout-pageheader--type-hooks",
  "keeps a header no hook reaches on its text classes' type",
  async (page) => {
    const type = await typeOf(page, "plain-lg");
    for (const part of ["eyebrow", "title", "description"] as const) {
      const { color: _color, ...own } = type[part];
      expect(own, part).toEqual(type.bare[part]);
    }
    expect(type.eyebrow.color).toBe(await colorOf(page, "--color-interactive-tertiary-default"));
    expect(type.title.color).toBe(await colorOf(page, "--color-content-primary"));
    expect(type.description.color).toBe(await colorOf(page, "--color-content-secondary"));
  },
);
