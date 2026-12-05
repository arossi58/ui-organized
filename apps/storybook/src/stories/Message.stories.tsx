import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar, Bubble, Button, Message, MessageGroup, Tag } from "@ui-organized/react";

const meta: Meta<typeof Message> = {
  title: "Components/Chat/Message",
  component: Message,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          'One turn in a conversation: an avatar beside a header, the content and a footer. `Bubble` holds the text and points at its sender; `MessageGroup` draws the avatar and header once for several messages from one sender. `align="end"` is for your own messages, and follows the reading direction.',
      },
    },
  },
  argTypes: {
    align: { control: "inline-radio", options: ["start", "end"] },
  },
};

export default meta;
type Story = StoryObj<typeof Message>;

const COLUMN = { display: "flex", flexDirection: "column", gap: 16, maxWidth: 480 } as const;

const jordan = <Avatar name="Jordan Lee" size="sm" />;

export const Inspect: Story = {
  tags: ["dev"],
  args: { align: "start" },
  render: (args) => (
    <div style={COLUMN}>
      <Message {...args} avatar={jordan} header="Jordan, 10:41">
        <Bubble variant={args.align === "end" ? "brand" : "neutral"}>
          Happy to check. What&apos;s your order number?
        </Bubble>
      </Message>
    </div>
  ),
};

/** The other party on the start side, you on the end, in the brand colour. */
export const Default: Story = {
  render: () => (
    <div style={COLUMN}>
      <Message avatar={jordan} header="Jordan, 10:41">
        <Bubble>Hi, I&apos;m Jordan. Ask me anything about an order.</Bubble>
      </Message>
      <Message align="end" footer="Read">
        <Bubble variant="brand">Where&apos;s my order? It&apos;s #10471.</Bubble>
      </Message>
    </div>
  ),
};

/** Several messages from one sender: the avatar once, beside the last, and the header once, above the first. */
export const Group: Story = {
  render: () => (
    <div style={COLUMN}>
      <MessageGroup avatar={jordan} header="Jordan, 10:42">
        <Message>
          <Bubble>Found it. #10471 left our warehouse this morning.</Bubble>
        </Message>
        <Message>
          <Bubble>It should be with you on Thursday.</Bubble>
        </Message>
        <Message>
          <Bubble>Anything else I can help with?</Bubble>
        </Message>
      </MessageGroup>
      <MessageGroup align="end">
        <Message>
          <Bubble variant="brand">That&apos;s great.</Bubble>
        </Message>
        <Message footer="Read">
          <Bubble variant="brand">Thanks, Jordan!</Bubble>
        </Message>
      </MessageGroup>
    </div>
  ),
};

/** `neutral`, `brand`, `outline`, `ghost` and `error`. */
export const Variants: Story = {
  render: () => (
    <div style={COLUMN}>
      <Bubble>Neutral, for the other party.</Bubble>
      <Bubble variant="brand" align="end" style={{ alignSelf: "flex-end" }}>
        Brand, for your own messages.
      </Bubble>
      <Bubble variant="outline">Outline, on a filled surface.</Bubble>
      <Bubble variant="ghost">
        Ghost has no fill and runs the full width of the message, for an assistant&apos;s long
        replies that read as text on the page.
      </Bubble>
      <Bubble variant="error" align="end" style={{ alignSelf: "flex-end" }}>
        Error, for a message that wasn&apos;t sent.
      </Bubble>
    </div>
  ),
};

/** An assistant's reply: unfilled and full width, with its actions in the footer. */
export const Assistant: Story = {
  render: () => (
    <div style={COLUMN}>
      <Message align="end">
        <Bubble variant="brand">Which garden suits a small kitchen?</Bubble>
      </Message>
      <Message
        footer={
          <>
            <Button intent="ghost" size="sm" icon="copy" aria-label="Copy" />
            <Button intent="ghost" size="sm" icon="refresh-cw" aria-label="Regenerate" />
          </>
        }
      >
        <Bubble variant="ghost">
          Pod 2 fits a windowsill or a desk and grows three plants at a time. If you cook most
          nights, Pod Max keeps up with six. Both take the same seed pods, so you can move up later.
        </Bubble>
      </Message>
    </div>
  ),
};

/** Reactions sit under the bubble. Name an emoji, since a screen reader reads the character's own name. */
export const Reactions: Story = {
  render: () => (
    <div style={COLUMN}>
      <Message avatar={jordan} header="Jordan, 10:44">
        <Bubble
          reactions={
            <Tag size="sm" variant="neutral" appearance="outline" shape="pill">
              <span role="img" aria-label="Thumbs up">
                👍
              </span>{" "}
              2
            </Tag>
          }
        >
          Your new pods ship with the garden.
        </Bubble>
      </Message>
    </div>
  ),
};

/** A message that failed to send: the error bubble, and a way to try again. */
export const Failed: Story = {
  render: () => (
    <div style={COLUMN}>
      <Message
        align="end"
        footer={
          <>
            Not sent.
            <Button intent="link" size="sm">
              Try again
            </Button>
          </>
        }
      >
        <Bubble variant="error">Can I change the delivery address?</Bubble>
      </Message>
    </div>
  ),
};
