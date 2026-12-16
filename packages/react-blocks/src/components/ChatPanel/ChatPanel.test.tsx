// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import {
  ChatPanel,
  type ChatPanelConversation,
  type ChatPanelMessage,
  type ChatPanelProps,
} from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// MessageScroller and PromptInput measure themselves, and the block finds a
// conversation by its escaped id: jsdom has neither ResizeObserver nor CSS.escape.
(globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
  escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

let host: HTMLElement;
let unmount: (() => void) | undefined;
afterEach(async () => {
  if (unmount) await act(async () => unmount!());
  unmount = undefined;
  host?.remove();
  document.head.querySelectorAll("style[data-test]").forEach((style) => style.remove());
  vi.restoreAllMocks();
});

async function render(ui: React.ReactElement) {
  host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  unmount = () => root.unmount();
  await act(async () => root.render(ui));
  return {
    el: host,
    rerender: (next: React.ReactElement) => act(async () => root.render(next)),
  };
}

/** Hydrate the server markup of `ui`, and fail on any console error. */
async function hydrates(ui: React.ReactElement, note: string): Promise<HTMLElement> {
  const el = document.createElement("div");
  el.innerHTML = renderToString(ui);
  document.body.appendChild(el);
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  let root: ReturnType<typeof hydrateRoot> | undefined;
  await act(async () => {
    root = hydrateRoot(el, ui);
  });
  expect(errors, note).not.toHaveBeenCalled();
  errors.mockRestore();
  host = el;
  unmount = () => root!.unmount();
  return el;
}

/** Type into a textarea the way React hears it. */
async function type(field: HTMLTextAreaElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!;
  await act(async () => {
    setter.call(field, value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

const press = (target: Element, init: KeyboardEventInit) =>
  act(async () => {
    target.dispatchEvent(
      new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init }),
    );
  });

const conversations: ChatPanelConversation[] = [
  {
    id: "c1",
    title: "Vinny Rossi",
    preview: "Is the order on its way?",
    date: "10:24",
    dateTime: "2026-12-13T10:24",
    person: { name: "Vinny Rossi", avatar: "/vinny.jpg" },
    unread: 2,
    badge: "Urgent",
    badgeTone: "error",
  },
  { id: "c2", title: "Bobby Baccalieri", preview: "Thanks!", date: "Yesterday" },
];

const messages: ChatPanelMessage[] = [
  { id: "m0", role: "system", text: "Vinny joined" },
  {
    id: "m1",
    role: "assistant",
    text: "Hi, how can I help?",
    author: { name: "Artie Bucco" },
    date: "10:20",
    dateTime: "2026-12-13T10:20",
  },
  { id: "m2", role: "user", text: "Where is my order?", date: "10:21" },
  { id: "m3", role: "user", text: "Hello?", error: "Not sent" },
];

const composer = { label: "Message", placeholder: "Write a reply", submitLabel: "Send message" };
const base: ChatPanelProps = {
  title: "Support inbox",
  listTitle: "Inbox",
  backLabel: "Back to inbox",
  conversations,
  messages,
  composer,
};

const view = (el: Element) => el.firstElementChild!.getAttribute("data-view");
const field = (el: Element) => el.querySelector<HTMLTextAreaElement>(".prompt-input__textarea")!;
const send = (el: Element) => el.querySelector<HTMLButtonElement>(".prompt-input__submit")!;
const conversation = (el: Element, id: string) =>
  el.querySelector<HTMLButtonElement>(
    `[data-conversation-id="${id}"] .block-chat-panel__conversation-button`,
  )!;

describe("ChatPanel", () => {
  it("is a split section named by a hidden heading, with a list, a thread and nothing it wasn't given", async () => {
    const { el } = await render(<ChatPanel {...base} />);
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("SECTION");
    expect(root.className).toBe("block-chat-panel block-chat-panel--split");
    const title = document.getElementById(root.getAttribute("aria-labelledby")!)!;
    expect(title.tagName).toBe("H2");
    expect(title.className).toBe("block-chat-panel__title");
    expect(title.textContent).toBe("Support inbox");
    expect([...root.children].map((c) => c.className)).toEqual([
      "block-chat-panel__title",
      "block-chat-panel__list",
      "block-chat-panel__thread",
    ]);
    expect(root.querySelector(".block-chat-panel__list-title")!.tagName).toBe("H3");
    expect(root.querySelector(".block-chat-panel__list-title")!.textContent).toBe("Inbox");
    expect(root.querySelector(".block-chat-panel__thread-title")!.tagName).toBe("H3");
    expect(root.querySelector(".block-chat-panel__list-actions")).toBeNull();
    expect(root.querySelector(".block-chat-panel__list-tools")).toBeNull();
    expect(root.querySelector(".block-chat-panel__suggestions")).toBeNull();
    expect(root.querySelector(".block-chat-panel__aside")).toBeNull();
    // The list until a conversation is asked for.
    expect(view(el)).toBe("list");
  });

  it("draws each conversation with its title as the button, and the open one marked current", async () => {
    const { el } = await render(<ChatPanel {...base} />);
    const [first, second] = [...el.querySelectorAll("li.block-chat-panel__conversation")];
    expect(first!.className).toBe(
      "block-chat-panel__conversation block-chat-panel__conversation--current block-chat-panel__conversation--unread",
    );
    const button = first!.querySelector("button.block-chat-panel__conversation-button")!;
    expect(button.textContent).toBe("Vinny Rossi");
    expect(button.getAttribute("type")).toBe("button");
    expect(button.getAttribute("aria-current")).toBe("true");
    expect(
      first!
        .querySelector(".block-chat-panel__conversation-media > .avatar")!
        .getAttribute("aria-hidden"),
    ).toBe("true");
    expect(first!.querySelector("time")!.getAttribute("datetime")).toBe("2026-12-13T10:24");
    expect(first!.querySelector(".block-chat-panel__conversation-preview")!.textContent).toBe(
      "Is the order on its way?",
    );
    const tags = first!.querySelectorAll(".block-chat-panel__conversation-end > .tag");
    expect(tags[0]!.className).toContain("tag--error");
    expect(tags[0]!.textContent).toBe("Urgent");
    expect(tags[1]!.querySelector("[aria-hidden='true']")!.textContent).toBe("2");
    expect(tags[1]!.querySelector(".block-chat-panel__sr")!.textContent).toBe("Unread: 2");
    expect(second!.className).toBe("block-chat-panel__conversation");
    expect(second!.querySelector("[aria-current]")).toBeNull();
    expect(second!.querySelector(".block-chat-panel__conversation-media")).toBeNull();
    expect(second!.querySelector(".block-chat-panel__conversation-end")).toBeNull();
  });

  it("opens a conversation, reports it, shows the thread, and holds it when the caller does", async () => {
    const onConversationChange = vi.fn();
    const { el, rerender } = await render(
      <ChatPanel {...base} onConversationChange={onConversationChange} />,
    );
    await act(async () => conversation(el, "c2").click());
    expect(onConversationChange).toHaveBeenCalledWith("c2");
    expect(conversation(el, "c2").getAttribute("aria-current")).toBe("true");
    expect(conversation(el, "c1").hasAttribute("aria-current")).toBe(false);
    expect(view(el)).toBe("thread");
    expect(el.querySelector(".block-chat-panel__thread-title")!.textContent).toBe(
      "Bobby Baccalieri",
    );
    // The open one again: shown, not reported.
    await act(async () => conversation(el, "c2").click());
    expect(onConversationChange).toHaveBeenCalledTimes(1);

    await rerender(
      <ChatPanel {...base} conversationId="c1" onConversationChange={onConversationChange} />,
    );
    await act(async () => conversation(el, "c2").click());
    expect(onConversationChange).toHaveBeenLastCalledWith("c2");
    expect(conversation(el, "c1").getAttribute("aria-current")).toBe("true");
  });

  it("on the narrow step, moves focus to the thread's heading, and Back returns it to the conversation", async () => {
    const style = document.createElement("style");
    style.dataset.test = "";
    style.textContent = `.block-chat-panel--split[data-view="thread"] .block-chat-panel__list { display: none; }`;
    document.head.appendChild(style);
    const { el } = await render(<ChatPanel {...base} defaultConversationId="c1" />);
    await act(async () => conversation(el, "c2").click());
    const heading = el.querySelector<HTMLElement>(".block-chat-panel__thread-title")!;
    expect(heading.getAttribute("tabindex")).toBe("-1");
    expect(document.activeElement).toBe(heading);
    const back = el.querySelector<HTMLButtonElement>(".block-chat-panel__back")!;
    expect(back.getAttribute("aria-label")).toBe("Back to inbox");
    await act(async () => back.click());
    expect(view(el)).toBe("list");
    expect(document.activeElement).toBe(conversation(el, "c2"));
  });

  it("keeps focus in the list when both panes show", async () => {
    const { el } = await render(<ChatPanel {...base} />);
    conversation(el, "c2").focus();
    await act(async () => conversation(el, "c2").click());
    expect(document.activeElement).toBe(conversation(el, "c2"));
  });

  it("draws the thread as the library's log, named by the thread's title", async () => {
    const { el, rerender } = await render(<ChatPanel {...base} />);
    const region = el.querySelector(".block-chat-panel__log .message-scroller__viewport")!;
    expect(region.getAttribute("role")).toBe("region");
    expect(region.getAttribute("aria-label")).toBe("Messages: Vinny Rossi");
    expect(region.querySelector("[role='log']")).not.toBeNull();
    await rerender(
      <ChatPanel
        {...base}
        threadTitle="Order 1042"
        status="streaming"
        logLabel="{title}: messages"
      />,
    );
    expect(region.getAttribute("aria-label")).toBe("Order 1042: messages");
    expect(el.querySelector(".block-chat-panel__thread-title")!.textContent).toBe("Order 1042");
    expect(region.querySelector("[role='log']")!.getAttribute("aria-busy")).toBe("true");
  });

  it("draws each message by its role: a note, the other side's with a name, the reader's own, and a failure", async () => {
    const retry = vi.fn();
    const { el } = await render(
      <ChatPanel
        {...base}
        messageActions={(message) =>
          message.error != null ? (
            <button type="button" onClick={retry}>
              Retry
            </button>
          ) : undefined
        }
      />,
    );
    const log = el.querySelector("[role='log']")!;
    const rows = [...log.children];
    expect(rows.map((row) => row.getAttribute("data-message-id"))).toEqual([
      "m0",
      "m1",
      "m2",
      "m3",
    ]);
    expect(rows[0]!.className).toContain("marker");
    expect(rows[0]!.className).toContain("block-chat-panel__system");
    expect(rows[0]!.textContent).toBe("Vinny joined");

    expect(rows[1]!.className).toContain("message--start");
    expect(rows[1]!.querySelector(".message__avatar > .avatar")!.getAttribute("aria-hidden")).toBe(
      "true",
    );
    expect(rows[1]!.querySelector(".message__header")!.textContent).toBe("Artie Bucco");
    expect(rows[1]!.querySelector(".bubble")!.className).toContain("bubble--neutral");
    expect(rows[1]!.querySelector(".message__footer time")!.getAttribute("datetime")).toBe(
      "2026-12-13T10:20",
    );

    expect(rows[2]!.className).toContain("message--end");
    expect(rows[2]!.querySelector(".message__avatar")).toBeNull();
    expect(rows[2]!.querySelector(".bubble")!.className).toContain("bubble--brand");

    expect(rows[3]!.querySelector(".bubble")!.className).toContain("bubble--error");
    expect(rows[3]!.querySelector(".block-chat-panel__message-error")!.textContent).toBe(
      "Not sent",
    );
    await act(async () =>
      rows[3]!
        .querySelector<HTMLButtonElement>(".block-chat-panel__message-actions button")!
        .click(),
    );
    expect(retry).toHaveBeenCalled();
    expect(rows[2]!.querySelector(".block-chat-panel__message-actions")).toBeNull();
  });

  it("draws the caller's content in place of a bubble, and the typing row last", async () => {
    const { el } = await render(
      <ChatPanel
        {...base}
        messageContent={(message) =>
          message.id === "m1" ? <div data-testid="rich">Rich</div> : undefined
        }
        typing={{ label: "Vinny is typing" }}
      />,
    );
    const m1 = el.querySelector("[data-message-id='m1']")!;
    expect(m1.querySelector("[data-testid='rich']")).not.toBeNull();
    expect(m1.querySelector(".bubble")).toBeNull();
    expect(el.querySelector("[data-message-id='m2'] .bubble")).not.toBeNull();
    const last = el.querySelector("[role='log']")!.lastElementChild!;
    expect(last.className).toContain("block-chat-panel__typing");
    expect(last.textContent).toBe("Vinny is typing");
  });

  it("shows its no-messages slot in an empty thread, and its no-conversations slot in an empty list", async () => {
    const { el } = await render(
      <ChatPanel
        {...base}
        conversations={[]}
        messages={[]}
        emptyConversations={<p>No conversations</p>}
        emptyMessages={<p>Say hello</p>}
      />,
    );
    expect(el.querySelector(".block-chat-panel__no-conversations")!.textContent).toBe(
      "No conversations",
    );
    expect(el.querySelector(".block-chat-panel__conversations")).toBeNull();
    expect(el.querySelector("[role='log'] .block-chat-panel__no-messages")!.textContent).toBe(
      "Say hello",
    );
    // With nothing open, the thread is named by the panel.
    expect(el.querySelector(".block-chat-panel__thread-title")!.textContent).toBe("Support inbox");
    expect(view(el)).toBe("list");
  });

  it("sends on Enter, clears the draft it holds, and reports every change", async () => {
    const onMessageSend = vi.fn();
    const onDraftChange = vi.fn();
    const { el } = await render(
      <ChatPanel
        {...base}
        defaultDraft="Hi"
        onMessageSend={onMessageSend}
        onDraftChange={onDraftChange}
      />,
    );
    expect(field(el).value).toBe("Hi");
    expect(field(el).getAttribute("aria-label")).toBe("Message");
    expect(field(el).getAttribute("placeholder")).toBe("Write a reply");
    expect(send(el).getAttribute("aria-label")).toBe("Send message");
    await type(field(el), "Where is it?");
    expect(onDraftChange).toHaveBeenLastCalledWith("Where is it?");
    await press(field(el), { key: "Enter" });
    expect(onMessageSend).toHaveBeenCalledWith("Where is it?");
    expect(field(el).value).toBe("");
    expect(onDraftChange).toHaveBeenLastCalledWith("");
  });

  it("follows the caller's draft when it holds it", async () => {
    const { el, rerender } = await render(<ChatPanel {...base} draft="Held" />);
    await type(field(el), "Changed");
    expect(field(el).value).toBe("Held");
    await rerender(<ChatPanel {...base} draft="Next" />);
    expect(field(el).value).toBe("Next");
  });

  it("turns Send into Stop while a reply streams, and shows the error on error", async () => {
    const onStop = vi.fn();
    const { el, rerender } = await render(
      <ChatPanel
        {...base}
        status="streaming"
        onStop={onStop}
        composer={{ ...composer, stopLabel: "Stop reply" }}
        errorMessage="It didn't send."
      />,
    );
    expect(send(el).getAttribute("aria-label")).toBe("Stop reply");
    await act(async () => send(el).click());
    expect(onStop).toHaveBeenCalled();
    const alert = el.querySelector(".block-chat-panel__error")!;
    expect(alert.getAttribute("role")).toBe("alert");
    expect(alert.textContent).toBe("");
    await rerender(<ChatPanel {...base} status="error" errorMessage="It didn't send." />);
    expect(alert.textContent).toBe("It didn't send.");
    expect(send(el).getAttribute("aria-label")).toBe("Send message");
  });

  it("sends a suggestion's text on a press, in a named group, but not while busy or off", async () => {
    const onMessageSend = vi.fn();
    const suggestions = [
      { id: "s1", label: "Track my order" },
      { id: "s2", label: "Returns", text: "How do returns work?" },
    ];
    const { el, rerender } = await render(
      <ChatPanel {...base} suggestions={suggestions} onMessageSend={onMessageSend} />,
    );
    const group = el.querySelector(".block-chat-panel__suggestions")!;
    expect(group.getAttribute("role")).toBe("group");
    expect(group.getAttribute("aria-label")).toBe("Suggested replies");
    const buttons = group.querySelectorAll<HTMLButtonElement>("button");
    await act(async () => buttons[1]!.click());
    expect(onMessageSend).toHaveBeenCalledWith("How do returns work?");
    await act(async () => buttons[0]!.click());
    expect(onMessageSend).toHaveBeenLastCalledWith("Track my order");

    await rerender(
      <ChatPanel
        {...base}
        suggestions={suggestions}
        status="sending"
        suggestionsLabel="Quick replies"
      />,
    );
    expect(group.getAttribute("aria-label")).toBe("Quick replies");
    expect([...group.querySelectorAll("button")].every((b) => b.disabled)).toBe(true);
  });

  it("turns the composer off with a note saying why", async () => {
    const { el } = await render(
      <ChatPanel
        {...base}
        disabled
        disabledNote="This conversation is closed."
        suggestions={[{ id: "s", label: "Hi" }]}
      />,
    );
    expect(field(el).disabled).toBe(true);
    expect(el.querySelector<HTMLButtonElement>(".block-chat-panel__suggestion")!.disabled).toBe(
      true,
    );
    expect(el.querySelector(".block-chat-panel__note")!.textContent).toBe(
      "This conversation is closed.",
    );
  });

  it("draws a single panel as the thread alone, its heading the section's name", async () => {
    const { el } = await render(
      <ChatPanel
        layout="single"
        title="Chat with us"
        threadDescription="Usually replies in 2 minutes."
        threadActions={<button type="button">Close</button>}
        messages={messages}
        composer={composer}
        aside={<p>Details</p>}
      />,
    );
    const root = el.firstElementChild as HTMLElement;
    expect(root.className).toBe("block-chat-panel block-chat-panel--single");
    expect(view(el)).toBe("thread");
    expect([...root.children].map((c) => c.className)).toEqual(["block-chat-panel__thread"]);
    const heading = root.querySelector(".block-chat-panel__thread-title")!;
    expect(heading.tagName).toBe("H2");
    expect(heading.hasAttribute("tabindex")).toBe(false);
    expect(document.getElementById(root.getAttribute("aria-labelledby")!)!.textContent).toBe(
      "Chat with us",
    );
    expect(root.querySelector(".block-chat-panel__back")).toBeNull();
    expect(root.querySelector(".block-chat-panel__thread-description")!.textContent).toBe(
      "Usually replies in 2 minutes.",
    );
    expect(root.querySelector(".block-chat-panel__thread-actions")!.textContent).toBe("Close");
    expect(root.querySelector(".message-scroller__viewport")!.getAttribute("aria-label")).toBe(
      "Messages: Chat with us",
    );
  });

  it("draws the list's own slots and an aside in a split panel", async () => {
    const { el } = await render(
      <ChatPanel
        {...base}
        listActions={<button type="button">New</button>}
        listHeader={<input aria-label="Search" />}
        aside={<p>Customer details</p>}
      />,
    );
    const root = el.firstElementChild!;
    expect(root.className).toBe("block-chat-panel block-chat-panel--split block-chat-panel--aside");
    expect(root.lastElementChild!.className).toBe("block-chat-panel__aside");
    expect(root.querySelector(".block-chat-panel__list-actions")!.textContent).toBe("New");
    expect(root.querySelector(".block-chat-panel__list-tools input")).not.toBeNull();
  });

  it("forwards its ref, takes render, and keeps the caller's class, attributes and name", async () => {
    const ref = createRef<HTMLElement>();
    const { el } = await render(
      <ChatPanel
        {...base}
        ref={ref}
        render={<div />}
        className="theirs"
        data-testid="chat"
        aria-label="Chat"
      />,
    );
    const root = el.firstElementChild!;
    expect(root.tagName).toBe("DIV");
    expect(ref.current).toBe(root);
    expect(root.classList.contains("theirs")).toBe(true);
    expect(root.getAttribute("data-testid")).toBe("chat");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("changes nothing but the library's own direction stamps under rtl", () => {
    const ui = (
      <ChatPanel {...base} suggestions={[{ id: "s", label: "Hi" }]} typing={{ label: "Typing" }} />
    );
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"')).toBe(ltr);
    expect(ltr.replace(/<[^>]*data-scope="[^"]*"[^>]*>/g, "")).not.toContain("dir=");
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const layout of ["split", "single"] as const) {
      const el = await hydrates(
        <ChatPanel
          {...base}
          layout={layout}
          suggestions={[{ id: "s", label: "Hi" }]}
          typing={{ label: "Typing" }}
          aside={<p>Details</p>}
          messageActions={() => <button type="button">Copy</button>}
        />,
        layout,
      );
      expect(el.querySelectorAll("[data-message-id]")).toHaveLength(4);
      await act(async () => unmount!());
      unmount = undefined;
      el.remove();
    }
  });
});
