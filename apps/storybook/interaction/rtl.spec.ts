import { expect, type Locator, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * Right-to-left: the component CSS is written in logical properties, so a page
 * with `dir="rtl"` gets a mirrored layout with nothing else to configure. A
 * screenshot cannot say which edge is the start, so these measure it, in both
 * directions: the left-to-right half pins that nothing moved for everyone else.
 *
 * Each check compares an element's distance from its container's two inline
 * edges, which survives a token change in either distance. The story's
 * Direction global sets both `<html dir>` and the `DirectionProvider`, as an
 * app would.
 */

const DIRS = ["ltr", "rtl"] as const;
type Dir = (typeof DIRS)[number];

/** How far `inner` sits from `outer`'s start and end edges, in `dir`. */
async function inlineGaps(inner: Locator, outer: Locator, dir: Dir) {
  const a = await inner.boundingBox();
  const b = await outer.boundingBox();
  if (!a || !b) throw new Error("not laid out");
  const left = a.x - b.x;
  const right = b.x + b.width - (a.x + a.width);
  return dir === "rtl" ? { start: right, end: left } : { start: left, end: right };
}

/** Whether an element is drawn flipped horizontally (a mirrored glyph). */
function isFlipped(locator: Locator) {
  return locator.evaluate((el) => {
    const t = getComputedStyle(el).transform;
    return t !== "none" && new DOMMatrixReadOnly(t).a < 0;
  });
}

/**
 * Lets entrance animations finish, so a panel is measured where it rests.
 *
 * A cancelled animation counts as finished. Its `finished` promise rejects with
 * an AbortError, and in WebKit that happens on every Sheet open: the trigger's
 * hover colour transition is cut off and restarted about 100ms after the click,
 * once the backdrop has come up under the pointer. The panel's own animation
 * is untouched, and a cancelled one has no resting state left to wait for.
 */
async function settle(page: Page) {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );
}

for (const dir of DIRS) {
  storyTest(
    "components-forms-switch--all-states",
    `${dir}: the thumb rests at the start edge when off and the end edge when on`,
    async (page) => {
      const tracks = page.locator(".switch__track");
      for (const i of [0, 1]) {
        const track = tracks.nth(i);
        const checked = (await track.getAttribute("data-state")) === "checked";
        const { start, end } = await inlineGaps(track.locator(".switch__thumb"), track, dir);
        if (checked) expect(end).toBeLessThan(start);
        else expect(start).toBeLessThan(end);
      }
    },
    { dir },
  );

  storyTest(
    "components-forms-input--add-ons",
    `${dir}: a start icon sits at the start of the field, and the text clears it`,
    async (page) => {
      const adornment = page.locator(".input-affix__adornment--start").first();
      const control = page.locator(".field__control--affix-start").first();
      const { start, end } = await inlineGaps(adornment, control, dir);
      expect(start).toBeLessThan(end);
      const padding = await control.evaluate((el) => {
        const s = getComputedStyle(el);
        return { left: parseFloat(s.paddingLeft), right: parseFloat(s.paddingRight) };
      });
      const startPadding = dir === "rtl" ? padding.right : padding.left;
      const endPadding = dir === "rtl" ? padding.left : padding.right;
      expect(startPadding).toBeGreaterThan(endPadding);
    },
    { dir },
  );

  storyTest(
    "components-overlay-dialog--sizes",
    `${dir}: the close button sits in the end corner, and the title clears it`,
    async (page) => {
      await page.getByRole("button").first().click();
      const popup = page.locator(".dialog__popup[data-state='open']");
      await expect(popup).toBeVisible();
      await settle(page);
      const { start, end } = await inlineGaps(popup.locator(".dialog__close"), popup, dir);
      expect(end).toBeLessThan(start);
      const title = popup.locator(".dialog__title");
      const padding = await title.evaluate((el) => {
        const s = getComputedStyle(el);
        return { left: parseFloat(s.paddingLeft), right: parseFloat(s.paddingRight) };
      });
      expect(dir === "rtl" ? padding.left : padding.right).toBeGreaterThan(0);
      expect(dir === "rtl" ? padding.right : padding.left).toBe(0);
    },
    { dir },
  );

  storyTest(
    "components-navigation-pagination--many-pages",
    `${dir}: previous and next chevrons point along the line`,
    async (page) => {
      const glyphs = page.locator(".icon--mirror");
      expect(await glyphs.count()).toBeGreaterThanOrEqual(2);
      for (const glyph of await glyphs.all()) {
        expect(await isFlipped(glyph)).toBe(dir === "rtl");
      }
    },
    { dir },
  );

  storyTest(
    "components-navigation-breadcrumb--two-levels",
    `${dir}: the separator points toward the current page`,
    async (page) => {
      const separator = page.locator(".icon--mirror").first();
      await expect(separator).toBeAttached();
      expect(await isFlipped(separator)).toBe(dir === "rtl");
    },
    { dir },
  );

  storyTest(
    "components-navigation-tabs--vertical",
    `${dir}: the tab rail sits at the start, with its rule on the panel side`,
    async (page) => {
      const tabs = page.locator(".tabs--vertical").first();
      const list = tabs.locator(".tabs__list");
      const { start, end } = await inlineGaps(list, tabs, dir);
      expect(start).toBeLessThan(end);
      const rule = await list.evaluate((el) => {
        const s = getComputedStyle(el);
        return { left: parseFloat(s.borderLeftWidth), right: parseFloat(s.borderRightWidth) };
      });
      expect(dir === "rtl" ? rule.left : rule.right).toBe(1);
      expect(dir === "rtl" ? rule.right : rule.left).toBe(0);
    },
    { dir },
  );

  storyTest(
    "components-navigation-tabs--horizontal",
    `${dir}: the arrow that points along the line moves to the next tab`,
    async (page) => {
      const tabs = page.getByRole("tab");
      await tabs.first().focus();
      await page.keyboard.press(dir === "rtl" ? "ArrowLeft" : "ArrowRight");
      await expect(tabs.nth(1)).toBeFocused();
      await expect(page.locator(".tabs__list")).toHaveAttribute("dir", dir);
    },
    { dir },
  );

  storyTest(
    "components-navigation-menubar--inspect",
    `${dir}: the arrow that points along the line moves to the next menu`,
    async (page) => {
      // Three menus, so the next one is not also the one a wrap would reach.
      const triggers = page.locator("[data-menubar-item]");
      await triggers.first().focus();
      await page.keyboard.press(dir === "rtl" ? "ArrowLeft" : "ArrowRight");
      await expect(triggers.nth(1)).toBeFocused();
    },
    { dir },
  );

  storyTest(
    "components-feedback-toast--with-action",
    `${dir}: a toast lands in the end corner, and reads in the page's direction`,
    async (page) => {
      await page.getByRole("button", { name: "Delete with undo" }).click();
      const toast = page.locator(".toast__root").first();
      await expect(toast).toBeVisible();
      await settle(page);
      const box = await toast.boundingBox();
      const width = await page.evaluate(() => document.documentElement.clientWidth);
      if (!box) throw new Error("not laid out");
      const left = box.x;
      const right = width - (box.x + box.width);
      expect(dir === "rtl" ? left : right).toBeLessThan(dir === "rtl" ? right : left);
      expect(await toast.evaluate((el) => getComputedStyle(el).direction)).toBe(dir);
    },
    { dir },
  );

  storyTest(
    "components-chat-message--default",
    `${dir}: your message sits at the end, its bubble's tight corner points there, and the avatar is at the start`,
    async (page) => {
      const theirs = page.locator(".message--start").first();
      const avatar = await inlineGaps(theirs.locator(".message__avatar"), theirs, dir);
      expect(avatar.start).toBeLessThan(avatar.end);

      const mine = page.locator(".message--end").first();
      const content = mine.locator(".bubble__content");
      const bubble = await inlineGaps(content, mine, dir);
      expect(bubble.end).toBeLessThan(bubble.start);

      const corners = await content.evaluate((el) => {
        const style = getComputedStyle(el);
        return {
          left: parseFloat(style.borderBottomLeftRadius),
          right: parseFloat(style.borderBottomRightRadius),
        };
      });
      const [endCorner, startCorner] =
        dir === "rtl" ? [corners.left, corners.right] : [corners.right, corners.left];
      expect(endCorner).toBeLessThan(startCorner);
    },
    { dir },
  );

  storyTest(
    "components-chat-marker--typing",
    `${dir}: a marker aligned to the start sits there, and its shimmer runs in the reading direction`,
    async (page) => {
      const marker = page.locator(".marker--start").first();
      const content = await inlineGaps(marker.locator(".marker__content"), marker, dir);
      expect(content.start).toBeLessThan(content.end);

      // The shimmer is a wide gradient sliding under the text. Paused at two
      // moments, its position falls as the highlight moves right and rises as it
      // moves left. This measures the motion, not how the stylesheet gets it.
      const travel = await marker.locator(".marker__label").evaluate((el) => {
        const [animation] = el.getAnimations();
        if (!animation) return null;
        animation.pause();
        const at = (time: number) => {
          animation.currentTime = time;
          return parseFloat(getComputedStyle(el).backgroundPositionX);
        };
        return at(500) - at(0);
      });
      if (travel !== null) {
        if (dir === "rtl") expect(travel).toBeGreaterThan(0);
        else expect(travel).toBeLessThan(0);
      }
    },
    { dir },
  );

  for (const side of ["start", "end"] as const) {
    storyTest(
      "components-overlay-sheet--logical-sides",
      `${dir}: side="${side}" opens at the line's ${side} edge`,
      async (page) => {
        await page.getByRole("button", { name: side, exact: true }).click();
        const popup = page.locator(".sheet__popup[data-state='open']");
        await expect(popup).toBeVisible();
        await settle(page);
        const box = await popup.boundingBox();
        const width = await page.evaluate(() => document.documentElement.clientWidth);
        if (!box) throw new Error("not laid out");
        const atLeft = box.x < 1;
        const atRight = Math.abs(box.x + box.width - width) < 1;
        const startIsLeft = dir === "ltr";
        expect(side === "start" ? atLeft === startIsLeft : atRight === startIsLeft).toBe(true);
        expect(atLeft !== atRight).toBe(true);
      },
      { dir },
    );
  }
}
