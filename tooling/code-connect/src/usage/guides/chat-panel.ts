import type { UsageGuide } from "../types.js";

export const chatPanelUsage: UsageGuide = {
  slug: "chat-panel",
  codeName: "ChatPanel",
  summary:
    "A conversation list beside the open conversation's messages and a composer, or the conversation alone. Your page holds the messages and sends them; the panel lays them out, follows the newest, and shows a reply on its way.",
  useWhen: [
    "An inbox of conversations, where the reader opens one and replies.",
    "A support chat or an assistant on a page of its own or in a drawer.",
    "Replies arrive over time, with typing, streaming and a way to stop.",
  ],
  avoid: [
    {
      text: "Comments on a page, read at the reader's own pace.",
      instead: ["comment-thread"],
    },
    {
      text: "One message bubble or a single exchange inside another layout.",
      instead: ["message"],
    },
    {
      text: "A log of what happened, with nothing to reply to.",
      instead: ["activity-feed"],
    },
  ],
  guidance: [
    {
      do: "Give suggestions as short replies the reader would send, and drop each once it is sent.",
      dont: "Offer a row of vague prompts that send text the reader can't see first.",
      example: "suggestions",
    },
    {
      do: "Set `disabled` with a `disabledNote` that says why the reader can't reply.",
      dont: "Turn the composer off without a word, so it reads as broken.",
      example: "disabled",
    },
    {
      do: "Set `status` to `streaming` while a reply streams and pass `onStop`, so Send becomes Stop.",
      dont: "Leave Send live while a reply is on its way, so a second message cuts across it.",
    },
    {
      do: "Give a failed message its `error` and a retry in `messageActions`.",
      dont: "Drop a message that failed, so the reader never learns it wasn't sent.",
    },
  ],
  accessibility: [
    "The panel is a section named by its title. Conversations are a list of buttons, the open one marked current, with unread counts in words.",
    "The messages are a log a screen reader hears as they arrive, in a region named for the conversation that the keyboard can reach and scroll.",
    "Narrower than 45rem of its own width the panel shows one pane at a time. Opening a conversation moves focus to its heading, and Back returns it to the conversation.",
    "A failure in sending is announced. The composer's label comes from `composer.label`, which is not drawn.",
  ],
  content: [
    "Give each conversation a title the reader would recognise, such as the other person's name, and a one-line preview of the latest message.",
    "Label Send and Stop with the action, such as Send reply and Stop reply, since the buttons show only an icon.",
  ],
  related: [
    { slug: "message-scroller", when: "you are building your own layout around a message log." },
    { slug: "prompt-input", when: "you need the composer on its own." },
    { slug: "comment-thread", when: "replies are read later, not in real time." },
  ],
};
