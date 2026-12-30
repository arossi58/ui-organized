// Wave 6's app blocks (ActivityFeed, CommentThread, ChatPanel, KanbanBoard,
// TodoList, EventCalendar and OnboardingChecklist) in jsdom. Each imports the
// library's components, which a jsdom suite can't server-render (BLOCKS.md,
// "Ports"), so the hydration check renders them on the server in a child Node
// process (ssr-render.fixture.mjs, through Vite's ssrLoadModule) and hydrates
// that.
import { execFileSync } from "node:child_process";
import {
  createRawSnippet,
  flushSync,
  hydrate,
  mount,
  tick,
  unmount,
  type Component,
  type Snippet,
} from "svelte";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  ActivityFeed,
  ChatPanel,
  CommentThread,
  EventCalendar,
  KanbanBoard,
  OnboardingChecklist,
  TodoList,
} from "./index.js";
import CollabBound from "./CollabBound.fixture.svelte";
import CollabLinkOverride from "./CollabLinkOverride.fixture.svelte";
import TodoTicks from "./TodoTicks.fixture.svelte";
import type {
  ActivityFeedGroup,
  ActivityFeedItem,
  BlockCalendarRange,
  ChatPanelConversation,
  ChatPanelMessage,
  CommentThreadComment,
  EventCalendarEvent,
  KanbanBoardColumn,
  OnboardingChecklistTask,
  TodoListFilter,
  TodoListItem,
} from "./types.js";

beforeAll(() => {
  // jsdom lays nothing out and has no ResizeObserver; the library measures with one.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  globalThis.IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
  Element.prototype.scrollTo ??= function () {};
  Element.prototype.scrollIntoView ??= function () {};
  (globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
    escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
  };
});

/** Ark mounts a portal and settles some machines after the render that asks. */
async function settle() {
  await tick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  flushSync();
}

/** Presses a control as a pointer does: focus, then click. */
function press(el: Element) {
  (el as HTMLElement).focus();
  (el as HTMLElement).click();
  flushSync();
}

function type(input: HTMLInputElement | HTMLTextAreaElement, value: string) {
  input.focus();
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
}

let target: HTMLElement | undefined;
let app: Record<string, unknown> | undefined;
afterEach(async () => {
  if (app) unmount(app);
  app = undefined;
  target?.remove();
  target = undefined;
  document.body.innerHTML = "";
  if (!vi.isFakeTimers()) {
    await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
  }
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function render<Props extends Record<string, any>>(
  component: Component<Props>,
  props: Props,
): HTMLElement {
  target = document.createElement("div");
  document.body.appendChild(target);
  app = mount(component, { target, props });
  flushSync();
  return target.firstElementChild as HTMLElement;
}

const markup = (html: string): Snippet => createRawSnippet(() => ({ render: () => html }));
const slot = (name: string): Snippet => markup(`<div data-slot="${name}">${name}</div>`);
/** A per-item snippet: the field of the item it is handed, in an `<i>`. */
const itemSlot = <T>(name: string, field: (item: T) => string) =>
  createRawSnippet((item: () => T) => ({
    render: () => `<i data-slot="${name}">${field(item())}</i>`,
  }));
const text = (el: Element | null | undefined) =>
  (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const all = (root: ParentNode, selector: string) => [...root.querySelectorAll(selector)];
const strip = (html: string) => html.replace(/<!--[\s\S]*?-->/g, "");
const slotted = (root: ParentNode, name: string) => root.querySelector(`[data-slot="${name}"]`);
const buttonNamed = (root: ParentNode, name: string) =>
  all(root, "button").find(
    (button) => button.getAttribute("aria-label") === name || text(button) === name,
  ) as HTMLButtonElement | undefined;

/** The root is named by the element its `aria-labelledby` points at, which holds the title. */
function expectNamedBy(root: Element, title: string) {
  const id = root.getAttribute("aria-labelledby");
  expect(id).toBeTruthy();
  expect(text(document.getElementById(id!))).toBe(title);
}

/** `aria-label` given: the root names itself and points at nothing. */
function expectSelfNamed<Props extends Record<string, any>>(
  component: Component<Props>,
  props: Props,
) {
  const root = render(component, { ...props, "aria-label": "Named" });
  expect(root.getAttribute("aria-label")).toBe("Named");
  expect(root.hasAttribute("aria-labelledby")).toBe(false);
}

// ── Data ────────────────────────────────────────────────────────────────────

const VINNY = { name: "Vinny Rossi" };
const TONY = { name: "Tony Soprano", avatar: "/tony.png" };

const FEED: ActivityFeedItem[] = [
  { id: "a", actor: VINNY, text: "Vinny merged #12", date: "2h ago", unread: true, href: "#pr-12" },
  {
    id: "b",
    icon: "check",
    tone: "success",
    text: "Deploy finished",
    date: "3h ago",
    detail: "v2",
  },
  { id: "c", actor: TONY, text: "Tony commented", date: "Yesterday" },
];
const GROUPS: ActivityFeedGroup[] = [
  { id: "today", title: "Today", items: FEED.slice(0, 2) },
  { id: "earlier", title: "Earlier", items: FEED.slice(2) },
];

const COMMENTS: CommentThreadComment[] = [
  {
    id: "c1",
    author: VINNY,
    body: "Looks good.",
    date: "2h ago",
    deletable: true,
    replies: [{ id: "r1", author: TONY, body: "Agreed.", date: "1h ago", deletable: true }],
  },
  {
    id: "c2",
    author: TONY,
    body: "One question.",
    date: "1h ago",
    badge: "Author",
    edited: "edited",
  },
];
const COMPOSER = { label: "Comment", submitLabel: "Post", placeholder: "Write…" };

const CONVERSATIONS: ChatPanelConversation[] = [
  { id: "c1", title: "Vinny", preview: "See you", person: VINNY, unread: 2, date: "9:00" },
  { id: "c2", title: "Tony", preview: "Thanks", person: TONY },
];
const MESSAGES: ChatPanelMessage[] = [
  { id: "m1", role: "user", text: "Hi", author: VINNY, date: "9:00" },
  { id: "m2", role: "assistant", text: "Hello there", content: true },
  { id: "m3", role: "system", text: "Vinny joined" },
];
const CHAT = { label: "Message", submitLabel: "Send" };

const COLUMNS: KanbanBoardColumn[] = [
  {
    id: "todo",
    title: "To do",
    limit: 3,
    cards: [
      { id: "k1", title: "Write spec", description: "Two pages", tags: [{ label: "Docs" }] },
      { id: "k2", title: "Review", assignees: [VINNY], meta: "Due Fri", href: "#k2" },
    ],
  },
  { id: "doing", title: "Doing", cards: [{ id: "k3", title: "Build" }] },
  { id: "done", title: "Done", cards: [] },
];

const TODOS: TodoListItem[] = [
  { id: "t1", label: "Buy milk" },
  { id: "t2", label: "Walk dog", completed: true },
  { id: "t3", label: "Call mum", description: "After six" },
];
const FILTER_LABELS = { all: "All", active: "Active", completed: "Done" };

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** A weekday without `Date` (Sakamoto's method), as a page would format one. */
function weekdayOf(date: string) {
  const [year, month, day] = date.slice(0, 10).split("-").map(Number) as [number, number, number];
  const y = month < 3 ? year - 1 : year;
  const t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4][month - 1]!;
  return (y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) + t + day) % 7;
}
const FORMATS = {
  formatTitle: (range: BlockCalendarRange) =>
    range.view === "month" ? range.date.slice(0, 7) : `${range.start} to ${range.end}`,
  formatDay: (date: string) => `${WEEKDAYS[weekdayOf(date)]} ${date.slice(0, 10)}`,
  formatWeekday: (date: string, style: "short" | "long") =>
    style === "short" ? WEEKDAYS[weekdayOf(date)]!.slice(0, 3) : WEEKDAYS[weekdayOf(date)]!,
  formatTime: (time: string) => time,
};
const EVENTS: EventCalendarEvent[] = [
  { id: "e1", title: "Planning", start: "2026-03-10T09:00", end: "2026-03-10T10:00", color: 1 },
  { id: "e2", title: "Launch", start: "2026-03-11", end: "2026-03-11", allDay: true, color: 2 },
  { id: "e3", title: "Review", start: "2026-03-11T13:00", end: "2026-03-11T14:30" },
  { id: "e4", title: "Retro", start: "2026-03-11T15:00", end: "2026-03-11T16:00" },
  { id: "e5", title: "Demo", start: "2026-03-11T16:00", end: "2026-03-11T17:00" },
];
const CALENDAR = {
  title: "Calendar",
  events: EVENTS,
  defaultDate: "2026-03-11",
  previousLabel: "Previous",
  nextLabel: "Next",
  viewLabels: { month: "Month", week: "Week", day: "Day", agenda: "Agenda" },
  ...FORMATS,
};

const TASKS: OnboardingChecklistTask[] = [
  { id: "photo", title: "Add a photo", description: "So people know you.", completed: true },
  { id: "invite", title: "Invite your team", description: "Faster.", actionLabel: "Invite" },
  { id: "project", title: "Create a project", actionLabel: "New project", href: "#new" },
  { id: "guide", title: "Read the guide", checkable: true },
];
const CHECKLIST = {
  title: "Get started",
  tasks: TASKS,
  progressLabel: "{completed} of {total} done",
};

// ── ActivityFeed ────────────────────────────────────────────────────────────

describe("ActivityFeed", () => {
  it("renders a feed by default, named by its title", () => {
    const root = render(ActivityFeed, { title: "Activity", items: FEED });
    expect(root.tagName).toBe("SECTION");
    expect(root.className).toBe("block-activity-feed block-activity-feed--feed");
    expectNamedBy(root, "Activity");
    expect(root.querySelector("h2")).not.toBeNull();
    expect(all(root, ".block-activity-feed__item")).toHaveLength(3);
    expect(all(root, ".block-activity-feed__item--unread")).toHaveLength(1);
  });

  it("takes every variant, a heading level, `as` and a class", () => {
    const root = render(ActivityFeed, {
      title: "Activity",
      items: FEED,
      variant: "timeline",
      headingLevel: 3,
      as: "div",
      class: "mine",
    });
    expect(root.tagName).toBe("DIV");
    expect(root.classList).toContain("block-activity-feed--timeline");
    expect(root.classList).toContain("mine");
    expect(root.querySelector("h3")).not.toBeNull();
    expect(root.querySelector(".block-timeline__marker")).not.toBeNull();
  });

  it("names itself when given `aria-label`", () => {
    expectSelfNamed(ActivityFeed, { title: "Activity", items: FEED });
  });

  it("groups items under headings a level below the title, each group named by its own", () => {
    const root = render(ActivityFeed, { title: "Activity", groups: GROUPS });
    const groups = all(root, ".block-activity-feed__group");
    expect(groups).toHaveLength(2);
    for (const [index, group] of groups.entries()) {
      expectNamedBy(group, GROUPS[index]!.title);
      expect(group.querySelector("h3")).not.toBeNull();
    }
  });

  it("renders its slots when given and nothing in their place when not", () => {
    const bare = render(ActivityFeed, { title: "Activity", items: [] });
    expect(bare.querySelector(".block-activity-feed__actions")).toBeNull();
    expect(bare.querySelector(".block-activity-feed__footer")).toBeNull();
    expect(bare.querySelector(".block-activity-feed__empty")).toBeNull();
    unmount(app!);
    const root = render(ActivityFeed, {
      title: "Activity",
      items: [],
      actions: slot("actions"),
      footer: slot("footer"),
      empty: slot("empty"),
    });
    for (const name of ["actions", "footer", "empty"]) expect(slotted(root, name)).not.toBeNull();
  });

  it("draws skeleton rows and is busy while loading", () => {
    const root = render(ActivityFeed, { title: "Activity", items: FEED, loading: true });
    expect(root.querySelector(".block-activity-feed__body")?.getAttribute("aria-busy")).toBe(
      "true",
    );
    expect(root.querySelector(".block-activity-feed__skeleton")).not.toBeNull();
  });

  it("links an item with an href, and reports activating the others", () => {
    const onItemActivate = vi.fn();
    const root = render(ActivityFeed, { title: "Activity", items: FEED, onItemActivate });
    const link = root.querySelector<HTMLAnchorElement>("a.block-activity-feed__link");
    expect(link?.getAttribute("href")).toBe("#pr-12");
    const buttons = all(root, "button.block-activity-feed__link");
    expect(buttons).toHaveLength(2);
    press(buttons[0]!);
    expect(onItemActivate).toHaveBeenCalledWith("b");
  });

  it("counts unread items, and marks all read, moving focus to the title", async () => {
    const onMarkAllRead = vi.fn();
    const props = $state({
      title: "Activity",
      items: FEED,
      unreadCount: 1,
      markAllReadLabel: "Mark all read",
      onMarkAllRead,
    });
    const root = render(ActivityFeed, props);
    expect(text(root.querySelector(".block-activity-feed__count"))).toContain("1");
    press(
      root.querySelector(
        ".block-activity-feed__mark-read button, button.block-activity-feed__mark-read",
      )!,
    );
    expect(onMarkAllRead).toHaveBeenCalledOnce();
    props.unreadCount = 0;
    props.items = FEED.map((item) => ({ ...item, unread: false }));
    flushSync();
    await settle();
    expect(root.querySelector(".block-activity-feed__count")).toBeNull();
    expect(root.contains(document.activeElement)).toBe(true);
  });
});

// ── CommentThread ───────────────────────────────────────────────────────────

describe("CommentThread", () => {
  const field = (root: ParentNode) =>
    root.querySelector<HTMLTextAreaElement>(
      ".block-comment-thread__composer:not(.block-comment-thread__composer--reply) textarea",
    )!;
  const replyField = (root: ParentNode) =>
    root.querySelector<HTMLTextAreaElement>(".block-comment-thread__composer--reply textarea");

  it("renders comments and their replies, named by its title", () => {
    const root = render(CommentThread, {
      title: "Comments",
      comments: COMMENTS,
      composer: COMPOSER,
    });
    expect(root.className).toBe("block-comment-thread");
    expectNamedBy(root, "Comments");
    expect(all(root, ".block-comment-thread__comment")).toHaveLength(3);
    expect(all(root, ".block-comment-thread__comment--reply")).toHaveLength(1);
    expect(text(root.querySelector(".block-comment-thread__badge"))).toBe("Author");
    expect(text(root.querySelector(".block-comment-thread__edited"))).toBe("edited");
  });

  it("takes a heading level, `as`, a class and a count", () => {
    const root = render(CommentThread, {
      title: "Comments",
      comments: COMMENTS,
      composer: COMPOSER,
      headingLevel: 4,
      as: "div",
      class: "mine",
      countLabel: "3 comments",
    });
    expect(root.tagName).toBe("DIV");
    expect(root.classList).toContain("mine");
    expect(root.querySelector("h4")).not.toBeNull();
    expect(text(root.querySelector(".block-comment-thread__count"))).toBe("3 comments");
  });

  it("names itself when given `aria-label`", () => {
    expectSelfNamed(CommentThread, { title: "Comments", comments: COMMENTS, composer: COMPOSER });
  });

  it("renders the empty and signed-out slots in place of the list and the composer", () => {
    const root = render(CommentThread, {
      title: "Comments",
      comments: [],
      composer: COMPOSER,
      empty: slot("empty"),
      signedOut: slot("signedOut"),
    });
    expect(slotted(root, "empty")).not.toBeNull();
    expect(slotted(root, "signedOut")).not.toBeNull();
    expect(root.querySelector("form")).toBeNull();
  });

  it("posts a comment and clears its field once the post lands", async () => {
    const onCommentSubmit = vi.fn();
    const props = $state({
      title: "Comments",
      comments: COMMENTS,
      composer: COMPOSER,
      onCommentSubmit,
      currentUser: VINNY,
      status: "idle" as "idle" | "submitting" | "error",
    });
    const root = render(CommentThread, props);
    type(field(root), "New one");
    press(buttonNamed(root, "Post")!);
    expect(onCommentSubmit).toHaveBeenCalledWith({ body: "New one" });
    props.status = "submitting";
    flushSync();
    props.status = "idle";
    props.comments = [...COMMENTS, { id: "c3", author: VINNY, body: "New one", date: "now" }];
    flushSync();
    await settle();
    expect(field(root).value).toBe("");
  });

  it("keeps the draft and shows the error when a post fails", async () => {
    // The caller marks the thread sending as it is handed the comment, then failed.
    const props = $state({
      title: "Comments",
      comments: COMMENTS,
      composer: COMPOSER,
      onCommentSubmit: () => (props.status = "submitting"),
      currentUser: VINNY,
      status: "idle" as "idle" | "submitting" | "error",
      errorMessage: "Couldn't post",
    });
    const root = render(CommentThread, props);
    type(field(root), "Draft");
    press(buttonNamed(root, "Post")!);
    props.status = "error";
    flushSync();
    await settle();
    expect(field(root).value).toBe("Draft");
    expect(root.textContent).toContain("Couldn't post");
  });

  it("opens a reply composer under a comment, posting with its parent's id", async () => {
    const onCommentSubmit = vi.fn();
    const root = render(CommentThread, {
      title: "Comments",
      comments: COMMENTS,
      composer: COMPOSER,
      replyComposer: { label: "Reply", submitLabel: "Reply", cancelLabel: "Cancel" },
      replyLabel: "Reply",
      onCommentSubmit,
      currentUser: VINNY,
    });
    const reply = root.querySelector<HTMLElement>(".block-comment-thread__reply")!;
    expect(replyField(root)).toBeNull();
    press(reply);
    await settle();
    expect(document.activeElement).toBe(replyField(root));
    // Cancel closes it, focus back on Reply.
    press(buttonNamed(root, "Cancel")!);
    await settle();
    expect(replyField(root)).toBeNull();
    expect(document.activeElement).toBe(reply);
    // Sent, by a caller that never marks it sending, it is done at once.
    press(reply);
    await settle();
    type(replyField(root)!, "Me too");
    press(root.querySelector(".block-comment-thread__composer--reply button[type=submit]")!);
    expect(onCommentSubmit).toHaveBeenCalledWith({ body: "Me too", parentId: "c1" });
    await settle();
    expect(replyField(root)).toBeNull();
  });

  it("names delete buttons by author, reports a delete and moves focus to the next comment", async () => {
    const onCommentDelete = vi.fn();
    const props = $state({
      title: "Comments",
      comments: COMMENTS,
      composer: COMPOSER,
      deleteLabel: "Delete",
      onCommentDelete,
    });
    const root = render(CommentThread, props);
    const remove = buttonNamed(root, "Delete comment by Vinny Rossi")!;
    expect(remove).toBeDefined();
    press(remove);
    expect(onCommentDelete).toHaveBeenCalledWith("c1");
    props.comments = COMMENTS.slice(1);
    flushSync();
    await settle();
    expect(root.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(document.body);
  });

  it("counts characters left against `maxLength`, empty at first", () => {
    const root = render(CommentThread, {
      title: "Comments",
      comments: COMMENTS,
      composer: COMPOSER,
      maxLength: 20,
      remainingLabel: "{count} left",
    });
    expect(field(root).getAttribute("maxlength")).toBe("20");
    type(field(root), "Hello");
    expect(root.textContent).toContain("15 left");
  });
});

// ── ChatPanel ───────────────────────────────────────────────────────────────

describe("ChatPanel", () => {
  const base = {
    title: "Messages",
    conversations: CONVERSATIONS,
    messages: MESSAGES,
    composer: CHAT,
    defaultConversationId: "c1",
  };

  it("renders a split layout by default, named by its title", () => {
    const root = render(ChatPanel, base);
    expect(root.className).toBe("block-chat-panel block-chat-panel--split");
    expectNamedBy(root, "Messages");
    expect(all(root, ".block-chat-panel__conversation")).toHaveLength(2);
    expect(
      root.querySelector('[data-conversation-id="c1"] button')?.getAttribute("aria-current"),
    ).toBe("true");
    expect(all(root, "[data-message-id]")).toHaveLength(3);
  });

  it("takes the single layout, an aside, `as` and a class", () => {
    const root = render(ChatPanel, {
      ...base,
      conversations: undefined,
      layout: "single",
      as: "div",
      class: "mine",
    });
    expect(root.tagName).toBe("DIV");
    expect(root.className).toBe("block-chat-panel block-chat-panel--single mine");
    expect(root.querySelector(".block-chat-panel__conversations")).toBeNull();
    unmount(app!);
    // An aside sits beside a split layout's thread only.
    const split = render(ChatPanel, { ...base, aside: slot("aside") });
    expect(split.classList).toContain("block-chat-panel--aside");
    expect(slotted(split, "aside")).not.toBeNull();
  });

  it("names itself when given `aria-label`", () => {
    expectSelfNamed(ChatPanel, base);
  });

  it("says a conversation's unread count in words", () => {
    const root = render(ChatPanel, { ...base, unreadCountLabel: "{count} unread" });
    expect(text(root.querySelector(".block-chat-panel__unread .block-chat-panel__sr"))).toBe(
      "2 unread",
    );
  });

  it("renders a per-message snippet only for the messages that ask for it", () => {
    const root = render(ChatPanel, {
      ...base,
      messageContent: itemSlot<ChatPanelMessage>("content", (m) => m.id),
      messageActions: itemSlot<ChatPanelMessage>("actions", (m) => m.id),
    });
    expect(all(root, '[data-slot="content"]').map(text)).toEqual(["m2"]);
    expect(all(root, '[data-slot="actions"]')).toHaveLength(0);
  });

  it("renders the empty slots when there is nothing to show", () => {
    const root = render(ChatPanel, {
      ...base,
      conversations: [],
      messages: [],
      defaultConversationId: undefined,
      emptyConversations: slot("emptyConversations"),
      emptyMessages: slot("emptyMessages"),
    });
    expect(slotted(root, "emptyConversations")).not.toBeNull();
    expect(slotted(root, "emptyMessages")).not.toBeNull();
  });

  it("reports choosing a conversation", () => {
    const onConversationChange = vi.fn();
    const root = render(ChatPanel, { ...base, onConversationChange });
    press(root.querySelector('[data-conversation-id="c2"] button')!);
    expect(onConversationChange).toHaveBeenCalledWith("c2");
    expect(
      root.querySelector('[data-conversation-id="c2"] button')?.getAttribute("aria-current"),
    ).toBe("true");
  });

  it("sends a suggestion, and the error is an alert empty until set", () => {
    const onMessageSend = vi.fn();
    const props = $state({
      ...base,
      onMessageSend,
      suggestions: [{ id: "s1", label: "Say hi", text: "Hi!" }],
      suggestionsLabel: "Suggestions",
      errorMessage: "Failed",
      status: "idle" as "idle" | "error",
    });
    const root = render(ChatPanel, props);
    const alert = root.querySelector(".block-chat-panel__error")!;
    expect(alert.getAttribute("role")).toBe("alert");
    expect(text(alert)).toBe("");
    press(root.querySelector(".block-chat-panel__suggestion")!);
    expect(onMessageSend).toHaveBeenCalledWith("Hi!");
    props.status = "error";
    flushSync();
    expect(text(alert)).toBe("Failed");
  });

  it("shows the typing line and the disabled note", () => {
    const root = render(ChatPanel, {
      ...base,
      typing: { label: "Vinny is typing" },
      disabled: true,
      disabledNote: "Read only",
    });
    expect(text(root.querySelector(".block-chat-panel__typing"))).toContain("Vinny is typing");
    expect(text(root.querySelector(".block-chat-panel__note"))).toBe("Read only");
  });
});

// ── KanbanBoard ─────────────────────────────────────────────────────────────

describe("KanbanBoard", () => {
  const moveButton = (root: ParentNode, card: string) =>
    root.querySelector<HTMLButtonElement>(`[data-kanban-move="${card}"]`)!;

  it("renders its columns as regions named by title and count", () => {
    const root = render(KanbanBoard, { title: "Board", columns: COLUMNS });
    expect(root.className).toBe("block-kanban-board");
    expectNamedBy(root, "Board");
    const columns = all(root, ".block-kanban-board__column");
    expect(columns).toHaveLength(3);
    const ids = columns[0]!.getAttribute("aria-labelledby")!.split(" ");
    expect(ids.map((id) => text(document.getElementById(id)))[0]).toBe("To do");
    expect(all(root, "[data-kanban-card]")).toHaveLength(3);
  });

  it("takes read-only, a heading level, `as` and a class", () => {
    const root = render(KanbanBoard, {
      title: "Board",
      columns: COLUMNS,
      readOnly: true,
      headingLevel: 3,
      as: "div",
      class: "mine",
    });
    expect(root.tagName).toBe("DIV");
    expect(root.classList).toContain("block-kanban-board--read-only");
    expect(root.classList).toContain("mine");
    expect(root.querySelector("h3")).not.toBeNull();
    expect(root.querySelector("[data-kanban-move]")).toBeNull();
    expect(root.querySelector('[draggable="true"]')).toBeNull();
  });

  it("names itself when given `aria-label`", () => {
    expectSelfNamed(KanbanBoard, { title: "Board", columns: COLUMNS });
  });

  it("calls the per-card and per-column snippets for each, and the board slots", () => {
    const root = render(KanbanBoard, {
      title: "Board",
      columns: COLUMNS,
      actions: slot("actions"),
      emptyColumn: slot("emptyColumn"),
      cardContent: itemSlot<any>("card", (card) => card.id),
      columnActions: itemSlot<any>("columnActions", (column) => column.id),
      columnFooter: itemSlot<any>("columnFooter", (column) => column.id),
    });
    expect(all(root, '[data-slot="card"]').map(text)).toEqual(["k1", "k2", "k3"]);
    expect(all(root, '[data-slot="columnActions"]').map(text)).toEqual(["todo", "doing", "done"]);
    expect(all(root, '[data-slot="columnFooter"]')).toHaveLength(3);
    expect(slotted(root, "actions")).not.toBeNull();
    expect(all(root, '[data-slot="emptyColumn"]')).toHaveLength(1);
  });

  it("links a card with an href and reports activating the others", () => {
    const onCardActivate = vi.fn();
    const root = render(KanbanBoard, { title: "Board", columns: COLUMNS, onCardActivate });
    expect(root.querySelector("a.block-kanban-board__card-link")?.getAttribute("href")).toBe("#k2");
    press(root.querySelector("button.block-kanban-board__card-link")!);
    expect(onCardActivate).toHaveBeenCalledWith("k1");
  });

  it("renders the Move menu's items only while it is open", async () => {
    const root = render(KanbanBoard, { title: "Board", columns: COLUMNS, onCardMove: vi.fn() });
    expect(document.querySelector('[data-part="item"]')).toBeNull();
    const button = moveButton(root, "k1");
    expect(button.getAttribute("aria-label")).toBe("Move Write spec");
    press(button);
    await settle();
    const items = all(document, '[data-scope="menu"][data-part="item"]').map(text);
    expect(items).toContain("Move to Doing");
  });

  it("announces a move and focuses the moved card's Move button", async () => {
    const props = $state({
      title: "Board",
      columns: COLUMNS,
      onCardMove: vi.fn(),
      movedLabel: "Moved {title} to {column}",
    });
    const root = render(KanbanBoard, props);
    const status = root.querySelector(".block-kanban-board__status")!;
    expect(text(status)).toBe("");
    press(moveButton(root, "k1"));
    await settle();
    const item = all(document, '[data-scope="menu"][data-part="item"]').find(
      (el) => text(el) === "Move to Doing",
    ) as HTMLElement;
    item.click();
    flushSync();
    await settle();
    expect(props.onCardMove).toHaveBeenCalledWith(
      expect.objectContaining({ cardId: "k1", fromColumnId: "todo", toColumnId: "doing" }),
    );
    props.columns = [
      { ...COLUMNS[0]!, cards: [COLUMNS[0]!.cards[1]!] },
      { ...COLUMNS[1]!, cards: [COLUMNS[0]!.cards[0]!, ...COLUMNS[1]!.cards] },
      COLUMNS[2]!,
    ];
    flushSync();
    await settle();
    expect(text(status)).toBe("Moved Write spec to Doing");
    expect(document.activeElement).toBe(moveButton(root, "k1"));
  });

  it("is dragged with HTML drag and drop, marking where a card would land", () => {
    const onCardMove = vi.fn();
    const root = render(KanbanBoard, { title: "Board", columns: COLUMNS, onCardMove });
    const card = root.querySelector('[data-kanban-card="k1"]')!;
    expect(card.getAttribute("draggable")).toBe("true");
    const data = { setData() {}, getData: () => "k1", effectAllowed: "", dropEffect: "" };
    const fire = (el: Element, name: string) => {
      const event = new Event(name, { bubbles: true, cancelable: true });
      Object.assign(event, { dataTransfer: data, clientY: 0 });
      el.dispatchEvent(event);
      flushSync();
    };
    fire(card, "dragstart");
    const doing = all(root, ".block-kanban-board__column")[1]!;
    fire(doing, "dragover");
    expect(doing.hasAttribute("data-drop-target")).toBe(true);
    fire(doing, "drop");
    expect(onCardMove).toHaveBeenCalledWith(
      expect.objectContaining({ cardId: "k1", toColumnId: "doing" }),
    );
    fire(card, "dragend");
    expect(root.querySelector("[data-drop-target]")).toBeNull();
  });
});

// ── TodoList ────────────────────────────────────────────────────────────────

describe("TodoList", () => {
  const base = { title: "Tasks", items: TODOS, filterLabels: FILTER_LABELS };
  const rows = (root: ParentNode) => all(root, ".block-todo-list__item").map(text);
  const segment = (root: ParentNode, value: string) =>
    root.querySelector<HTMLElement>(`[data-part="item"][data-value="${value}"]`) ??
    all(root, ".block-todo-list__filter label, .block-todo-list__filter button").find(
      (el) => text(el) === (FILTER_LABELS as Record<string, string>)[value],
    )!;

  it("renders its tasks, named by its title", () => {
    const root = render(TodoList, base);
    expect(root.className).toBe("block-todo-list");
    expectNamedBy(root, "Tasks");
    expect(rows(root)).toHaveLength(3);
    expect(text(root.querySelector(".block-todo-list__status"))).toBe("");
  });

  it("takes a heading level, `as`, a class and a description", () => {
    const root = render(TodoList, {
      ...base,
      headingLevel: 3,
      as: "div",
      class: "mine",
      description: "Today",
    });
    expect(root.tagName).toBe("DIV");
    expect(root.classList).toContain("mine");
    expect(root.querySelector("h3")).not.toBeNull();
    expect(text(root.querySelector(".block-todo-list__description"))).toBe("Today");
  });

  it("names itself when given `aria-label`", () => {
    expectSelfNamed(TodoList, base);
  });

  it("filters to the tasks still to do or done", () => {
    const onFilterChange = vi.fn();
    const root = render(TodoList, { ...base, defaultFilter: "active", onFilterChange });
    expect(rows(root).join()).not.toContain("Walk dog");
    press(segment(root, "completed"));
    expect(onFilterChange).toHaveBeenCalledWith("completed");
    expect(rows(root).join()).toContain("Walk dog");
    expect(rows(root)).toHaveLength(1);
  });

  it("holds a filter it is given, whatever is picked", () => {
    // A caller that holds the filter binds it and ignores what is written.
    const root = render(TodoList, {
      ...base,
      get filter() {
        return "active" as const;
      },
      set filter(_: TodoListFilter | undefined) {},
      onFilterChange: vi.fn(),
    });
    press(segment(root, "completed"));
    expect(rows(root).join()).not.toContain("Walk dog");
  });

  it("renders the empty slots", () => {
    const bare = render(TodoList, { ...base, items: [], empty: slot("empty") });
    expect(slotted(bare, "empty")).not.toBeNull();
    unmount(app!);
    const filtered = render(TodoList, {
      ...base,
      items: [TODOS[0]!],
      defaultFilter: "completed",
      emptyFiltered: slot("emptyFiltered"),
    });
    expect(slotted(filtered, "emptyFiltered")).not.toBeNull();
  });

  it("adds a task, keeps focus in the field and clears it", () => {
    const onItemAdd = vi.fn();
    const root = render(TodoList, {
      ...base,
      add: { label: "New task", submitLabel: "Add" },
      onItemAdd,
    });
    const input = root.querySelector<HTMLInputElement>(".block-todo-list__add input")!;
    type(input, "Write tests");
    root
      .querySelector("form")!
      .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    flushSync();
    expect(onItemAdd).toHaveBeenCalledWith("Write tests");
    expect(input.value).toBe("");
    expect(document.activeElement).toBe(input);
  });

  it("reports ticking a task off, a microtask after the Checkbox's own change", async () => {
    const onItemCheckedChange = vi.fn();
    const root = render(TodoList, { ...base, onItemCheckedChange });
    const box = root.querySelector<HTMLElement>(
      '.block-todo-list__item [data-part="control"], .block-todo-list__item input[type=checkbox]',
    )!;
    press(box);
    await settle();
    expect(onItemCheckedChange).toHaveBeenCalledWith("t1", true);
  });

  it("keeps each box on its task's state when the page takes every tick (#373)", async () => {
    // The page updates its tasks only once TodoList has reported the tick, a
    // microtask after the Checkbox's change. The box used to keep its native
    // input on the old state while it showed the new one, so it ran a click
    // behind: the second click reported the first one's answer again.
    const ticks: [string, boolean][] = [];
    render(TodoTicks, { todos: TODOS, onTick: (id, completed) => ticks.push([id, completed]) });
    const row = () => target!.querySelector<HTMLElement>('[data-todo-id="t1"]')!;
    const shown = () => ({
      box: row().querySelector('[data-part="root"]')!.getAttribute("data-state"),
      done: row().hasAttribute("data-completed"),
      input: row().querySelector<HTMLInputElement>("input[type=checkbox]")!.checked,
    });
    const start = shown().done;
    const expected = [!start, start, !start];
    for (const completed of expected) {
      row().querySelector<HTMLInputElement>("input[type=checkbox]")!.click();
      await settle();
      await settle();
      expect(shown()).toEqual({
        box: completed ? "checked" : "unchecked",
        done: completed,
        input: completed,
      });
    }
    expect(ticks).toEqual(expected.map((completed) => ["t1", completed]));
  });

  it("removes a task by its named button and clears the completed ones", () => {
    const onItemRemove = vi.fn();
    const onClearCompleted = vi.fn();
    const root = render(TodoList, {
      ...base,
      onItemRemove,
      onClearCompleted,
      clearCompletedLabel: "Clear done",
      remainingLabel: "{count} left",
    });
    press(buttonNamed(root, "Remove Buy milk")!);
    expect(onItemRemove).toHaveBeenCalledWith("t1");
    press(buttonNamed(root, "Clear done")!);
    expect(onClearCompleted).toHaveBeenCalledOnce();
    expect(text(root.querySelector(".block-todo-list__remaining"))).toBe("2 left");
  });

  it("says the status after it changes, never on the first render", () => {
    const props = $state({ ...base, statusLabel: "Saved" });
    const root = render(TodoList, props);
    const status = root.querySelector(".block-todo-list__status")!;
    expect(text(status)).toBe("");
    props.statusLabel = "Added";
    flushSync();
    expect(text(status)).toBe("Added");
  });
});

// ── EventCalendar ───────────────────────────────────────────────────────────

describe("EventCalendar", () => {
  it("renders a month by default, named by its title", () => {
    const root = render(EventCalendar, CALENDAR);
    expect(root.className).toBe("block-event-calendar block-event-calendar--month");
    expectNamedBy(root, "Calendar");
    expect(root.querySelector("table.block-event-calendar__month")).not.toBeNull();
    expect(text(root.querySelector(".block-event-calendar__range"))).toBe("2026-03");
    expect(text(root.querySelector(".block-event-calendar__status"))).toBe("");
    // Three a day at most by default: the fourth on the 11th folds into More.
    expect(all(root, ".block-event-calendar__event")).toHaveLength(4);
    expect(text(root.querySelector(".block-event-calendar__more"))).toMatch(/^1 /);
  });

  it.each(["week", "day", "agenda"] as const)("renders the %s view", (view) => {
    const root = render(EventCalendar, { ...CALENDAR, defaultView: view });
    expect(root.classList).toContain(`block-event-calendar--${view}`);
    if (view === "agenda")
      expect(root.querySelector(".block-event-calendar__agenda")).not.toBeNull();
    else expect(root.querySelector(".block-event-calendar__grid")).not.toBeNull();
  });

  it("takes a heading level, `as` and a class, and names itself when given `aria-label`", () => {
    const root = render(EventCalendar, { ...CALENDAR, headingLevel: 3, as: "div", class: "mine" });
    expect(root.tagName).toBe("DIV");
    expect(root.classList).toContain("mine");
    expect(root.querySelector("h3")).not.toBeNull();
    unmount(app!);
    expectSelfNamed(EventCalendar, CALENDAR);
  });

  it("offers a switch only for more than one view", () => {
    const root = render(EventCalendar, { ...CALENDAR, views: ["month"] });
    expect(root.querySelector(".block-event-calendar__views")).toBeNull();
  });

  it("reports the range on mount and after each move, announcing it then", () => {
    const onRangeChange = vi.fn();
    const onDateChange = vi.fn();
    const root = render(EventCalendar, { ...CALENDAR, onRangeChange, onDateChange });
    expect(onRangeChange).toHaveBeenCalledTimes(1);
    expect(onRangeChange.mock.calls[0]![0]).toMatchObject({ view: "month", date: "2026-03-11" });
    press(buttonNamed(root, "Next")!);
    expect(onDateChange).toHaveBeenCalledWith("2026-04-11");
    expect(onRangeChange).toHaveBeenCalledTimes(2);
    expect(text(root.querySelector(".block-event-calendar__status"))).toBe("2026-04");
  });

  it("goes to today, and holds a date it is given", () => {
    const onDateChange = vi.fn();
    // A caller that holds the date binds it and ignores what is written.
    const root = render(EventCalendar, {
      ...CALENDAR,
      get date() {
        return "2026-03-11";
      },
      set date(_: string | undefined) {},
      today: "2026-05-02",
      todayLabel: "Today",
      onDateChange,
    });
    press(buttonNamed(root, "Today")!);
    expect(onDateChange).toHaveBeenCalledWith("2026-05-02");
    expect(text(root.querySelector(".block-event-calendar__range"))).toBe("2026-03");
  });

  it("reports activating events and slots, as buttons only when listened for", () => {
    const bare = render(EventCalendar, CALENDAR);
    expect(bare.querySelector("button.block-event-calendar__event")).toBeNull();
    unmount(app!);
    const onEventActivate = vi.fn();
    const onSlotActivate = vi.fn();
    const root = render(EventCalendar, { ...CALENDAR, onEventActivate, onSlotActivate });
    press(root.querySelector("button.block-event-calendar__event")!);
    expect(onEventActivate).toHaveBeenCalledWith("e1");
    press(root.querySelector("button.block-event-calendar__day")!);
    expect(onSlotActivate).toHaveBeenCalledOnce();
  });

  it("draws `eventContent` for every event", () => {
    const root = render(EventCalendar, {
      ...CALENDAR,
      eventContent: itemSlot<EventCalendarEvent>("event", (event) => event.id),
    });
    expect(all(root, '[data-slot="event"]')).toHaveLength(4);
  });

  it("folds a day's overflow into More, which opens that day and moves focus to the range", async () => {
    const root = render(EventCalendar, {
      ...CALENDAR,
      maxEventsPerDay: 2,
      moreLabel: "{count} more",
    });
    const more = root.querySelector(".block-event-calendar__more")!;
    expect(text(more)).toContain("2 more");
    press(more);
    await settle();
    expect(root.classList).toContain("block-event-calendar--day");
    expect(document.activeElement).toBe(root.querySelector(".block-event-calendar__range"));
  });

  it("renders an actions slot when given", () => {
    const root = render(EventCalendar, { ...CALENDAR, actions: slot("actions") });
    expect(slotted(root, "actions")).not.toBeNull();
  });
});

// ── OnboardingChecklist ─────────────────────────────────────────────────────

describe("OnboardingChecklist", () => {
  it("renders a collapsible card with progress, named by its title", () => {
    const root = render(OnboardingChecklist, CHECKLIST);
    expect(root.className).toBe(
      "block-onboarding-checklist block-onboarding-checklist--collapsible",
    );
    expectNamedBy(root, "Get started");
    expect(root.querySelector("h3 button.block-onboarding-checklist__toggle")).not.toBeNull();
    expect(root.textContent).toContain("1 of 4 done");
    expect(all(root, ".block-onboarding-checklist__task")).toHaveLength(4);
  });

  it("takes non-collapsible, complete, a heading level, `as` and a class", () => {
    const root = render(OnboardingChecklist, {
      ...CHECKLIST,
      tasks: TASKS.map((task) => ({ ...task, completed: true })),
      collapsible: false,
      headingLevel: 2,
      as: "div",
      class: "mine",
      complete: slot("complete"),
    });
    expect(root.tagName).toBe("DIV");
    expect(root.className).toBe(
      "block-onboarding-checklist block-onboarding-checklist--complete mine",
    );
    expect(root.querySelector("h2 button")).toBeNull();
    expect(slotted(root, "complete")).not.toBeNull();
    expect(root.querySelector(".block-onboarding-checklist__tasks")).toBeNull();
  });

  it("names itself when given `aria-label`", () => {
    expectSelfNamed(OnboardingChecklist, CHECKLIST);
  });

  it("opens the first unfinished task and lets another be opened instead", async () => {
    const root = render(OnboardingChecklist, CHECKLIST);
    await settle();
    const toggles = all(root, ".block-onboarding-checklist__task-toggle");
    expect(toggles.map((el) => el.getAttribute("aria-expanded"))).toEqual([
      "false",
      "true",
      "false",
    ]);
    press(toggles[0]!);
    // zag closes the second a frame after the first opens.
    await vi.waitFor(() =>
      expect(toggles.map((el) => el.getAttribute("aria-expanded"))).toEqual([
        "true",
        "false",
        "false",
      ]),
    );
  });

  it("shows every task's detail when not expanding one, and reports actions and ticks", () => {
    const onTaskAction = vi.fn();
    const onTaskCheckedChange = vi.fn();
    const root = render(OnboardingChecklist, {
      ...CHECKLIST,
      expandFirstIncomplete: false,
      onTaskAction,
      onTaskCheckedChange,
    });
    expect(root.querySelector(".block-onboarding-checklist__task-toggle")).toBeNull();
    expect(root.querySelector('a[href="#new"]')).not.toBeNull();
    press(buttonNamed(root, "Invite")!);
    expect(onTaskAction).toHaveBeenCalledWith("invite");
    const box = root.querySelector<HTMLElement>(
      '.block-onboarding-checklist__checkbox [data-part="control"], .block-onboarding-checklist__checkbox input',
    )!;
    press(box);
    expect(onTaskCheckedChange).toHaveBeenCalledWith("guide", true);
  });

  it("folds away, reports it, and dismisses", async () => {
    const onOpenChange = vi.fn();
    const onDismiss = vi.fn();
    const root = render(OnboardingChecklist, {
      ...CHECKLIST,
      onOpenChange,
      dismissLabel: "Dismiss",
      onDismiss,
      footer: slot("footer"),
    });
    expect(slotted(root, "footer")).not.toBeNull();
    const toggle = root.querySelector(".block-onboarding-checklist__toggle")!;
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    press(toggle);
    await settle();
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    press(buttonNamed(root, "Dismiss")!);
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("starts closed with `defaultOpen` false, or a held `open`", () => {
    const root = render(OnboardingChecklist, { ...CHECKLIST, open: false });
    expect(
      root.querySelector(".block-onboarding-checklist__toggle")!.getAttribute("aria-expanded"),
    ).toBe("false");
  });
});

// ── Bound state and links ───────────────────────────────────────────────────

describe("bound state", () => {
  const bound = (name: string) => text(document.querySelector(`[data-bound="${name}"]`));
  const set = (name: string) => press(document.querySelector(`[data-set="${name}"]`)!);

  it("reads and writes each block's bindable state", async () => {
    target = document.createElement("div");
    document.body.appendChild(target);
    app = mount(CollabBound, {
      target,
      props: {
        conversations: CONVERSATIONS,
        todos: TODOS,
        events: EVENTS,
        tasks: TASKS,
        formats: FORMATS,
      },
    });
    flushSync();
    await settle();
    const chat = target.querySelector(".block-chat-panel")!;
    const todo = target.querySelector(".block-todo-list")!;
    const calendar = target.querySelector(".block-event-calendar")!;
    const checklist = target.querySelector(".block-onboarding-checklist")!;

    // The caller's values reach the blocks.
    expect(
      chat.querySelector('[data-conversation-id="c1"] button')?.getAttribute("aria-current"),
    ).toBe("true");
    expect(chat.querySelector("textarea")?.value).toBe("Hello");
    expect(all(todo, ".block-todo-list__item")).toHaveLength(2);
    expect(calendar.classList).toContain("block-event-calendar--week");

    // The blocks write them back.
    press(chat.querySelector('[data-conversation-id="c2"] button')!);
    expect(bound("conversationId")).toBe("c2");
    type(chat.querySelector("textarea")!, "Typed");
    expect(bound("draft")).toBe("Typed");
    press(buttonNamed(calendar, "Next")!);
    expect(bound("date")).toBe("2026-03-18");
    press(checklist.querySelector(".block-onboarding-checklist__toggle")!);
    await settle();
    expect(bound("open")).toBe("false");

    // And the caller's own changes reach them again.
    set("filter");
    expect(all(todo, ".block-todo-list__item").map(text).join()).toContain("Walk dog");
    set("view");
    expect(calendar.classList).toContain("block-event-calendar--agenda");
    set("date");
    expect(bound("date")).toBe("2026-04-01");
    set("draft");
    expect(chat.querySelector("textarea")?.value).toBe("Set");
  });
});

describe("links", () => {
  it("renders every link through the `link` snippet, as a router's would", () => {
    const onLink = vi.fn();
    target = document.createElement("div");
    document.body.appendChild(target);
    app = mount(CollabLinkOverride, {
      target,
      props: { items: FEED, columns: COLUMNS, tasks: TASKS, onLink },
    });
    flushSync();
    const routed = all(target, "a[data-router]").map((a) => a.getAttribute("href"));
    expect(routed).toEqual(["#routed-pr-12", "#routed-k2", "#routed-new"]);
    for (const a of all(target, "a[data-router]")) press(a);
    expect(onLink.mock.calls).toEqual([["#pr-12"], ["#k2"], ["#new"]]);
  });
});

// ── Hydration ───────────────────────────────────────────────────────────────

describe("hydration", () => {
  type Spec = { html: string } | { field: string };
  const SLOT = (name: string): Spec => ({ html: `<p data-slot="${name}">${name}</p>` });
  const CASES: {
    name: string;
    block: string;
    component: Component<any>;
    props: Record<string, unknown>;
    snippets?: Record<string, Spec>;
  }[] = [
    {
      name: "ActivityFeed",
      block: "ActivityFeed",
      component: ActivityFeed,
      props: { title: "Activity", groups: GROUPS, unreadCount: 1, markAllReadLabel: "Mark read" },
      snippets: { actions: SLOT("actions"), footer: SLOT("footer") },
    },
    {
      name: "CommentThread",
      block: "CommentThread",
      component: CommentThread,
      props: {
        title: "Comments",
        comments: COMMENTS,
        composer: COMPOSER,
        currentUser: VINNY,
        maxLength: 200,
        allowReplies: true,
      },
    },
    {
      name: "ChatPanel",
      block: "ChatPanel",
      component: ChatPanel,
      props: {
        title: "Messages",
        conversations: CONVERSATIONS,
        messages: MESSAGES,
        composer: CHAT,
        defaultConversationId: "c1",
        defaultDraft: "Draft",
        typing: { label: "Typing" },
      },
      snippets: { messageContent: { field: "text" }, threadActions: SLOT("threadActions") },
    },
    {
      name: "KanbanBoard",
      block: "KanbanBoard",
      component: KanbanBoard,
      props: { title: "Board", columns: COLUMNS },
      snippets: { cardContent: { field: "id" }, emptyColumn: SLOT("emptyColumn") },
    },
    {
      name: "TodoList",
      block: "TodoList",
      component: TodoList,
      props: {
        title: "Tasks",
        items: TODOS,
        filterLabels: FILTER_LABELS,
        add: { label: "New", submitLabel: "Add" },
        statusLabel: "Saved",
      },
    },
    {
      name: "EventCalendar, month",
      block: "EventCalendar",
      component: EventCalendar,
      props: { ...CALENDAR, today: "2026-03-11", todayLabel: "Today", maxEventsPerDay: 2 },
    },
    {
      name: "EventCalendar, week",
      block: "EventCalendar",
      component: EventCalendar,
      props: { ...CALENDAR, defaultView: "week", now: "10:30", today: "2026-03-11" },
    },
    {
      name: "OnboardingChecklist",
      block: "OnboardingChecklist",
      component: OnboardingChecklist,
      props: { ...CHECKLIST, dismissLabel: "Dismiss" },
      snippets: { footer: SLOT("footer") },
    },
  ];
  const ROOT = "[aria-labelledby]";

  /** The format functions can't cross into the child process; they are rebuilt there. */
  const serverProps = (props: Record<string, unknown>) =>
    Object.fromEntries(Object.entries(props).filter(([, value]) => typeof value !== "function"));

  let bodies: string[] = [];
  beforeAll(() => {
    const json = execFileSync(
      process.execPath,
      [
        "src/lib/ssr-render.fixture.mjs",
        JSON.stringify(
          CASES.map(({ component: _c, name: _n, props, ...rest }) => ({
            ...rest,
            props: serverProps(props),
            calendarFormats: rest.block === "EventCalendar",
          })),
        ),
      ],
      { cwd: process.cwd(), encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
    );
    bodies = JSON.parse(json);
  }, 120_000);

  const body = (name: string) => bodies[CASES.findIndex((entry) => entry.name === name)]!;

  const clientSnippets = (snippets: Record<string, Spec> = {}) =>
    Object.fromEntries(
      Object.entries(snippets).map(([name, spec]) => [
        name,
        createRawSnippet((item: () => Record<string, unknown>) => ({
          render: () => ("html" in spec ? spec.html : `<i>${item()[spec.field]}</i>`),
        })),
      ]),
    );

  /** Markup less what zag rewrites once its machine starts: inline styles and `data-ssr`. */
  const normalized = (html: string) => {
    const scratch = document.createElement("div");
    scratch.innerHTML = strip(html);
    for (const el of scratch.querySelectorAll("[style], [data-ssr]")) {
      el.removeAttribute("style");
      el.removeAttribute("data-ssr");
    }
    // The server writes a textarea's value as its text; the client sets `value`.
    for (const el of scratch.querySelectorAll("textarea")) el.textContent = "";
    return scratch.innerHTML;
  };

  async function hydrated(name: string, extra: Record<string, unknown> = {}) {
    const { component, props, snippets } = CASES.find((entry) => entry.name === name)!;
    target = document.createElement("div");
    target.innerHTML = body(name);
    document.body.appendChild(target);
    const before = target.innerHTML;
    const root = target.querySelector<HTMLElement>(ROOT);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      app = hydrate(component, {
        target,
        props: { ...props, ...clientSnippets(snippets), ...extra },
      });
      flushSync();
      await settle();
      const unregistered = /no icon set registered/;
      expect(warn.mock.calls.map(String).filter((call) => !unregistered.test(call))).toEqual([]);
      expect(error.mock.calls.map(String)).toEqual([]);
    } finally {
      warn.mockRestore();
      error.mockRestore();
    }
    // Adopted, not rebuilt.
    expect(target.querySelector(ROOT)).toBe(root);
    return { root: root!, before };
  }

  it.each(CASES.map((entry) => entry.name))(
    "hydrates %s's server markup without a mismatch, adopting its elements",
    async (name) => {
      const { before } = await hydrated(name);
      expect(normalized(target!.innerHTML)).toBe(normalized(before));
    },
  );

  it("renders live regions and status lines empty on the server", () => {
    expect(body("TodoList")).toMatch(/<p class="block-todo-list__status" role="status"><\/p>/);
    expect(body("EventCalendar, month")).toMatch(
      /<p class="block-event-calendar__status" role="status"><\/p>/,
    );
    expect(body("KanbanBoard")).toMatch(
      /<p class="block-kanban-board__status" role="status"><\/p>/,
    );
    // The Move menu's items are not rendered while it is closed.
    expect(body("KanbanBoard")).not.toContain('data-part="item"');
  });

  it("keeps a draft the server wrote once hydrated", async () => {
    const { root } = await hydrated("ChatPanel");
    expect(root.querySelector("textarea")?.value).toBe("Draft");
  });

  it("is interactive once hydrated", async () => {
    const onDateChange = vi.fn();
    const { root } = await hydrated("EventCalendar, month", { onDateChange });
    press(buttonNamed(root, "Next")!);
    expect(onDateChange).toHaveBeenCalledWith("2026-04-11");
  });
});
