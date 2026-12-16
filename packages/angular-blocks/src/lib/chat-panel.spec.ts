/**
 * ChatPanel in jsdom, from the built package, for the reason blocks.spec.ts
 * gives.
 *
 * The parity cases compare its markup with React's element for element; these
 * cover what they don't: defaults and every value of each input, slots coming
 * and going, the per-message templates, the conversation and the draft the
 * block keeps, its outputs, the narrow step's focus, how a caller names the
 * section, and what it renders before it has mounted, which is what a server
 * sends and hydration starts from.
 */
import {
  Component,
  provideZonelessChangeDetection,
  signal,
  type WritableSignal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { registerIconSet, registerLibraryIcons } from "@ui-organized/angular";
import { blockChatPanelStyles } from "@ui-organized/blocks-core";
import {
  UioChatPanel,
  UioChatPanelAside,
  UioChatPanelComposerTools,
  UioChatPanelEmptyConversations,
  UioChatPanelEmptyMessages,
  UioChatPanelListActions,
  UioChatPanelListHeader,
  UioChatPanelMessageActions,
  UioChatPanelMessageContent,
  UioChatPanelThreadActions,
} from "../../dist/fesm2022/ui-organized-angular-blocks.mjs";

const GLYPH = `<svg data-glyph=""></svg>`;
registerIconSet({
  library: "lucide",
  outline: { "chevron-left": GLYPH, "chevron-down": GLYPH, "arrow-up": GLYPH, stop: GLYPH },
  solid: {},
  svgProps: (size: number) => ({ "data-size": size }),
});
registerLibraryIcons("lucide", {});

const server = globalThis as { ngServerMode?: boolean };

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
afterEach(() => {
  TestBed.resetTestingModule();
  document.body.innerHTML = "";
  delete server.ngServerMode;
});

const IMPORTS = [
  UioChatPanel,
  UioChatPanelAside,
  UioChatPanelComposerTools,
  UioChatPanelEmptyConversations,
  UioChatPanelEmptyMessages,
  UioChatPanelListActions,
  UioChatPanelListHeader,
  UioChatPanelMessageActions,
  UioChatPanelMessageContent,
  UioChatPanelThreadActions,
];

async function render(
  template: string,
  init: Record<string, unknown> = {},
  options: { before?: "mount" } = {},
) {
  if (options.before === "mount") server.ngServerMode = true;

  @Component({ standalone: true, imports: IMPORTS, template })
  class Host {
    readonly v: Record<string, WritableSignal<unknown>> = Object.fromEntries(
      Object.entries(init).map(([key, value]) => [key, signal(value)]),
    );
    readonly log: unknown[] = [];
    readonly rich = (message: { id: string }) => message.id === "m1";
  }

  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    await fixture.whenStable();
  };
  await settle();
  return {
    log: fixture.componentInstance.log,
    el: (selector: string) => document.querySelector<HTMLElement>(selector)!,
    all: (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)],
    async set(key: string, value: unknown) {
      fixture.componentInstance.v[key]!.set(value);
      await settle();
    },
    async click(target: HTMLElement) {
      target.click();
      await settle();
    },
    settle,
  };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim();
const texts = (els: Element[]) => els.map((el) => text(el));
const classSet = (classes: string) => classes.split(/\s+/).filter(Boolean).sort();
const expectClasses = (el: Element, ...classes: string[]) =>
  expect([...el.classList].sort()).toEqual(classSet(classes.join(" ")));

const CONVERSATIONS = [
  {
    id: "vinny",
    title: "Vinny Rossi",
    person: { name: "Vinny Rossi" },
    preview: "Is task 42 done?",
    date: "10:24",
    dateTime: "2026-03-06T10:24:00Z",
    unread: 2,
    badge: "Urgent",
    badgeTone: "error",
  },
  {
    id: "bobby",
    title: "Bobby Baccalieri",
    person: { name: "Bobby Baccalieri" },
    date: "Yesterday",
    badge: "New",
  },
  { id: "team", title: "Team room" },
];
const MESSAGES = [
  { id: "m0", role: "system", text: "Vinny opened a chat" },
  {
    id: "m1",
    role: "assistant",
    author: { name: "Vinny Rossi" },
    text: "Is it done?",
    date: "10:21",
  },
  { id: "m2", role: "user", text: "Nearly.", error: "Not sent" },
];
const COMPOSER = { label: "Reply", placeholder: "Write a reply", submitLabel: "Send reply" };

const PANEL = (extra = "", body = "") => `
  <section
    uioChatPanel
    title="Inbox"
    listTitle="Conversations"
    backLabel="Back"
    [conversations]="v['conversations']()"
    [messages]="v['messages']()"
    [composer]="v['composer']()"
    ${extra}
  >${body}</section>`;
const INIT = { conversations: CONVERSATIONS, messages: MESSAGES, composer: COMPOSER };

describe("ChatPanel", () => {
  it("draws a split panel by default: hidden title, list, thread, composer", async () => {
    const { el, all } = await render(PANEL(), INIT);
    const host = el("[uioChatPanel]");
    expectClasses(host, blockChatPanelStyles({ layout: "split", aside: false }));
    expect(host.getAttribute("data-view")).toBe("list");
    expect(host.hasAttribute("title")).toBe(false);
    const title = el(".block-chat-panel__title");
    expect(title.tagName).toBe("H2");
    expect(host.getAttribute("aria-labelledby")).toBe(title.id);
    expect(text(el(".block-chat-panel__list-title"))).toBe("Conversations");
    expect(el(".block-chat-panel__list-title").tagName).toBe("H3");
    expect(texts(all(".block-chat-panel__conversation-button"))).toEqual([
      "Vinny Rossi",
      "Bobby Baccalieri",
      "Team room",
    ]);
    // The first conversation is open.
    expect(all("[aria-current]").map((b) => text(b))).toEqual(["Vinny Rossi"]);
    const thread = el(".block-chat-panel__thread-title");
    expect(thread.tagName).toBe("H3");
    expect(thread.getAttribute("tabindex")).toBe("-1");
    expect(text(thread)).toBe("Vinny Rossi");
    expect(el(".message-scroller__viewport").getAttribute("aria-label")).toBe(
      "Messages: Vinny Rossi",
    );
    expect(el(".block-chat-panel__back").getAttribute("aria-label")).toBe("Back");
    expect(el(".block-chat-panel__error").getAttribute("role")).toBe("alert");
    expect(text(el(".block-chat-panel__error"))).toBe("");
    // Neither slot nor optional part without its input.
    for (const selector of [
      ".block-chat-panel__list-actions",
      ".block-chat-panel__list-tools",
      ".block-chat-panel__thread-actions",
      ".block-chat-panel__thread-description",
      ".block-chat-panel__aside",
      ".block-chat-panel__suggestions",
      ".block-chat-panel__typing",
      ".block-chat-panel__note",
      ".prompt-input__tools",
    ])
      expect(el(selector)).toBeNull();
  });

  it("draws a conversation's avatar, time, preview, badge and unread count", async () => {
    const { all } = await render(PANEL(), INIT);
    const [vinny, bobby, team] = all(".block-chat-panel__conversation");
    expect([...vinny!.classList]).toContain("block-chat-panel__conversation--unread");
    expect([...vinny!.classList]).toContain("block-chat-panel__conversation--current");
    const avatar = vinny!.querySelector(".avatar")!;
    expect(avatar.getAttribute("aria-hidden")).toBe("true");
    expect([...avatar.classList]).toContain("avatar--sm");
    expect(text(avatar)).toBe("VR");
    expect(vinny!.querySelector("time")!.getAttribute("datetime")).toBe("2026-03-06T10:24:00Z");
    expect(text(vinny!.querySelector(".block-chat-panel__conversation-preview"))).toBe(
      "Is task 42 done?",
    );
    const unread = vinny!.querySelector(".block-chat-panel__unread")!;
    expect([...unread.classList]).toEqual(expect.arrayContaining(["tag--brand", "tag--sm"]));
    expect(unread.hasAttribute("srclass")).toBe(false);
    expect(text(unread.querySelector("[aria-hidden]"))).toBe("2");
    expect(text(unread.querySelector(".block-chat-panel__sr"))).toBe("Unread: 2");
    expect([...vinny!.querySelector(".tag")!.classList]).toContain("tag--error");
    expect([...bobby!.querySelector(".tag")!.classList]).toContain("tag--neutral");
    expect(bobby!.querySelector(".block-chat-panel__unread")).toBeNull();
    expect(bobby!.querySelector("time")!.hasAttribute("datetime")).toBe(false);
    expect(team!.querySelector(".block-chat-panel__conversation-media")).toBeNull();
    expect(team!.querySelector(".block-chat-panel__conversation-end")).toBeNull();
  });

  it("draws each message by its role", async () => {
    const { el, all } = await render(PANEL(), INIT);
    expect(text(el(".block-chat-panel__system"))).toBe("Vinny opened a chat");
    expect(el(".block-chat-panel__system").getAttribute("data-message-id")).toBe("m0");
    const [start, end] = all(".block-chat-panel__message");
    expect([...start!.classList]).toContain("message--start");
    expect(text(start!.querySelector(".message__header"))).toBe("Vinny Rossi");
    expect(start!.querySelector(".message__avatar .avatar")).not.toBeNull();
    expect([...start!.querySelector(".bubble")!.classList]).toContain("bubble--neutral");
    expect(text(start!.querySelector(".block-chat-panel__message-date"))).toBe("10:21");
    expect([...end!.classList]).toContain("message--end");
    expect(end!.querySelector(".message__header, .message__avatar")).toBeNull();
    expect([...end!.querySelector(".bubble")!.classList]).toContain("bubble--error");
    expect(end!.querySelector(".block-chat-panel__message-error")!.textContent).toBe("Not sent");
    // No date and no actions: no footer.
    expect(end!.querySelector(".message__footer")).toBeNull();
  });

  it("draws the per-message templates in place of the bubble and in the footer", async () => {
    const body = `
      <ng-template [uioChatPanelMessageContent]="rich" let-message>
        <div id="content">{{ message.text }}</div>
      </ng-template>
      <ng-template uioChatPanelMessageActions let-message let-index="index">
        <button [id]="'copy-' + index">Copy</button>
      </ng-template>`;
    const { el, all } = await render(PANEL("", body), INIT);
    const [start, end] = all(".block-chat-panel__message");
    expect(start!.querySelector(".bubble")).toBeNull();
    expect(text(start!.querySelector("#content"))).toBe("Is it done?");
    // The function said no: the bubble stays.
    expect(end!.querySelector(".bubble")).not.toBeNull();
    // Bare, the actions draw on every message, with a footer for each.
    expect(el(".message__footer > .block-chat-panel__message-actions > #copy-1")).not.toBeNull();
    expect(el(".message__footer > .block-chat-panel__message-actions > #copy-2")).not.toBeNull();
  });

  it("draws each slot where it goes", async () => {
    const body = `
      <button uioChatPanelListActions id="new">New</button>
      <input uioChatPanelListHeader id="search" />
      <button uioChatPanelThreadActions id="call">Call</button>
      <button uioChatPanelComposerTools id="attach">Attach</button>
      <div uioChatPanelAside id="details">Details</div>`;
    const { el } = await render(PANEL("", body), INIT);
    expect(
      el(".block-chat-panel__list-header > .block-chat-panel__list-actions > #new"),
    ).not.toBeNull();
    expect(el(".block-chat-panel__list-tools > #search")).not.toBeNull();
    expect(el(".block-chat-panel__thread-actions > #call")).not.toBeNull();
    expect(el(".prompt-input__footer > .prompt-input__tools > #attach")).not.toBeNull();
    expect(el(".block-chat-panel__aside > #details")).not.toBeNull();
    expect([...el("[uioChatPanel]").classList]).toContain("block-chat-panel--aside");
  });

  it("draws the empty slots for no conversations and no messages", async () => {
    const body = `
      <p uioChatPanelEmptyConversations id="none">No conversations</p>
      <p uioChatPanelEmptyMessages id="quiet">No messages</p>`;
    const { el } = await render(PANEL("", body), { ...INIT, conversations: [], messages: [] });
    expect(el(".block-chat-panel__conversations")).toBeNull();
    expect(el(".block-chat-panel__no-conversations > #none")).not.toBeNull();
    expect(
      el(".message-scroller__content > .block-chat-panel__no-messages > #quiet"),
    ).not.toBeNull();
    // Nothing open: the thread is named by the panel's title, and the list shows.
    expect(text(el(".block-chat-panel__thread-title"))).toBe("Inbox");
    expect(el("[uioChatPanel]").getAttribute("data-view")).toBe("list");
  });

  it("is the thread alone in a single panel, its heading naming it", async () => {
    const { el } = await render(
      PANEL(
        `layout="single" [headingLevel]="4" threadDescription="We reply in a day"`,
        `
        <div uioChatPanelAside>Not drawn</div>`,
      ),
      INIT,
    );
    const host = el("[uioChatPanel]");
    expectClasses(host, blockChatPanelStyles({ layout: "single", aside: false }));
    expect(host.getAttribute("data-view")).toBe("thread");
    expect(
      el(".block-chat-panel__list, .block-chat-panel__title, .block-chat-panel__back"),
    ).toBeNull();
    expect(el(".block-chat-panel__aside")).toBeNull();
    const heading = el(".block-chat-panel__thread-title");
    expect(heading.tagName).toBe("H4");
    expect(heading.hasAttribute("tabindex")).toBe(false);
    expect(host.getAttribute("aria-labelledby")).toBe(heading.querySelector("span")!.id);
    expect(text(heading)).toBe("Inbox");
    expect(text(el(".block-chat-panel__thread-description"))).toBe("We reply in a day");
  });

  it("takes its labels, heading level and thread title", async () => {
    const { el } = await render(
      PANEL(
        `[headingLevel]="3" unreadCountLabel="{count} new" logLabel="{title}: log" threadTitle="Task 42"`,
      ),
      INIT,
    );
    expect(el(".block-chat-panel__title").tagName).toBe("H3");
    expect(el(".block-chat-panel__thread-title").tagName).toBe("H4");
    expect(text(el(".block-chat-panel__thread-title"))).toBe("Task 42");
    expect(el(".message-scroller__viewport").getAttribute("aria-label")).toBe("Task 42: log");
    expect(text(el(".block-chat-panel__sr"))).toBe("2 new");
  });

  it("opens the default conversation, none for null, the first for an unknown id", async () => {
    let page = await render(PANEL(`defaultConversationId="bobby"`), INIT);
    expect(text(page.el("[aria-current]"))).toBe("Bobby Baccalieri");
    page = await again(PANEL(`[defaultConversationId]="null"`));
    expect(page.el("[aria-current]")).toBeNull();
    expect(text(page.el(".block-chat-panel__thread-title"))).toBe("Inbox");
    page = await again(PANEL(`defaultConversationId="gone"`));
    expect(text(page.el("[aria-current]"))).toBe("Vinny Rossi");
  });

  it("opens a conversation it holds, and reports it once", async () => {
    const { el, all, click, log } = await render(
      PANEL(`(conversationChange)="log.push($event)"`),
      INIT,
    );
    const host = el("[uioChatPanel]");
    await click(all(".block-chat-panel__conversation-button")[1]!);
    expect(log).toEqual(["bobby"]);
    expect(text(el("[aria-current]"))).toBe("Bobby Baccalieri");
    expect(text(el(".block-chat-panel__thread-title"))).toBe("Bobby Baccalieri");
    expect(host.getAttribute("data-view")).toBe("thread");
    // The open one again: shown, not reported.
    await click(all(".block-chat-panel__conversation-button")[1]!);
    expect(log).toEqual(["bobby"]);
    // Back turns the narrow step to the list.
    await click(el(".block-chat-panel__back"));
    expect(host.getAttribute("data-view")).toBe("list");
    expect(document.activeElement).toBe(all(".block-chat-panel__conversation-button")[1]);
  });

  it("leaves a bound conversation where the caller holds it", async () => {
    const { el, all, click, set, log } = await render(
      PANEL(`[conversationId]="v['id']()" (conversationChange)="log.push($event)"`),
      { ...INIT, id: "team" },
    );
    expect(text(el("[aria-current]"))).toBe("Team room");
    await click(all(".block-chat-panel__conversation-button")[0]!);
    expect(log).toEqual(["vinny"]);
    expect(text(el("[aria-current]"))).toBe("Team room");
    await set("id", "vinny");
    expect(text(el("[aria-current]"))).toBe("Vinny Rossi");
  });

  it("moves focus to the thread's heading only while the list is hidden", async () => {
    const { el, all, click } = await render(PANEL(), INIT);
    const button = all(".block-chat-panel__conversation-button")[2]!;
    button.focus();
    await click(button);
    // jsdom lays nothing out: the list shows, so focus stays in it.
    expect(document.activeElement).toBe(button);

    const style = document.createElement("style");
    style.textContent = ".block-chat-panel__list { display: none; }";
    document.head.appendChild(style);
    try {
      await click(all(".block-chat-panel__conversation-button")[1]!);
      expect(document.activeElement).toBe(el(".block-chat-panel__thread-title"));
    } finally {
      style.remove();
    }
  });

  it("keeps its own draft and reports it", async () => {
    const { el, log } = await render(
      PANEL(`defaultDraft="Almost" (draftChange)="log.push($event)"`),
      INIT,
    );
    const field = el(".prompt-input__textarea") as HTMLTextAreaElement;
    expect(field.value).toBe("Almost");
    field.value = "Almost done";
    field.dispatchEvent(new Event("input"));
    expect(log).toEqual(["Almost done"]);
    expect(field.value).toBe("Almost done");
  });

  it("sends the composer's text and clears it", async () => {
    const { el, log, settle } = await render(
      PANEL(
        `defaultDraft="Done" (messageSend)="log.push('send:' + $event)" (draftChange)="log.push('draft:' + $event)"`,
      ),
      INIT,
    );
    el("form.block-chat-panel__prompt").dispatchEvent(new Event("submit", { cancelable: true }));
    await settle();
    expect(log).toEqual(["send:Done", "draft:"]);
    expect((el(".prompt-input__textarea") as HTMLTextAreaElement).value).toBe("");
  });

  it("sends a suggestion's text, and turns suggestions off while busy or disabled", async () => {
    const suggestions = [
      { id: "s1", label: "Yes" },
      { id: "s2", label: "Not yet", text: "Not yet, sorry." },
    ];
    const { el, all, click, set, log } = await render(
      PANEL(
        `[suggestions]="v['suggestions']()" suggestionsLabel="Replies" [status]="v['status']()" (messageSend)="log.push($event)"`,
      ),
      { ...INIT, suggestions, status: "idle" },
    );
    const group = el(".block-chat-panel__suggestions");
    expect(group.getAttribute("role")).toBe("group");
    expect(group.getAttribute("aria-label")).toBe("Replies");
    await click(all(".block-chat-panel__suggestion")[0]!);
    await click(all(".block-chat-panel__suggestion")[1]!);
    expect(log).toEqual(["Yes", "Not yet, sorry."]);
    await set("status", "streaming");
    expect(all(".block-chat-panel__suggestion").every((b) => b.hasAttribute("disabled"))).toBe(
      true,
    );
    expect(el(".message-scroller__content").getAttribute("aria-busy")).toBe("true");
    expect(el("form.block-chat-panel__prompt").getAttribute("data-status")).toBe("streaming");
    await set("status", "sending");
    expect(el("form.block-chat-panel__prompt").getAttribute("data-status")).toBe("submitted");
  });

  it("says the error, and reports Stop", async () => {
    const { el, set, click, log } = await render(
      PANEL(
        `[status]="v['status']()" errorMessage="Couldn't send" [composer]="{ label: 'Reply', submitLabel: 'Send', stopLabel: 'Stop it' }" (stop)="log.push('stop')"`,
      ),
      { ...INIT, status: "error" },
    );
    // Untrimmed: a space in the empty alert gives it a line box, and the
    // composer grows by it.
    expect(el(".block-chat-panel__error").textContent).toBe("Couldn't send");
    await set("status", "streaming");
    expect(el(".block-chat-panel__error").textContent).toBe("");
    const submit = el(".prompt-input__submit");
    expect(submit.getAttribute("aria-label")).toBe("Stop it");
    await click(submit);
    expect(log).toEqual(["stop"]);
  });

  it("draws typing, and a disabled composer's note", async () => {
    const { el, all } = await render(
      PANEL(
        `[typing]="{ label: 'Vinny is typing' }" disabled disabledNote="Chat is closed" [suggestions]="[{ id: 'a', label: 'Yes' }]"`,
      ),
      INIT,
    );
    const typing = el(".block-chat-panel__typing");
    expect(text(typing)).toBe("Vinny is typing");
    expect([...typing.classList]).toEqual(expect.arrayContaining(["marker--start"]));
    expect(text(el(".block-chat-panel__note"))).toBe("Chat is closed");
    expect(el(".prompt-input__textarea").hasAttribute("disabled")).toBe(true);
    expect(all(".block-chat-panel__suggestion")[0]!.hasAttribute("disabled")).toBe(true);
  });

  it("is named by the caller's aria-label or aria-labelledby instead", async () => {
    let page = await render(PANEL(`aria-label="Support"`), INIT);
    expect(page.el("[uioChatPanel]").hasAttribute("aria-labelledby")).toBe(false);
    page = await again(PANEL(`aria-labelledby="elsewhere"`));
    expect(page.el("[uioChatPanel]").getAttribute("aria-labelledby")).toBe("elsewhere");
  });

  it("renders before mount what it renders after, the error said from the first render", async () => {
    const template = PANEL(`[status]="'error'" errorMessage="Failed" defaultDraft="Hi"`);
    const before = await render(template, INIT, { before: "mount" });
    const markup = (root: Element) =>
      root.innerHTML
        .replace(/<!--[^]*?-->/g, "")
        .replace(/ (id|aria-labelledby|aria-disabled|for)="[^"]*"/g, "")
        .replace(/ ng-[a-z-]+="[^"]*"/g, "")
        // PromptInput's auto-grow measures its field once mounted: the library's, not the block's.
        .replace(/ style="height: [^"]*"/g, "");
    const server = markup(before.el("[uioChatPanel]"));
    expect(text(before.el(".block-chat-panel__error"))).toBe("Failed");
    delete (globalThis as { ngServerMode?: boolean }).ngServerMode;
    const after = await again(template);
    expect(markup(after.el("[uioChatPanel]")).split("><")).toEqual(server.split("><"));
  });
});

/** A second render in one test: a fresh page and a fresh TestBed. */
async function again(template: string) {
  document.body.innerHTML = "";
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  return render(template, INIT);
}
