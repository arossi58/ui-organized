import { describe, expect, it } from "vitest";
import {
  CHAT_PANEL_LABELS,
  blockChatPanelStyles,
  chatBubbleVariant,
  chatBusy,
  chatConversation,
  chatLogLabel,
  chatMessageSide,
  chatPromptStatus,
  chatSuggestionText,
  chatView,
  conversationUnreadLabel,
} from "./chat-panel.js";

const conversations = [{ id: "a" }, { id: "b" }];

describe("ChatPanel", () => {
  it("defaults to a split panel, and marks a single one and an aside", () => {
    expect(blockChatPanelStyles()).toBe("block-chat-panel block-chat-panel--split");
    expect(blockChatPanelStyles({ layout: "single" })).toBe(
      "block-chat-panel block-chat-panel--single",
    );
    expect(blockChatPanelStyles({ aside: true })).toBe(
      "block-chat-panel block-chat-panel--split block-chat-panel--aside",
    );
  });

  it("has English defaults that read right for any number", () => {
    expect(CHAT_PANEL_LABELS).toEqual({
      unread: "Unread: {count}",
      suggestions: "Suggested replies",
      log: "Messages: {title}",
    });
    expect(conversationUnreadLabel(undefined, 1)).toBe("Unread: 1");
    expect(conversationUnreadLabel("{count} new", 12)).toBe("12 new");
    expect(conversationUnreadLabel(undefined, 0)).toBe("");
    expect(conversationUnreadLabel(undefined, undefined)).toBe("");
  });

  it("sends a suggestion's text, or its label", () => {
    expect(chatSuggestionText({ label: "Track my order" })).toBe("Track my order");
    expect(chatSuggestionText({ label: "Track", text: "Where is my order?" })).toBe(
      "Where is my order?",
    );
  });

  it("opens the conversation asked for, else the first, and none when asked for none", () => {
    expect(chatConversation(conversations, "b")).toBe("b");
    expect(chatConversation(conversations, undefined)).toBe("a");
    expect(chatConversation(conversations, "gone")).toBe("a");
    expect(chatConversation(conversations, null)).toBeNull();
    expect(chatConversation([], undefined)).toBeNull();
  });

  it("shows the list on the narrow step until a conversation is open and asked for", () => {
    expect(chatView("split", null, "thread")).toBe("list");
    expect(chatView("split", "a", undefined)).toBe("list");
    expect(chatView(undefined, "a", "thread")).toBe("thread");
    expect(chatView("split", "a", "list")).toBe("list");
    expect(chatView("single", null, undefined)).toBe("thread");
  });

  it("speaks PromptInput's words for each status", () => {
    expect(chatPromptStatus(undefined)).toBe("ready");
    expect(chatPromptStatus("idle")).toBe("ready");
    expect(chatPromptStatus("sending")).toBe("submitted");
    expect(chatPromptStatus("streaming")).toBe("streaming");
    expect(chatPromptStatus("error")).toBe("error");
    expect(chatBusy("sending")).toBe(true);
    expect(chatBusy("streaming")).toBe(true);
    expect(chatBusy("idle")).toBe(false);
    expect(chatBusy("error")).toBe(false);
  });

  it("sets a note across the thread, the reader's own at the end, the rest at the start", () => {
    expect(chatMessageSide({ role: "system" })).toBe("note");
    expect(chatMessageSide({ role: "user" })).toBe("end");
    expect(chatMessageSide({ role: "assistant" })).toBe("start");
  });

  it("draws a failed message in the error bubble", () => {
    expect(chatBubbleVariant({ role: "user" })).toBe("brand");
    expect(chatBubbleVariant({ role: "assistant" })).toBe("neutral");
    expect(chatBubbleVariant({ role: "user", error: "Not sent" })).toBe("error");
  });

  it("names the log by the thread's title, never the title alone", () => {
    expect(chatLogLabel(undefined, "Vinny Rossi")).toBe("Messages: Vinny Rossi");
    expect(chatLogLabel("{title}: messages", "Vinny Rossi")).toBe("Vinny Rossi: messages");
  });
});
