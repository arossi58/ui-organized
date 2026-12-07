import { useEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar, Bubble, Button, Marker, Message, MessageScroller } from "@ui-organized/react";

const meta: Meta<typeof MessageScroller> = {
  title: "Components/Chat/MessageScroller",
  component: MessageScroller,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "A chat log that keeps to the newest message while the reader is there. Scrolling up lets go of it, and a button back to the newest message appears; scrolling back down, or the button, takes it up again. It never grows past a container that has a height, and scrolls instead; give it `height: 100%` to fill that height.",
      },
    },
  },
  argTypes: {
    defaultPosition: { control: "inline-radio", options: ["end", "start"] },
  },
};

export default meta;
type Story = StoryObj<typeof MessageScroller>;

const FRAME = {
  height: 320,
  maxWidth: 480,
  border: "1px solid var(--color-border-primary)",
  borderRadius: "var(--border-radius-04)",
} as const;

type Turn = { id: number; mine: boolean; text: string };

const HISTORY: Turn[] = [
  { id: 1, mine: true, text: "Hi, my Pod 2's light won't come on." },
  { id: 2, mine: false, text: "Sorry to hear that. Is the pump still running?" },
  { id: 3, mine: true, text: "Yes, I can hear it." },
  { id: 4, mine: false, text: "Good, so it has power. Which light schedule is set in the app?" },
  { id: 5, mine: true, text: "06:00 to 22:00." },
  { id: 6, mine: false, text: "That's the default. Try holding the light button for ten seconds." },
  { id: 7, mine: true, text: "The ring blinked twice." },
  { id: 8, mine: false, text: "That's the reset. Does the arm light up now?" },
  { id: 9, mine: true, text: "Still dark, sadly." },
  { id: 10, mine: false, text: "Then the arm needs replacing. I'll send a new one today." },
];

function Turns({ turns }: { turns: Turn[] }) {
  return turns.map((t) =>
    t.mine ? (
      <Message key={t.id} align="end">
        <Bubble variant="brand">{t.text}</Bubble>
      </Message>
    ) : (
      <Message key={t.id} avatar={<Avatar name="Jordan Lee" size="sm" />}>
        <Bubble>{t.text}</Bubble>
      </Message>
    ),
  );
}

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Conversation with Jordan",
    streaming: false,
    autoScroll: true,
    defaultPosition: "end",
  },
  render: (args) => (
    <div style={FRAME}>
      <MessageScroller {...args} style={{ height: "100%" }}>
        <Marker variant="separator">Today</Marker>
        <Turns turns={HISTORY} />
      </MessageScroller>
    </div>
  ),
};

/** Opens at the newest message. Scroll up, and a button back to it appears. */
export const Default: Story = {
  render: () => (
    <div style={FRAME}>
      <MessageScroller label="Conversation with Jordan" style={{ height: "100%" }}>
        <Marker variant="separator">Today</Marker>
        <Turns turns={HISTORY} />
      </MessageScroller>
    </div>
  ),
};

const REPLY =
  "A new arm is on its way. It clips onto the same socket, so there's nothing to unscrew: lift the old one out, push the new one in until it clicks, and the light will pick up your schedule on its own.";

/**
 * A reply streams in word by word and the log follows it. Scroll up while it
 * streams: the log stays where you put it, and the button brings you back.
 */
export const Streaming: Story = {
  render: function Render() {
    const [turns, setTurns] = useState<Turn[]>(HISTORY);
    const [streaming, setStreaming] = useState(false);
    const timer = useRef<number>();
    useEffect(() => () => window.clearInterval(timer.current), []);

    const ask = () => {
      const base = turns.length;
      const words = REPLY.split(" ");
      let shown = 0;
      setStreaming(true);
      setTurns((t) => [
        ...t,
        { id: base + 1, mine: true, text: "How do I fit the new arm?" },
        { id: base + 2, mine: false, text: "" },
      ]);
      timer.current = window.setInterval(() => {
        shown += 1;
        setTurns((t) =>
          t.map((turn) =>
            turn.id === base + 2 ? { ...turn, text: words.slice(0, shown).join(" ") } : turn,
          ),
        );
        if (shown >= words.length) {
          window.clearInterval(timer.current);
          setStreaming(false);
        }
      }, 40);
    };

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 480 }}>
        <div style={FRAME}>
          <MessageScroller
            label="Conversation with Jordan"
            streaming={streaming}
            style={{ height: "100%" }}
          >
            <Turns turns={turns} />
          </MessageScroller>
        </div>
        <div>
          <Button size="sm" onClick={ask} disabled={streaming}>
            Ask a question
          </Button>
        </div>
      </div>
    );
  },
};

/** `defaultPosition="start"` opens at the oldest message, as for a transcript read from the top. */
export const OpensAtStart: Story = {
  render: () => (
    <div style={FRAME}>
      <MessageScroller label="Transcript" defaultPosition="start" style={{ height: "100%" }}>
        <Marker variant="separator">Monday 30 November</Marker>
        <Turns turns={HISTORY} />
      </MessageScroller>
    </div>
  ),
};
