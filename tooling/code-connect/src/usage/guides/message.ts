import type { UsageGuide } from "../types.js";

export const messageUsage: UsageGuide = {
  slug: "message",
  codeName: "Message",
  summary:
    "One turn in a conversation: an avatar beside a header, the content and a footer. Bubble holds the text and points at its sender, and MessageGroup draws the avatar and the header once for several messages from one sender.",
  useWhen: [
    "A support chat shows the agent's replies and the customer's messages in one log.",
    "An assistant's answers appear beside the prompts that asked for them.",
    "Comments on a record read as a conversation, each with its author and time.",
  ],
  avoid: [
    {
      text: "For a notice that isn't part of a conversation, which an alert or a toast carries.",
      instead: ["alert", "toast"],
    },
    {
      text: "For records that each open their own page, which rows lay out.",
      instead: ["item"],
    },
  ],
  guidance: [
    {
      do: "Put your own messages on the end side in `brand`, and the other party's on the start side in `neutral`.",
      dont: "Colour both sides the same, so a reader can't tell at a glance who said what.",
      example: "sides",
    },
    {
      do: "Group consecutive messages from one sender in a MessageGroup, so the avatar and the name appear once.",
      dont: "Repeat the avatar and the name on every message, which crowds the log.",
      example: "group",
    },
    {
      do: "Use `ghost` for an assistant's long replies, so they read as text on the page.",
      dont: "Squeeze a long answer into a filled bubble, which wraps it into a narrow column.",
      example: "assistant",
    },
  ],
  accessibility: [
    'Put the conversation in an element with `role="log"`, so a screen reader announces each message as it arrives.',
    "Say who sent each message in the header or the avatar's name, since the side it sits on is only visual.",
    "Pair an `error` bubble with words in the footer, such as Not sent, since the colour alone doesn't say what happened.",
    'Name an emoji in `reactions` with `role="img"` and an `aria-label`, since a screen reader reads the character\'s own name.',
  ],
  content: [
    "Put the author's name first in the header, then the time.",
    "Write the time the way the reader's clock does, such as 10:41.",
    "Keep the footer short: a delivery status, or two or three actions.",
  ],
  related: [
    { slug: "avatar", when: "showing who sent a message." },
    { slug: "attachment", when: "a message carries a file." },
    { slug: "item", when: "the entries are records rather than a conversation." },
  ],
};
