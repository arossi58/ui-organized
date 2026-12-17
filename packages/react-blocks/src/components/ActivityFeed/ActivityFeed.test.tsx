// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { ActivityFeed, type ActivityFeedGroup, type ActivityFeedItem } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const Bell = (props: Record<string, unknown>) => <svg data-icon="bell" {...props} />;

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

const vinny = { name: "Vinny Rossi", avatar: "/vinny.jpg" };
const bobby = { name: "Bobby Baccalieri" };

const items: ActivityFeedItem[] = [
  {
    id: "a",
    actor: vinny,
    text: "Vinny Rossi closed the order",
    date: "2 hours ago",
    dateTime: "2026-12-13T10:00",
    unread: true,
  },
  {
    id: "b",
    actor: bobby,
    text: "Bobby Baccalieri commented",
    detail: "Looks good to me.",
    date: "3 hours ago",
    href: "/orders/1",
  },
  { id: "c", icon: Bell, tone: "success", text: "The export finished", date: "4 hours ago" },
];

const groups: ActivityFeedGroup[] = [
  { title: "Today", items: items.slice(0, 2) },
  { id: "yesterday", title: "Yesterday", items: items.slice(2) },
];

/** A router's link: it renders its own anchor from `to`. */
const Link = ({ to, children, ...props }: { to: string; children?: React.ReactNode }) => (
  <a data-router="" href={to} {...props}>
    {children}
  </a>
);

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim();

describe("ActivityFeed", () => {
  it("is a section named by its title, with a feed's class and nothing it wasn't given", async () => {
    const { el } = await render(<ActivityFeed title="Activity" items={items} />);
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("SECTION");
    expect(root.className).toBe("block-activity-feed block-activity-feed--feed");
    const h2 = root.querySelector("h2")!;
    expect(h2.className).toContain("block-activity-feed__title");
    expect(document.getElementById(root.getAttribute("aria-labelledby")!)!.textContent).toBe(
      "Activity",
    );
    expect(root.querySelector(".block-activity-feed__description")).toBeNull();
    expect(root.querySelector(".block-activity-feed__actions")).toBeNull();
    expect(root.querySelector(".block-activity-feed__count")).toBeNull();
    expect(root.querySelector(".block-activity-feed__footer")).toBeNull();
    expect(root.querySelector(".block-activity-feed__body")!.hasAttribute("aria-busy")).toBe(false);
  });

  it("draws flat items as one list, and groups as sections named by their headings", async () => {
    const { el, rerender } = await render(<ActivityFeed title="Activity" items={items} />);
    expect(el.querySelectorAll("ul.block-activity-feed__list")).toHaveLength(1);
    expect(el.querySelector(".block-activity-feed__group")).toBeNull();
    expect(el.querySelectorAll("li.block-activity-feed__item")).toHaveLength(3);

    await rerender(<ActivityFeed title="Activity" headingLevel={3} groups={groups} />);
    const sections = [...el.querySelectorAll("section.block-activity-feed__group")];
    expect(sections).toHaveLength(2);
    for (const [index, section] of sections.entries()) {
      const heading = section.querySelector("h4")!;
      expect(heading.className).toContain("block-activity-feed__group-title");
      expect(section.getAttribute("aria-labelledby")).toBe(heading.id);
      expect(heading.textContent).toBe(groups[index]!.title);
      expect(section.querySelectorAll("li")).toHaveLength(groups[index]!.items.length);
    }
  });

  it("draws an actor's avatar as decoration, an icon in its tone, and the sentence, detail and time", async () => {
    const { el } = await render(<ActivityFeed title="Activity" items={items} />);
    const [first, second, third] = [...el.querySelectorAll("li")];
    const avatar = first!.querySelector(".block-activity-feed__media > .avatar")!;
    expect(avatar.getAttribute("aria-hidden")).toBe("true");
    expect(text(first!.querySelector(".block-activity-feed__text"))).toBe(
      "Vinny Rossi closed the order",
    );
    const time = first!.querySelector("time.block-activity-feed__date")!;
    expect(time.getAttribute("datetime")).toBe("2026-12-13T10:00");
    expect(time.textContent).toBe("2 hours ago");
    expect(second!.querySelector(".block-activity-feed__detail")!.textContent).toBe(
      "Looks good to me.",
    );
    expect(second!.querySelector("time")!.hasAttribute("datetime")).toBe(false);
    const icon = third!.querySelector(".block-activity-feed__media > .featured-icon")!;
    expect(icon.className).toContain("featured-icon--success");
  });

  it("marks unread with a dot and a hidden word, never colour alone", async () => {
    const { el, rerender } = await render(<ActivityFeed title="Activity" items={items} />);
    const [first, second] = [...el.querySelectorAll("li")];
    expect(first!.classList.contains("block-activity-feed__item--unread")).toBe(true);
    expect(
      first!.querySelector(".block-activity-feed__unread > .block-activity-feed__sr")!.textContent,
    ).toBe("Unread");
    expect(second!.querySelector(".block-activity-feed__unread")).toBeNull();
    await rerender(<ActivityFeed title="Activity" items={items} unreadLabel="New" />);
    expect(el.querySelector(".block-activity-feed__sr")!.textContent).toBe("New");
  });

  it("makes an item with an href a link, with onItemActivate a button, and reports which", async () => {
    const onItemActivate = vi.fn();
    const { el, rerender } = await render(<ActivityFeed title="Activity" items={items} />);
    expect(el.querySelectorAll(".block-activity-feed__link")).toHaveLength(1);
    const link = el.querySelector("a.block-activity-feed__link")!;
    expect(link.getAttribute("href")).toBe("/orders/1");
    expect(link.textContent).toBe("Bobby Baccalieri commented");
    expect(link.closest("li")!.classList.contains("block-activity-feed__item--linked")).toBe(true);

    await rerender(<ActivityFeed title="Activity" items={items} onItemActivate={onItemActivate} />);
    const buttons = el.querySelectorAll<HTMLButtonElement>("button.block-activity-feed__link");
    expect(buttons).toHaveLength(2);
    expect(buttons[0]!.getAttribute("type")).toBe("button");
    await act(async () => buttons[1]!.click());
    expect(onItemActivate).toHaveBeenCalledWith("c");
    // A link reports too, on its way.
    el.querySelector<HTMLAnchorElement>("a.block-activity-feed__link")!.addEventListener(
      "click",
      (event) => event.preventDefault(),
    );
    await act(async () =>
      el.querySelector<HTMLAnchorElement>("a.block-activity-feed__link")!.click(),
    );
    expect(onItemActivate).toHaveBeenLastCalledWith("b");
  });

  it("takes a router link through renderLink", async () => {
    const { el } = await render(
      <ActivityFeed
        title="Activity"
        items={items}
        renderLink={(link) => <Link to={`/app${link.href}`} />}
      />,
    );
    const link = el.querySelector("a.block-activity-feed__link")!;
    expect(link.hasAttribute("data-router")).toBe(true);
    expect(link.getAttribute("href")).toBe("/app/orders/1");
  });

  it("shows the unread count as a Tag with words, and mark-all-read only while something is unread", async () => {
    const onMarkAllRead = vi.fn();
    const { el, rerender } = await render(
      <ActivityFeed
        title="Notifications"
        items={items}
        unreadCount={3}
        markAllReadLabel="Mark all as read"
        onMarkAllRead={onMarkAllRead}
      />,
    );
    const tag = el.querySelector(
      ".block-activity-feed__title-row > .tag.block-activity-feed__count",
    )!;
    expect(tag.querySelector("[aria-hidden='true']")!.textContent).toBe("3");
    expect(tag.querySelector(".block-activity-feed__sr")!.textContent).toBe("Unread: 3");
    const button = el.querySelector<HTMLButtonElement>(".block-activity-feed__mark-read")!;
    expect(button.textContent).toBe("Mark all as read");
    await act(async () => button.click());
    expect(onMarkAllRead).toHaveBeenCalledTimes(1);

    // The caller's count wins over the items.
    await rerender(
      <ActivityFeed title="Notifications" items={items} unreadCount={0} markAllReadLabel="Mark" />,
    );
    expect(el.querySelector(".block-activity-feed__count")).toBeNull();
    expect(el.querySelector(".block-activity-feed__mark-read")).toBeNull();
    // Without a count, the items say.
    await rerender(<ActivityFeed title="Notifications" items={items} markAllReadLabel="Mark" />);
    expect(el.querySelector(".block-activity-feed__mark-read")).not.toBeNull();
    await rerender(
      <ActivityFeed title="Notifications" items={items.slice(1)} markAllReadLabel="Mark" />,
    );
    expect(el.querySelector(".block-activity-feed__mark-read")).toBeNull();
    await rerender(
      <ActivityFeed
        title="Notifications"
        items={items}
        unreadCount={5}
        unreadCountLabel="{count} new"
      />,
    );
    expect(
      el.querySelector(".block-activity-feed__count .block-activity-feed__sr")!.textContent,
    ).toBe("5 new");
  });

  it("moves focus to the first item when mark-all-read leaves with focus on it", async () => {
    function Harness() {
      const [list, setList] = React.useState(items);
      return (
        <ActivityFeed
          title="Notifications"
          items={list}
          markAllReadLabel="Mark all as read"
          onMarkAllRead={() => setList((all) => all.map((item) => ({ ...item, unread: false })))}
        />
      );
    }
    const { el } = await render(<Harness />);
    const button = el.querySelector<HTMLButtonElement>(".block-activity-feed__mark-read")!;
    button.focus();
    await act(async () => button.click());
    expect(el.querySelector(".block-activity-feed__mark-read")).toBeNull();
    expect(el.querySelector(".block-activity-feed__unread")).toBeNull();
    expect(document.activeElement).toBe(el.querySelector("a.block-activity-feed__link"));
  });

  it("draws the timeline with Timeline's marker: the icon, or a dot in its tone", async () => {
    const { el } = await render(
      <ActivityFeed
        title="History"
        variant="timeline"
        items={[...items, { id: "d", tone: "error", text: "Payment failed", date: "Monday" }]}
      />,
    );
    expect(el.firstElementChild!.className).toBe(
      "block-activity-feed block-activity-feed--timeline",
    );
    const markers = [...el.querySelectorAll("li > .block-timeline__marker")];
    expect(markers).toHaveLength(4);
    expect(el.querySelector(".avatar")).toBeNull();
    expect(markers[0]!.firstElementChild!.className).toBe(
      "block-timeline__dot block-activity-feed__dot--neutral",
    );
    expect(markers[2]!.querySelector(".featured-icon")).not.toBeNull();
    expect(markers[3]!.firstElementChild!.className).toBe(
      "block-timeline__dot block-activity-feed__dot--error",
    );
  });

  it("appends skeleton rows and marks the body busy while loading", async () => {
    const { el, rerender } = await render(<ActivityFeed title="Activity" items={items} loading />);
    const body = el.querySelector(".block-activity-feed__body")!;
    expect(body.getAttribute("aria-busy")).toBe("true");
    expect(body.lastElementChild!.className).toBe("block-activity-feed__loading");
    expect(el.querySelectorAll(".block-activity-feed__skeleton")).toHaveLength(3);
    expect(el.querySelectorAll("li")).toHaveLength(3);
    await rerender(<ActivityFeed title="Activity" items={items} />);
    expect(el.querySelector(".block-activity-feed__loading")).toBeNull();
  });

  it("shows the empty slot when there is nothing, but not while loading", async () => {
    const empty = <p data-testid="empty">Nothing yet</p>;
    const { el, rerender } = await render(
      <ActivityFeed title="Activity" items={[]} empty={empty} />,
    );
    expect(el.querySelector(".block-activity-feed__empty [data-testid='empty']")).not.toBeNull();
    await rerender(
      <ActivityFeed title="Activity" groups={[{ title: "Today", items: [] }]} empty={empty} />,
    );
    expect(el.querySelector(".block-activity-feed__empty")).not.toBeNull();
    await rerender(<ActivityFeed title="Activity" items={[]} empty={empty} loading />);
    expect(el.querySelector(".block-activity-feed__empty")).toBeNull();
    await rerender(<ActivityFeed title="Activity" items={items} empty={empty} />);
    expect(el.querySelector(".block-activity-feed__empty")).toBeNull();
  });

  it("draws the description, actions and footer where they go", async () => {
    const { el } = await render(
      <ActivityFeed
        title="Activity"
        description="What your team did."
        actions={<button type="button">Settings</button>}
        footer={<button type="button">Load more</button>}
        items={items}
      />,
    );
    const root = el.firstElementChild!;
    expect([...root.children].map((c) => c.className)).toEqual([
      "block-activity-feed__header",
      "block-activity-feed__body",
      "block-activity-feed__footer",
    ]);
    expect(root.querySelector(".block-activity-feed__description")!.textContent).toBe(
      "What your team did.",
    );
    expect(root.querySelector(".block-activity-feed__actions")!.textContent).toBe("Settings");
    expect(root.querySelector(".block-activity-feed__footer")!.textContent).toBe("Load more");
  });

  it("forwards its ref, takes render, and keeps the caller's class, attributes and name", async () => {
    const ref = createRef<HTMLElement>();
    const { el } = await render(
      <ActivityFeed
        ref={ref}
        render={<aside />}
        className="theirs"
        data-testid="feed"
        aria-label="Recent"
        title="Activity"
        items={items}
      />,
    );
    const root = el.firstElementChild!;
    expect(root.tagName).toBe("ASIDE");
    expect(ref.current).toBe(root);
    expect(root.classList.contains("theirs")).toBe(true);
    expect(root.getAttribute("data-testid")).toBe("feed");
    expect(root.getAttribute("aria-label")).toBe("Recent");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("changes nothing but the avatars' own direction stamps under rtl", () => {
    const ui = (
      <ActivityFeed
        title="Activity"
        groups={groups}
        unreadCount={2}
        markAllReadLabel="Mark all as read"
        onItemActivate={() => {}}
        footer={<p>More</p>}
        loading
      />
    );
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"')).toBe(ltr);
    // The block stamps no direction of its own: only the Avatars (Ark) carry one.
    expect(ltr.replace(/<[^>]*data-scope="avatar"[^>]*>/g, "")).not.toContain("dir=");
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const variant of ["feed", "timeline"] as const) {
      for (const loading of [false, true]) {
        const el = await hydrates(
          <ActivityFeed
            title="Activity"
            variant={variant}
            groups={groups}
            unreadCount={1}
            markAllReadLabel="Mark all as read"
            onItemActivate={() => {}}
            loading={loading}
            footer={<button type="button">Load more</button>}
          />,
          `${variant} ${loading}`,
        );
        expect(el.querySelectorAll("li")).toHaveLength(3);
        await act(async () => unmount!());
        unmount = undefined;
        el.remove();
      }
    }
  });
});
