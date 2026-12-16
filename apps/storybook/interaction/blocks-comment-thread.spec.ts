import { expect, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * CommentThread: what a static screenshot cannot show.
 *
 * - It is a section named by its title; each comment's replies are a list
 *   named for whom they answer.
 * - Reply opens a composer under its comment with focus in it; Escape or
 *   Cancel closes it and returns focus to Reply. A sent reply lands in the
 *   replies, and focus returns to Reply.
 * - A sent comment clears the composer once the page says it is done, the
 *   button busy meanwhile; Ctrl or Cmd with Enter sends.
 * - A failed send keeps the text and shows the error on the field.
 * - Delete is named for its comment, and focus moves to the next one's first
 *   action, else the previous, else the parent.
 * - The characters-left count speaks only near the limit.
 * - Signed out, the page's own prompt replaces the composer, and no Reply.
 */

const ID = "components-app-blocks-commentthread";
const composer = (page: Page) => page.getByRole("textbox", { name: "Add a comment" });

storyTest(
  `${ID}--default`,
  "is a section named by its title, its replies named for whom they answer",
  async (page) => {
    const thread = page.getByRole("region", { name: "Comments" });
    await expect(thread).toHaveAttribute("data-testid", "comments-default");
    await expect(thread.getByRole("heading", { level: 2 })).toHaveText("Comments");
    await expect(
      page.getByRole("list", { name: "Replies to Vinny Rossi" }).getByRole("listitem"),
    ).toHaveCount(2);
    await expect(thread.locator("time").first()).toHaveAttribute("datetime", "2026-12-11T09:12");
    // Replies take no Reply of their own.
    await expect(
      page.locator(".block-comment-thread__comment--reply .block-comment-thread__reply"),
    ).toHaveCount(0);
  },
);

storyTest(
  `${ID}--default`,
  "opens a reply under its comment, and Escape closes it back to Reply",
  async (page) => {
    const reply = page
      .locator('[data-comment-id="c1"] > .block-comment-thread__item')
      .getByRole("button", { name: "Reply" });
    await reply.click();
    await expect(reply).toHaveAttribute("aria-expanded", "true");
    const field = page.getByRole("textbox", { name: "Your reply" });
    await expect(field).toBeFocused();
    // Under the comment, above its replies.
    const fieldBox = (await field.boundingBox())!;
    const replies = (await page
      .getByRole("list", { name: "Replies to Vinny Rossi" })
      .boundingBox())!;
    expect(fieldBox.y + fieldBox.height).toBeLessThanOrEqual(replies.y);
    await field.fill("Good to know");
    await page.keyboard.press("Escape");
    await expect(field).toHaveCount(0);
    await expect(reply).toBeFocused();
    await expect(reply).toHaveAttribute("aria-expanded", "false");
  },
);

storyTest(
  `${ID}--default`,
  "sends a reply: busy while it goes, then in the replies and focus back on Reply",
  async (page) => {
    const reply = page
      .locator('[data-comment-id="c2"] > .block-comment-thread__item')
      .getByRole("button", { name: "Reply" });
    await reply.click();
    const field = page.getByRole("textbox", { name: "Your reply" });
    await field.fill("Yes, mint is fine.");
    const send = page
      .getByRole("button", { name: "Reply", exact: true })
      .and(page.locator("[type=submit]"));
    await send.click();
    await expect(send).toHaveAttribute("aria-busy", "true");
    await expect(page.getByRole("list", { name: "Replies to Artie Bucco" })).toContainText(
      "Yes, mint is fine.",
    );
    await expect(field).toHaveCount(0);
    await expect(reply).toBeFocused();
  },
);

storyTest(
  `${ID}--default`,
  "sends with Ctrl or Cmd and Enter, and clears once the page says it's done",
  async (page) => {
    const field = composer(page);
    const send = page.getByRole("button", { name: "Post comment" });
    await expect(send).toBeDisabled();
    await field.fill("  Lovely guide.  ");
    await expect(send).toBeEnabled();
    await field.press("Enter");
    await expect(field).toHaveValue("  Lovely guide.  \n");
    await field.press(process.platform === "darwin" ? "Meta+Enter" : "Control+Enter");
    await expect(page.locator(".block-comment-thread__list > li").last()).toContainText(
      "Lovely guide.",
    );
    await expect(field).toHaveValue("");
    await expect(field).toBeFocused();
  },
);

storyTest(
  `${ID}--default`,
  "says how many characters are left only near the limit",
  async (page) => {
    const status = page.locator(".block-comment-thread__composer-actions [role=status]");
    await expect(status).toHaveText("");
    await composer(page).fill("a".repeat(100));
    await expect(status).toHaveText("");
    await composer(page).fill("a".repeat(460));
    await expect(status).toHaveText("Characters left: 40");
    await expect(composer(page)).toHaveAttribute("maxlength", "500");
  },
);

storyTest(
  `${ID}--default`,
  "deletes a comment named for its author, and focus moves to the next sensible place",
  async (page) => {
    const del = page.getByRole("button", { name: "Delete comment by Furio Giunta" });
    await expect(del).toHaveText("Delete");
    await del.click();
    await expect(page.getByText("Same here.")).toHaveCount(0);
    // No reply after it and none deletable before: the parent's first action.
    await expect(
      page
        .locator('[data-comment-id="c1"] > .block-comment-thread__item')
        .getByRole("button", { name: "Reply" }),
    ).toBeFocused();
  },
);

storyTest(
  `${ID}--failed`,
  "keeps the text on a failed send, and shows the error on the field",
  async (page) => {
    const field = composer(page);
    await field.fill("This one fails");
    await page.getByRole("button", { name: "Post comment" }).click();
    await expect(page.getByText("Couldn't post that. Try again.")).toBeVisible();
    await expect(field).toHaveValue("This one fails");
    await expect(field).toHaveAttribute("aria-invalid", "true");
  },
);

storyTest(
  `${ID}--signed-out`,
  "puts the page's prompt where the composer was, with no way to reply",
  async (page) => {
    await expect(page.getByRole("textbox")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Reply" })).toHaveCount(0);
    await expect(page.locator(".block-comment-thread__signed-out")).toContainText(
      "Sign in to join the conversation.",
    );
  },
);

storyTest(
  `${ID}--default`,
  "rtl: indents replies from the start side",
  async (page) => {
    const parent = (await page
      .locator('[data-comment-id="c1"] > .block-comment-thread__item')
      .boundingBox())!;
    const replies = (await page
      .getByRole("list", { name: "Replies to Vinny Rossi" })
      .boundingBox())!;
    expect(parent.x + parent.width - (replies.x + replies.width)).toBeGreaterThan(8);
  },
  { dir: "rtl" },
);
