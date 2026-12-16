import type { CSSProperties } from "react";
import { ChatPanel, type ChatPanelMessage } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each panel's title is an h3.
// The wrapper is the page's own padding, and a height that fits the card.

const page = { padding: 16 };
const short = { "--block-chat-panel-height": "20rem" } as CSSProperties;

const messages: ChatPanelMessage[] = [
  {
    id: "1",
    role: "assistant",
    author: { name: "Furio Giunta" },
    text: "Hi, how can I help?",
  },
];

const composer = { label: "Message", placeholder: "Write a message", submitLabel: "Send message" };

export const chatPanelExamples: UsageExampleSet = {
  suggestions: {
    layout: "fullscreen",
    Do: () => (
      <div style={page}>
        <ChatPanel
          layout="single"
          title="Chat with us"
          headingLevel={3}
          style={short}
          messages={messages}
          composer={composer}
          suggestions={[
            { id: "password", label: "Reset my password" },
            { id: "person", label: "Talk to a person" },
          ]}
        />
      </div>
    ),
    // Vague prompts that send words the reader never sees.
    Dont: () => (
      <div style={page}>
        <ChatPanel
          layout="single"
          title="Chat with us"
          headingLevel={3}
          style={short}
          messages={messages}
          composer={composer}
          suggestions={[
            { id: "a", label: "Tell me more", text: "Explain every plan in detail" },
            { id: "b", label: "Help", text: "I need to speak to someone" },
          ]}
        />
      </div>
    ),
  },

  disabled: {
    layout: "fullscreen",
    Do: () => (
      <div style={page}>
        <ChatPanel
          layout="single"
          title="Chat with us"
          headingLevel={3}
          style={short}
          messages={messages}
          composer={composer}
          disabled
          disabledNote="This conversation is closed."
        />
      </div>
    ),
    // Off, with nothing said about why.
    Dont: () => (
      <div style={page}>
        <ChatPanel
          layout="single"
          title="Chat with us"
          headingLevel={3}
          style={short}
          messages={messages}
          composer={composer}
          disabled
        />
      </div>
    ),
  },
};
