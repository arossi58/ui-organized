// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { Events, type EventItem } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLElement;
let unmount: (() => void) | undefined;
afterEach(async () => {
  if (unmount) await act(async () => unmount!());
  unmount = undefined;
  host?.remove();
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

const EVENTS: EventItem[] = [
  {
    title: "Open studio",
    href: "#studio",
    day: "14",
    month: "Mar",
    date: "14 March 2026, 18:00",
    dateTime: "2026-03-14T18:00",
    location: "Lisbon studio",
    description: "An evening of demos and questions.",
    image: { src: "studio.jpg", alt: "", width: 800, height: 450 },
    tags: ["Meetup", "Free"],
    action: { label: "Register", href: "#register" },
  },
  {
    id: "workshop",
    title: (
      <>
        Tokens <em>workshop</em>
      </>
    ),
    day: "2",
    month: "Apr",
    date: "2 April 2026",
  },
];

const classes = (el: Element) => [...el.children].map((child) => child.className.split(" ")[0]);

describe("Events", () => {
  it("renders a titled section over a list of articles, a row each", async () => {
    const { el } = await render(
      <Events eyebrow="Events" title="Coming up" description="Join us." events={EVENTS} />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-events block-events--list block-events--align-start",
    );
    const title = section.querySelector(".section-header__title")!;
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);
    const layout = section.querySelector(".block-section__inner > .block-events__layout")!;
    expect(classes(layout)).toEqual(["section-header", "block-events__list"]);
    const list = layout.querySelector("ul")!;
    expect(list.className).toBe("block-events__list");
    const items = [...list.querySelectorAll(":scope > li.block-events__item > article")];
    expect(items).toHaveLength(2);
    expect(items[0]!.className).toBe("block-event block-event--linked");
    expect(items[1]!.className).toBe("block-event");
    // A list draws no card and no picture.
    expect(classes(items[0]!)).toEqual([
      "block-event__date",
      "block-event__body",
      "block-event__action",
    ]);
    expect(el.querySelector(".card")).toBeNull();
    expect(el.querySelector("img")).toBeNull();
    expect(classes(items[1]!)).toEqual(["block-event__date", "block-event__body"]);
  });

  it("hides the date block, and reads the whole date from a time element", async () => {
    const { el } = await render(<Events title="Coming up" events={EVENTS} />);
    const [first, second] = [...el.querySelectorAll("article")];
    const block = first!.querySelector(".block-event__date")!;
    expect(block.getAttribute("aria-hidden")).toBe("true");
    expect(
      [...block.children].map((part) => [part.className.split(" ")[0], part.textContent]),
    ).toEqual([
      ["block-event__day", "14"],
      ["block-event__month", "Mar"],
    ]);
    const facts = [...first!.querySelectorAll("ul.block-event__facts > li")];
    expect(facts.map((fact) => fact.className)).toEqual([
      "block-event__fact block-event__fact--date",
      "block-event__fact block-event__fact--location",
    ]);
    const time = facts[0]!.querySelector("time")!;
    expect(time.textContent).toBe("14 March 2026, 18:00");
    expect(time.getAttribute("datetime")).toBe("2026-03-14T18:00");
    expect(facts[1]!.textContent).toBe("Lisbon studio");
    // No dateTime and no location: a time with its text alone.
    const bare = second!.querySelectorAll(".block-event__fact");
    expect(bare).toHaveLength(1);
    expect(bare[0]!.querySelector("time")!.hasAttribute("datetime")).toBe(false);
  });

  it("makes the title the link, and keeps the action its own button", async () => {
    const { el } = await render(<Events title="Coming up" events={EVENTS} />);
    const [first, second] = [...el.querySelectorAll("article")];
    const body = first!.querySelector(".block-event__body")!;
    expect(classes(body)).toEqual([
      "block-event__title",
      "block-event__tags",
      "block-event__facts",
      "block-event__description",
    ]);
    const heading = body.querySelector("h3.block-event__title")!;
    const link = heading.querySelector("a")!;
    expect(link.getAttribute("href")).toBe("#studio");
    expect(link.textContent).toBe("Open studio");
    expect(link.classList.contains("block-event__link")).toBe(true);
    expect(link.classList.contains("btn--link-neutral")).toBe(true);
    expect(
      [...body.querySelectorAll(".block-event__tags > .tag")].map((t) => t.textContent),
    ).toEqual(["Meetup", "Free"]);
    const action = first!.querySelector(".block-event__action > a")!;
    expect(action.getAttribute("href")).toBe("#register");
    expect(action.textContent).toBe("Register");
    expect(action.classList.contains("btn--secondary")).toBe(true);
    expect(action.classList.contains("btn--sm")).toBe(true);
    expect(first!.querySelectorAll("a")).toHaveLength(2);

    // No link: the title is text, and nothing in the event takes focus.
    expect(second!.querySelector("h3")!.textContent).toBe("Tokens workshop");
    expect(second!.querySelector("a, button")).toBeNull();
    expect(classes(second!.querySelector(".block-event__body")!)).toEqual([
      "block-event__title",
      "block-event__facts",
    ]);
  });

  it("puts each event in a card, the picture on top with the date block over it", async () => {
    const { el, rerender } = await render(
      <Events title="Coming up" variant="cards" events={EVENTS} />,
    );
    expect(el.querySelector("section")!.classList.contains("block-events--cards")).toBe(true);
    expect(el.querySelector("ul")!.className).toBe(
      "block-grid block-grid--cols-3 block-grid--gap-md block-events__list",
    );
    const [first, second] = [...el.querySelectorAll("li.block-events__item > article")];
    const card = first!.querySelector(":scope > .card.block-event__card")!;
    expect(card.classList.contains("card--padding-none")).toBe(true);
    expect(classes(card)).toEqual([
      "block-event__media",
      "block-event__body",
      "block-event__action",
    ]);
    const media = card.querySelector(".block-event__media")!;
    expect(media.className).toBe("block-event__media block-event__media--image");
    expect(classes(media)).toEqual(["block-event__image", "block-event__date"]);
    const img = media.querySelector("img")!;
    expect(img.getAttribute("src")).toBe("studio.jpg");
    expect(img.getAttribute("alt")).toBe("");
    expect(img.getAttribute("width")).toBe("800");
    expect(img.getAttribute("height")).toBe("450");
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(img.getAttribute("decoding")).toBe("async");
    // No picture: the date block alone.
    const plain = second!.querySelector(".block-event__media")!;
    expect(plain.className).toBe("block-event__media");
    expect(classes(plain)).toEqual(["block-event__date"]);

    await rerender(<Events title="Coming up" variant="cards" columns={2} events={EVENTS} />);
    expect(el.querySelector("ul")!.classList.contains("block-grid--cols-2")).toBe(true);
  });

  it("shows noEvents in place of the list, and a footer under either", async () => {
    const { el, rerender } = await render(
      <Events
        title="Coming up"
        events={[]}
        noEvents={<p>Nothing planned yet.</p>}
        footer={<a href="#past">Past events</a>}
      />,
    );
    const layout = el.querySelector(".block-events__layout")!;
    expect(classes(layout)).toEqual([
      "section-header",
      "block-events__empty",
      "block-events__footer",
    ]);
    expect(layout.querySelector(".block-events__empty")!.textContent).toBe("Nothing planned yet.");
    expect(layout.querySelector("ul")).toBeNull();

    // No events and no noEvents: nothing where the list was.
    await rerender(<Events title="Coming up" events={[]} />);
    expect(classes(layout)).toEqual(["section-header"]);
    // Events: noEvents is not drawn.
    await rerender(<Events title="Coming up" events={EVENTS} noEvents="None" footer="More" />);
    expect(classes(layout)).toEqual([
      "section-header",
      "block-events__list",
      "block-events__footer",
    ]);
  });

  it("takes a heading level, and the section's own level with no title", async () => {
    const { el, rerender } = await render(
      <Events title="Coming up" headingLevel={3} events={EVENTS} />,
    );
    expect(el.querySelector(".section-header__title")!.tagName).toBe("H3");
    expect(el.querySelector(".block-event__title")!.tagName).toBe("H4");
    await rerender(<Events aria-label="Events" events={EVENTS} />);
    const section = el.querySelector("section")!;
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
    expect(el.querySelector(".section-header")).toBeNull();
    expect(el.querySelector(".block-event__title")!.tagName).toBe("H2");
  });

  it("centres, and takes render, a ref, a tone, renderLink and an event's own render", async () => {
    const ref = createRef<HTMLElement>();
    const onClick = vi.fn();
    const renderLink = vi.fn(() => <button type="button" className="router" />);
    const events: EventItem[] = [
      EVENTS[0]!,
      { ...EVENTS[1]!, render: <button type="button" className="own" />, onClick },
    ];
    const { el } = await render(
      <Events
        ref={ref}
        render={<div />}
        tone="inverse"
        align="center"
        title="Coming up"
        events={events}
        renderLink={renderLink}
      />,
    );
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("DIV");
    expect(ref.current).toBe(root);
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.classList.contains("block-events--align-center")).toBe(true);
    expect(root.querySelector(".section-header")!.className).toContain("section-header--center");
    // The first event's title and its action; the second has its own element.
    expect(renderLink).toHaveBeenCalledTimes(2);
    expect(el.querySelector("button.router.block-event__link")!.textContent).toBe("Open studio");
    expect(el.querySelector(".block-event__action > button.router")!.textContent).toBe("Register");
    const own = el.querySelector<HTMLElement>("button.own.block-event__link")!;
    expect(own.closest("article")!.classList.contains("block-event--linked")).toBe(true);
    await act(async () => own.click());
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("renders the same markup under rtl", () => {
    for (const variant of ["list", "cards"] as const) {
      const ui = <Events variant={variant} title="Coming up" events={EVENTS} />;
      expect(renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>)).toBe(
        renderToStaticMarkup(ui),
      );
    }
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const variant of ["list", "cards"] as const) {
      const ui = (
        <Events
          variant={variant}
          title="Coming up"
          events={EVENTS}
          footer={<a href="#past">Past events</a>}
        />
      );
      host = document.createElement("div");
      host.innerHTML = renderToString(ui);
      document.body.appendChild(host);
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      await act(async () => {
        const root = hydrateRoot(host, ui);
        unmount = () => root.unmount();
      });
      expect(errors).not.toHaveBeenCalled();
      errors.mockRestore();
      await act(async () => unmount!());
      unmount = undefined;
      host.remove();
    }
  });
});
