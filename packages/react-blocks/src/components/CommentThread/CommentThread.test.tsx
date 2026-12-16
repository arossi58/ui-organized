// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { CommentThread, type CommentThreadComment, type CommentThreadProps } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// The block finds a comment's buttons by its escaped id; jsdom has no CSS.escape.
(globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
  escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
};

let host: HTMLElement;
let unmount: (() => void) | undefined;
afterEach(async () => {
  if (unmount) await act(async () => unmount!());
  unmount = undefined;
  host?.remove();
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

const key = (target: Element, init: KeyboardEventInit) =>
  act(async () => {
    target.dispatchEvent(
      new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init }),
    );
  });

const vinny = { name: "Vinny Rossi", avatar: "/vinny.jpg" };
const bobby = { name: "Bobby Baccalieri" };
const artie = { name: "Artie Bucco" };

const comments: CommentThreadComment[] = [
  {
    id: "1",
    author: vinny,
    badge: "Author",
    body: "First line\nSecond line",
    date: "2 days ago",
    dateTime: "2026-12-11",
    deletable: true,
    replies: [
      { id: "1a", author: bobby, body: "Agreed.", date: "1 day ago", deletable: true },
      { id: "1b", author: artie, body: "Same here.", date: "1 day ago", edited: "Edited" },
    ],
  },
  { id: "2", author: bobby, body: "<b>not markup</b>", date: "Yesterday", deletable: true },
];

const composer = { label: "Add a comment", placeholder: "Say something", submitLabel: "Post" };
const base: CommentThreadProps = {
  title: "Comments",
  comments,
  composer,
  replyLabel: "Reply",
};

/** A caller that marks a send as under way the moment it hears of it, as a real one does. */
let setStatus: (status: CommentThreadProps["status"]) => void = () => {};
let sent: unknown[] = [];
function Sending(props: Partial<CommentThreadProps>) {
  const [status, set] = React.useState<CommentThreadProps["status"]>("idle");
  setStatus = set;
  return (
    <CommentThread
      {...base}
      {...props}
      status={status}
      onCommentSubmit={(submission) => {
        sent.push(submission);
        set("submitting");
      }}
    />
  );
}
afterEach(() => {
  sent = [];
});
const rootField = (el: Element) =>
  el.querySelector<HTMLTextAreaElement>(
    ".block-comment-thread > .block-comment-thread__composer textarea",
  )!;
const replyButton = (el: Element, id: string) =>
  el.querySelector<HTMLButtonElement>(
    `[data-comment-id="${id}"] > .block-comment-thread__item .block-comment-thread__reply`,
  )!;

describe("CommentThread", () => {
  it("is a section named by its title, with a list of comments and a composer", async () => {
    const { el } = await render(<CommentThread {...base} countLabel="4 comments" />);
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("SECTION");
    expect(root.className).toBe("block-comment-thread");
    expect(document.getElementById(root.getAttribute("aria-labelledby")!)!.textContent).toBe(
      "Comments",
    );
    expect(root.querySelector("h2")!.className).toContain("block-comment-thread__title");
    expect(root.querySelector(".block-comment-thread__count")!.textContent).toBe("4 comments");
    expect([...root.children].map((c) => c.className)).toEqual([
      "block-comment-thread__header",
      "block-comment-thread__list",
      "block-comment-thread__composer",
    ]);
    expect(root.querySelector("ol.block-comment-thread__list")!.children).toHaveLength(2);
  });

  it("draws a comment's author, badge, time and plain text, with its avatar as decoration", async () => {
    const { el } = await render(<CommentThread {...base} />);
    const first = el.querySelector('[data-comment-id="1"] > .block-comment-thread__item')!;
    expect(
      first.querySelector(".block-comment-thread__avatar > .avatar")!.getAttribute("aria-hidden"),
    ).toBe("true");
    expect(first.querySelector(".block-comment-thread__author")!.textContent).toBe("Vinny Rossi");
    expect(first.querySelector(".tag.block-comment-thread__badge")!.textContent).toBe("Author");
    const time = first.querySelector("time.block-comment-thread__date")!;
    expect(time.getAttribute("datetime")).toBe("2026-12-11");
    expect(first.querySelector(".block-comment-thread__body")!.textContent).toBe(
      "First line\nSecond line",
    );
    const second = el.querySelector('[data-comment-id="2"] .block-comment-thread__body')!;
    expect(second.textContent).toBe("<b>not markup</b>");
    expect(second.querySelector("b")).toBeNull();
    expect(
      el.querySelector('[data-comment-id="1b"] .block-comment-thread__edited')!.textContent,
    ).toBe("Edited");
  });

  it("nests replies in a list named for whom they answer, with no reply button of their own", async () => {
    const { el, rerender } = await render(<CommentThread {...base} />);
    const replies = el.querySelector('[data-comment-id="1"] > ul.block-comment-thread__replies')!;
    expect(replies.getAttribute("aria-label")).toBe("Replies to Vinny Rossi");
    expect(
      replies.querySelectorAll(":scope > li.block-comment-thread__comment--reply"),
    ).toHaveLength(2);
    expect(replies.querySelector(".block-comment-thread__reply")).toBeNull();
    expect(el.querySelector('[data-comment-id="2"] > ul')).toBeNull();
    await rerender(<CommentThread {...base} repliesLabel="Answers to {name}" />);
    expect(el.querySelector(".block-comment-thread__replies")!.getAttribute("aria-label")).toBe(
      "Answers to Vinny Rossi",
    );
  });

  it("draws no reply buttons when replies are off, unlabelled, or the reader is signed out", async () => {
    const { el, rerender } = await render(<CommentThread {...base} allowReplies={false} />);
    expect(el.querySelector(".block-comment-thread__reply")).toBeNull();
    await rerender(<CommentThread {...base} replyLabel={undefined} />);
    expect(el.querySelector(".block-comment-thread__reply")).toBeNull();
    await rerender(<CommentThread {...base} signedOut={<a href="/sign-in">Sign in</a>} />);
    expect(el.querySelector(".block-comment-thread__reply")).toBeNull();
    expect(el.querySelector(".block-comment-thread__composer")).toBeNull();
    expect(el.querySelector(".block-comment-thread__signed-out")!.textContent).toBe("Sign in");
  });

  it("opens one reply composer at a time, focuses it, and closes it on Cancel or Escape back to Reply", async () => {
    const { el } = await render(
      <CommentThread
        {...base}
        comments={[...comments, { id: "3", author: artie, body: "Hi", date: "Now" }]}
        replyComposer={{ ...composer, label: "Reply", cancelLabel: "Cancel" }}
      />,
    );
    const reply = replyButton(el, "1");
    expect(reply.getAttribute("aria-expanded")).toBe("false");
    await act(async () => reply.click());
    expect(reply.getAttribute("aria-expanded")).toBe("true");
    const form = el.querySelector(
      '[data-comment-id="1"] > form.block-comment-thread__composer--reply',
    )!;
    expect(form.nextElementSibling!.className).toBe("block-comment-thread__replies");
    expect(document.activeElement).toBe(form.querySelector("textarea"));
    expect(form.querySelector(".block-comment-thread__composer-avatar")).toBeNull();

    // Another comment's Reply moves the one composer there.
    await act(async () => replyButton(el, "3").click());
    expect(el.querySelectorAll(".block-comment-thread__composer--reply")).toHaveLength(1);
    expect(el.querySelector('[data-comment-id="3"] > form')).not.toBeNull();

    // Cancel closes it and puts focus back on its Reply.
    await act(async () =>
      el.querySelector<HTMLButtonElement>(".block-comment-thread__cancel")!.click(),
    );
    expect(el.querySelector(".block-comment-thread__composer--reply")).toBeNull();
    expect(document.activeElement).toBe(replyButton(el, "3"));

    // So does Escape in the field, and the draft is gone when it opens again.
    await act(async () => replyButton(el, "1").click());
    const field = el.querySelector<HTMLTextAreaElement>(
      ".block-comment-thread__composer--reply textarea",
    )!;
    await type(field, "Half a thought");
    await key(field, { key: "Escape" });
    expect(el.querySelector(".block-comment-thread__composer--reply")).toBeNull();
    expect(document.activeElement).toBe(replyButton(el, "1"));
    await act(async () => replyButton(el, "1").click());
    expect(
      el.querySelector<HTMLTextAreaElement>(".block-comment-thread__composer--reply textarea")!
        .value,
    ).toBe("");
  });

  it("sends the trimmed text and its parent, and refuses whitespace", async () => {
    const onCommentSubmit = vi.fn();
    const { el } = await render(<CommentThread {...base} onCommentSubmit={onCommentSubmit} />);
    const field = rootField(el);
    const submit = el.querySelector<HTMLButtonElement>(
      ".block-comment-thread > .block-comment-thread__composer .block-comment-thread__submit",
    )!;
    expect(submit.getAttribute("type")).toBe("submit");
    expect(submit.disabled).toBe(true);
    await type(field, "   \n ");
    expect(submit.disabled).toBe(true);
    await type(field, "  A new comment \n");
    expect(submit.disabled).toBe(false);
    await act(async () => submit.click());
    expect(onCommentSubmit).toHaveBeenCalledWith({ body: "A new comment" });

    await act(async () => replyButton(el, "2").click());
    const replyField = el.querySelector<HTMLTextAreaElement>(
      ".block-comment-thread__composer--reply textarea",
    )!;
    await type(replyField, "A reply");
    // Cmd or Ctrl with Enter sends; plain Enter doesn't.
    await key(replyField, { key: "Enter" });
    expect(onCommentSubmit).toHaveBeenCalledTimes(1);
    await key(replyField, { key: "Enter", ctrlKey: true });
    expect(onCommentSubmit).toHaveBeenLastCalledWith({ body: "A reply", parentId: "2" });
  });

  it("shows an error it was mounted with on the thread's own composer", async () => {
    const { el } = await render(
      <CommentThread {...base} status="error" errorMessage="Couldn't post that." />,
    );
    const fields = el.querySelectorAll("textarea");
    expect(fields).toHaveLength(1);
    expect(fields[0]!.getAttribute("aria-invalid")).toBe("true");
    expect(el.textContent).toContain("Couldn't post that.");
  });

  it("clears a composer when its send is done, keeps it on error, and shows the error there", async () => {
    const { el } = await render(<Sending errorMessage="Couldn't post that." />);
    const submit = () =>
      el.querySelector<HTMLButtonElement>(
        ".block-comment-thread > .block-comment-thread__composer .block-comment-thread__submit",
      )!;
    await type(rootField(el), "Hello");
    await act(async () => submit().click());
    expect(sent).toEqual([{ body: "Hello" }]);
    expect(rootField(el).value).toBe("Hello");
    expect(submit().getAttribute("aria-busy")).toBe("true");
    await act(async () => setStatus("error"));
    expect(rootField(el).value).toBe("Hello");
    expect(
      el.querySelector(".block-comment-thread > .block-comment-thread__composer")!.textContent,
    ).toContain("Couldn't post that.");
    // Sent again, and done.
    await act(async () => submit().click());
    expect(rootField(el).value).toBe("Hello");
    await act(async () => setStatus("idle"));
    expect(rootField(el).value).toBe("");
    expect(el.textContent).not.toContain("Couldn't post that.");
  });

  it("clears at once when the caller never marks the send as under way", async () => {
    const { el } = await render(<CommentThread {...base} onCommentSubmit={() => {}} />);
    await type(rootField(el), "Hello");
    await act(async () =>
      el.querySelector<HTMLButtonElement>(".block-comment-thread__submit")!.click(),
    );
    expect(rootField(el).value).toBe("");
  });

  it("closes a reply composer once its reply is sent, and returns focus to Reply", async () => {
    const { el } = await render(<Sending />);
    await act(async () => replyButton(el, "1").click());
    await type(el.querySelector(".block-comment-thread__composer--reply textarea")!, "Thanks");
    await act(async () =>
      el
        .querySelector<HTMLButtonElement>(
          ".block-comment-thread__composer--reply .block-comment-thread__submit",
        )!
        .click(),
    );
    expect(sent).toEqual([{ body: "Thanks", parentId: "1" }]);
    expect(el.querySelector(".block-comment-thread__composer--reply")).not.toBeNull();
    // The other composer can't send meanwhile.
    expect(
      el.querySelector<HTMLButtonElement>(
        ".block-comment-thread > .block-comment-thread__composer .block-comment-thread__submit",
      )!.disabled,
    ).toBe(true);
    await act(async () => setStatus("idle"));
    expect(el.querySelector(".block-comment-thread__composer--reply")).toBeNull();
    expect(document.activeElement).toBe(replyButton(el, "1"));
  });

  it("names a delete button by its author, reports it, and moves focus on once the comment is gone", async () => {
    const onCommentDelete = vi.fn();
    const props = { ...base, deleteLabel: "Delete", onCommentDelete };
    const { el, rerender } = await render(<CommentThread {...props} />);
    const deletes = [...el.querySelectorAll<HTMLButtonElement>(".block-comment-thread__delete")];
    // Only the deletable ones: 1, 1a and 2.
    expect(deletes.map((b) => b.getAttribute("aria-label"))).toEqual([
      "Delete comment by Vinny Rossi",
      "Delete comment by Bobby Baccalieri",
      "Delete comment by Bobby Baccalieri",
    ]);
    expect(deletes[0]!.textContent).toBe("Delete");

    // A reply: focus goes to the next reply's first button, or (none) its parent's.
    await act(async () => deletes[1]!.click());
    expect(onCommentDelete).toHaveBeenCalledWith("1a");
    const without1a = comments.map((c) =>
      c.id === "1" ? { ...c, replies: c.replies!.filter((r) => r.id !== "1a") } : c,
    );
    await rerender(<CommentThread {...props} comments={without1a} />);
    // 1b has no buttons of its own (not deletable, a reply), so the comment it answers takes focus.
    expect(document.activeElement).toBe(replyButton(el, "1"));

    // A top-level comment: focus goes to the next one's first button.
    await act(async () =>
      el
        .querySelector<HTMLButtonElement>(
          '[data-comment-id="1"] > .block-comment-thread__item .block-comment-thread__delete',
        )!
        .click(),
    );
    expect(onCommentDelete).toHaveBeenLastCalledWith("1");
    await rerender(<CommentThread {...props} comments={without1a.slice(1)} />);
    expect(document.activeElement).toBe(replyButton(el, "2"));

    // The last one: the composer.
    await act(async () =>
      el.querySelector<HTMLButtonElement>(".block-comment-thread__delete")!.click(),
    );
    await rerender(<CommentThread {...props} comments={[]} empty={<p>No comments yet</p>} />);
    expect(document.activeElement).toBe(rootField(el));
    expect(el.querySelector(".block-comment-thread__empty")!.textContent).toBe("No comments yet");
    expect(el.querySelector(".block-comment-thread__list")).toBeNull();
  });

  it("says the characters left only near the limit, in a polite region empty at first", async () => {
    const { el } = await render(<CommentThread {...base} maxLength={100} />);
    const field = rootField(el);
    expect(field.getAttribute("maxlength")).toBe("100");
    const region = el.querySelector(".block-comment-thread__remaining")!;
    expect(region.getAttribute("role")).toBe("status");
    expect(region.textContent).toBe("");
    await type(field, "x".repeat(50));
    expect(region.textContent).toBe("");
    await type(field, "x".repeat(85));
    expect(region.textContent).toBe("Characters left: 15");
  });

  it("draws the current user's avatar beside the composer, and the composer's words", async () => {
    const { el } = await render(<CommentThread {...base} currentUser={artie} />);
    const form = el.querySelector(".block-comment-thread > .block-comment-thread__composer")!;
    expect(
      form
        .querySelector(".block-comment-thread__composer-avatar > .avatar")!
        .getAttribute("aria-hidden"),
    ).toBe("true");
    expect(form.querySelector("label")!.textContent).toBe("Add a comment");
    expect(form.querySelector("textarea")!.getAttribute("placeholder")).toBe("Say something");
    expect(form.querySelector("textarea")!.getAttribute("rows")).toBe("3");
    expect(form.querySelector(".block-comment-thread__cancel")).toBeNull();
    expect(form.querySelector(".block-comment-thread__remaining")).toBeNull();
  });

  it("forwards its ref, takes render, and keeps the caller's class, attributes and name", async () => {
    const ref = createRef<HTMLElement>();
    const { el } = await render(
      <CommentThread
        {...base}
        ref={ref}
        render={<article />}
        className="theirs"
        data-testid="thread"
        aria-label="Discussion"
      />,
    );
    const root = el.firstElementChild!;
    expect(root.tagName).toBe("ARTICLE");
    expect(ref.current).toBe(root);
    expect(root.className).toBe("block-comment-thread theirs");
    expect(root.getAttribute("data-testid")).toBe("thread");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("changes nothing but the library's own direction stamps under rtl", () => {
    const ui = <CommentThread {...base} deleteLabel="Delete" maxLength={200} currentUser={artie} />;
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"')).toBe(ltr);
    // Only Ark's parts (the avatars and the field) carry one.
    expect(ltr.replace(/<[^>]*data-scope="[^"]*"[^>]*>/g, "")).not.toContain("dir=");
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const signedOut of [
      undefined,
      <a key="s" href="/in">
        Sign in
      </a>,
    ]) {
      const el = await hydrates(
        <CommentThread
          {...base}
          countLabel="4 comments"
          deleteLabel="Delete"
          maxLength={500}
          currentUser={artie}
          signedOut={signedOut}
        />,
        signedOut ? "signed out" : "signed in",
      );
      expect(el.querySelectorAll("li")).toHaveLength(4);
      await act(async () => unmount!());
      unmount = undefined;
      el.remove();
    }
  });
});
