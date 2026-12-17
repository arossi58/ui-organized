// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { ProfileHeader, type ProfileHeaderProfile, type ProfileHeaderStat } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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

const classes = (el: Element) => [...el.children].map((c) => c.className.split(" ").pop());

const Pin = () => <svg data-testid="pin" />;

const vinny: ProfileHeaderProfile = {
  name: "Vinny Rossi",
  handle: "@vinny",
  description: "Design lead, Platform team",
  bio: "Works on the design system.",
  badge: "Admin",
  badgeTone: "info",
  avatar: "/vinny.jpg",
  details: [
    { label: "Lisbon", icon: Pin },
    { label: "Joined March 2021" },
    { label: "vinny.example", href: "#site" },
  ],
};

const stats: ProfileHeaderStat[] = [
  { label: "Projects", value: "24" },
  { label: "Followers", value: "1,284", href: "#followers" },
];

const everything = (
  <ProfileHeader
    layout="cover"
    cover={<img data-testid="cover" alt="" src="/cover.jpg" />}
    profile={vinny}
    stats={stats}
    actions={<button type="button">Follow</button>}
    tabs={<nav data-testid="tabs" />}
  />
);

describe("ProfileHeader", () => {
  it("is a plain header at the start edge by default, with nothing it wasn't given", async () => {
    const { el } = await render(<ProfileHeader profile={{ name: "Vinny Rossi" }} />);
    const header = el.firstElementChild!;
    expect(header.tagName).toBe("HEADER");
    expect(header.className).toBe(
      "block-profile-header block-profile-header--plain block-profile-header--align-start block-profile-header--tone-default block-profile-header--avatar-xl",
    );
    expect(header.hasAttribute("data-tone")).toBe(false);
    expect(classes(header)).toEqual(["block-profile-header__inner"]);
    const inner = header.firstElementChild!;
    expect(classes(inner)).toEqual(["block-profile-header__main"]);
    expect(classes(inner.firstElementChild!)).toEqual([
      "block-profile-header__avatar",
      "block-profile-header__identity",
    ]);
    const identity = header.querySelector(".block-profile-header__identity")!;
    expect(classes(identity)).toEqual(["block-profile-header__title"]);
    expect(classes(identity.firstElementChild!)).toEqual(["text-strong-heading-large"]);
  });

  it("makes the name the page's h1, beside an avatar hidden from a screen reader", async () => {
    const { el } = await render(<ProfileHeader profile={vinny} />);
    const name = el.querySelector(".block-profile-header__name")!;
    expect(name.tagName).toBe("H1");
    expect(name.textContent).toBe("Vinny Rossi");
    const avatar = el.querySelector(".block-profile-header__avatar")!;
    expect(avatar.className).toContain("avatar avatar--xl");
    expect(avatar.getAttribute("aria-hidden")).toBe("true");
    expect(avatar.querySelector(".avatar__fallback")!.textContent).toBe("VR");
    expect(el.querySelector(".block-profile-header__handle")!.textContent).toBe("@vinny");
    expect(el.querySelector(".block-profile-header__description")!.textContent).toBe(
      "Design lead, Platform team",
    );
    expect(el.querySelector("p.block-profile-header__bio")!.textContent).toBe(
      "Works on the design system.",
    );
    const tag = el.querySelector(".block-profile-header__title > .tag")!;
    expect(tag.textContent).toBe("Admin");
    expect(tag.className).toContain("tag--info");
    expect(tag.className).toContain("tag--subdued");
    expect(tag.className).toContain("tag--sm");
  });

  it("takes a heading level and an avatar size", async () => {
    const { el } = await render(<ProfileHeader profile={vinny} headingLevel={2} avatarSize="lg" />);
    expect(el.querySelector(".block-profile-header__name")!.tagName).toBe("H2");
    expect(el.firstElementChild!.className).toContain("block-profile-header--avatar-lg");
    expect(el.querySelector(".block-profile-header__avatar")!.className).toContain("avatar--lg");
  });

  it("draws initials from nameText when the name is more than text, and from its words otherwise", async () => {
    const { el, rerender } = await render(
      <ProfileHeader
        profile={{
          name: (
            <>
              <em>Vinny</em> Rossi
            </>
          ),
        }}
      />,
    );
    expect(el.querySelector(".avatar__fallback")!.textContent).toBe("VR");
    await rerender(<ProfileHeader profile={{ name: <em>Platform</em>, nameText: "Core Team" }} />);
    expect(el.querySelector(".avatar__fallback")!.textContent).toBe("CT");
    expect(el.querySelector(".block-profile-header__name")!.textContent).toBe("Platform");
  });

  it("lists the details, each with its icon as decoration, and links the ones that go somewhere", async () => {
    const { el } = await render(<ProfileHeader profile={vinny} />);
    const items = [...el.querySelectorAll("ul.block-profile-header__details > li")];
    expect(items.map((li) => li.textContent)).toEqual([
      "Lisbon",
      "Joined March 2021",
      "vinny.example",
    ]);
    expect(
      items[0]!.querySelector(".block-profile-header__detail-icon [data-testid='pin']"),
    ).not.toBeNull();
    expect(items[0]!.querySelector("span.block-profile-header__detail-label")!.textContent).toBe(
      "Lisbon",
    );
    expect(items[1]!.querySelector(".block-profile-header__detail-icon")).toBeNull();
    const link = items[2]!.querySelector("a")!;
    expect(link.getAttribute("href")).toBe("#site");
    expect(link.className).toContain("btn--link-neutral");
    expect(link.className).toContain("block-profile-header__link");
    expect(link.hasAttribute("data-block-link")).toBe(true);
    expect(items[2]!.querySelector(".block-profile-header__detail-label")).toBeNull();
  });

  it("draws the stats as a description list in a named group, a linked figure named for both", async () => {
    const { el } = await render(<ProfileHeader profile={vinny} stats={stats} />);
    const group = el.querySelector(".block-profile-header__stats")!;
    expect(group.getAttribute("role")).toBe("group");
    expect(group.getAttribute("aria-label")).toBe("Stats");
    const list = group.querySelector(":scope > dl.block-profile-header__stat-list")!;
    const rows = [...list.children];
    expect(rows.map((row) => row.tagName)).toEqual(["DIV", "DIV"]);
    expect(rows.map((row) => [...row.children].map((c) => c.tagName))).toEqual([
      ["DT", "DD"],
      ["DT", "DD"],
    ]);
    expect(rows[0]!.querySelector("dt")!.textContent).toBe("Projects");
    expect(rows[0]!.querySelector("dd")!.textContent).toBe("24");
    expect(rows[0]!.querySelector("a")).toBeNull();
    const link = rows[1]!.querySelector("dd > a")!;
    expect(link.getAttribute("href")).toBe("#followers");
    expect(link.textContent).toBe("1,284");
    expect(link.getAttribute("aria-label")).toBe("1,284 Followers");
    expect(link.className).toContain("block-profile-header__link");
  });

  it("names the stats as it is told, and draws none for an empty list", async () => {
    const { el, rerender } = await render(
      <ProfileHeader profile={vinny} stats={stats} statsLabel="Chiffres" />,
    );
    expect(el.querySelector("[role='group']")!.getAttribute("aria-label")).toBe("Chiffres");
    await rerender(<ProfileHeader profile={{ ...vinny, details: [] }} stats={[]} />);
    expect(el.querySelector(".block-profile-header__stats")).toBeNull();
    expect(el.querySelector(".block-profile-header__details")).toBeNull();
  });

  it("routes detail and stat links through render and renderLink, and runs their onClick", async () => {
    const onClick = vi.fn();
    // eslint-disable-next-line jsx-a11y/anchor-has-content -- the block passes the children
    const own = <a href="/own" data-own="" />;
    const routed = (href: string) => (
      // eslint-disable-next-line jsx-a11y/anchor-has-content -- the block passes the children
      <a href={`/routed${href}`} data-routed="" />
    );
    const { el } = await render(
      <ProfileHeader
        profile={{
          name: "Vinny Rossi",
          details: [
            { label: "Site", href: "/site" },
            { label: "Team", render: own },
          ],
        }}
        stats={[{ label: "Followers", value: "12", href: "/followers", onClick }]}
        renderLink={(link) => (link.href ? routed(link.href) : undefined)}
      />,
    );
    const [site, team] = [...el.querySelectorAll(".block-profile-header__detail a")];
    expect(site!.getAttribute("href")).toBe("/routed/site");
    expect(site!.hasAttribute("data-routed")).toBe(true);
    expect(team!.getAttribute("href")).toBe("/own");
    expect(team!.hasAttribute("data-own")).toBe(true);
    const stat = el.querySelector<HTMLAnchorElement>("dd > a")!;
    expect(stat.getAttribute("href")).toBe("/routed/followers");
    stat.addEventListener("click", (event) => event.preventDefault());
    await act(async () => stat.click());
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("draws a cover only in the cover layout, with the actions and the tabs in their places", async () => {
    const { el, rerender } = await render(everything);
    const header = el.firstElementChild!;
    expect(header.className).toContain("block-profile-header--cover");
    expect(classes(header)).toEqual([
      "block-profile-header__cover",
      "block-profile-header__inner",
      "block-profile-header__tabs",
    ]);
    expect(
      header.querySelector(".block-profile-header__cover > [data-testid='cover']"),
    ).not.toBeNull();
    expect(classes(header.querySelector(".block-profile-header__main")!)).toEqual([
      "block-profile-header__avatar",
      "block-profile-header__identity",
      "block-profile-header__actions",
    ]);
    expect(
      header.querySelector(".block-profile-header__tabs > [data-testid='tabs']"),
    ).not.toBeNull();
    expect(classes(header.querySelector(".block-profile-header__inner")!)).toEqual([
      "block-profile-header__main",
      "text-default-body-large",
      "text-default-body-medium",
      "block-profile-header__stats",
    ]);

    // A cover given to a plain header is not drawn; a cover layout without one has no band.
    await rerender(<ProfileHeader profile={vinny} cover={<img alt="" src="/cover.jpg" />} />);
    expect(el.querySelector(".block-profile-header__cover")).toBeNull();
    await rerender(<ProfileHeader profile={vinny} layout="cover" />);
    expect(el.querySelector(".block-profile-header__cover")).toBeNull();
    expect(el.firstElementChild!.className).toContain("block-profile-header--cover");
  });

  it("names every alignment and tone, and takes the page's other mode when inverse", async () => {
    const { el, rerender } = await render(
      <ProfileHeader profile={vinny} align="center" tone="inverse" />,
    );
    const header = el.firstElementChild!;
    expect(header.className).toContain("block-profile-header--align-center");
    expect(header.className).toContain("block-profile-header--tone-inverse");
    expect(header.getAttribute("data-tone")).toBe("inverse");
    for (const tone of ["default", "subtle", "none"] as const) {
      await rerender(<ProfileHeader profile={vinny} tone={tone} />);
      expect(header.className, tone).toContain(`block-profile-header--tone-${tone}`);
      expect(header.hasAttribute("data-tone"), tone).toBe(false);
    }
    // The block's own tone attribute wins over a caller's.
    await rerender(<ProfileHeader profile={vinny} tone="inverse" {...{ "data-tone": "theirs" }} />);
    expect(header.getAttribute("data-tone")).toBe("inverse");
  });

  it("forwards its ref, takes render, and keeps the caller's class and attributes", async () => {
    const ref = createRef<HTMLElement>();
    const { el } = await render(
      <ProfileHeader
        ref={ref}
        render={<div />}
        className="theirs"
        data-testid="profile"
        aria-label="Profile"
        profile={vinny}
      />,
    );
    const root = el.firstElementChild!;
    expect(root.tagName).toBe("DIV");
    expect(ref.current).toBe(root);
    expect(root.classList.contains("theirs")).toBe(true);
    expect(root.classList.contains("block-profile-header")).toBe(true);
    expect(root.getAttribute("data-testid")).toBe("profile");
    expect(root.getAttribute("aria-label")).toBe("Profile");
  });

  it("is the same markup in either direction, but for the avatar's own dir", () => {
    const ltr = renderToStaticMarkup(everything);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{everything}</DirectionProvider>);
    // The Avatar is a library component, which carries the page's direction
    // itself. Nothing of the header's own does: the page's does the rest.
    expect(rtl.replaceAll(' dir="rtl"', ' dir="ltr"')).toBe(ltr);
    const header = new DOMParser().parseFromString(rtl, "text/html").body.firstElementChild!;
    const directed = [...header.querySelectorAll("[dir]")].map((el) => el.className.split(" ")[0]);
    expect(directed).toEqual(["avatar", "avatar__image", "avatar__fallback"]);
  });

  it("hydrates its server markup without a mismatch", async () => {
    const el = await hydrates(everything, "everything");
    expect(el.querySelectorAll("dt")).toHaveLength(2);
    await act(async () => unmount!());
    unmount = undefined;
    el.remove();
    await hydrates(<ProfileHeader profile={{ name: "Vinny Rossi" }} align="center" />, "minimal");
  });
});
