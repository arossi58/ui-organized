import { Bubble, Button, Input, Message, MessageScroller } from "@ui-organized/react";
import type { UsageExampleSet } from "./types";

const COLUMN = { display: "flex", flexDirection: "column", gap: 8, maxWidth: 340 } as const;
const FRAME = {
  height: 180,
  border: "1px solid var(--color-border-primary)",
  borderRadius: "var(--border-radius-04)",
} as const;

const TURNS = [
  { mine: true, text: "Hi, my Pod 2's light won't come on." },
  { mine: false, text: "Is the pump still running?" },
  { mine: true, text: "Yes, I can hear it." },
  { mine: false, text: "Then hold the light button for ten seconds." },
  { mine: true, text: "The ring blinked twice." },
  { mine: false, text: "That's the reset. Is it on now?" },
];

const turns = TURNS.map((t, i) => (
  <Message key={i} align={t.mine ? "end" : "start"}>
    <Bubble variant={t.mine ? "brand" : "neutral"}>{t.text}</Bubble>
  </Message>
));

const composer = (
  <div style={{ display: "flex", gap: 8 }}>
    <Input size="sm" aria-label="Message" placeholder="Type a message" style={{ flex: 1 }} />
    <Button size="sm">Send</Button>
  </div>
);

export const messageScrollerExamples: UsageExampleSet = {
  height: {
    layout: "padded",
    Do: () => (
      <div style={COLUMN}>
        <div style={FRAME}>
          <MessageScroller label="Conversation with Jordan" style={{ height: "100%" }}>
            {turns}
          </MessageScroller>
        </div>
        {composer}
      </div>
    ),
    // No height: the log grows and pushes the composer down the page.
    Dont: () => (
      <div style={COLUMN}>
        <MessageScroller label="Conversation with Jordan">{turns}</MessageScroller>
        {composer}
      </div>
    ),
  },

  position: {
    layout: "padded",
    Do: () => (
      <div style={COLUMN}>
        <div style={FRAME}>
          <MessageScroller label="Conversation with Jordan" style={{ height: "100%" }}>
            {turns}
          </MessageScroller>
        </div>
      </div>
    ),
    // A live chat that opens at its oldest message.
    Dont: () => (
      <div style={COLUMN}>
        <div style={FRAME}>
          <MessageScroller
            label="Conversation with Jordan"
            defaultPosition="start"
            style={{ height: "100%" }}
          >
            {turns}
          </MessageScroller>
        </div>
      </div>
    ),
  },
};
