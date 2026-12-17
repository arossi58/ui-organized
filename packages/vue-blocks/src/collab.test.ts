// Wave 6's collaboration and productivity blocks in jsdom: ActivityFeed,
// CommentThread, ChatPanel, KanbanBoard, TodoList, EventCalendar and
// OnboardingChecklist. React's react-blocks tests are the twin; the parity
// gate compares the two libraries' markup directly, and its browser scenarios
// drive what jsdom can't lay out (the narrow chat step, dragging).
import {
  createApp,
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  ref,
  type App,
  type Component,
} from "vue";
import { renderToString } from "vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import { registerIconSet, type IconComponent } from "@ui-organized/vue";
import {
  blockActivityFeedStyles,
  blockChatPanelStyles,
  blockCommentThreadStyles,
  blockEventCalendarStyles,
  blockKanbanBoardStyles,
  blockOnboardingChecklistStyles,
  blockTodoListStyles,
} from "@ui-organized/blocks-core";
import {
  ActivityFeed,
  ChatPanel,
  CommentThread,
  EventCalendar,
  KanbanBoard,
  OnboardingChecklist,
  TodoList,
  kanbanMove,
  type ActivityFeedItem,
  type ChatPanelConversation,
  type ChatPanelMessage,
  type CommentThreadComment,
  type EventCalendarEvent,
  type EventCalendarRange,
  type KanbanBoardColumn,
  type KanbanBoardMove,
  type OnboardingChecklistTask,
  type TodoListItem,
} from "./index.js";

let host: HTMLElement | undefined;
let app: App | undefined;
afterEach(() => {
  app?.unmount();
  app = undefined;
  host?.remove();
  host = undefined;
  vi.restoreAllMocks();
});

const StubIcon = defineComponent({
  props: { size: Number, strokeWidth: Number },
  setup: (props) => () => h("svg", { "data-size": props.size }),
});
registerIconSet({
  library: "lucide",
  outline: Object.fromEntries(
    [
      "chevron-up",
      "chevron-down",
      "chevron-left",
      "chevron-right",
      "check",
      "close",
      "grip",
      "trash",
      "arrow-up",
      "stop",
      "info",
    ].map((name) => [name, StubIcon]),
  ) as Record<string, IconComponent>,
  svgProps: (size) => ({ size }),
} as Parameters<typeof registerIconSet>[0]);

type SlotFns = Record<string, (scope: any) => unknown>;

/** A block with named slots, mounted in jsdom. */
function render(component: Component, props: Record<string, unknown> = {}, slots: SlotFns = {}) {
  host = document.createElement("div");
  document.body.appendChild(host);
  app = createApp({ render: () => h(component, props, slots as never) });
  app.mount(host);
  return host.firstElementChild as HTMLElement;
}

/** A block under a caller that holds some of its props in refs. */
function renderWith(view: () => unknown) {
  host = document.createElement("div");
  document.body.appendChild(host);
  app = createApp({ render: view as () => ReturnType<typeof h> });
  app.mount(host);
  return host.firstElementChild as HTMLElement;
}

const slot = (name: string) => () => h("div", { class: "slot", "data-slot": name }, name);
const find = (el: Element, selector: string) => el.querySelector<HTMLElement>(selector);
const texts = (el: Element, selector: string) =>
  [...el.querySelectorAll(selector)].map((node) => node.textContent!.trim());
const settle = async () => {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
};
const press = async (el: Element | null | undefined) => {
  (el as HTMLElement).click();
  await settle();
};
const type = async (input: Element, text: string) => {
  (input as HTMLInputElement).value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await settle();
};
const submit = async (form: Element) => {
  form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  await settle();
};

/** The element the root's `aria-labelledby` names, or null. */
function labelOf(el: HTMLElement): HTMLElement | null {
  const id = el.getAttribute("aria-labelledby");
  return id ? document.getElementById(id.split(" ")[0]!) : null;
}

/**
 * RouterLink's shape: it resolves `to` into its own `href`, and lets the
 * caller's attributes fall through to the `<a>` after its own.
 */
const RouterLink = defineComponent({
  name: "RouterLink",
  props: { to: { type: [String, Object], required: true } },
  setup(props, { slots }) {
    return () =>
      h("a", { href: `/app${String(props.to)}`, class: "router-link" }, slots.default?.());
  },
});

/** Mount over a server render, and fail on anything Vue says about it. */
async function hydratesCleanly(view: () => App) {
  const html = await renderToString(view());
  host = document.createElement("div");
  host.innerHTML = html;
  document.body.appendChild(host);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  app = view();
  app.mount(host);
  await settle();
  expect(warn).not.toHaveBeenCalled();
  expect(error).not.toHaveBeenCalled();
  return host.firstElementChild as HTMLElement;
}
const ssrApp = (component: Component, props: Record<string, unknown>, slots: SlotFns = {}) =>
  createSSRApp({ render: () => h(component, props, slots as never) });

// ── ActivityFeed ────────────────────────────────────────────────────────────

describe("ActivityFeed", () => {
  const vinny = { name: "Vinny Rossi" };
  const ITEMS: ActivityFeedItem[] = [
    {
      id: "a1",
      actor: vinny,
      text: "Vinny closed task 42",
      date: "Now",
      href: "#t42",
      unread: true,
    },
    {
      id: "a2",
      icon: "info",
      tone: "info",
      text: "Deploy finished",
      date: "1h",
      dateTime: "2026-03-06T13:00Z",
    },
    { id: "a3", text: "A note", detail: "Quoted", date: "2h" },
  ];

  it("defaults: a feed section named by its title, one ungrouped list", () => {
    const el = render(ActivityFeed, { title: "Activity", items: ITEMS });
    expect(el.tagName).toBe("SECTION");
    expect(el.className).toBe(blockActivityFeedStyles({ variant: "feed" }));
    expect(labelOf(el)?.textContent).toBe("Activity");
    expect(find(el, "h2.block-activity-feed__title > span")?.id).toBe(
      el.getAttribute("aria-labelledby"),
    );
    expect(el.querySelectorAll(".block-activity-feed__ungrouped > ul > li")).toHaveLength(3);
    expect(find(el, ".block-activity-feed__count")).toBeNull();
    expect(find(el, ".block-activity-feed__mark-read")).toBeNull();
    expect(find(el, ".block-activity-feed__body")?.hasAttribute("aria-busy")).toBe(false);
  });

  it("draws each marker and target: avatar, icon, link, text", () => {
    const el = render(ActivityFeed, { title: "Activity", items: ITEMS });
    const [first, second, third] = [...el.querySelectorAll(".block-activity-feed__item")];
    expect(find(first!, ".block-activity-feed__media .avatar")?.getAttribute("aria-hidden")).toBe(
      "true",
    );
    expect(find(first!, "a.block-activity-feed__link")?.getAttribute("href")).toBe("#t42");
    expect(first!.className).toContain("block-activity-feed__item--unread");
    expect(find(first!, ".block-activity-feed__unread .block-activity-feed__sr")?.textContent).toBe(
      "Unread",
    );
    expect(find(second!, ".block-activity-feed__media .featured-icon")).not.toBeNull();
    expect(find(second!, "time")?.getAttribute("datetime")).toBe("2026-03-06T13:00Z");
    expect(find(third!, ".block-activity-feed__link")).toBeNull();
    expect(find(third!, ".block-activity-feed__detail")?.textContent?.trim()).toBe("Quoted");
  });

  it("the timeline variant puts markers on the rail", () => {
    const el = render(ActivityFeed, { title: "Activity", items: ITEMS, variant: "timeline" });
    expect(el.className).toBe(blockActivityFeedStyles({ variant: "timeline" }));
    expect(el.querySelectorAll(".block-timeline__marker")).toHaveLength(3);
    expect(el.querySelectorAll(".block-timeline__dot")).toHaveLength(2);
  });

  it("groups: a section per group named by a heading one level down", () => {
    const el = render(ActivityFeed, {
      title: "Activity",
      headingLevel: 3,
      groups: [
        { title: "Today", items: ITEMS.slice(0, 2) },
        { title: "Empty", items: [] },
        { title: "Earlier", items: ITEMS.slice(2) },
      ],
    });
    const groups = [...el.querySelectorAll<HTMLElement>("section.block-activity-feed__group")];
    expect(groups).toHaveLength(2);
    expect(groups.map((g) => labelOf(g)?.textContent)).toEqual(["Today", "Earlier"]);
    expect(groups[0]!.querySelector("h4")).not.toBeNull();
  });

  it("an item-activate listener makes href-less items buttons and hears both", async () => {
    const onItemActivate = vi.fn();
    const el = render(ActivityFeed, { title: "Activity", items: ITEMS, onItemActivate });
    const buttons = el.querySelectorAll<HTMLElement>("button.block-activity-feed__link");
    expect(buttons).toHaveLength(2);
    await press(buttons[0]);
    expect(onItemActivate).toHaveBeenCalledWith("a2");
    const link = find(el, "a.block-activity-feed__link")!;
    link.addEventListener("click", (e) => e.preventDefault());
    await press(link);
    expect(onItemActivate).toHaveBeenLastCalledWith("a1");
  });

  it("routes a link with a `to` through `linkAs`", () => {
    const el = render(ActivityFeed, {
      title: "Activity",
      items: [{ id: "r", text: "Routed", date: "Now", href: "#x", to: "/tasks/1" }],
      linkAs: RouterLink,
    });
    const link = find(el, ".block-activity-feed__link")!;
    expect(link.getAttribute("href")).toBe("/app/tasks/1");
    expect(link.classList.contains("router-link")).toBe(true);
  });

  it("unread count, mark all read and its focus handoff", async () => {
    const unread = ref<number | undefined>(2);
    const onMarkAllRead = vi.fn(() => (unread.value = undefined));
    const items = ref(ITEMS);
    const el = renderWith(() =>
      h(ActivityFeed, {
        title: "Activity",
        items: items.value,
        unreadCount: unread.value,
        markAllReadLabel: "Mark all read",
        onMarkAllRead: () => {
          onMarkAllRead();
          items.value = ITEMS.map((item) => ({ ...item, unread: false }));
        },
      }),
    );
    const count = find(el, ".block-activity-feed__count")!;
    expect(count.querySelector("[aria-hidden]")?.textContent).toBe("2");
    expect(find(count, ".block-activity-feed__sr")?.textContent).toBe("Unread: 2");
    const button = find(el, ".block-activity-feed__mark-read")!;
    button.focus();
    await press(button);
    expect(onMarkAllRead).toHaveBeenCalledOnce();
    expect(find(el, ".block-activity-feed__mark-read")).toBeNull();
    expect(document.activeElement).toBe(find(el, ".block-activity-feed__link"));
  });

  it("slots: actions, empty and footer; loading rows", () => {
    const el = render(
      ActivityFeed,
      { title: "Activity", items: [] },
      { actions: slot("actions"), empty: slot("empty"), footer: slot("footer") },
    );
    expect(find(el, ".block-activity-feed__actions > [data-slot=actions]")).not.toBeNull();
    expect(find(el, ".block-activity-feed__empty > [data-slot=empty]")).not.toBeNull();
    expect(find(el, ".block-activity-feed__footer > [data-slot=footer]")).not.toBeNull();
    expect(find(el, "ul")).toBeNull();
    app!.unmount();
    host!.remove();
    const busy = render(
      ActivityFeed,
      { title: "Activity", items: [], loading: true },
      { empty: slot("empty") },
    );
    expect(find(busy, ".block-activity-feed__body")?.getAttribute("aria-busy")).toBe("true");
    expect(busy.querySelectorAll(".block-activity-feed__skeleton")).toHaveLength(3);
    expect(find(busy, ".block-activity-feed__empty")).toBeNull();
  });

  it("a caller's name replaces the title's; `as` and class land on the host", () => {
    const el = render(ActivityFeed, {
      title: "Activity",
      items: ITEMS,
      "aria-label": "Feed",
      as: "div",
      class: "mine",
    });
    expect(el.tagName).toBe("DIV");
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
    expect(el.classList.contains("mine")).toBe(true);
  });

  it("hydrates cleanly", async () => {
    await hydratesCleanly(() =>
      ssrApp(ActivityFeed, { title: "Activity", items: ITEMS, unreadCount: 1 }),
    );
  });
});

// ── CommentThread ───────────────────────────────────────────────────────────

describe("CommentThread", () => {
  const vinny = { name: "Vinny Rossi" };
  const bobby = { name: "Bobby Baccalieri" };
  const COMMENTS: CommentThreadComment[] = [
    {
      id: "c1",
      author: vinny,
      body: "First\nline",
      date: "1h",
      badge: "Author",
      edited: "Edited",
      deletable: true,
      replies: [{ id: "r1", author: bobby, body: "Reply", date: "now", deletable: true }],
    },
    { id: "c2", author: bobby, body: "Second", date: "now", deletable: true },
  ];
  const COMPOSER = { label: "Add a comment", submitLabel: "Post", cancelLabel: "Cancel" };

  it("defaults: a section named by its title, the list and a composer", () => {
    const el = render(CommentThread, { title: "Comments", comments: COMMENTS, composer: COMPOSER });
    expect(el.className).toBe(blockCommentThreadStyles());
    expect(labelOf(el)?.textContent).toBe("Comments");
    expect(el.querySelectorAll(".block-comment-thread__list > li")).toHaveLength(2);
    expect(find(el, ".block-comment-thread__replies")?.getAttribute("aria-label")).toBe(
      "Replies to Vinny Rossi",
    );
    expect(find(el, ".block-comment-thread__badge")?.textContent?.trim()).toBe("Author");
    expect(find(el, ".block-comment-thread__reply")).toBeNull();
    expect(find(el, ".block-comment-thread__delete")).toBeNull();
    expect(find(el, "form.block-comment-thread__composer textarea")?.getAttribute("rows")).toBe(
      "3",
    );
    expect(find(el, ".block-comment-thread__submit")?.hasAttribute("disabled")).toBe(true);
    expect(find(el, ".block-comment-thread__remaining")).toBeNull();
  });

  it("sends the trimmed text, and clears it once the send is done", async () => {
    const status = ref<"idle" | "submitting" | "error">("idle");
    const onCommentSubmit = vi.fn(() => (status.value = "submitting"));
    const el = renderWith(() =>
      h(CommentThread, {
        title: "Comments",
        comments: COMMENTS,
        composer: COMPOSER,
        status: status.value,
        onCommentSubmit,
      }),
    );
    const field = find(el, ".block-comment-thread__composer textarea")!;
    await type(field, "  Hello  ");
    await submit(find(el, "form")!);
    expect(onCommentSubmit).toHaveBeenCalledWith({ body: "Hello" });
    expect(find(el, ".block-comment-thread__submit")?.getAttribute("aria-busy")).toBe("true");
    status.value = "idle";
    await settle();
    expect((field as HTMLTextAreaElement).value).toBe("");
  });

  it("keeps the text and shows the error on a failed send", async () => {
    const status = ref<"idle" | "submitting" | "error">("idle");
    const el = renderWith(() =>
      h(CommentThread, {
        title: "Comments",
        comments: COMMENTS,
        composer: COMPOSER,
        status: status.value,
        errorMessage: "Failed",
        onCommentSubmit: () => (status.value = "submitting"),
      }),
    );
    const field = find(el, "textarea")!;
    await type(field, "Hello");
    await submit(find(el, "form")!);
    status.value = "error";
    await settle();
    expect((field as HTMLTextAreaElement).value).toBe("Hello");
    expect(el.textContent).toContain("Failed");
  });

  it("Reply opens a composer and focuses it; Escape closes it back to Reply", async () => {
    const onCommentSubmit = vi.fn();
    const el = render(CommentThread, {
      title: "Comments",
      comments: COMMENTS,
      composer: COMPOSER,
      replyLabel: "Reply",
      onCommentSubmit,
    });
    const reply = find(
      el,
      "[data-comment-id=c1] > .block-comment-thread__item .block-comment-thread__reply",
    )!;
    expect(el.querySelectorAll(".block-comment-thread__reply")).toHaveLength(2);
    await press(reply);
    expect(reply.getAttribute("aria-expanded")).toBe("true");
    const field = find(el, ".block-comment-thread__composer--reply textarea")!;
    expect(document.activeElement).toBe(field);
    await type(field, "Yes");
    field.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", ctrlKey: true, bubbles: true }),
    );
    await settle();
    expect(onCommentSubmit).toHaveBeenCalledWith({ body: "Yes", parentId: "c1" });
    // The send is done (status stayed idle): the reply composer closes.
    expect(find(el, ".block-comment-thread__composer--reply")).toBeNull();
    expect(document.activeElement).toBe(reply);
    await press(reply);
    find(el, ".block-comment-thread__composer--reply textarea")!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await settle();
    expect(find(el, ".block-comment-thread__composer--reply")).toBeNull();
    expect(document.activeElement).toBe(reply);
  });

  it("delete names its comment, and focus moves on once it is gone", async () => {
    const comments = ref(COMMENTS);
    const el = renderWith(() =>
      h(CommentThread, {
        title: "Comments",
        comments: comments.value,
        composer: COMPOSER,
        deleteLabel: "Delete",
        onCommentDelete: (id: string) =>
          (comments.value = comments.value.filter((c) => c.id !== id)),
      }),
    );
    const del = find(
      el,
      "[data-comment-id=c1] > .block-comment-thread__item .block-comment-thread__delete",
    )!;
    expect(del.getAttribute("aria-label")).toBe("Delete comment by Vinny Rossi");
    await press(del);
    expect(document.activeElement).toBe(
      find(el, "[data-comment-id=c2] > .block-comment-thread__item .block-comment-thread__delete"),
    );
  });

  it("near the limit, says how many characters are left", async () => {
    const el = render(CommentThread, {
      title: "Comments",
      comments: [],
      composer: COMPOSER,
      maxLength: 20,
    });
    const status = find(el, ".block-comment-thread__remaining")!;
    expect(status.getAttribute("role")).toBe("status");
    expect(status.textContent?.trim()).toBe("");
    await type(find(el, "textarea")!, "Hello");
    expect(status.textContent?.trim()).toBe("Characters left: 15");
  });

  it("slots: empty and signed-out (which hides Reply)", () => {
    const el = render(
      CommentThread,
      {
        title: "Comments",
        comments: [],
        composer: COMPOSER,
        replyLabel: "Reply",
        currentUser: { name: "Furio" },
      },
      { empty: slot("empty"), "signed-out": slot("signed-out") },
    );
    expect(find(el, ".block-comment-thread__empty > [data-slot=empty]")).not.toBeNull();
    expect(find(el, ".block-comment-thread__signed-out > [data-slot=signed-out]")).not.toBeNull();
    expect(find(el, "form")).toBeNull();
  });

  it("hydrates cleanly", async () => {
    await hydratesCleanly(() =>
      ssrApp(CommentThread, {
        title: "Comments",
        comments: COMMENTS,
        composer: COMPOSER,
        replyLabel: "Reply",
        maxLength: 50,
      }),
    );
  });
});

// ── ChatPanel ───────────────────────────────────────────────────────────────

describe("ChatPanel", () => {
  const CONVERSATIONS: ChatPanelConversation[] = [
    {
      id: "k1",
      title: "Vinny",
      person: { name: "Vinny Rossi" },
      unread: 2,
      date: "Now",
      preview: "Hi",
    },
    { id: "k2", title: "Bobby", badge: "Urgent", badgeTone: "error" },
  ];
  const MESSAGES: ChatPanelMessage[] = [
    { id: "m1", role: "system", text: "Today" },
    { id: "m2", role: "assistant", text: "Hello", author: { name: "Vinny Rossi" }, date: "9:00" },
    { id: "m3", role: "user", text: "Hi", error: "Not sent" },
  ];
  const COMPOSER = { label: "Message", submitLabel: "Send" };

  it("split by default: a hidden title naming the section, the list and the thread", () => {
    const el = render(ChatPanel, {
      title: "Support",
      listTitle: "Inbox",
      conversations: CONVERSATIONS,
      messages: MESSAGES,
      composer: COMPOSER,
      backLabel: "Back",
    });
    expect(el.className).toBe(blockChatPanelStyles({ layout: "split", aside: false }));
    expect(el.dataset.view).toBe("list");
    expect(labelOf(el)?.className).toBe("block-chat-panel__title");
    expect(find(el, "h3.block-chat-panel__list-title")?.textContent).toBe("Inbox");
    expect(find(el, "h3.block-chat-panel__thread-title")?.textContent).toBe("Vinny");
    expect(find(el, "[aria-current=true]")?.textContent?.trim()).toBe("Vinny");
    expect(find(el, ".block-chat-panel__unread .block-chat-panel__sr")?.textContent).toBe(
      "Unread: 2",
    );
    expect(find(el, ".block-chat-panel__log [role=region]")?.getAttribute("aria-label")).toBe(
      "Messages: Vinny",
    );
    expect(find(el, ".block-chat-panel__system")?.textContent?.trim()).toBe("Today");
    expect(find(el, "[data-message-id=m2] .message__header")?.textContent).toBe("Vinny Rossi");
    expect(find(el, "[data-message-id=m3] .block-chat-panel__message-error")?.textContent).toBe(
      "Not sent",
    );
    expect(find(el, ".block-chat-panel__error")?.textContent).toBe("");
    expect(find(el, ".block-chat-panel__back")?.getAttribute("aria-label")).toBe("Back");
  });

  it("single: the thread's heading names the section", () => {
    const el = render(ChatPanel, {
      layout: "single",
      title: "Assistant",
      messages: MESSAGES,
      composer: COMPOSER,
    });
    expect(el.dataset.view).toBe("thread");
    expect(labelOf(el)?.textContent).toBe("Assistant");
    expect(find(el, ".block-chat-panel__list")).toBeNull();
    expect(find(el, ".block-chat-panel__back")).toBeNull();
  });

  it("opening a conversation reports it and shows the thread", async () => {
    const onConversationChange = vi.fn();
    const el = render(ChatPanel, {
      title: "Support",
      conversations: CONVERSATIONS,
      messages: [],
      composer: COMPOSER,
      onConversationChange,
    });
    await press(find(el, "[data-conversation-id=k2] button"));
    expect(onConversationChange).toHaveBeenCalledWith("k2");
    expect(el.dataset.view).toBe("thread");
    expect(find(el, ".block-chat-panel__thread-title")?.textContent).toBe("Bobby");
    await press(find(el, "[data-conversation-id=k2] button"));
    expect(onConversationChange).toHaveBeenCalledOnce();
    await press(find(el, ".block-chat-panel__back"));
    expect(el.dataset.view).toBe("list");
    expect(document.activeElement).toBe(find(el, "[data-conversation-id=k2] button"));
  });

  it("suggestions send their text; the error line speaks in error", async () => {
    const onMessageSend = vi.fn();
    const el = render(ChatPanel, {
      layout: "single",
      title: "Assistant",
      messages: [],
      composer: COMPOSER,
      suggestions: [{ id: "s1", label: "Yes", text: "Yes please" }],
      status: "error",
      errorMessage: "Try again",
      onMessageSend,
    });
    expect(find(el, ".block-chat-panel__suggestions")?.getAttribute("aria-label")).toBe(
      "Suggested replies",
    );
    await press(find(el, ".block-chat-panel__suggestion"));
    expect(onMessageSend).toHaveBeenCalledWith("Yes please");
    expect(find(el, ".block-chat-panel__error")?.textContent).toBe("Try again");
  });

  it("per-message slots: content replaces the bubble only where it draws something", () => {
    const el = render(
      ChatPanel,
      { layout: "single", title: "Assistant", messages: MESSAGES, composer: COMPOSER },
      {
        "message-content": ({ message }: { message: ChatPanelMessage }) =>
          message.id === "m2" ? h("div", { class: "rich" }, "Rich") : null,
        "message-actions": ({ message }: { message: ChatPanelMessage }) =>
          message.id === "m3" ? h("button", "Copy") : undefined,
      },
    );
    expect(find(el, "[data-message-id=m2] .rich")).not.toBeNull();
    expect(find(el, "[data-message-id=m2] .bubble")).toBeNull();
    expect(find(el, "[data-message-id=m3] .bubble")).not.toBeNull();
    expect(
      find(el, "[data-message-id=m3] .block-chat-panel__message-actions button"),
    ).not.toBeNull();
    expect(find(el, "[data-message-id=m2] .block-chat-panel__message-actions")).toBeNull();
  });

  it("slots: list, thread, composer and aside", () => {
    const el = render(
      ChatPanel,
      {
        title: "Support",
        conversations: [],
        messages: [],
        composer: COMPOSER,
        disabled: true,
        disabledNote: "Closed",
      },
      {
        "list-actions": slot("list-actions"),
        "list-header": slot("list-header"),
        "empty-conversations": slot("empty-conversations"),
        "thread-actions": slot("thread-actions"),
        "empty-messages": slot("empty-messages"),
        "composer-tools": slot("composer-tools"),
        aside: slot("aside"),
      },
    );
    expect(el.className).toBe(blockChatPanelStyles({ layout: "split", aside: true }));
    for (const name of [
      "list-actions",
      "list-header",
      "empty-conversations",
      "thread-actions",
      "empty-messages",
      "composer-tools",
      "aside",
    ]) {
      expect(find(el, `[data-slot=${name}]`), name).not.toBeNull();
    }
    expect(find(el, ".block-chat-panel__note")?.textContent?.trim()).toBe("Closed");
  });

  it("hydrates cleanly", async () => {
    await hydratesCleanly(() =>
      ssrApp(ChatPanel, {
        title: "Support",
        conversations: CONVERSATIONS,
        messages: MESSAGES,
        composer: COMPOSER,
        backLabel: "Back",
      }),
    );
  });
});

// ── KanbanBoard ─────────────────────────────────────────────────────────────

describe("KanbanBoard", () => {
  const COLUMNS: KanbanBoardColumn[] = [
    {
      id: "todo",
      title: "To do",
      limit: 1,
      cards: [
        {
          id: "k1",
          title: "Write spec",
          description: "Draft",
          tags: [{ label: "Docs", tone: "info" }],
          meta: "Due Friday",
          assignees: [{ name: "Vinny Rossi" }],
        },
        { id: "k2", title: "Fix bug", href: "#bug" },
      ],
    },
    { id: "done", title: "Done", cards: [] },
  ];

  it("defaults: a section named by its title, labelled columns, counts and an empty live region", () => {
    const el = render(KanbanBoard, { title: "Sprint", columns: COLUMNS });
    expect(el.className).toBe(blockKanbanBoardStyles({ readOnly: false }));
    expect(labelOf(el)?.textContent).toBe("Sprint");
    const column = find(el, ".block-kanban-board__column")!;
    const [titleId, countId] = column.getAttribute("aria-labelledby")!.split(" ");
    expect(document.getElementById(titleId!)?.textContent).toBe("To do");
    expect(document.getElementById(countId!)?.textContent).toBe("Cards: 2 of 1");
    expect(column.hasAttribute("data-over-limit")).toBe(true);
    expect(find(el, "[data-kanban-card=k1]")?.getAttribute("draggable")).toBe("true");
    expect(find(el, "[data-kanban-move=k1]")?.getAttribute("aria-label")).toBe("Move Write spec");
    expect(find(el, "a.block-kanban-board__card-link")?.getAttribute("href")).toBe("#bug");
    expect(find(el, "[data-kanban-card=k1] h4")?.textContent).toBe("Write spec");
    expect(find(el, ".block-kanban-board__empty")).not.toBeNull();
    expect(find(el, ".block-kanban-board__status")?.textContent).toBe("");
    expect(find(el, "p.block-kanban-board__hidden")).toBeNull();
    expect(document.querySelector("[role=menu]")).toBeNull();
  });

  it("read-only: no Move buttons and nothing draggable", () => {
    const el = render(KanbanBoard, {
      title: "Sprint",
      columns: COLUMNS,
      readOnly: true,
      dragLabel: "Drag",
    });
    expect(el.className).toBe(blockKanbanBoardStyles({ readOnly: true }));
    expect(find(el, "[data-kanban-move]")).toBeNull();
    expect(find(el, "[data-kanban-card]")?.hasAttribute("draggable")).toBe(false);
    expect(find(el, "p.block-kanban-board__hidden")).toBeNull();
  });

  it("drag words describe the Move buttons", () => {
    const el = render(KanbanBoard, { title: "Sprint", columns: COLUMNS, dragLabel: "Or drag" });
    const words = find(el, "p.block-kanban-board__hidden")!;
    expect(words.textContent?.trim()).toBe("Or drag");
    expect(find(el, "[data-kanban-move=k1]")?.getAttribute("aria-describedby")).toBe(words.id);
  });

  it("a card-activate listener makes href-less titles buttons", async () => {
    const onCardActivate = vi.fn();
    const el = render(KanbanBoard, { title: "Sprint", columns: COLUMNS, onCardActivate });
    await press(find(el, "button.block-kanban-board__card-link"));
    expect(onCardActivate).toHaveBeenCalledWith("k1");
  });

  it("routes a card with a `to` through `linkAs`", () => {
    const el = render(KanbanBoard, {
      title: "Sprint",
      columns: [
        { id: "c", title: "C", cards: [{ id: "r", title: "Routed", href: "#r", to: "/r" }] },
      ],
      linkAs: RouterLink,
    });
    expect(find(el, ".block-kanban-board__card-link")?.getAttribute("href")).toBe("/app/r");
  });

  it("a move from the menu is reported, then announced and focused once it lands", async () => {
    const columns = ref(COLUMNS);
    const moves: KanbanBoardMove[] = [];
    const el = renderWith(() =>
      h(KanbanBoard, {
        title: "Sprint",
        columns: columns.value,
        onCardMove: (move: KanbanBoardMove) => {
          moves.push(move);
          columns.value = kanbanMove(
            columns.value,
            move.cardId,
            move.toColumnId,
            move.toIndex,
          )!.columns;
        },
      }),
    );
    await press(find(el, "[data-kanban-move=k1]"));
    const items = [...document.querySelectorAll<HTMLElement>("[role=menuitem]")];
    expect(items.map((item) => item.textContent?.trim())).toEqual(["Move down", "Move to Done"]);
    expect(document.querySelector("[role=separator]")).not.toBeNull();
    items[1]!.click();
    await settle();
    expect(moves).toEqual([{ cardId: "k1", fromColumnId: "todo", toColumnId: "done", toIndex: 0 }]);
    expect(find(el, ".block-kanban-board__status")?.textContent).toBe(
      "Write spec moved to Done, position 1 of 1",
    );
    expect(document.activeElement).toBe(find(el, "[data-column-id=done] [data-kanban-move=k1]"));
  });

  it("slots: actions, empty-column and the per-item slots on every card and column", () => {
    const el = render(
      KanbanBoard,
      { title: "Sprint", columns: COLUMNS },
      {
        actions: slot("actions"),
        "empty-column": slot("empty-column"),
        "card-content": ({ card }: { card: { id: string } }) =>
          card.id === "k1" ? h("i", "extra") : null,
        "column-actions": ({ column }: { column: { id: string } }) => h("b", column.id),
        "column-footer": () => h("u", "foot"),
      },
    );
    expect(find(el, ".block-kanban-board__actions > [data-slot=actions]")).not.toBeNull();
    expect(find(el, ".block-kanban-board__empty > [data-slot=empty-column]")).not.toBeNull();
    expect(el.querySelectorAll(".block-kanban-board__card-content")).toHaveLength(2);
    expect(find(el, "[data-kanban-card=k1] .block-kanban-board__card-content i")).not.toBeNull();
    expect(texts(el, ".block-kanban-board__column-actions")).toEqual(["todo", "done"]);
    expect(el.querySelectorAll(".block-kanban-board__column-footer")).toHaveLength(2);
  });

  it("hydrates cleanly", async () => {
    await hydratesCleanly(() =>
      ssrApp(KanbanBoard, { title: "Sprint", columns: COLUMNS, dragLabel: "Drag" }),
    );
  });
});

// ── TodoList ────────────────────────────────────────────────────────────────

describe("TodoList", () => {
  const ITEMS: TodoListItem[] = [
    { id: "t1", label: "Buy milk", completed: true },
    { id: "t2", label: "Call Bobby", description: "Before noon" },
    { id: "t3", label: "Locked", disabled: true },
  ];
  const FILTERS = { all: "All", active: "Active", completed: "Done" };

  it("defaults: a section named by its title, a checkbox per task, an empty live region", () => {
    const el = render(TodoList, { title: "Today", items: ITEMS });
    expect(el.className).toBe(blockTodoListStyles());
    expect(labelOf(el)?.textContent).toBe("Today");
    expect(el.querySelectorAll(".block-todo-list__item")).toHaveLength(3);
    expect(find(el, "[data-todo-id=t1]")?.hasAttribute("data-completed")).toBe(true);
    expect(find(el, "form")).toBeNull();
    expect(find(el, ".block-todo-list__filter")).toBeNull();
    expect(find(el, ".block-todo-list__remove")).toBeNull();
    expect(find(el, ".block-todo-list__footer")).toBeNull();
    expect(find(el, ".block-todo-list__status")?.textContent).toBe("");
  });

  it("adds the trimmed text and clears the field; refuses a blank one", async () => {
    const onItemAdd = vi.fn();
    const el = render(TodoList, {
      title: "Today",
      items: ITEMS,
      add: { label: "New task", submitLabel: "Add" },
      onItemAdd,
    });
    const input = find(el, ".block-todo-list__field input")!;
    expect(input.getAttribute("aria-label")).toBe("New task");
    expect(input.getAttribute("autocomplete")).toBe("off");
    await submit(find(el, "form")!);
    expect(onItemAdd).not.toHaveBeenCalled();
    await type(input, "  Walk  ");
    await submit(find(el, "form")!);
    expect(onItemAdd).toHaveBeenCalledWith("Walk");
    expect((input as HTMLInputElement).value).toBe("");
    expect(document.activeElement).toBe(input);
  });

  it("remove buttons show with a listener, and focus moves on once a task is gone", async () => {
    const items = ref(ITEMS);
    const el = renderWith(() =>
      h(TodoList, {
        title: "Today",
        items: items.value,
        onItemRemove: (id: string) => (items.value = items.value.filter((item) => item.id !== id)),
      }),
    );
    const remove = find(el, "[data-todo-id=t1] .block-todo-list__remove")!;
    expect(remove.getAttribute("aria-label")).toBe("Remove Buy milk");
    expect(find(el, "[data-todo-id=t3] .block-todo-list__remove")?.hasAttribute("disabled")).toBe(
      true,
    );
    await press(remove);
    expect(document.activeElement).toBe(find(el, "[data-todo-id=t2] .block-todo-list__remove"));
  });

  it("filters, reporting the choice; the empty-filtered slot when none show", async () => {
    const onFilterChange = vi.fn();
    const el = render(
      TodoList,
      {
        title: "Today",
        items: [ITEMS[1]!],
        filterLabels: FILTERS,
        defaultFilter: "completed",
        onFilterChange,
      },
      { empty: slot("empty"), "empty-filtered": slot("empty-filtered") },
    );
    expect(find(el, ".block-todo-list__empty")?.getAttribute("tabindex")).toBe("-1");
    expect(find(el, "[data-slot=empty-filtered]")).not.toBeNull();
    const radios = [...el.querySelectorAll<HTMLElement>(".block-todo-list__filter label")];
    expect(radios.map((r) => r.textContent?.trim())).toEqual(["All", "Active", "Done"]);
  });

  it("the footer: what is left and clear completed", async () => {
    const onClearCompleted = vi.fn();
    const el = render(TodoList, {
      title: "Today",
      items: ITEMS,
      remainingLabel: "{count} left",
      clearCompletedLabel: "Clear done",
      onClearCompleted,
    });
    expect(find(el, ".block-todo-list__remaining")?.textContent?.trim()).toBe("2 left");
    await press(find(el, ".block-todo-list__clear"));
    expect(onClearCompleted).toHaveBeenCalledOnce();
  });

  it("ticks are reported; a new status line is said, the first never", async () => {
    const statusLabel = ref("Loaded");
    const onItemCheckedChange = vi.fn(
      (id: string, done: boolean) => (statusLabel.value = `${id}: ${done}`),
    );
    const el = renderWith(() =>
      h(TodoList, {
        title: "Today",
        items: ITEMS,
        statusLabel: statusLabel.value,
        onItemCheckedChange,
      }),
    );
    expect(find(el, ".block-todo-list__status")?.textContent).toBe("");
    await press(find(el, "[data-todo-id=t2] input"));
    expect(onItemCheckedChange).toHaveBeenCalledWith("t2", true);
    await settle();
    expect(find(el, ".block-todo-list__status")?.textContent).toBe("t2: true");
  });

  it("hydrates cleanly", async () => {
    await hydratesCleanly(() =>
      ssrApp(TodoList, {
        title: "Today",
        items: ITEMS,
        filterLabels: FILTERS,
        add: { label: "New", submitLabel: "Add" },
        statusLabel: "x",
      }),
    );
  });
});

// ── EventCalendar ───────────────────────────────────────────────────────────

describe("EventCalendar", () => {
  const EVENTS: EventCalendarEvent[] = [
    { id: "e1", title: "Standup", start: "2026-03-04T09:00", end: "2026-03-04T09:30", color: 2 },
    { id: "e2", title: "Offsite", start: "2026-03-10", end: "2026-03-11", allDay: true },
  ];
  const FORMATS = {
    formatTitle: (range: EventCalendarRange) => `${range.view} ${range.start}`,
    formatWeekday: (date: string, style: string) => `${style}:${date}`,
    formatDay: (date: string) => `Day ${date}`,
    formatTime: (time: string) => time,
  };
  const BASE = {
    title: "Team",
    events: EVENTS,
    viewLabels: { month: "Month", week: "Week", day: "Day", agenda: "Agenda" },
    previousLabel: "Previous",
    nextLabel: "Next",
    defaultDate: "2026-03-04",
    ...FORMATS,
  };

  it("defaults: a month table named by its title, an empty live region", () => {
    const el = render(EventCalendar, BASE);
    expect(el.className).toBe(blockEventCalendarStyles({ view: "month" }));
    expect(labelOf(el)?.textContent).toBe("Team");
    expect(find(el, "table.block-event-calendar__month caption")?.textContent).toBe(
      "month 2026-02-23",
    );
    expect(find(el, ".block-event-calendar__status")?.textContent).toBe("");
    expect(find(el, "[data-color='2'] .block-event-calendar__event-name")?.textContent).toBe(
      "Standup, 09:00 to 09:30",
    );
    expect(find(el, "div.block-event-calendar__event")).not.toBeNull();
    expect(find(el, "span.block-event-calendar__day")).not.toBeNull();
    expect(find(el, ".block-event-calendar__today")).toBeNull();
  });

  it("moves report the date and range, and the range is said", async () => {
    const onDateChange = vi.fn();
    const onRangeChange = vi.fn();
    const el = render(EventCalendar, { ...BASE, onDateChange, onRangeChange });
    expect(onRangeChange).toHaveBeenCalledTimes(1);
    await press(find(el, ".block-event-calendar__next"));
    expect(onDateChange).toHaveBeenCalledWith("2026-04-04");
    expect(onRangeChange).toHaveBeenCalledTimes(2);
    expect(find(el, ".block-event-calendar__status")?.textContent).toBe(
      find(el, ".block-event-calendar__range")?.textContent?.trim(),
    );
  });

  it("the view switch, week columns and listeners that make buttons", async () => {
    const onViewChange = vi.fn();
    const onEventActivate = vi.fn();
    const onSlotActivate = vi.fn();
    const el = render(EventCalendar, {
      ...BASE,
      defaultView: "week",
      today: "2026-03-04",
      now: "10:00",
      onViewChange,
      onEventActivate,
      onSlotActivate,
    });
    expect(el.className).toBe(blockEventCalendarStyles({ view: "week" }));
    expect(el.querySelectorAll("[role=group].block-event-calendar__day-column")).toHaveLength(7);
    expect(find(el, "[aria-current=date]")?.getAttribute("aria-label")).toBe("Day 2026-03-04");
    expect(find(el, ".block-event-calendar__now")).not.toBeNull();
    await press(find(el, "button.block-event-calendar__event"));
    expect(onEventActivate).toHaveBeenCalledWith("e1");
    await press(find(el, ".block-event-calendar__slot"));
    expect(onSlotActivate).toHaveBeenCalledWith("2026-03-02T07:00");
  });

  it("a day's more opens the day and focuses the range heading", async () => {
    const el = render(EventCalendar, { ...BASE, maxEventsPerDay: 0 });
    const more = find(el, "[data-today], .block-event-calendar__more")!;
    expect(more).not.toBeNull();
    await press(find(el, ".block-event-calendar__more"));
    expect(el.className).toBe(blockEventCalendarStyles({ view: "day" }));
    expect(document.activeElement).toBe(find(el, ".block-event-calendar__range"));
  });

  it("agenda: days with events under headings one level down", () => {
    const el = render(EventCalendar, { ...BASE, defaultView: "agenda", views: ["agenda"] });
    expect(find(el, ".block-event-calendar__views")).toBeNull();
    expect(texts(el, "h3.block-event-calendar__agenda-date")).toEqual([
      "Day 2026-03-04",
      "Day 2026-03-10",
      "Day 2026-03-11",
    ]);
  });

  it("slots: actions and event-content", () => {
    const el = render(EventCalendar, BASE, {
      actions: slot("actions"),
      "event-content": ({ event }: { event: EventCalendarEvent }) => h("i", event.id),
    });
    expect(find(el, ".block-event-calendar__actions > [data-slot=actions]")).not.toBeNull();
    expect(find(el, ".block-event-calendar__event-extra i")?.textContent).toBe("e1");
  });

  it("hydrates cleanly", async () => {
    await hydratesCleanly(() =>
      ssrApp(EventCalendar, { ...BASE, today: "2026-03-04", todayLabel: "Today" }),
    );
  });
});

// ── OnboardingChecklist ─────────────────────────────────────────────────────

describe("OnboardingChecklist", () => {
  const TASKS: OnboardingChecklistTask[] = [
    { id: "o1", title: "Create account", completed: true },
    { id: "o2", title: "Invite team", description: "Bring people", actionLabel: "Invite" },
    {
      id: "o3",
      title: "Connect data",
      description: "Pick a source",
      actionLabel: "Docs",
      href: "/docs",
    },
    { id: "o4", title: "Tick me", checkable: true },
  ];

  it("defaults: a collapsible card named by its title, progress, the first open task", () => {
    const el = render(OnboardingChecklist, {
      title: "Get started",
      tasks: TASKS,
      progressLabel: "{completed} of {total}",
    });
    expect(el.className).toBe(
      blockOnboardingChecklistStyles({ complete: false, collapsible: true }),
    );
    expect(labelOf(el)?.className).toBe("block-onboarding-checklist__title-text");
    expect(
      find(el, "h3 button.block-onboarding-checklist__toggle")?.getAttribute("aria-expanded"),
    ).toBe("true");
    expect(el.textContent).toContain("1 of 4");
    expect(find(el, "[data-completed] .block-onboarding-checklist__state")?.textContent).toBe(
      "Completed",
    );
    const toggles = el.querySelectorAll<HTMLElement>(".block-onboarding-checklist__task-toggle");
    expect([...toggles].map((t) => t.getAttribute("aria-expanded"))).toEqual(["true", "false"]);
    expect(find(el, "h4.block-onboarding-checklist__task-title")).not.toBeNull();
    expect(
      find(el, ".block-onboarding-checklist__checkbox input")?.getAttribute("aria-label"),
    ).toBe("Tick me");
  });

  it("actions report the task, links are links; the checkbox reports its task", async () => {
    const onTaskAction = vi.fn();
    const onTaskCheckedChange = vi.fn();
    const el = render(OnboardingChecklist, {
      title: "Get started",
      tasks: TASKS,
      progressLabel: "{percent}%",
      expandFirstIncomplete: false,
      onTaskAction,
      onTaskCheckedChange,
    });
    await press(find(el, ".block-onboarding-checklist__task-action button"));
    expect(onTaskAction).toHaveBeenCalledWith("o2");
    expect(find(el, ".block-onboarding-checklist__task-action a")?.getAttribute("href")).toBe(
      "/docs",
    );
    await press(find(el, ".block-onboarding-checklist__checkbox input"));
    expect(onTaskCheckedChange).toHaveBeenCalledWith("o4", true);
  });

  it("routes a task with a `to` through `linkAs`", () => {
    const el = render(OnboardingChecklist, {
      title: "Get started",
      tasks: [{ id: "r", title: "Read", actionLabel: "Read", href: "/r", to: "/read" }],
      progressLabel: "x",
      linkAs: RouterLink,
    });
    expect(find(el, ".block-onboarding-checklist__task-action a")?.getAttribute("href")).toBe(
      "/app/read",
    );
  });

  it("not collapsible, dismissable, complete and footer slots", async () => {
    const onDismiss = vi.fn();
    const el = render(
      OnboardingChecklist,
      {
        title: "Get started",
        tasks: [{ id: "d", title: "Done", completed: true }],
        progressLabel: "x",
        collapsible: false,
        dismissLabel: "Dismiss",
        onDismiss,
      },
      { complete: slot("complete"), footer: slot("footer") },
    );
    expect(el.className).toBe(
      blockOnboardingChecklistStyles({ complete: true, collapsible: false }),
    );
    expect(find(el, ".block-onboarding-checklist__toggle")).toBeNull();
    expect(find(el, ".block-onboarding-checklist__complete > [data-slot=complete]")).not.toBeNull();
    expect(find(el, ".block-onboarding-checklist__tasks")).toBeNull();
    expect(find(el, ".block-onboarding-checklist__footer > [data-slot=footer]")).not.toBeNull();
    await press(find(el, ".block-onboarding-checklist__dismiss"));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("a held `open` closes it, and the toggle reports the change", async () => {
    const onOpenChange = vi.fn();
    const el = render(OnboardingChecklist, {
      title: "Get started",
      tasks: TASKS,
      progressLabel: "x",
      open: false,
      onOpenChange,
    });
    const toggle = find(el, ".block-onboarding-checklist__toggle")!;
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    await press(toggle);
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it("hydrates cleanly", async () => {
    await hydratesCleanly(() =>
      ssrApp(OnboardingChecklist, { title: "Get started", tasks: TASKS, progressLabel: "x" }),
    );
  });
});

// ── Every block's host ──────────────────────────────────────────────────────

describe.each<[string, Component, Record<string, unknown>]>([
  ["ActivityFeed", ActivityFeed, { title: "T", items: [] }],
  [
    "CommentThread",
    CommentThread,
    { title: "T", comments: [], composer: { label: "L", submitLabel: "S" } },
  ],
  [
    "ChatPanel",
    ChatPanel,
    { title: "T", messages: [], composer: { label: "L", submitLabel: "S" } },
  ],
  ["KanbanBoard", KanbanBoard, { title: "T", columns: [] }],
  ["TodoList", TodoList, { title: "T", items: [] }],
  [
    "EventCalendar",
    EventCalendar,
    {
      title: "T",
      events: [],
      viewLabels: { month: "M", week: "W", day: "D", agenda: "A" },
      previousLabel: "P",
      nextLabel: "N",
      defaultDate: "2026-03-04",
      formatTitle: () => "R",
      formatWeekday: () => "W",
      formatDay: () => "D",
      formatTime: () => "T",
    },
  ],
  ["OnboardingChecklist", OnboardingChecklist, { title: "T", tasks: [], progressLabel: "P" }],
])("%s's host", (_name, block, props) => {
  it("is a section named by its own title", () => {
    const el = render(block, props);
    expect(el.tagName).toBe("SECTION");
    expect(labelOf(el)?.textContent).toContain("T");
  });
  it("takes `as`, the caller's class and attributes, and the caller's name", () => {
    const el = render(block, {
      ...props,
      as: "article",
      class: "mine",
      "data-x": "1",
      "aria-label": "Named",
    });
    expect(el.tagName).toBe("ARTICLE");
    expect(el.classList.contains("mine")).toBe(true);
    expect(el.dataset.x).toBe("1");
    expect(el.getAttribute("aria-label")).toBe("Named");
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
  });
});
