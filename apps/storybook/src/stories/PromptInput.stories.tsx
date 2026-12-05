import { useEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Attachment,
  Avatar,
  Bubble,
  Button,
  Message,
  MessageScroller,
  PromptInput,
  type PromptInputStatus,
} from "@ui-organized/react";

const meta: Meta<typeof PromptInput> = {
  title: "Components/Chat/PromptInput",
  component: PromptInput,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "A composer for a chat. The text field grows with what's typed, up to `maxRows` lines; Enter sends and Shift+Enter adds a line. While a reply is on its way (`status` `submitted` or `streaming`) the send button is Stop. Attachments sit above the text and tools beside the button.",
      },
    },
  },
  argTypes: {
    status: { control: "inline-radio", options: ["ready", "submitted", "streaming", "error"] },
  },
};

export default meta;
type Story = StoryObj<typeof PromptInput>;

const FRAME = { maxWidth: 480 } as const;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Message",
    placeholder: "Ask anything",
    status: "ready",
    disabled: false,
    maxRows: 8,
  },
  render: (args) => (
    <div style={FRAME}>
      <PromptInput {...args} />
    </div>
  ),
};

/** Type and press Enter to send. Shift+Enter adds a line, and the field grows with it. */
export const Default: Story = {
  render: () => (
    <div style={FRAME}>
      <PromptInput placeholder="Ask anything" />
    </div>
  ),
};

/** Files waiting to be sent go above the text; tools such as attaching a file sit before the send button. */
export const WithToolsAndAttachments: Story = {
  render: function Render() {
    const [files, setFiles] = useState([
      { id: 1, name: "order-10471.pdf", size: 182_000 },
      { id: 2, name: "pod-light.jpg", size: 1_240_000 },
    ]);
    return (
      <div style={FRAME}>
        <PromptInput
          placeholder="Ask about your order"
          defaultValue="Here's my receipt and a photo of the light."
          attachments={
            files.length > 0
              ? files.map((file) => (
                  <Attachment
                    key={file.id}
                    variant="chip"
                    name={file.name}
                    size={file.size}
                    onRemove={() => setFiles((all) => all.filter((f) => f.id !== file.id))}
                  />
                ))
              : undefined
          }
          tools={<Button intent="ghost" size="sm" icon="plus" aria-label="Add a file" />}
        />
      </div>
    );
  },
};

type Turn = { id: number; mine: boolean; text: string };

const REPLY =
  "Your Pod 2 shipped this morning. It should arrive on Thursday, and the tracking link is in your confirmation email.";

/**
 * Send a message: the button turns into Stop while the reply is submitted and
 * streams in, and back into Send when it's done. Press Stop to end it early.
 */
export const Conversation: Story = {
  render: function Render() {
    const [turns, setTurns] = useState<Turn[]>([
      { id: 1, mine: false, text: "Hi, I'm Jordan. How can I help?" },
    ]);
    const [status, setStatus] = useState<PromptInputStatus>("ready");
    const timer = useRef<number>();
    useEffect(() => () => window.clearTimeout(timer.current), []);

    const send = (text: string) => {
      const id = turns.length + 1;
      setTurns((t) => [...t, { id, mine: true, text }, { id: id + 1, mine: false, text: "" }]);
      setStatus("submitted");
      const words = REPLY.split(" ");
      let shown = 0;
      const tick = () => {
        shown += 1;
        setStatus("streaming");
        setTurns((t) =>
          t.map((turn) =>
            turn.id === id + 1 ? { ...turn, text: words.slice(0, shown).join(" ") } : turn,
          ),
        );
        if (shown < words.length) timer.current = window.setTimeout(tick, 60);
        else setStatus("ready");
      };
      timer.current = window.setTimeout(tick, 600);
    };

    const stop = () => {
      window.clearTimeout(timer.current);
      setStatus("ready");
    };

    return (
      <div style={{ ...FRAME, display: "flex", flexDirection: "column", gap: 12, height: 420 }}>
        <MessageScroller
          label="Conversation with Jordan"
          streaming={status === "streaming"}
          style={{ flex: 1 }}
        >
          {turns
            .filter((t) => t.mine || t.text)
            .map((t) =>
              t.mine ? (
                <Message key={t.id} align="end">
                  <Bubble variant="brand">{t.text}</Bubble>
                </Message>
              ) : (
                <Message key={t.id} avatar={<Avatar name="Jordan Lee" size="sm" />}>
                  <Bubble>{t.text}</Bubble>
                </Message>
              ),
            )}
        </MessageScroller>
        <PromptInput placeholder="Ask Jordan" status={status} onSubmit={send} onStop={stop} />
      </div>
    );
  },
};

/** `disabled` turns the whole composer off, as for a conversation that has been closed. */
export const Disabled: Story = {
  render: () => (
    <div style={FRAME}>
      <PromptInput placeholder="This conversation is closed" disabled />
    </div>
  ),
};
