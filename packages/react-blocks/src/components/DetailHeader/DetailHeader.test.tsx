// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Breadcrumb, DirectionProvider, Timer } from "@ui-organized/react";
import { DetailHeader, type DetailHeaderBreadcrumb } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLElement;
let unmount: (() => void) | undefined;
afterEach(async () => {
  if (unmount) await act(async () => unmount!());
  unmount = undefined;
  host?.remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

async function render(ui: React.ReactElement): Promise<HTMLElement> {
  host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  unmount = () => root.unmount();
  await act(async () => root.render(ui));
  return host;
}

/** A stand-in for a router's link, which takes `to` and renders an anchor. */
const Link = ({ to, ...props }: { to: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
  // eslint-disable-next-line jsx-a11y/anchor-has-content -- the block passes the children
  <a data-router="" href={`#${to}`} {...props} />
);

const CRUMBS: DetailHeaderBreadcrumb[] = [
  { label: "Home", href: "/" },
  { label: "Blog", href: "/blog" },
  { label: "Container queries", href: "/blog/container-queries" },
];

const BYLINE = {
  author: { name: "Vinny Rossi", description: "Design engineer", avatar: "vinny.jpg" },
  date: "3 March 2026",
  dateTime: "2026-03-03",
  detail: "6 min read",
};

const cover = <img src="cover.jpg" alt="" width={1600} height={900} />;

describe("DetailHeader", () => {
  it("renders the title alone as the page's heading, stacked, at the start", async () => {
    const el = await render(<DetailHeader title="Container queries" />);
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-detail-header block-detail-header--stacked block-detail-header--align-start block-detail-header--media-end",
    );
    const layout = section.querySelector(
      ":scope > .block-section__inner > .block-detail-header__layout",
    )!;
    expect([...layout.children].map((c) => c.className)).toEqual(["block-detail-header__body"]);
    const body = layout.firstElementChild!;
    expect(body.hasAttribute("data-theme")).toBe(false);
    expect([...body.children].map((c) => c.className)).toEqual(["block-detail-header__heading"]);
    const heading = body.firstElementChild!;
    expect([...heading.children].map((c) => c.className)).toEqual([
      "section-header section-header--lg",
    ]);
    const title = heading.querySelector("h1.section-header__title")!;
    expect(title.textContent).toBe("Container queries");
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);
  });

  it("orders the trail, tags, heading, byline, facts, countdown and actions, then the media", async () => {
    const el = await render(
      <DetailHeader
        breadcrumbs={CRUMBS}
        tags={["Layout", "CSS"]}
        title="Container queries"
        description="Lay out against the box, not the window."
        byline={BYLINE}
        meta={[{ label: "Level", value: "Intermediate" }]}
        countdown={{ to: Date.now() + 86_400_000 }}
        actions={<button type="button">Share</button>}
        media={cover}
      />,
    );
    const layout = el.querySelector(".block-detail-header__layout")!;
    expect([...layout.children].map((c) => c.className)).toEqual([
      "block-detail-header__body",
      "block-detail-header__media",
    ]);
    expect(
      [...layout.firstElementChild!.children].map((c) => c.className.split(" ").pop()),
    ).toEqual([
      "block-detail-header__breadcrumbs",
      "block-detail-header__heading",
      "block-detail-header__byline",
      "block-detail-header__meta",
      "block-detail-header__countdown",
      "block-detail-header__actions",
    ]);
    const heading = el.querySelector(".block-detail-header__heading")!;
    expect([...heading.children].map((c) => c.className.split(" ")[0])).toEqual([
      "block-detail-header__tags",
      "section-header",
    ]);
    expect(heading.querySelector(".section-header__description")!.textContent).toBe(
      "Lay out against the box, not the window.",
    );
    // Actions are the block's own row, not SectionHeader's.
    expect(heading.querySelector(".section-header__actions")).toBeNull();
    expect(el.querySelector(".block-detail-header__media img")!.getAttribute("src")).toBe(
      "cover.jpg",
    );
    expect(el.querySelector("section")!.className).toContain("block-detail-header--has-media");
  });

  it("draws its tags as a list of Tags", async () => {
    const el = await render(<DetailHeader title="Post" tags={["Layout", "CSS"]} />);
    const tags = [...el.querySelectorAll("ul.block-detail-header__tags > li > .tag")];
    expect(tags.map((tag) => tag.textContent)).toEqual(["Layout", "CSS"]);
    expect(tags[0]!.className).toContain("tag--brand");
    expect(tags[0]!.className).toContain("tag--subdued");
    const empty = await render(<DetailHeader title="Post" tags={[]} />);
    expect(empty.querySelector(".block-detail-header__tags")).toBeNull();
  });

  describe("breadcrumbs", () => {
    it("writes Breadcrumb's own markup, plus its class", () => {
      const ours = renderToStaticMarkup(<DetailHeader title="Post" breadcrumbs={CRUMBS} />);
      const doc = new DOMParser().parseFromString(ours, "text/html");
      const nav = doc.querySelector("nav")!;
      const library = renderToStaticMarkup(
        <Breadcrumb
          className="block-detail-header__breadcrumbs"
          items={CRUMBS.map(({ label, href }) => ({ label, href }))}
        />,
      );
      expect(nav.outerHTML).toBe(
        new DOMParser().parseFromString(library, "text/html").querySelector("nav")!.outerHTML,
      );
    });

    it("links every crumb but the last, which is the current page", async () => {
      const el = await render(<DetailHeader title="Post" breadcrumbs={CRUMBS} />);
      const nav = el.querySelector("nav.block-detail-header__breadcrumbs")!;
      expect(nav.getAttribute("aria-label")).toBe("Breadcrumb");
      const items = [...nav.querySelectorAll(".breadcrumb__item")];
      expect(items.map((item) => item.firstElementChild!.tagName)).toEqual(["A", "A", "SPAN"]);
      expect(items[1]!.querySelector("a")!.getAttribute("href")).toBe("/blog");
      const current = items[2]!.querySelector(".breadcrumb__current")!;
      expect(current.getAttribute("aria-current")).toBe("page");
      expect(current.textContent).toBe("Container queries");
      expect(nav.querySelectorAll(".breadcrumb__separator[aria-hidden='true']")).toHaveLength(2);
    });

    it("draws a crumb with nowhere to go as text, and takes breadcrumbLabel", async () => {
      const el = await render(
        <DetailHeader
          title="Post"
          breadcrumbLabel="You are here"
          breadcrumbs={[{ label: "Home", href: "/" }, { label: "Archive" }, { label: "Post" }]}
        />,
      );
      const nav = el.querySelector("nav")!;
      expect(nav.getAttribute("aria-label")).toBe("You are here");
      const archive = nav.querySelectorAll(".breadcrumb__item")[1]!.firstElementChild!;
      expect(archive.tagName).toBe("SPAN");
      expect(archive.hasAttribute("aria-current")).toBe(false);
    });

    it("links through a crumb's render, then renderLink, chaining the clicks", async () => {
      const calls: string[] = [];
      const el = await render(
        <DetailHeader
          title="Post"
          renderLink={(link) => (link.href === "/blog" ? <Link to={link.href} /> : undefined)}
          breadcrumbs={[
            {
              label: "Home",
              onClick: () => calls.push("crumb"),
              render: (
                <button type="button" className="mine" onClick={() => calls.push("element")} />
              ),
            },
            { label: "Blog", href: "/blog" },
            { label: "Post", href: "/blog/post" },
          ]}
        />,
      );
      const [home, blog] = [...el.querySelectorAll(".breadcrumb__link")] as HTMLElement[];
      expect(home!.tagName).toBe("BUTTON");
      expect(home!.className).toBe("breadcrumb__link mine");
      expect(home!.textContent).toBe("Home");
      await act(async () => home!.click());
      expect(calls).toEqual(["crumb", "element"]);
      expect(blog!.hasAttribute("data-router")).toBe(true);
      expect(blog!.getAttribute("href")).toBe("#/blog");
      // The last crumb is the current page, whatever renderLink would give it.
      expect(el.querySelectorAll(".breadcrumb__link")).toHaveLength(2);
    });

    it("draws no trail for an empty list", async () => {
      const el = await render(<DetailHeader title="Post" breadcrumbs={[]} />);
      expect(el.querySelector("nav")).toBeNull();
    });
  });

  it("draws the byline as an AvatarLabel, then the date in a time and the detail", async () => {
    const el = await render(<DetailHeader title="Post" byline={BYLINE} />);
    const byline = el.querySelector(".block-detail-header__byline")!;
    const author = byline.querySelector(":scope > .avatar-label.avatar-label--md")!;
    expect(author.querySelector(".avatar-label__name")!.textContent).toBe("Vinny Rossi");
    expect(author.querySelector(".avatar-label__description")!.textContent).toBe("Design engineer");
    const published = byline.querySelector(":scope > p.block-detail-header__published")!;
    const time = published.querySelector("time.block-detail-header__date")!;
    expect(time.textContent).toBe("3 March 2026");
    expect(time.getAttribute("datetime")).toBe("2026-03-03");
    expect(published.querySelector("span.block-detail-header__detail")!.textContent).toBe(
      "6 min read",
    );
  });

  it("leaves out the published line without a date or a detail", async () => {
    const el = await render(<DetailHeader title="Post" byline={{ author: { name: "Vinny" } }} />);
    expect(el.querySelector(".block-detail-header__byline .avatar-label")).not.toBeNull();
    expect(el.querySelector(".block-detail-header__published")).toBeNull();
  });

  it("draws the facts as a stacked DescriptionList, a value with an href as a link", async () => {
    const el = await render(
      <DetailHeader
        title="Case study"
        renderLink={(link) => (link.href === "/year" ? <Link to={link.href} /> : undefined)}
        meta={[
          { label: "Client", value: "Ottermill", href: "https://ottermill.example" },
          { label: "Year", value: "2026", href: "/year" },
          { label: "Role", value: "Design and build" },
        ]}
      />,
    );
    const list = el.querySelector("dl.block-detail-header__meta")!;
    expect(list.className).toContain("description-list--stacked");
    const items = [...list.querySelectorAll(":scope > .description-list__item")];
    expect(items.map((item) => item.querySelector("dt")!.textContent)).toEqual([
      "Client",
      "Year",
      "Role",
    ]);
    const client = items[0]!.querySelector("dd a")!;
    expect(client.getAttribute("href")).toBe("https://ottermill.example");
    expect(client.textContent).toBe("Ottermill");
    expect(items[1]!.querySelector("dd a")!.hasAttribute("data-router")).toBe(true);
    expect(items[2]!.querySelector("dd")!.textContent).toBe("Design and build");
    expect(items[2]!.querySelector("dd a")).toBeNull();
  });

  describe("layout", () => {
    it("puts a split's media at the end, or at the start when asked", async () => {
      const el = await render(<DetailHeader title="Post" layout="split" media={cover} />);
      expect(el.querySelector("section")!.className).toContain(
        "block-detail-header--split block-detail-header--align-start block-detail-header--media-end block-detail-header--has-media",
      );
      const start = await render(
        <DetailHeader title="Post" layout="split" mediaPosition="start" media={cover} />,
      );
      expect(start.querySelector("section")!.className).toContain(
        "block-detail-header--media-start",
      );
      // The text is first in the document either way.
      expect(
        start.querySelector(".block-detail-header__layout")!.firstElementChild!.className,
      ).toBe("block-detail-header__body");
    });

    it("sets a cover's text in the dark mode, whatever the tone", async () => {
      for (const tone of ["default", "subtle", "inverse", "none"] as const) {
        const el = await render(
          <DetailHeader title="Post" layout="cover" tone={tone} media={cover} />,
        );
        const body = el.querySelector(".block-detail-header__body")!;
        expect(body.getAttribute("data-theme"), tone).toBe("dark");
        expect(el.querySelector("section")!.className, tone).toContain(
          "block-detail-header--cover",
        );
        await act(async () => unmount!());
        unmount = undefined;
        host.remove();
      }
    });

    it("keeps a cover without media in the section's own colours", async () => {
      const el = await render(<DetailHeader title="Post" layout="cover" />);
      expect(el.querySelector(".block-detail-header__body")!.hasAttribute("data-theme")).toBe(
        false,
      );
      expect(el.querySelector("section")!.className).not.toContain("has-media");
      expect(el.querySelector(".block-detail-header__media")).toBeNull();
    });

    it("centres the text", async () => {
      const el = await render(<DetailHeader title="Post" align="center" />);
      expect(el.querySelector("section")!.className).toContain("block-detail-header--align-center");
      expect(el.querySelector(".section-header")!.className).toContain("section-header--center");
    });
  });

  it("takes headingLevel, and a caller's own name for the section", async () => {
    const el = await render(<DetailHeader title="Post" headingLevel={2} aria-label="Entry" />);
    expect(el.querySelector("h2.section-header__title")).not.toBeNull();
    const section = el.querySelector("section")!;
    expect(section.getAttribute("aria-label")).toBe("Entry");
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("forwards its ref, takes render, tone and className", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <DetailHeader ref={ref} render={<header />} tone="inverse" className="mine" title="Post" />,
    );
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("HEADER");
    expect(ref.current).toBe(root);
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.className).toContain("block-detail-header");
    expect(root.className).toContain("mine");
  });

  it("changes nothing but the direction stamps under rtl", () => {
    const ui = (
      <DetailHeader
        layout="split"
        mediaPosition="start"
        breadcrumbs={CRUMBS}
        tags={["Layout"]}
        title="Container queries"
        byline={BYLINE}
        meta={[{ label: "Level", value: "Intermediate" }]}
        countdown={{ to: "2999-01-01T00:00:00Z" }}
        media={cover}
      />
    );
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"')).toBe(ltr);
    // The trail's chevron is one glyph in either direction: CSS mirrors it.
    expect(rtl).toContain("breadcrumb__separator");
  });
});

describe("DetailHeader countdown", () => {
  const inADay = Date.now() + 86_400_000;

  it("holds the countdown's place on the server with a Timer at zero, hidden", () => {
    const html = renderToString(<DetailHeader title="Launch" countdown={{ to: inADay }} />);
    const doc = document.createElement("div");
    doc.innerHTML = html;
    const countdown = doc.querySelector(
      ".block-detail-header__body > .block-detail-header__countdown",
    )!;
    const placeholder = countdown.querySelector(":scope > span.block-detail-header__placeholder")!;
    expect(placeholder.getAttribute("aria-hidden")).toBe("true");
    expect(countdown.querySelectorAll(".timer")).toHaveLength(1);
    const timer = placeholder.querySelector(".timer")!;
    expect(timer.className).toContain("timer--lg");
    expect(timer.className).toContain("timer--boxed");
    expect([...timer.querySelectorAll(".timer__value")].map((v) => v.textContent)).toEqual([
      "00",
      "00",
      "00",
      "00",
    ]);
  });

  it("runs a Timer from the time left once mounted, with the parts asked for", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const now = Date.now();
    const el = await render(
      <DetailHeader
        title="Launch"
        countdown={{ to: new Date(now + 3_600_000).toISOString(), parts: ["minutes", "seconds"] }}
      />,
    );
    const countdown = el.querySelector(".block-detail-header__countdown")!;
    expect(countdown.querySelector(".block-detail-header__placeholder")).toBeNull();
    const timer = countdown.querySelector(":scope > .timer")!;
    expect(timer.querySelectorAll(".timer__segment")).toHaveLength(2);
  });

  it("calls onCountdownComplete once, and draws nothing, when the moment has passed", async () => {
    const onCountdownComplete = vi.fn();
    const el = await render(
      <DetailHeader
        title="Launch"
        countdown={{ to: Date.now() - 1000 }}
        onCountdownComplete={onCountdownComplete}
      />,
    );
    expect(el.querySelector(".block-detail-header__countdown")).toBeNull();
    expect(onCountdownComplete).toHaveBeenCalledTimes(1);
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const layout of ["stacked", "split", "cover"] as const) {
      const ui = (
        <DetailHeader
          layout={layout}
          breadcrumbs={CRUMBS}
          tags={["Layout", "CSS"]}
          title="Container queries"
          description="Lay out against the box."
          byline={BYLINE}
          meta={[{ label: "Level", value: "Intermediate", href: "#level" }]}
          countdown={{ to: Date.now() + 86_400_000 }}
          actions={<button type="button">Share</button>}
          media={cover}
        />
      );
      host = document.createElement("div");
      host.innerHTML = renderToString(ui);
      document.body.appendChild(host);
      expect(host.querySelector(".block-detail-header__placeholder"), layout).not.toBeNull();
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      let root: ReturnType<typeof hydrateRoot> | undefined;
      await act(async () => {
        root = hydrateRoot(host, ui);
      });
      expect(errors, layout).not.toHaveBeenCalled();
      errors.mockRestore();
      // Hydrated, the placeholder gives way to the running Timer.
      expect(host.querySelector(".block-detail-header__placeholder"), layout).toBeNull();
      expect(host.querySelector(".block-detail-header__countdown > .timer"), layout).not.toBeNull();
      await act(async () => root!.unmount());
      host.remove();
    }
  });
});

describe("DetailHeader countdown's clock", () => {
  const T0 = Date.UTC(2030, 0, 1);

  it("completes at its end, not a second after, and runs again at one second a second", async () => {
    vi.useFakeTimers({ now: T0 });
    const completed: number[] = [];
    const ui = (to: number) => (
      <DetailHeader
        title="Launch"
        countdown={{ to, parts: ["minutes", "seconds"] }}
        onCountdownComplete={() => completed.push(Date.now())}
      />
    );
    host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    unmount = () => root.unmount();
    const advance = (ms: number) => act(async () => void vi.advanceTimersByTime(ms));
    const seconds = () => host.querySelector('[data-type="seconds"]')?.textContent ?? null;

    await act(async () => root.render(ui(T0 + 2000)));
    await advance(1999);
    expect(seconds()).toBe("01");
    expect(completed).toEqual([]);
    await advance(1);
    expect(completed).toEqual([T0 + 2000]);
    expect(host.querySelector(".block-detail-header__countdown")).toBeNull();

    await act(async () => root.render(ui(T0 + 6000)));
    expect(seconds()).toBe("04");
    await advance(1000);
    expect(seconds()).toBe("03");
    await advance(1000);
    expect(seconds()).toBe("02");
    await advance(2000);
    expect(completed).toEqual([T0 + 2000, T0 + 6000]);
  });

  it("draws the library Timer's markup, at zero before mount", () => {
    const doc = document.createElement("div");
    doc.innerHTML = renderToString(
      <DetailHeader title="Launch" countdown={{ to: Date.now() + 86_400_000 }} />,
    );
    const placeholder = doc.querySelector(".block-detail-header__placeholder")!;
    const timer = renderToStaticMarkup(
      <Timer parts={["days", "hours", "minutes", "seconds"]} size="lg" variant="boxed" />,
    );
    // The same but for zag's ids, which named its machine's elements.
    expect(placeholder.innerHTML).toBe(timer.replace(/ id="[^"]*"/g, ""));
  });
});
