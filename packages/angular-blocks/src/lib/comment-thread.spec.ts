/**
 * CommentThread in jsdom, from the built package, for the reason blocks.spec.ts
 * gives.
 *
 * The parity cases compare its markup with React's element for element; these
 * cover what they don't: defaults and every input, the two slots coming and
 * going, the drafts the block keeps and how a send's `status` clears or keeps
 * them, its outputs, where focus goes (into a reply, back to Reply, on after a
 * delete), how a caller names the section, and what it renders before it has
 * mounted, which is what a server sends and hydration starts from.
 */
import {
  Component,
  provideZonelessChangeDetection,
  signal,
  type WritableSignal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { UioAvatar, registerIconSet } from "@ui-organized/angular";
import {
  UioCommentThread,
  UioCommentThreadEmpty,
  UioCommentThreadSignedOut,
} from "../../dist/fesm2022/ui-organized-angular-blocks.mjs";

const GLYPH = `<svg data-glyph=""></svg>`;
registerIconSet({
  library: "lucide",
  outline: { "circle-alert": GLYPH, user: GLYPH },
  solid: {},
  svgProps: (size: number) => ({ "data-size": size }),
});

const server = globalThis as { ngServerMode?: boolean };

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
afterEach(() => {
  TestBed.resetTestingModule();
  document.body.innerHTML = "";
  delete server.ngServerMode;
});

const IMPORTS = [UioAvatar, UioCommentThread, UioCommentThreadEmpty, UioCommentThreadSignedOut];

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
    settle,
    async set(key: string, value: unknown) {
      fixture.componentInstance.v[key]!.set(value);
      await settle();
    },
    async click(target: HTMLElement) {
      target.click();
      await settle();
    },
    async type(target: HTMLTextAreaElement, value: string) {
      target.value = value;
      target.dispatchEvent(new Event("input"));
      await settle();
    },
    async key(target: HTMLElement, init: KeyboardEventInit) {
      target.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, ...init }));
      await settle();
    },
  };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim();
const texts = (els: Element[]) => els.map((el) => text(el));

const vinny = { name: "Vinny Rossi" };
const bobby = { name: "Bobby Baccalieri" };
const furio = { name: "Furio Giunta" };
const COMMENTS = [
  {
    id: "c1",
    author: vinny,
    badge: "Author",
    body: "Thanks.\nRead on.",
    date: "2 days ago",
    dateTime: "2026-03-04T09:12:00Z",
    deletable: true,
    replies: [
      { id: "c1r1", author: bobby, body: "Helped.", date: "1 day ago" },
      { id: "c1r2", author: furio, body: "Same.", date: "5 hours ago", deletable: true },
    ],
  },
  { id: "c2", author: bobby, body: "Mint?", date: "Yesterday", edited: "Edited", deletable: true },
];
const COMPOSER = { label: "Add a comment", placeholder: "Share", submitLabel: "Post" };
const REPLY = { label: "Your reply", submitLabel: "Reply", cancelLabel: "Cancel" };

const THREAD = `<section uioCommentThread title="Comments" [comments]="v.comments()"
  [composer]="v.composer()" [replyComposer]="v.reply()" [status]="v.status()"
  replyLabel="Reply" deleteLabel="Delete" errorMessage="Couldn't post."
  (commentSubmit)="log.push($event); v.status.set(v.sending())" (commentDelete)="log.push('delete ' + $event)"></section>`;
// `sending` is the status the page answers a send with, in the same tick.
const INIT = {
  comments: COMMENTS,
  composer: COMPOSER,
  reply: REPLY,
  status: "idle",
  sending: "submitting",
};

const reply = (id: string) =>
  `[data-comment-id="${id}"] > .block-comment-thread__item .block-comment-thread__reply`;
const ROOT_FIELD =
  ".block-comment-thread__composer:not(.block-comment-thread__composer--reply) textarea";
const REPLY_FIELD = ".block-comment-thread__composer--reply textarea";

describe("CommentThread", () => {
  it("draws the comments, their replies and a composer, named by its title", async () => {
    const { el, all } = await render(
      `<section uioCommentThread title="Comments" [comments]="v.comments()" [composer]="v.composer()"></section>`,
      INIT,
    );
    const host = el("section");
    expect(host.className).toBe("block-comment-thread");
    expect(host.hasAttribute("title")).toBe(false);
    const title = el("h2.block-comment-thread__title > span");
    expect(host.getAttribute("aria-labelledby")).toBe(title.id);
    expect(text(title)).toBe("Comments");
    expect(el(".block-comment-thread__count")).toBeNull();
    expect(all("ol.block-comment-thread__list > li").map((li) => li.dataset["commentId"])).toEqual([
      "c1",
      "c2",
    ]);
    expect(el(".block-comment-thread__replies").getAttribute("aria-label")).toBe(
      "Replies to Vinny Rossi",
    );
    expect(all(".block-comment-thread__comment--reply")).toHaveLength(2);
    expect(text(el(".block-comment-thread__badge"))).toBe("Author");
    expect(el(".block-comment-thread__date").getAttribute("datetime")).toBe("2026-03-04T09:12:00Z");
    expect(all(".block-comment-thread__date")[1]!.hasAttribute("datetime")).toBe(false);
    expect(text(el(".block-comment-thread__edited"))).toBe("Edited");
    expect(el(".block-comment-thread__body").textContent).toBe("Thanks.\nRead on.");
    // No labels, no buttons.
    expect(el(".block-comment-thread__actions")).toBeNull();
    const field = el(ROOT_FIELD) as HTMLTextAreaElement;
    expect(field.getAttribute("rows")).toBe("3");
    expect(field.dataset["resize"]).toBe("vertical");
    expect(field.getAttribute("placeholder")).toBe("Share");
    expect(field.hasAttribute("maxlength")).toBe(false);
    expect(text(el(".block-comment-thread__field label"))).toBe("Add a comment");
    expect(el("form.block-comment-thread__composer").hasAttribute("novalidate")).toBe(true);
    const submit = el(".block-comment-thread__submit") as HTMLButtonElement;
    expect(submit.type).toBe("submit");
    expect(submit.disabled).toBe(true);
    expect(el(".block-comment-thread__remaining")).toBeNull();
    expect(el(".block-comment-thread__composer-avatar")).toBeNull();
  });

  it("draws each avatar as the library Avatar would, decorative", async () => {
    const { el } = await render(
      `<section uioCommentThread title="C" [comments]="v.comments()" [composer]="v.composer()"></section>
       <div id="lib"><div uioAvatar [size]="'sm'" [name]="'Vinny Rossi'" [alt]="''" aria-hidden="true"></div></div>`,
      INIT,
    );
    const ours = el(".block-comment-thread__avatar > div");
    const theirs = el("#lib > div");
    // The same elements, classes and attributes, ids and Angular's markers aside.
    const strip = (node: Element) => {
      const copy = node.cloneNode(true) as Element;
      for (const each of [copy, ...copy.querySelectorAll("*")]) {
        const attrs = [...each.attributes]
          .filter((a) => a.name !== "id" && !/^(uio|ng-|_ng)/.test(a.name))
          .map((a) => [a.name, a.value] as const)
          .sort(([a], [b]) => a.localeCompare(b));
        for (const a of [...each.attributes]) each.removeAttribute(a.name);
        for (const [name, value] of attrs) each.setAttribute(name, value);
      }
      return copy.outerHTML.replace(/<!--.*?-->/g, "");
    };
    expect(strip(ours)).toBe(strip(theirs));
    expect(ours.getAttribute("aria-hidden")).toBe("true");
    expect(text(ours)).toBe("VR");
  });

  it("takes a heading level, a count, and a name of the caller's", async () => {
    const { el } = await render(
      `<section uioCommentThread title="C" [headingLevel]="4" countLabel="4 comments"
         aria-label="Discussion" [comments]="v.comments()" [composer]="v.composer()"></section>`,
      INIT,
    );
    expect(el("h4.block-comment-thread__title")).not.toBeNull();
    expect(text(el("p.block-comment-thread__count"))).toBe("4 comments");
    expect(el("section").hasAttribute("aria-labelledby")).toBe(false);
  });

  it("draws Reply on top-level comments and Delete on deletable ones, named by the author", async () => {
    const { all, el } = await render(THREAD, INIT);
    expect(all(".block-comment-thread__reply")).toHaveLength(2);
    expect(el(".block-comment-thread__comment--reply .block-comment-thread__reply")).toBeNull();
    expect(el(reply("c1")).getAttribute("aria-expanded")).toBe("false");
    expect(
      all(".block-comment-thread__delete").map((button) => button.getAttribute("aria-label")),
    ).toEqual([
      "Delete comment by Vinny Rossi",
      "Delete comment by Furio Giunta",
      "Delete comment by Bobby Baccalieri",
    ]);
    expect(text(el(".block-comment-thread__delete"))).toBe("Delete");
  });

  it("takes its labels, and turns replies off", async () => {
    const { all, el } = await render(
      `<section uioCommentThread title="C" [comments]="v.comments()" [composer]="v.composer()"
         replyLabel="Reply" deleteLabel="Delete" [allowReplies]="false"
         deleteItemLabel="Remove what {name} wrote" repliesLabel="Answers to {name}"></section>`,
      INIT,
    );
    expect(all(".block-comment-thread__reply")).toHaveLength(0);
    expect(el(".block-comment-thread__delete").getAttribute("aria-label")).toBe(
      "Remove what Vinny Rossi wrote",
    );
    expect(el(".block-comment-thread__replies").getAttribute("aria-label")).toBe(
      "Answers to Vinny Rossi",
    );
  });

  it("puts the reader's avatar beside the thread's composer", async () => {
    const { el } = await render(
      `<section uioCommentThread title="C" [comments]="v.comments()" [composer]="v.composer()"
         [currentUser]="{ name: 'Furio Giunta' }"></section>`,
      INIT,
    );
    expect(text(el(".block-comment-thread__composer-avatar > div"))).toBe("FG");
  });

  it("draws the empty slot with no comments, and nothing without it", async () => {
    const { el } = await render(
      `<section uioCommentThread title="C" [comments]="[]" [composer]="v.composer()">
         <p uioCommentThreadEmpty id="none">No comments yet.</p>
       </section>`,
      INIT,
    );
    expect(el(".block-comment-thread__list")).toBeNull();
    expect(el(".block-comment-thread__empty > #none")).not.toBeNull();
    const bare = await render(
      `<section uioCommentThread title="C" id="bare" [comments]="[]" [composer]="v.composer()"></section>`,
      INIT,
    );
    expect(bare.el("#bare .block-comment-thread__empty")).toBeNull();
  });

  it("puts the signed-out slot in the composer's place, and takes Reply away", async () => {
    const { el, all } = await render(
      `<section uioCommentThread title="C" [comments]="v.comments()" [composer]="v.composer()"
         replyLabel="Reply" deleteLabel="Delete">
         <a uioCommentThreadSignedOut id="in" href="/in">Sign in</a>
       </section>`,
      INIT,
    );
    expect(el(".block-comment-thread__signed-out > #in")).not.toBeNull();
    expect(el("form")).toBeNull();
    expect(all(".block-comment-thread__reply")).toHaveLength(0);
    expect(all(".block-comment-thread__delete")).toHaveLength(3);
  });

  it("sends the trimmed text, waits on status, and clears the draft when it is done", async () => {
    const { el, log, type, set, settle } = await render(THREAD, INIT);
    const field = el(ROOT_FIELD) as HTMLTextAreaElement;
    await type(field, "  Hello  ");
    const submit = el(".block-comment-thread__submit") as HTMLButtonElement;
    expect(submit.disabled).toBe(false);
    el("form").dispatchEvent(new Event("submit", { cancelable: true }));
    await settle();
    expect(log).toEqual([{ body: "Hello" }]);
    expect(field.value).toBe("  Hello  ");
    expect(submit.getAttribute("aria-busy")).toBe("true");
    await set("status", "idle");
    expect(field.value).toBe("");
    expect(submit.hasAttribute("aria-busy")).toBe(false);
  });

  it("keeps the draft and shows the error on the composer that failed", async () => {
    const { el, log, type, key, set } = await render(THREAD, INIT);
    const field = el(ROOT_FIELD) as HTMLTextAreaElement;
    await type(field, "Hello");
    await key(field, { key: "Enter", ctrlKey: true });
    expect(log).toEqual([{ body: "Hello" }]);
    await set("status", "error");
    expect(field.value).toBe("Hello");
    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(text(el(".block-comment-thread__field .field-error"))).toBe("Couldn't post.");
  });

  it("shows a page's error on the thread's composer when nothing was sent", async () => {
    const { el } = await render(THREAD, { ...INIT, status: "error" });
    expect(el(ROOT_FIELD).getAttribute("aria-invalid")).toBe("true");
  });

  it("disables every other composer's send while one is sending", async () => {
    const { el, type } = await render(THREAD, { ...INIT, status: "submitting" });
    await type(el(ROOT_FIELD) as HTMLTextAreaElement, "Hi");
    const submit = el(".block-comment-thread__submit") as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    expect(submit.hasAttribute("aria-busy")).toBe(false);
  });

  it("opens one reply composer at a time, focus in it, and closes it back to Reply", async () => {
    const { el, all, click, key, type, log } = await render(THREAD, INIT);
    await click(el(reply("c1")));
    expect(el(reply("c1")).getAttribute("aria-expanded")).toBe("true");
    const composer = el(".block-comment-thread__composer--reply");
    // After the comment's item, before its replies.
    expect(composer.previousElementSibling?.className).toBe("block-comment-thread__item");
    expect(composer.nextElementSibling?.className).toBe("block-comment-thread__replies");
    expect(document.activeElement).toBe(el(REPLY_FIELD));
    expect(text(el(".block-comment-thread__composer--reply label"))).toBe("Your reply");

    await click(el(reply("c2")));
    expect(el(reply("c1")).getAttribute("aria-expanded")).toBe("false");
    expect(all(".block-comment-thread__composer--reply")).toHaveLength(1);
    expect(document.activeElement).toBe(el(REPLY_FIELD));

    await key(el(REPLY_FIELD), { key: "Escape" });
    expect(el(REPLY_FIELD)).toBeNull();
    expect(document.activeElement).toBe(el(reply("c2")));

    await click(el(reply("c1")));
    await click(el(".block-comment-thread__cancel"));
    expect(el(REPLY_FIELD)).toBeNull();
    expect(document.activeElement).toBe(el(reply("c1")));

    // Reply again on the open one closes it.
    await click(el(reply("c1")));
    await click(el(reply("c1")));
    expect(el(REPLY_FIELD)).toBeNull();

    await click(el(reply("c1")));
    await type(el(REPLY_FIELD) as HTMLTextAreaElement, "Yes");
    await key(el(REPLY_FIELD), { key: "Enter", metaKey: true });
    expect(log).toEqual([{ body: "Yes", parentId: "c1" }]);
  });

  it("closes a reply composer once its send is done, focus back on Reply", async () => {
    const { el, click, type, key, set } = await render(THREAD, INIT);
    await click(el(reply("c2")));
    await type(el(REPLY_FIELD) as HTMLTextAreaElement, "Yes");
    await key(el(REPLY_FIELD), { key: "Enter", ctrlKey: true });
    expect(el(REPLY_FIELD)).not.toBeNull();
    await set("status", "idle");
    expect(el(REPLY_FIELD)).toBeNull();
    expect(document.activeElement).toBe(el(reply("c2")));
  });

  it("counts down the characters left near the limit", async () => {
    const { el, type } = await render(
      `<section uioCommentThread title="C" [comments]="[]" [composer]="v.composer()"
         [maxLength]="22" remainingLabel="{count} left"></section>`,
      INIT,
    );
    const field = el(ROOT_FIELD) as HTMLTextAreaElement;
    expect(field.getAttribute("maxlength")).toBe("22");
    const status = el(".block-comment-thread__remaining");
    expect(status.getAttribute("role")).toBe("status");
    expect(text(status)).toBe("");
    await type(field, "abc");
    expect(text(status)).toBe("19 left");
  });

  it("moves focus on after a delete, once the comment has gone", async () => {
    const { el, click, set, log } = await render(THREAD, INIT);
    await click(el(`[data-comment-id="c1r2"] .block-comment-thread__delete`));
    expect(log).toEqual(["delete c1r2"]);
    const without = [{ ...COMMENTS[0]!, replies: [COMMENTS[0]!.replies![0]!] }, COMMENTS[1]!];
    await set("comments", without);
    // c1r1 has no button: the comment it answers takes focus.
    expect(document.activeElement).toBe(el(reply("c1")));

    await click(el(`[data-comment-id="c2"] .block-comment-thread__delete`));
    await set("comments", [without[0]]);
    expect(document.activeElement).toBe(el(reply("c1")));

    await click(
      el(`[data-comment-id="c1"] > .block-comment-thread__item .block-comment-thread__delete`),
    );
    await set("comments", []);
    expect(document.activeElement).toBe(el(ROOT_FIELD));
  });

  it("renders before mount as after, its status line empty", async () => {
    const { el, all } = await render(
      `<section uioCommentThread title="C" [comments]="v.comments()" [composer]="v.composer()"
         replyLabel="Reply" [maxLength]="10"></section>`,
      INIT,
      { before: "mount" },
    );
    expect(texts(all(".block-comment-thread__reply"))).toEqual(["Reply", "Reply"]);
    expect(text(el(".block-comment-thread__remaining"))).toBe("");
    expect(el(ROOT_FIELD).getAttribute("maxlength")).toBe("10");
  });
});
