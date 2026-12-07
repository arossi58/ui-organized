import { Avatar, Bubble, Button, Message, MessageGroup } from "@ui-organized/react";
import type { UsageExampleSet } from "./types";

const COLUMN = { display: "flex", flexDirection: "column", gap: 12, maxWidth: 420 } as const;

export const messageExamples: UsageExampleSet = {
  sides: {
    layout: "padded",
    Do: () => (
      <div style={COLUMN}>
        <Message avatar={<Avatar name="Jordan Okafor" size="sm" />} header="Jordan, 10:41">
          <Bubble>What&apos;s your order number?</Bubble>
        </Message>
        <Message align="end">
          <Bubble variant="brand">It&apos;s #10471.</Bubble>
        </Message>
      </div>
    ),
    // Both sides in one colour.
    Dont: () => (
      <div style={COLUMN}>
        <Message avatar={<Avatar name="Jordan Okafor" size="sm" />} header="Jordan, 10:41">
          <Bubble>What&apos;s your order number?</Bubble>
        </Message>
        <Message align="end">
          <Bubble>It&apos;s #10471.</Bubble>
        </Message>
      </div>
    ),
  },

  group: {
    layout: "padded",
    Do: () => (
      <div style={COLUMN}>
        <MessageGroup avatar={<Avatar name="Jordan Okafor" size="sm" />} header="Jordan, 10:42">
          <Message>
            <Bubble>Found it.</Bubble>
          </Message>
          <Message>
            <Bubble>It arrives on Thursday.</Bubble>
          </Message>
        </MessageGroup>
      </div>
    ),
    // The avatar and the name on every message.
    Dont: () => (
      <div style={COLUMN}>
        <Message avatar={<Avatar name="Jordan Okafor" size="sm" />} header="Jordan, 10:42">
          <Bubble>Found it.</Bubble>
        </Message>
        <Message avatar={<Avatar name="Jordan Okafor" size="sm" />} header="Jordan, 10:42">
          <Bubble>It arrives on Thursday.</Bubble>
        </Message>
      </div>
    ),
  },

  assistant: {
    layout: "padded",
    Do: () => (
      <div style={COLUMN}>
        <Message footer={<Button intent="ghost" size="sm" icon="copy" aria-label="Copy" />}>
          <Bubble variant="ghost">
            Pod 2 fits a windowsill and grows three plants at a time. If you cook most nights, Pod
            Max keeps up with six, and both take the same seed pods.
          </Bubble>
        </Message>
      </div>
    ),
    // A long answer squeezed into a filled bubble.
    Dont: () => (
      <div style={COLUMN}>
        <Message footer={<Button intent="ghost" size="sm" icon="copy" aria-label="Copy" />}>
          <Bubble>
            Pod 2 fits a windowsill and grows three plants at a time. If you cook most nights, Pod
            Max keeps up with six, and both take the same seed pods.
          </Bubble>
        </Message>
      </div>
    ),
  },
};
