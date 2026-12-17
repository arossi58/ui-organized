// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { Team, type TeamMember } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// A wall's tooltips are zag machines, which find their parts by escaped id and
// measure them; jsdom has neither CSS nor ResizeObserver.
(globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
  escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

let host: HTMLElement;
// Unmounted, not just removed: an open tooltip is portalled outside the host.
let unmount: (() => void) | undefined;
afterEach(async () => {
  if (unmount) await act(async () => unmount!());
  unmount = undefined;
  host?.remove();
});

async function render(ui: React.ReactElement): Promise<HTMLElement> {
  host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  unmount = () => root.unmount();
  await act(async () => root.render(ui));
  return host;
}

// Icons supplied as components, so no icon set has to be registered.
const Site = (props: Record<string, unknown>) => <svg data-icon="site" {...props} />;
const Mail = (props: Record<string, unknown>) => <svg data-icon="mail" {...props} />;

const members: TeamMember[] = [
  {
    name: "Vinny Rossi",
    role: "Design lead",
    bio: "Draws the system before anyone builds it.",
    links: [
      { label: "Vinny Rossi's site", href: "/people/vinny", icon: Site },
      { label: "Email Vinny Rossi", href: "mailto:vinny@example.com", icon: Mail },
    ],
  },
  {
    id: "silvio",
    name: "Silvio Dante",
    role: "Engineer",
    bio: "Keeps the four libraries in step.",
    links: [{ label: "Writing", href: "/writing/silvio" }],
  },
  { name: "Tony Soprano", role: "Founder" },
];

const items = (el: Element) => [...el.querySelectorAll(".block-team__list > li")];

describe("Team", () => {
  it("centres a title that names the section over a grid of faces, names and roles", async () => {
    const el = await render(<Team title="The people behind it" members={members} />);
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-team block-team--grid block-team--align-center",
    );
    const header = section.querySelector(".block-team__layout > .section-header")!;
    expect(header.className).toContain("section-header--center");
    const title = header.querySelector("h2")!;
    expect(title.textContent).toBe("The people behind it");
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);

    // Four columns, two across at first: a face is narrow.
    const list = section.querySelector("ul")!;
    expect(list.className).toBe(
      "block-grid block-grid--cols-4 block-grid--gap-lg block-team__list",
    );
    const people = items(section);
    expect(people.map((li) => li.className)).toEqual([
      "block-team__item",
      "block-team__item",
      "block-team__item",
    ]);

    // The avatar repeats the name beside it, so it is hidden; its initials show.
    const first = people[0]!;
    const avatar = first.querySelector(".avatar")!;
    expect(avatar.className).toContain("avatar--xl");
    expect(avatar.classList.contains("block-team__avatar")).toBe(true);
    expect(avatar.getAttribute("aria-hidden")).toBe("true");
    expect(avatar.textContent).toBe("VR");
    expect(first.querySelector(".block-team__name")!.textContent).toBe("Vinny Rossi");
    expect(first.querySelector(".block-team__role")!.textContent).toBe("Design lead");

    // A grid has no bios or links, and the names are not headings.
    expect(section.querySelector(".block-team__bio, .block-team__links, a")).toBeNull();
    expect(section.querySelectorAll("h1, h2, h3, h4, h5, h6")).toHaveLength(1);
  });

  it("puts each person in a card with their bio and links, three across", async () => {
    const el = await render(
      <Team
        variant="cards"
        align="start"
        title="The team"
        members={members}
        invite={<p>We are hiring.</p>}
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.classList.contains("block-team--cards")).toBe(true);
    expect(section.classList.contains("block-team--align-start")).toBe(true);
    expect(section.querySelector("ul")!.className).toBe(
      "block-grid block-grid--cols-3 block-grid--gap-md block-team__list",
    );
    const [vinny, silvio, tony, invite] = items(section);
    const body = vinny!.querySelector(":scope > .card.block-team__card > .block-team__body")!;
    expect([...body.children].map((c) => c.className.split(" ").at(-1))).toEqual([
      "block-team__avatar",
      "block-team__text",
      "text-default-body-medium",
      "block-team__links",
    ]);
    expect(body.querySelector(".block-team__bio")!.textContent).toBe(
      "Draws the system before anyone builds it.",
    );

    // An icon link is the icon alone, named by its label, as a Footer's social links are.
    const links = [...vinny!.querySelectorAll(".block-team__links a")];
    expect(links.map((a) => a.getAttribute("aria-label"))).toEqual([
      "Vinny Rossi's site",
      "Email Vinny Rossi",
    ]);
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "/people/vinny",
      "mailto:vinny@example.com",
    ]);
    for (const a of links) {
      expect(a.className).toContain("btn--ghost");
      expect(a.className).toContain("btn--icon-only");
      expect(a.textContent).toBe("");
    }
    expect(links.map((a) => a.querySelector("svg")?.getAttribute("data-icon"))).toEqual([
      "site",
      "mail",
    ]);
    // A link without an icon reads its label.
    const writing = silvio!.querySelector(".block-team__links a")!;
    expect(writing.textContent).toBe("Writing");
    expect(writing.className).toContain("btn--link-neutral");
    expect(writing.hasAttribute("aria-label")).toBe(false);
    // No bio, no links: neither is drawn.
    expect(tony!.querySelector(".block-team__bio, .block-team__links")).toBeNull();

    // The invite is the last cell, in a Card of its own.
    expect(invite!.className).toBe("block-team__item block-team__item--invite");
    expect(
      invite!.querySelector(":scope > .card.block-team__card > .block-team__invite")!.textContent,
    ).toBe("We are hiring.");
  });

  it("gives each person a row: who they are, their bio, then their links", async () => {
    const el = await render(
      <Team variant="list" title="The team" members={members} invite={<p>Join us</p>} />,
    );
    const section = el.querySelector("section")!;
    const list = section.querySelector("ul")!;
    expect(list.className).toBe("block-team__list");
    const [vinny, , tony, invite] = items(section);
    expect([...vinny!.children].map((c) => c.className.split(" ").at(-1))).toEqual([
      "block-team__person",
      "text-default-body-medium",
      "block-team__links",
    ]);
    const person = vinny!.querySelector(".avatar-label.block-team__person")!;
    expect(person.className).toContain("avatar-label--lg");
    expect(person.querySelector(".avatar-label__name")!.textContent).toBe("Vinny Rossi");
    expect(person.querySelector(".avatar-label__description")!.textContent).toBe("Design lead");
    expect(vinny!.querySelectorAll(".block-team__links a")).toHaveLength(2);
    expect(tony!.children).toHaveLength(1);
    expect(invite!.querySelector(":scope > .block-team__invite")!.textContent).toBe("Join us");
    expect(invite!.querySelector(".card")).toBeNull();
  });

  it("packs a wall of avatars, each named, and a link when its first link goes somewhere", async () => {
    const el = await render(<Team variant="wall" title="Everyone" members={members} />);
    const section = el.querySelector("section")!;
    expect(section.querySelector("ul")!.className).toBe("block-team__list");
    const [vinny, silvio, tony] = items(section);

    // Vinny's first link goes somewhere: the avatar is that link, named for Vinny.
    const link = vinny!.querySelector("a")!;
    expect(link.getAttribute("href")).toBe("/people/vinny");
    expect(link.getAttribute("aria-label")).toBe("Vinny Rossi");
    expect(link.classList.contains("block-team__wall-link")).toBe(true);
    expect(link.getAttribute("data-part")).toBe("trigger");
    expect(link.querySelector(".avatar")!.getAttribute("aria-hidden")).toBe("true");
    expect(vinny!.querySelectorAll("a")).toHaveLength(1);

    expect(silvio!.querySelector("a")!.getAttribute("aria-label")).toBe("Silvio Dante");

    // Tony has no links: a picture named for Tony, still a tooltip's trigger.
    expect(tony!.querySelector("a")).toBeNull();
    const picture = tony!.querySelector(".block-team__wall-avatar")!;
    expect(picture.getAttribute("role")).toBe("img");
    expect(picture.getAttribute("aria-label")).toBe("Tony Soprano");
    expect(picture.getAttribute("data-part")).toBe("trigger");

    // No visible names, no bios: the tooltip holds the name.
    expect(section.querySelector(".block-team__name, .block-team__bio")).toBeNull();
  });

  it("names each wall avatar in a tooltip as it takes focus", async () => {
    const el = await render(<Team variant="wall" aria-label="Everyone" members={members} />);
    const link = el.querySelector<HTMLAnchorElement>(".block-team__wall-link")!;
    // A tooltip opens on keyboard focus, not on a click's: Tab, then focus.
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
      link.focus();
    });
    const content = document.querySelector(
      '[data-scope="tooltip"][data-part="content"][data-state="open"]',
    );
    expect(content?.textContent).toBe("Vinny Rossi");
    expect(link.getAttribute("aria-describedby")).toBe(content!.id);
  });

  it("doesn't link a wall avatar whose first link has nowhere to go", async () => {
    const el = await render(
      <Team
        variant="wall"
        aria-label="Everyone"
        members={[
          { name: "Carmela Soprano", links: [{ label: "Carmela" }, { label: "Mail", href: "#m" }] },
        ]}
      />,
    );
    expect(el.querySelector("a")).toBeNull();
    expect(el.querySelector(".block-team__wall-avatar")!.getAttribute("aria-label")).toBe(
      "Carmela Soprano",
    );
  });

  it("renders links through renderLink, or their own render, as router links", async () => {
    const Link = React.forwardRef<HTMLAnchorElement, { to: string; children?: React.ReactNode }>(
      function Link({ to, children, ...rest }, ref) {
        return (
          <a ref={ref} href={to} data-router="" {...rest}>
            {children}
          </a>
        );
      },
    );
    // Stops the navigation, which jsdom can't do.
    const onClick = vi.fn((event: React.MouseEvent) => event.preventDefault());
    const el = await render(
      <Team
        variant="cards"
        aria-label="Team"
        renderLink={(link) => (link.href ? <Link to={`/app${link.href}`} /> : undefined)}
        members={[
          {
            name: "Paulie Gualtieri",
            links: [
              { label: "Writing", href: "/writing" },
              { label: "Profile", render: <Link to="/profile" />, onClick },
            ],
          },
        ]}
      />,
    );
    const [writing, profile] = [...el.querySelectorAll<HTMLAnchorElement>(".block-team__links a")];
    expect(writing!.getAttribute("href")).toBe("/app/writing");
    expect(writing!.hasAttribute("data-router")).toBe(true);
    expect(profile!.getAttribute("href")).toBe("/profile");
    await act(async () => profile!.click());
    expect(onClick).toHaveBeenCalledTimes(1);

    // A wall avatar follows its first link the same way, router link and all.
    const wall = await render(
      <Team
        variant="wall"
        aria-label="Team"
        members={[
          {
            name: "Paulie Gualtieri",
            links: [{ label: "Profile", render: <Link to="/paulie" /> }],
          },
        ]}
      />,
    );
    const avatar = wall.querySelector("a")!;
    expect(avatar.getAttribute("href")).toBe("/paulie");
    expect(avatar.getAttribute("aria-label")).toBe("Paulie Gualtieri");
  });

  it("takes its columns, a name with no title, its ref, its tone and another host", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <Team
        ref={ref}
        tone="inverse"
        aria-label="Team"
        columns={2}
        members={members}
        render={<div />}
      />,
    );
    const root = el.firstElementChild as HTMLElement;
    expect(ref.current).toBe(root);
    expect(root.tagName).toBe("DIV");
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.getAttribute("aria-label")).toBe("Team");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.querySelector(".section-header")).toBeNull();
    expect(root.querySelector("ul")!.className).toContain("block-grid--cols-2");
  });

  it("sets its title at headingLevel", async () => {
    const el = await render(<Team title="Team" headingLevel={3} members={members} />);
    expect(el.querySelector("h3")!.textContent).toBe("Team");
    expect(el.querySelector("h2")).toBeNull();
  });

  it("stamps the page's direction on its avatars and tooltips, and nothing else changes", () => {
    const ui = <Team variant="wall" title="Everyone" members={members} />;
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    expect(ltr).toContain('dir="ltr"');
    expect(rtl).not.toContain('dir="ltr"');
    expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"')).toBe(ltr);
    const doc = new DOMParser().parseFromString(rtl, "text/html");
    expect(doc.querySelector(".block-team__wall-link")!.getAttribute("dir")).toBe("rtl");
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const variant of ["grid", "cards", "list", "wall"] as const) {
      const ui = (
        <Team variant={variant} title="The team" members={members} invite={<p>Join us</p>} />
      );
      host = document.createElement("div");
      host.innerHTML = renderToString(ui);
      document.body.appendChild(host);
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      let root: ReturnType<typeof hydrateRoot> | undefined;
      await act(async () => {
        root = hydrateRoot(host, ui);
      });
      expect(errors, variant).not.toHaveBeenCalled();
      errors.mockRestore();
      await act(async () => root!.unmount());
      host.remove();
    }
  });
});
