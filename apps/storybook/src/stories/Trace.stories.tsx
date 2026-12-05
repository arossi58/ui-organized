import { useEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Avatar,
  Bubble,
  Button,
  CodeBlock,
  Message,
  Trace,
  TraceStep,
  type TraceStepStatus,
} from "@ui-organized/react";

const meta: Meta<typeof TraceStep> = {
  title: "Components/Chat/Trace",
  component: TraceStep,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The steps an assistant took on its way to a reply: what it looked up, what it ran, what failed. Each TraceStep shows its status with a glyph and in words for a screen reader. A step with children opens and closes them from its title, and a running step opens on its own until the reader takes over.",
      },
    },
  },
  argTypes: {
    status: { control: "inline-radio", options: ["pending", "running", "done", "error"] },
  },
};

export default meta;
type Story = StoryObj<typeof TraceStep>;

const FRAME = { maxWidth: 420 } as const;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    title: "Looked up order #10471",
    description: "Shipped Monday by UPS",
    status: "done",
    defaultOpen: false,
  },
  render: (args) => (
    <div style={FRAME}>
      <Trace aria-label="How Jordan checked">
        <TraceStep {...args}>Out for delivery, arriving by 8 PM.</TraceStep>
      </Trace>
    </div>
  ),
};

const QUERY = `SELECT status, carrier, eta
FROM shipments
WHERE order_id = 10471;`;

/** A finished trace. A step with children opens them from its title. */
export const Default: Story = {
  render: () => (
    <div style={FRAME}>
      <Trace aria-label="How Jordan checked">
        <TraceStep title="Looked up order #10471" description="Pod 2 and a seed pod set" />
        <TraceStep title="Ran a shipping query" icon="search">
          <CodeBlock code={QUERY} language="sql" copyable={false} />
        </TraceStep>
        <TraceStep title="Checked delivery" description="Out for delivery, arriving by 8 PM" />
      </Trace>
    </div>
  ),
};

/**
 * `pending` hasn't started, `running` shows a spinner and shimmers its title,
 * `done` shows a check (or its `icon`), and `error` the error glyph.
 */
export const Statuses: Story = {
  render: () => (
    <div style={FRAME}>
      <Trace aria-label="How Jordan checked">
        <TraceStep title="Looked up order #10471" description="Shipped Monday" />
        <TraceStep title="Checked delivery" status="running" />
        <TraceStep title="Booked a redelivery" status="error" description="No slots this week" />
        <TraceStep title="Email a receipt" status="pending" icon="mail" />
      </Trace>
    </div>
  ),
};

const RUN: { title: string; details: string }[] = [
  {
    title: "Looked up order #10471",
    details: "Pod 2 and a seed pod set, paid with a card ending 4242.",
  },
  { title: "Asked the carrier", details: "UPS: out for delivery, on the van since 7:40 AM." },
  { title: "Wrote the reply", details: "It arrives today by 8 PM." },
];

/**
 * Press Run: each step opens while it runs, so the work shows as it happens,
 * and closes when it's done. Open or close one yourself and it stays that way.
 */
export const Live: Story = {
  render: function Render() {
    const [done, setDone] = useState(RUN.length);
    const timer = useRef<number>();
    useEffect(() => () => window.clearTimeout(timer.current), []);

    const run = () => {
      window.clearTimeout(timer.current);
      setDone(0);
      let finished = 0;
      const tick = () => {
        finished += 1;
        setDone(finished);
        if (finished < RUN.length) timer.current = window.setTimeout(tick, 1200);
      };
      timer.current = window.setTimeout(tick, 1200);
    };

    const statusOf = (i: number): TraceStepStatus =>
      i < done ? "done" : i === done ? "running" : "pending";
    return (
      <div
        style={{
          ...FRAME,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          gap: 16,
        }}
      >
        <Button intent="secondary" size="sm" onClick={run} disabled={done < RUN.length}>
          Run
        </Button>
        <Trace aria-label="How Jordan checked">
          {RUN.map((step, i) => (
            <TraceStep key={step.title} title={step.title} status={statusOf(i)}>
              {step.details}
            </TraceStep>
          ))}
        </Trace>
      </div>
    );
  },
};

/** In a reply: the trace above the answer it led to. */
export const InAMessage: Story = {
  render: () => (
    <div style={FRAME}>
      <Message avatar={<Avatar name="Jordan Lee" size="sm" />}>
        <Trace aria-label="How Jordan checked">
          <TraceStep title="Looked up order #10471" />
          <TraceStep title="Checked delivery" description="Out for delivery" />
        </Trace>
        <Bubble>Good news: it&apos;s on the van and arrives today by 8 PM.</Bubble>
      </Message>
    </div>
  ),
};
