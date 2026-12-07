import type { UsageGuide } from "../types.js";

export const promptInputUsage: UsageGuide = {
  slug: "prompt-input",
  codeName: "PromptInput",
  summary:
    "A composer for a chat: a field that grows with what's typed, Enter to send and Shift+Enter for a new line, and a send button that becomes Stop while a reply is on its way. Attachments sit above the text and tools beside the button.",
  useWhen: [
    "A support chat or an assistant takes the reader's next message.",
    "Replies stream in, and the reader may want to stop one early.",
    "A message can carry files, or tools such as a model picker sit beside it.",
  ],
  avoid: [
    {
      text: "For a long reply written and reviewed before sending, where Enter should add a line.",
      instead: ["text-area"],
    },
    {
      text: "For a one-line search, which a search input takes.",
      instead: ["search-input"],
    },
  ],
  guidance: [
    {
      do: "Pass the reply's status, so the button becomes Stop while it streams and the reader can end it early.",
      dont: "Disable the field while a reply streams, so the reader can neither write their next message nor stop the reply.",
      example: "status",
    },
    {
      do: "Keep tools to a few named icon buttons at the start of the row.",
      dont: "Fill the row with labelled buttons, which crowd the send button and wrap on a narrow panel.",
      example: "tools",
    },
  ],
  accessibility: [
    "Give it a `label` that names who's listening, such as Ask Jordan; without one the field is called Message.",
    "Enter sends and Shift+Enter adds a line, and the Enter that ends an IME composition never sends.",
    "The button keeps focus as it turns into Stop and back, and is marked unavailable, not disabled, while there's nothing to send.",
    "Name every tool, since an icon button with no name is read only as a button.",
  ],
  content: [
    "Keep the placeholder a short hint, such as Ask anything or Type a message.",
    "Name the buttons for what they do, such as Send message and Stop reply.",
  ],
  related: [
    { slug: "message-scroller", when: "the conversation above it." },
    { slug: "attachment", when: "files waiting to be sent." },
    { slug: "text-area", when: "a longer reply, where Enter adds a line." },
  ],
};
