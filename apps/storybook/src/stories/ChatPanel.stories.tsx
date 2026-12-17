import { useEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, DescriptionList, EmptyState, SearchInput } from "@ui-organized/react";
import {
  ChatPanel,
  type ChatPanelConversation,
  type ChatPanelMessage,
  type ChatPanelProps,
} from "@ui-organized/react-blocks";

const vinny = { name: "Vinny Rossi" };
const bobby = { name: "Bobby Baccalieri" };
const artie = { name: "Artie Bucco" };
const agent = { name: "Furio Giunta" };

const CONVERSATIONS: ChatPanelConversation[] = [
  {
    id: "vinny",
    title: "Vinny Rossi",
    person: vinny,
    preview: "Is order 1042 on its way? It said Tuesday.",
    date: "10:24",
    dateTime: "2026-12-13T10:24",
    unread: 2,
    badge: "Urgent",
    badgeTone: "error",
  },
  {
    id: "bobby",
    title: "Bobby Baccalieri",
    person: bobby,
    preview: "Thanks, that fixed it.",
    date: "Yesterday",
    dateTime: "2026-12-12T15:02",
  },
  {
    id: "artie",
    title: "Artie Bucco",
    person: artie,
    preview: "Can I change the delivery address?",
    date: "Mon",
    dateTime: "2026-12-07T09:41",
    unread: 1,
  },
];

const THREADS: Record<string, ChatPanelMessage[]> = {
  vinny: [
    { id: "r0", role: "system", text: "Vinny opened a chat from the order page" },
    {
      id: "r1",
      role: "assistant",
      author: vinny,
      text: "Hi, is order 1042 on its way? It said Tuesday.",
      date: "10:21",
      dateTime: "2026-12-13T10:21",
    },
    {
      id: "r2",
      role: "user",
      text: "Hi Vinny, let me check that for you.",
      date: "10:22",
      dateTime: "2026-12-13T10:22",
    },
    {
      id: "r3",
      role: "assistant",
      author: vinny,
      text: "Thanks. I'm out tomorrow,\nso the earlier the better.",
      date: "10:24",
      dateTime: "2026-12-13T10:24",
    },
  ],
  bobby: [
    {
      id: "m1",
      role: "assistant",
      author: bobby,
      text: "My code didn't work at checkout.",
      date: "Yesterday, 14:50",
    },
    {
      id: "m2",
      role: "user",
      text: "Sorry about that. Try it again now.",
      date: "Yesterday, 14:58",
    },
    {
      id: "m3",
      role: "assistant",
      author: bobby,
      text: "Thanks, that fixed it.",
      date: "Yesterday, 15:02",
    },
  ],
  artie: [
    {
      id: "s1",
      role: "assistant",
      author: artie,
      text: "Can I change the delivery address?",
      date: "Mon, 09:41",
    },
  ],
};

const composer = { label: "Reply", placeholder: "Write a reply", submitLabel: "Send reply" };

/** A frame the size an app gives its inbox. */
const frame = { padding: 32 };

let next = 1;

/** The page's side: it opens a conversation, holds the messages, and takes a sent reply. */
function Inbox(props: Partial<ChatPanelProps>) {
  const [open, setOpen] = useState("vinny");
  const [threads, setThreads] = useState(THREADS);
  const [conversations, setConversations] = useState(CONVERSATIONS);
  return (
    <ChatPanel
      title="Support inbox"
      listTitle="Inbox"
      backLabel="Back to inbox"
      composer={composer}
      listActions={<Button intent="ghost" size="sm" icon="plus" aria-label="New conversation" />}
      listHeader={<SearchInput size="sm" aria-label="Search conversations" placeholder="Search" />}
      threadActions={
        <Button intent="secondary" size="sm">
          Close
        </Button>
      }
      {...props}
      conversations={conversations}
      conversationId={open}
      onConversationChange={(id) => {
        setOpen(id);
        setConversations((all) => all.map((c) => (c.id === id ? { ...c, unread: undefined } : c)));
      }}
      messages={threads[open] ?? []}
      onMessageSend={(text) =>
        setThreads((all) => ({
          ...all,
          [open]: [...(all[open] ?? []), { id: `sent-${next++}`, role: "user", text, date: "Now" }],
        }))
      }
    />
  );
}

const ANSWER = "Your order is out for delivery and arrives today by 8 pm.";

/** An assistant: a suggestion or a question gets a typed reply a moment later, streamed in. */
function Assistant(props: Partial<ChatPanelProps>) {
  const [messages, setMessages] = useState<ChatPanelMessage[]>([
    {
      id: "a0",
      role: "assistant",
      author: agent,
      text: "Hi, I'm Furio. Ask me about an order, a return or your account.",
      date: "09:00",
    },
  ]);
  const [status, setStatus] = useState<ChatPanelProps["status"]>("idle");
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const asked = new Set(messages.filter((m) => m.role === "user").map((m) => m.text));
  const suggestions = [
    { id: "track", label: "Track my order" },
    { id: "return", label: "Start a return", text: "How do I start a return?" },
  ].filter((s) => !asked.has(s.text ?? s.label));

  const stop = () => {
    window.clearTimeout(timer.current);
    setStatus("idle");
  };

  return (
    <ChatPanel
      layout="single"
      title="Chat with support"
      threadDescription="Usually replies in 2 minutes."
      composer={{
        ...composer,
        label: "Message",
        submitLabel: "Send message",
        stopLabel: "Stop reply",
      }}
      suggestions={suggestions}
      typing={status === "sending" ? { label: "Furio is typing" } : undefined}
      {...props}
      messages={messages}
      status={status}
      onStop={stop}
      onMessageSend={(text) => {
        setMessages((all) => [...all, { id: `q-${next++}`, role: "user", text, date: "Now" }]);
        setStatus("sending");
        timer.current = window.setTimeout(() => {
          const id = `a-${next++}`;
          setMessages((all) => [
            ...all,
            { id, role: "assistant", author: agent, text: ANSWER, date: "Now" },
          ]);
          setStatus("idle");
        }, 900);
      }}
    />
  );
}

const meta: Meta<typeof ChatPanel> = {
  title: "Components/App Blocks/ChatPanel",
  component: ChatPanel,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "A conversation list beside a message thread with a composer.",
      },
    },
  },
  argTypes: {
    layout: { control: "inline-radio", options: ["split", "single"] },
    status: { control: "inline-radio", options: ["idle", "sending", "streaming", "error"] },
  },
};

export default meta;
type Story = StoryObj<typeof ChatPanel>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    layout: "split",
    title: "Support inbox",
    listTitle: "Inbox",
    backLabel: "Back to inbox",
    conversations: CONVERSATIONS,
    messages: THREADS.vinny,
    composer,
    status: "idle",
  },
  decorators: [(Story) => <div style={frame}>{Story()}</div>],
};

/** An inbox: the list beside the open conversation. Opening one clears its unread count. */
export const Default: Story = {
  render: () => (
    <div style={frame}>
      <Inbox data-testid="chat-default" />
    </div>
  ),
};

/** With a details column at the far end, from 60rem of the panel's own width. */
export const WithAside: Story = {
  render: () => (
    <div style={frame}>
      <Inbox
        data-testid="chat-aside"
        aside={
          <DescriptionList
            size="sm"
            items={[
              { term: "Customer", details: "Vinny Rossi" },
              { term: "Order", details: "1042" },
              { term: "Since", details: "March 2024" },
            ]}
          />
        }
      />
    </div>
  ),
};

/** Narrow: the list or the thread, one at a time, with a back button in the thread. */
export const Narrow: Story = {
  render: () => (
    <div style={{ ...frame, maxInlineSize: 420 }}>
      <Inbox data-testid="chat-narrow" />
    </div>
  ),
};

/** A thread too narrow for its actions beside the title: they wrap under it. */
export const NarrowThread: Story = {
  render: () => (
    <div style={{ ...frame, maxInlineSize: 420 }}>
      <Inbox
        data-testid="chat-narrow-thread"
        layout="single"
        title="Vinny Rossi"
        threadDescription="Order 1042 · Opened today, 10:24"
        threadActions={
          <>
            <Button intent="secondary" size="sm">
              Assign
            </Button>
            <Button intent="secondary" size="sm">
              Snooze
            </Button>
            <Button intent="secondary" size="sm">
              Close
            </Button>
          </>
        }
      />
    </div>
  ),
};

/** The thread alone, as a support chat or an assistant: suggestions, a typing row, and Stop while it answers. */
export const Single: Story = {
  render: () => (
    <div style={{ ...frame, maxInlineSize: 480 }}>
      <Assistant data-testid="chat-single" />
    </div>
  ),
};

/** A reply streaming in: the log is busy and Send is Stop. A failed message offers a retry. */
export const Streaming: Story = {
  render: () => (
    <div style={{ ...frame, maxInlineSize: 480 }}>
      <ChatPanel
        data-testid="chat-streaming"
        layout="single"
        title="Chat with support"
        composer={{ ...composer, stopLabel: "Stop reply" }}
        status="streaming"
        messages={[
          { id: "1", role: "user", text: "Where is my order?", date: "09:01" },
          {
            id: "2",
            role: "user",
            text: "It's order 1042.",
            date: "09:01",
            error: "Not sent",
          },
          { id: "3", role: "assistant", author: agent, text: "Let me look that up", date: "09:02" },
        ]}
        messageActions={(message) =>
          message.error != null ? (
            <Button intent="link" size="sm">
              Retry
            </Button>
          ) : undefined
        }
      />
    </div>
  ),
};

/** Nothing yet: the page's own words in an empty list and an empty thread. */
export const Empty: Story = {
  render: () => (
    <div style={frame}>
      <ChatPanel
        data-testid="chat-empty"
        title="Support inbox"
        listTitle="Inbox"
        backLabel="Back to inbox"
        conversations={[]}
        messages={[]}
        composer={composer}
        disabled
        disabledNote="Choose a conversation to reply."
        emptyConversations={<p className="text-default-body-medium">No conversations yet.</p>}
        emptyMessages={
          <EmptyState
            size="sm"
            headingLevel={4}
            title="No conversation open"
            description="New messages from customers show up in the inbox."
          />
        }
      />
    </div>
  ),
};
