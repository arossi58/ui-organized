import { describe, expect, it } from "vitest";
import {
  COMMENT_COMPOSER_ROWS,
  COMMENT_THREAD_LABELS,
  blockCommentThreadStyles,
  canSubmitComment,
  commentComposerOutcome,
  commentCount,
  commentNameLabel,
  commentNearLimit,
  commentRemaining,
  commentSubmission,
  formatRemaining,
  isCommentSubmitKey,
  nextCommentFocus,
} from "./comment-thread.js";

const thread = [
  { id: "1", replies: [{ id: "1a" }, { id: "1b" }, { id: "1c", replies: [{ id: "x" }] }] },
  { id: "2" },
  { id: "3", replies: [] },
];

describe("CommentThread", () => {
  it("is one class on its root", () => {
    expect(blockCommentThreadStyles()).toBe("block-comment-thread");
  });

  it("has English defaults with the name and count in them", () => {
    expect(COMMENT_THREAD_LABELS).toEqual({
      deleteItem: "Delete comment by {name}",
      remaining: "Characters left: {count}",
      replies: "Replies to {name}",
    });
    expect(commentNameLabel(COMMENT_THREAD_LABELS.deleteItem, "Vinny Rossi")).toBe(
      "Delete comment by Vinny Rossi",
    );
    expect(commentNameLabel(COMMENT_THREAD_LABELS.replies, "Bobby")).toBe("Replies to Bobby");
    expect(COMMENT_COMPOSER_ROWS).toBe(3);
  });

  it("counts comments and their replies, but not a reply's replies", () => {
    expect(commentCount(thread)).toBe(6);
    expect(commentCount([])).toBe(0);
  });

  it("moves focus after a delete to the next comment at its level, else the one before", () => {
    expect(nextCommentFocus(thread, "1")).toBe("2");
    expect(nextCommentFocus(thread, "3")).toBe("2");
    expect(nextCommentFocus(thread, "1a")).toBe("1b");
    expect(nextCommentFocus(thread, "1c")).toBe("1b");
  });

  it("moves focus from a lone reply to its parent, and from the last comment to nothing", () => {
    expect(nextCommentFocus([{ id: "1", replies: [{ id: "r" }] }], "r")).toBe("1");
    expect(nextCommentFocus([{ id: "1" }], "1")).toBeNull();
    // Gone already: the first comment, or nothing.
    expect(nextCommentFocus(thread, "gone")).toBe("1");
    expect(nextCommentFocus([], "gone")).toBeNull();
  });

  it("trims what is sent, names its parent, and refuses whitespace", () => {
    expect(commentSubmission("  Looks good \n")).toEqual({ body: "Looks good" });
    expect(commentSubmission("Yes", "1")).toEqual({ body: "Yes", parentId: "1" });
    expect(commentSubmission("Yes", null)).toEqual({ body: "Yes" });
    expect(commentSubmission(" \n\t ")).toBeNull();
    expect(commentSubmission("a\n\nb")).toEqual({ body: "a\n\nb" });
  });

  it("lets text be sent unless it is blank or a send is under way", () => {
    expect(canSubmitComment("Hi")).toBe(true);
    expect(canSubmitComment("Hi", "error")).toBe(true);
    expect(canSubmitComment("  ")).toBe(false);
    expect(canSubmitComment("Hi", "submitting")).toBe(false);
  });

  it("says the characters left only near the limit", () => {
    expect(commentRemaining("abc", 10)).toBe(7);
    expect(commentRemaining("abcdef", 4)).toBe(0);
    // 20 at least, or a tenth of the limit.
    expect(commentNearLimit("x".repeat(79), 100)).toBe(false);
    expect(commentNearLimit("x".repeat(80), 100)).toBe(true);
    expect(commentNearLimit("x".repeat(899), 1000)).toBe(false);
    expect(commentNearLimit("x".repeat(900), 1000)).toBe(true);
    expect(formatRemaining(undefined, "x".repeat(90), 100)).toBe("Characters left: 10");
    expect(formatRemaining(undefined, "x".repeat(100), 100)).toBe("Characters left: 0");
    expect(formatRemaining("{count} left", "x".repeat(95), 100)).toBe("5 left");
    expect(formatRemaining(undefined, "short", 100)).toBe("");
    expect(formatRemaining(undefined, "anything", undefined)).toBe("");
    // Nothing typed yet, however short the limit: the live region starts empty.
    expect(formatRemaining(undefined, "", 10)).toBe("");
    expect(formatRemaining(undefined, "a", 10)).toBe("Characters left: 9");
  });

  it("sends on Cmd or Ctrl with Enter, never plain Enter or mid-composition", () => {
    expect(isCommentSubmitKey({ key: "Enter", metaKey: true })).toBe(true);
    expect(isCommentSubmitKey({ key: "Enter", ctrlKey: true })).toBe(true);
    expect(isCommentSubmitKey({ key: "Enter" })).toBe(false);
    expect(isCommentSubmitKey({ key: "Enter", ctrlKey: true, isComposing: true })).toBe(false);
    expect(isCommentSubmitKey({ key: "a", metaKey: true })).toBe(false);
  });

  it("clears a sent composer back at idle, keeps it on error, and waits while sending", () => {
    expect(commentComposerOutcome("idle")).toBe("clear");
    expect(commentComposerOutcome(undefined)).toBe("clear");
    expect(commentComposerOutcome("error")).toBe("keep");
    expect(commentComposerOutcome("submitting")).toBe("wait");
  });
});
