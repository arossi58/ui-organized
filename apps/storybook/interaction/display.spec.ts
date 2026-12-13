import { expect, test, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * Data display: what a static screenshot of a Marquee cannot show.
 *
 * - Its pause button holds it still until pressed again, whatever the pointer
 *   and focus do meanwhile, and pressing play beats a hover that is pausing it.
 * - Its copies are inert as well as hidden, so nothing in one takes focus.
 * - Its items sit one spacing apart, between copies too, and a pass ends where
 *   the next copy began, so the loop does not jump.
 */

const part = (name: string) => `[data-scope="marquee"][data-part="${name}"]`;

/** The first copy's animation state, and whether the root reports a pause. */
const motion = (page: Page) =>
  page.locator(part("root")).evaluate((root) => ({
    playState: getComputedStyle(root.querySelector('[data-part="content"]')!).animationPlayState,
    paused: root.hasAttribute("data-paused"),
  }));

test.describe("Marquee", () => {
  storyTest(
    "components-data-display-marquee--pause-button",
    "holds still from its button until it is pressed again",
    async (page) => {
      expect(await motion(page)).toEqual({ playState: "running", paused: false });

      // By pointer.
      await page.getByRole("button", { name: "Pause logos" }).click();
      expect(await motion(page)).toEqual({ playState: "paused", paused: true });
      // Moving away is not pressing play.
      await page.mouse.move(0, 0);
      expect(await motion(page)).toEqual({ playState: "paused", paused: true });

      // From the keyboard: the same button, still focused under its new name.
      const play = page.getByRole("button", { name: "Play logos" });
      await play.focus();
      await play.press("Enter");
      expect(await motion(page)).toEqual({ playState: "running", paused: false });
      await expect(page.getByRole("button", { name: "Pause logos" })).toBeFocused();
    },
  );

  storyTest(
    "components-data-display-marquee--inspect",
    "pauses for a hover only while it lasts, and plays from its button under the pointer",
    async (page) => {
      // `defaultPaused` starts it held, so the button offers to play.
      const play = page.getByRole("button", { name: "Play marquee" });
      expect(await motion(page)).toMatchObject({ paused: true });
      await play.click();
      // Pressing play beats the hover that pressing it took.
      expect(await motion(page)).toEqual({ playState: "running", paused: false });

      await page.mouse.move(0, 0);
      await page.locator(part("viewport")).hover();
      expect(await motion(page)).toEqual({ playState: "paused", paused: true });
      // A hover pause is not a press: the button still offers to pause.
      await expect(page.getByRole("button", { name: "Pause marquee" })).toBeVisible();
      await page.mouse.move(0, 0);
      expect(await motion(page)).toEqual({ playState: "running", paused: false });
    },
  );

  storyTest(
    "components-data-display-marquee--inspect",
    "keeps its copies out of the tab order as well as the accessibility tree",
    async (page) => {
      const copies = await page.locator(part("content")).evaluateAll((els) =>
        els.map((el) => ({
          clone: el.hasAttribute("data-clone"),
          hidden: el.getAttribute("aria-hidden"),
          inert: el.hasAttribute("inert"),
        })),
      );
      expect(copies.length).toBeGreaterThan(2);
      expect(copies[0]).toEqual({ clone: false, hidden: null, inert: false });
      for (const copy of copies.slice(1)) {
        expect(copy).toEqual({ clone: true, hidden: "true", inert: true });
      }
    },
  );

  storyTest(
    "components-data-display-marquee--inspect",
    "sets its items one spacing apart, between copies too, so a pass ends where the next began",
    async (page) => {
      const geometry = await page.locator(part("root")).evaluate((root) => {
        // The spacing, resolved: the custom property holds an unresolved var().
        const probe = document.createElement("div");
        probe.style.width = "var(--marquee-spacing)";
        root.append(probe);
        const spacing = probe.getBoundingClientRect().width;
        probe.remove();

        const [first, second] = [...root.querySelectorAll<HTMLElement>('[data-part="content"]')];
        const items = (copy: HTMLElement) =>
          [...copy.querySelectorAll<HTMLElement>('[data-part="item"]')].map((el) =>
            el.getBoundingClientRect(),
          );
        const a = items(first!);
        const b = items(second!);
        const round = (n: number) => Math.round(n * 10) / 10;
        return {
          spacing,
          between: a.slice(1).map((box, i) => round(box.left - a[i]!.right)),
          acrossCopies: round(b[0]!.left - a[a.length - 1]!.right),
          // A pass travels -100% of one copy: it has to land the second copy
          // exactly where the first began.
          copyStride: round(
            second!.getBoundingClientRect().left - first!.getBoundingClientRect().left,
          ),
          copyWidth: round(first!.getBoundingClientRect().width),
          margin: getComputedStyle(first!.querySelector('[data-part="item"]')!).marginInlineStart,
        };
      });
      expect(geometry.spacing).toBeGreaterThan(0);
      expect(geometry.margin).toBe("0px");
      for (const gap of geometry.between) expect(gap).toBeCloseTo(geometry.spacing, 0);
      expect(geometry.acrossCopies).toBeCloseTo(geometry.spacing, 0);
      expect(geometry.copyStride).toBeCloseTo(geometry.copyWidth, 0);
    },
  );

  storyTest(
    "components-data-display-marquee--pause-button",
    "drops the button for readers who prefer reduced motion, where nothing moves",
    async (page) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(page.getByRole("button", { name: "Pause logos" })).toBeHidden();
      expect((await motion(page)).playState).toBe("running");
      const animation = await page
        .locator(part("content"))
        .first()
        .evaluate((el) => getComputedStyle(el).animationName);
      expect(animation).toBe("none");
    },
  );
});
