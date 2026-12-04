import { expect, type Locator } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * MessageScroller's stick-to-bottom behaviour, live: a reply streams in and
 * the log follows it; the reader scrolls up and it lets go; the jump button
 * brings it back. jsdom has no layout, so this is where scrolling is tested.
 */

/** Pixels between the viewport's bottom edge and the end of its content. */
function distanceFromEnd(viewport: Locator) {
  return viewport.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop);
}

storyTest(
  "components-chat-messagescroller--streaming",
  "follows a streamed reply, lets go when the reader scrolls up, and the button brings it back",
  async (page) => {
    const viewport = page.getByRole("region", { name: "Conversation with Jordan" });
    const log = viewport.getByRole("log");
    const jump = page.locator(".message-scroller__jump");
    const ask = page.getByRole("button", { name: "Ask a question" });

    // Opens at the newest message, with nothing to jump to.
    await expect.poll(() => distanceFromEnd(viewport)).toBeLessThanOrEqual(1);
    await expect(jump).toHaveAttribute("data-active", "false");
    await expect(jump.getByRole("button")).toBeHidden();

    // A reply streams in, busy until it's whole, and the log keeps to its end.
    await ask.click();
    await expect(log).toHaveAttribute("aria-busy", "true");
    await expect(log).not.toHaveAttribute("aria-busy", { timeout: 10_000 });
    await expect.poll(() => distanceFromEnd(viewport)).toBeLessThanOrEqual(1);

    // The reader scrolls up: the log lets go and the button appears.
    await viewport.hover();
    await page.mouse.wheel(0, -400);
    await expect(jump).toHaveAttribute("data-active", "true");
    await expect(jump.getByRole("button", { name: "Jump to latest" })).toBeVisible();
    await expect.poll(() => distanceFromEnd(viewport)).toBeGreaterThan(100);
    const readingAt = await viewport.evaluate((el) => el.scrollTop);

    // More arrives while they read; the log stays where they put it.
    await ask.click();
    await expect(log).not.toHaveAttribute("aria-busy", { timeout: 10_000 });
    expect(await viewport.evaluate((el) => el.scrollTop)).toBeCloseTo(readingAt, 0);

    // The button goes back to the newest message, hides, and leaves focus in the log.
    await jump.getByRole("button", { name: "Jump to latest" }).click();
    await expect.poll(() => distanceFromEnd(viewport)).toBeLessThanOrEqual(1);
    await expect(jump).toHaveAttribute("data-active", "false");
    await expect(viewport).toBeFocused();
  },
);

storyTest(
  "components-chat-messagescroller--opens-at-start",
  "opens at the oldest message with the jump button showing",
  async (page) => {
    const viewport = page.getByRole("region", { name: "Transcript" });
    expect(await viewport.evaluate((el) => el.scrollTop)).toBe(0);
    await expect(page.locator(".message-scroller__jump")).toHaveAttribute("data-active", "true");
  },
);

storyTest(
  "components-chat-messagescroller--default",
  "is a named region the keyboard can reach and scroll",
  async (page) => {
    const viewport = page.getByRole("region", { name: "Conversation with Jordan" });
    await viewport.focus();
    await expect(viewport).toBeFocused();
    await page.keyboard.press("Home");
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBe(0);
    await expect(page.locator(".message-scroller__jump")).toHaveAttribute("data-active", "true");
    await page.keyboard.press("End");
    await expect.poll(() => distanceFromEnd(viewport)).toBeLessThanOrEqual(1);
    await expect(page.locator(".message-scroller__jump")).toHaveAttribute("data-active", "false");
  },
);
