import { expect, test, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * ProfileHeader: what a static screenshot cannot show.
 *
 * - The name is the page's h1, beside an avatar hidden from a screen reader;
 *   the figures are a description list in a named group, and a figure that
 *   links is named for its value and its label.
 * - Plain, the avatar, the name and the actions share a row from 30rem, the
 *   actions at the end in either direction, and stack narrower.
 * - On the page's own surface it has no inset; a painted or covered header
 *   has one.
 * - With a cover, the avatar rides up over the picture's lower edge by half
 *   its height, and the tabs' rule is the header's lower edge.
 * - Centred, everything sits on the header's axis.
 * - An inverse header takes the page's other mode.
 */

async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

const ID = "components-app-blocks-profileheader";

storyTest(
  `${ID}--default`,
  "makes the name the page's h1, beside an avatar hidden from a screen reader",
  async (page) => {
    const header = page.locator('header[data-testid="profile-default"]');
    await expect(header).toBeVisible();
    await expect(header.getByRole("heading", { level: 1 })).toHaveText("Vinny Rossi");
    await expect(header.locator(".block-profile-header__avatar")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    await expect(header.locator(".block-profile-header__avatar")).toHaveText("VR");
    await expect(header.locator(".block-profile-header__title .tag")).toHaveText("Admin");
    await expect(header.getByRole("listitem")).toHaveText([
      "Lisbon",
      "Joined March 2021",
      "vinny.example",
    ]);
    await expect(header.locator(".block-profile-header__detail-icon svg")).toHaveCount(3);
    await expect(header.getByRole("link", { name: "vinny.example" })).toHaveAttribute(
      "href",
      "#site",
    );
  },
);

storyTest(
  `${ID}--default`,
  "draws the figures as a description list in a named group, a linked one named for both",
  async (page) => {
    const group = page.getByRole("group", { name: "Stats" });
    await expect(group).toBeVisible();
    await expect(group.locator("dl > div > dt")).toHaveText(["Projects", "Followers", "Following"]);
    await expect(group.locator("dl > div > dd")).toHaveText(["24", "1,284", "312"]);
    await expect(group.getByRole("link")).toHaveCount(2);
    await expect(group.getByRole("link", { name: "1,284 Followers" })).toHaveAttribute(
      "href",
      "#followers",
    );
    // The figure is drawn over its label, and a linked one keeps the type of the rest.
    const look = await group.evaluate((root) => {
      const [plain, linked] = [...root.querySelectorAll(".block-profile-header__stat")];
      const dt = plain!.querySelector("dt")!.getBoundingClientRect();
      const dd = plain!.querySelector("dd")!.getBoundingClientRect();
      const type = (el: Element) => {
        const s = getComputedStyle(el);
        return [s.fontSize, s.fontWeight, s.color].join(" ");
      };
      return {
        level:
          Math.abs(
            plain!.querySelector("dt")!.getBoundingClientRect().top -
              linked!.querySelector("dt")!.getBoundingClientRect().top,
          ) < 0.5,
        over: dd.bottom <= dt.top + 0.5,
        plain: type(plain!.querySelector("dd")!),
        linked: type(linked!.querySelector("dd a")!),
      };
    });
    expect(look.over).toBe(true);
    // A linked figure is no taller than a plain one, so their labels stay level.
    expect(look.level).toBe(true);
    expect(look.linked).toBe(look.plain);
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    `${ID}--default`,
    `sets the avatar, the name and the actions in a row from 30rem, and stacks them narrower (${dir})`,
    async (page) => {
      const measure = () =>
        page.locator('[data-testid="profile-default"]').evaluate((root) => {
          const rect = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
          const box = root.getBoundingClientRect();
          const avatar = rect(".block-profile-header__avatar");
          const identity = rect(".block-profile-header__identity");
          const actions = rect(".block-profile-header__actions");
          const centre = (r: DOMRect) => (r.top + r.bottom) / 2;
          return {
            row:
              Math.abs(centre(avatar) - centre(identity)) < 1 &&
              Math.abs(centre(avatar) - centre(actions)) < 1,
            avatarAtStart: Math.round(avatar.left - box.left),
            avatarAtEnd: Math.round(box.right - avatar.right),
            actionsAtStart: Math.round(actions.left - box.left),
            actionsAtEnd: Math.round(box.right - actions.right),
            stacked: identity.top >= avatar.bottom && actions.top >= identity.bottom,
          };
        });
      const wide = await measure();
      expect(wide.row).toBe(true);
      // No inset on the page's own surface: the avatar is at the header's edge.
      expect(Math.abs(dir === "ltr" ? wide.avatarAtStart : wide.avatarAtEnd)).toBe(0);
      expect(Math.abs(dir === "ltr" ? wide.actionsAtEnd : wide.actionsAtStart)).toBe(0);

      await resize(page, 420);
      const narrow = await measure();
      expect(narrow.stacked).toBe(true);
      expect(Math.abs(dir === "ltr" ? narrow.avatarAtStart : narrow.avatarAtEnd)).toBe(0);
      expect(Math.abs(dir === "ltr" ? narrow.actionsAtStart : narrow.actionsAtEnd)).toBe(0);
    },
    { dir },
  );
}

storyTest(
  `${ID}--default`,
  "fits a narrow window without the page scrolling sideways",
  async (page) => {
    await resize(page, 320);
    const fits = await page.locator('[data-testid="profile-default"]').evaluate((root) => {
      const strip = root.getBoundingClientRect();
      return {
        pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
        inside: [...root.querySelectorAll("h1, p, li, dl, button, a")].every((el) => {
          const r = el.getBoundingClientRect();
          return r.left >= strip.left - 0.5 && r.right <= strip.right + 0.5;
        }),
      };
    });
    expect(fits).toEqual({ pageOverflow: false, inside: true });
  },
);

storyTest(
  `${ID}--default`,
  "reaches the actions, then the links, from the keyboard",
  async (page) => {
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Follow" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Message" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "vinny.example" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "1,284 Followers" })).toBeFocused();
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    `${ID}--cover`,
    `rides the avatar up over the cover by half its height, the actions at the far end (${dir})`,
    async (page) => {
      const measure = () =>
        page.locator('[data-testid="profile-cover"]').evaluate((root) => {
          const rect = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
          const box = root.getBoundingClientRect();
          const cover = rect(".block-profile-header__cover");
          const avatar = rect(".block-profile-header__avatar");
          const identity = rect(".block-profile-header__identity");
          const actions = rect(".block-profile-header__actions");
          const image = rect(".block-profile-header__cover > img");
          return {
            coverSpans:
              cover.left === box.left && cover.right === box.right && cover.top === box.top,
            imageFills:
              Math.abs(image.width - cover.width) < 1 && Math.abs(image.height - cover.height) < 1,
            coverHeight: cover.height,
            overlap: Math.round(cover.bottom - avatar.top),
            avatarInsetStart: Math.round(avatar.left - box.left),
            avatarInsetEnd: Math.round(box.right - avatar.right),
            actionsInsetStart: Math.round(actions.left - box.left),
            actionsInsetEnd: Math.round(box.right - actions.right),
            actionsUnderCover: actions.top >= cover.bottom,
            nameUnder: identity.top >= avatar.bottom && identity.top >= actions.bottom,
          };
        });
      const wide = await measure();
      expect(wide.coverSpans).toBe(true);
      expect(wide.imageFills).toBe(true);
      expect(wide.coverHeight).toBe(192);
      expect(wide.overlap).toBe(32);
      expect(wide.actionsUnderCover).toBe(true);
      expect(wide.nameUnder).toBe(true);
      expect(dir === "ltr" ? wide.avatarInsetStart : wide.avatarInsetEnd).toBe(24);
      expect(dir === "ltr" ? wide.actionsInsetEnd : wide.actionsInsetStart).toBe(24);

      await resize(page, 400);
      const narrow = await measure();
      expect(narrow.coverHeight).toBe(128);
      expect(narrow.overlap).toBe(32);
      expect(narrow.nameUnder).toBe(true);
      expect(dir === "ltr" ? narrow.avatarInsetStart : narrow.avatarInsetEnd).toBe(20);
      expect(dir === "ltr" ? narrow.actionsInsetEnd : narrow.actionsInsetStart).toBe(20);
    },
    { dir },
  );
}

storyTest(
  `${ID}--cover`,
  "closes on the page's tabs, their rule the header's lower edge",
  async (page) => {
    const header = page.locator('[data-testid="profile-cover"]');
    await expect(header.getByRole("tab")).toHaveText(["Overview", "Projects24", "Activity"]);
    const foot = await header.evaluate((root) => {
      const box = root.getBoundingClientRect();
      const list = root.querySelector(".tabs__list")!.getBoundingClientRect();
      const panels = root.querySelector(".tabs__panels");
      return {
        gap: Math.round(box.bottom - list.bottom),
        panels: panels ? getComputedStyle(panels).display : "absent",
        insetStart: Math.round(list.left - box.left),
      };
    });
    expect(Math.abs(foot.gap)).toBe(0);
    expect(foot.panels).toBe("none");
    expect(foot.insetStart).toBe(24);
    // The tabs are the page's own, and still work.
    await header.getByRole("tab", { name: "Activity" }).click();
    await expect(header.getByRole("tab", { name: "Activity" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  },
);

storyTest(
  `${ID}--centered`,
  "sets everything on the header's axis, inset on its own surface",
  async (page) => {
    const layout = await page.locator('[data-testid="profile-centered"]').evaluate((root) => {
      const box = root.getBoundingClientRect();
      const mid = (box.left + box.right) / 2;
      const offCentre = [
        ".block-profile-header__avatar",
        ".block-profile-header__name",
        ".block-profile-header__description",
        ".block-profile-header__actions > *",
        ".block-profile-header__bio",
        ".block-profile-header__details",
        ".block-profile-header__stat-list",
      ].map((selector) => {
        const r = root.querySelector(selector)!.getBoundingClientRect();
        return Math.abs((r.left + r.right) / 2 - mid);
      });
      const rect = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
      return {
        offCentre: Math.max(...offCentre),
        order:
          rect(".block-profile-header__avatar").bottom <= rect(".block-profile-header__name").top &&
          rect(".block-profile-header__identity").bottom <=
            rect(".block-profile-header__actions").top,
        inset: Number.parseFloat(
          getComputedStyle(root.querySelector(".block-profile-header__inner")!).paddingBlockStart,
        ),
        avatar: rect(".block-profile-header__avatar").width,
      };
    });
    expect(layout.offCentre).toBeLessThanOrEqual(1);
    expect(layout.order).toBe(true);
    expect(layout.inset).toBe(24);
    expect(layout.avatar).toBe(48);
  },
);

storyTest(`${ID}--minimal`, "is a name and its avatar, and nothing else", async (page) => {
  const header = page.locator('[data-testid="profile-minimal"]');
  await expect(header.getByRole("heading", { level: 1 })).toHaveText("Vinny Rossi");
  await expect(header.locator(".block-profile-header__inner > *")).toHaveCount(1);
  await expect(header.locator(".block-profile-header__main > *")).toHaveCount(2);
  await expect(header.getByRole("group")).toHaveCount(0);
  await expect(header.getByRole("list")).toHaveCount(0);
});

storyTest(
  `${ID}--inverse`,
  "takes the page's other mode, inset, with the tabs at its foot",
  async (page) => {
    const header = page.locator('[data-testid="profile-inverse"]');
    const tone = await header.evaluate((el) => {
      const luminance = (colour: string) => {
        const [r, g, b] = colour.match(/[\d.]+/g)!.map(Number);
        return (0.2126 * r! + 0.7152 * g! + 0.0722 * b!) / 255;
      };
      const box = el.getBoundingClientRect();
      return {
        tone: el.getAttribute("data-tone"),
        scheme: getComputedStyle(el).colorScheme,
        surface: luminance(getComputedStyle(el).backgroundColor),
        name: luminance(getComputedStyle(el.querySelector(".block-profile-header__name")!).color),
        inset: Math.round(
          el.querySelector(".block-profile-header__avatar")!.getBoundingClientRect().left -
            box.left,
        ),
        foot: Math.round(
          box.bottom - el.querySelector(".tabs__list")!.getBoundingClientRect().bottom,
        ),
      };
    });
    expect(tone.tone).toBe("inverse");
    expect(tone.scheme).toBe("dark");
    expect(tone.surface).toBeLessThan(0.3);
    expect(tone.name).toBeGreaterThan(0.7);
    expect(tone.inset).toBe(24);
    expect(Math.abs(tone.foot)).toBe(0);
  },
);
