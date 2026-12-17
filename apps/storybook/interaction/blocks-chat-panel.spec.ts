import { expect, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * ChatPanel: what a static screenshot cannot show.
 *
 * - It is a section named by its title. The conversations are a list of
 *   buttons, the open one marked current; the thread is the library's log,
 *   named for the open conversation.
 * - Opening a conversation shows its messages; an unread count says what the
 *   number means.
 * - Narrower than 45rem of its own width it shows the list or the thread:
 *   opening one moves focus to the thread's heading, Back returns it to the
 *   conversation that was opened.
 * - From 60rem the aside joins at the far end, in either direction.
 * - Sending clears the composer and adds the message to the log.
 * - A suggestion sends its text; while a reply is on its way the typing row
 *   shows, Send is Stop, and Stop ends it.
 */

async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

const ID = "components-app-blocks-chatpanel";
const conversation = (page: Page, name: string) =>
  page.locator(".block-chat-panel__conversations").getByRole("button", { name, exact: true });

storyTest(
  `${ID}--default`,
  "is a section of conversation buttons and a log named by the open one",
  async (page) => {
    const panel = page.getByRole("region", { name: "Support inbox" });
    await expect(panel).toHaveAttribute("data-testid", "chat-default");
    await expect(panel.locator(".block-chat-panel__conversation")).toHaveCount(3);
    await expect(conversation(page, "Vinny Rossi")).toHaveAttribute("aria-current", "true");
    await expect(conversation(page, "Artie Bucco")).not.toHaveAttribute("aria-current", /.*/);
    await expect(page.locator('[data-conversation-id="artie"]')).toContainText("Unread: 1");
    const log = page.getByRole("region", { name: "Messages: Vinny Rossi" });
    await expect(log.getByRole("log")).toBeVisible();
    await expect(log.locator("[data-message-id]")).toHaveCount(4);
  },
);

storyTest(
  `${ID}--default`,
  "opens a conversation, clears its unread count, and keeps focus in the list when both show",
  async (page) => {
    // From the keyboard: Safari never focuses a clicked button.
    await conversation(page, "Artie Bucco").focus();
    await page.keyboard.press("Enter");
    await expect(conversation(page, "Artie Bucco")).toHaveAttribute("aria-current", "true");
    await expect(
      page.getByRole("region", { name: "Messages: Artie Bucco" }).locator("[data-message-id]"),
    ).toHaveCount(1);
    await expect(
      page.locator('[data-conversation-id="artie"] .block-chat-panel__unread'),
    ).toHaveCount(0);
    await expect(conversation(page, "Artie Bucco")).toBeFocused();
    // The whole row opens it.
    const row = (await page.locator('[data-conversation-id="bobby"]').boundingBox())!;
    await page.mouse.click(row.x + row.width - 12, row.y + row.height - 10);
    await expect(conversation(page, "Bobby Baccalieri")).toHaveAttribute("aria-current", "true");
  },
);

storyTest(
  `${ID}--default`,
  "sends a reply: the composer clears and the log has it at the end",
  async (page) => {
    const field = page.getByRole("textbox", { name: "Reply" });
    await field.fill("It arrives today.");
    await field.press("Enter");
    await expect(field).toHaveValue("");
    await expect(page.locator("[role=log] [data-message-id]").last()).toContainText(
      "It arrives today.",
    );
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    `${ID}--narrow`,
    `${dir}: one pane at a time, focus to the thread's heading and back to its conversation`,
    async (page) => {
      const list = page.locator(".block-chat-panel__list");
      const thread = page.locator(".block-chat-panel__thread");
      await expect(list).toBeVisible();
      await expect(thread).toBeHidden();
      await conversation(page, "Bobby Baccalieri").click();
      await expect(list).toBeHidden();
      await expect(thread).toBeVisible();
      await expect(page.getByRole("heading", { name: "Bobby Baccalieri" })).toBeFocused();
      const back = page.getByRole("button", { name: "Back to inbox" });
      // The back arrow points toward the start side.
      const flipped = await back
        .locator(".icon, svg")
        .first()
        .evaluate((el) => getComputedStyle(el).transform);
      if (dir === "rtl") expect(flipped).not.toBe("none");
      await back.click();
      await expect(list).toBeVisible();
      await expect(conversation(page, "Bobby Baccalieri")).toBeFocused();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    },
    { dir },
  );

  storyTest(
    `${ID}--with-aside`,
    `${dir}: list, thread and aside side by side from 60rem, the aside dropping narrower`,
    async (page) => {
      await resize(page, 1280);
      const list = (await page.locator(".block-chat-panel__list").boundingBox())!;
      const thread = (await page.locator(".block-chat-panel__thread").boundingBox())!;
      const aside = (await page.locator(".block-chat-panel__aside").boundingBox())!;
      if (dir === "rtl") {
        expect(thread.x + thread.width).toBeLessThanOrEqual(list.x + 1);
        expect(aside.x + aside.width).toBeLessThanOrEqual(thread.x + 1);
      } else {
        expect(list.x + list.width).toBeLessThanOrEqual(thread.x + 1);
        expect(thread.x + thread.width).toBeLessThanOrEqual(aside.x + 1);
      }
      await expect(page.getByRole("button", { name: "Back to inbox" })).toBeHidden();
      await resize(page, 900);
      await expect(page.locator(".block-chat-panel__aside")).toBeHidden();
      await expect(page.locator(".block-chat-panel__list")).toBeVisible();
    },
    { dir },
  );
}

storyTest(
  `${ID}--single`,
  "sends a suggestion's text, shows typing and Stop while it answers, then the answer",
  async (page) => {
    const panel = page.getByRole("region", { name: "Chat with support" });
    await expect(panel.getByRole("button", { name: "Back to inbox" })).toHaveCount(0);
    const group = page.getByRole("group", { name: "Suggested replies" });
    await group.getByRole("button", { name: "Start a return" }).click();
    const log = page.getByRole("log");
    await expect(log.locator("[data-message-id]").last()).toContainText("How do I start a return?");
    await expect(log.locator(".block-chat-panel__typing")).toHaveText("Furio is typing");
    await expect(page.getByRole("button", { name: "Stop reply" })).toBeVisible();
    await expect(group.getByRole("button", { name: "Track my order" })).toBeDisabled();
    await expect(log.locator("[data-message-id]").last()).toContainText("out for delivery");
    await expect(log.locator(".block-chat-panel__typing")).toHaveCount(0);
    // An asked suggestion is gone.
    await expect(group.getByRole("button")).toHaveCount(1);
  },
);

storyTest(`${ID}--single`, "stops a reply on its way", async (page) => {
  const field = page.getByRole("textbox", { name: "Message" });
  await field.fill("Where is my order?");
  await field.press("Enter");
  await page.getByRole("button", { name: "Stop reply" }).click();
  await expect(page.locator(".block-chat-panel__typing")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Send message" })).toBeVisible();
});

storyTest(
  `${ID}--streaming`,
  "marks the log busy while a reply streams, and offers a failed message's retry",
  async (page) => {
    await expect(page.getByRole("log")).toHaveAttribute("aria-busy", "true");
    await expect(page.getByRole("button", { name: "Stop reply" })).toBeVisible();
    const failed = page.locator('[data-message-id="2"]');
    await expect(failed).toContainText("Not sent");
    await expect(failed.getByRole("button", { name: "Retry" })).toBeVisible();
    await expect(page.locator(".block-chat-panel__error")).toHaveText("");
  },
);

storyTest(
  `${ID}--empty`,
  "shows the page's words in both panes, and why the composer is off",
  async (page) => {
    await expect(page.getByText("No conversations yet.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "No conversation open" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Reply" })).toBeDisabled();
    await expect(page.getByText("Choose a conversation to reply.")).toBeVisible();
  },
);
