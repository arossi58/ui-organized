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

/**
 * PromptInput, live: what jsdom can't show. The field grows a line at a time
 * and stops at `maxRows`; a press on the surface hands focus to the field; and
 * through a conversation the one button goes Send → Stop → Send, never taking
 * focus away from the reader.
 */

function heightOf(field: Locator) {
  return field.evaluate((el) => el.getBoundingClientRect().height);
}

storyTest(
  "components-chat-promptinput--default",
  "grows a line at a time with Shift+Enter, and stops growing at maxRows",
  async (page) => {
    const field = page.getByRole("textbox", { name: "Message" });
    await field.click();
    const oneLine = await heightOf(field);
    await field.press("H");
    await field.press("Shift+Enter");
    await field.press("i");
    await expect(field).toHaveValue("H\ni");
    expect(await heightOf(field)).toBeCloseTo(oneLine * 2, 0);

    await field.fill(Array.from({ length: 12 }, (_, i) => `Line ${i + 1}`).join("\n"));
    expect(await heightOf(field)).toBeCloseTo(oneLine * 8, 0);
    expect(await field.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);

    // Sent, it's empty and one line again.
    await field.press("Enter");
    await expect(field).toHaveValue("");
    await expect.poll(() => heightOf(field)).toBeCloseTo(oneLine, 0);
  },
);

storyTest(
  "components-chat-promptinput--default",
  "hands a press on its surface to the field",
  async (page) => {
    await page.locator(".prompt-input__footer").click({ position: { x: 4, y: 4 } });
    await expect(page.getByRole("textbox", { name: "Message" })).toBeFocused();
  },
);

storyTest(
  "components-chat-promptinput--conversation",
  "sends on Enter, is Stop while the reply streams, and keeps the reader's focus throughout",
  async (page) => {
    const field = page.getByRole("textbox", { name: "Message" });
    const button = page.locator(".prompt-input__submit");
    const log = page.getByRole("log");

    // Nothing to send yet: unavailable, but not `disabled`.
    await expect(button).toHaveAccessibleName("Send");
    await expect(button).toHaveAttribute("aria-disabled", "true");
    await field.fill("Where's my order?");
    await expect(button).not.toHaveAttribute("aria-disabled");

    await field.press("Enter");
    await expect(field).toHaveValue("");
    await expect(log.getByText("Where's my order?")).toBeVisible();
    await expect(button).toHaveAccessibleName("Stop");
    await expect(field).toBeFocused();

    // The reply ends, and the button is Send again with nothing to send.
    await expect(button).toHaveAccessibleName("Send", { timeout: 10_000 });
    await expect(button).toHaveAttribute("aria-disabled", "true");
    await expect(log.getByText(/arrive on Thursday/)).toBeVisible();

    // From the keyboard: Stop ends the next reply early, and focus stays on the
    // button as it turns back into Send.
    await field.fill("And the light?");
    await field.press("Enter");
    await expect(button).toHaveAccessibleName("Stop");
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(button).toHaveAccessibleName("Send");
    await expect(button).toBeFocused();
  },
);
