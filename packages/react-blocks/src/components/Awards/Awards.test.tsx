// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { Awards, type AwardItem } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLElement;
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

const badge = (label: string) => (
  <svg viewBox="0 0 32 32">
    <text x="0" y="24">
      {label}
    </text>
  </svg>
);

const items: AwardItem[] = [
  {
    title: "Best developer tool",
    issuer: "Product Awards",
    year: "2025",
    href: "/awards/developer-tool",
    logo: badge("PA"),
  },
  { id: "design", title: "Design of the year", issuer: "Interface Prize", year: "2024" },
  { title: "Top 10 to watch", issuer: "Builder Weekly", logo: badge("BW") },
  { title: "Editor's pick", year: "2023" },
  { title: "Most loved", issuer: "Community vote", year: "2023" },
];

const awards = (el: Element) => [...el.querySelectorAll(".block-awards__list > li")];

describe("Awards", () => {
  it("centres a title that names the section over a grid of awards, a column each", async () => {
    const el = await render(<Awards eyebrow="Recognition" title="Awards" items={items} />);
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-awards block-awards--grid block-awards--align-center",
    );
    const header = section.querySelector(".block-awards__layout > .section-header")!;
    expect(header.className).toContain("section-header--center");
    const title = header.querySelector("h2")!;
    expect(title.textContent).toBe("Awards");
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);

    // A column per award up to six, as a LogoCloud's.
    expect(section.querySelector("ul")!.className).toBe(
      "block-awards__list block-awards__list--cols-5",
    );
    const [first, second, third, fourth] = awards(section);
    expect([...first!.children].map((c) => c.className.split(" ")[0])).toEqual([
      "block-awards__logo",
      "block-awards__text",
      "block-awards__year",
    ]);

    // The badge is drawn by LogoCloud's rule, and hidden: the text says what it shows.
    const logo = first!.querySelector(".block-awards__logo")!;
    expect(logo.className).toBe("block-awards__logo block-logo-cloud__logo");
    expect(logo.getAttribute("aria-hidden")).toBe("true");

    expect(second!.querySelector(".block-awards__title")!.textContent).toBe("Design of the year");
    expect(second!.querySelector(".block-awards__issuer")!.textContent).toBe("Interface Prize");
    expect(second!.querySelector(".block-awards__year")!.textContent).toBe("2024");
    expect(second!.querySelector(".block-awards__logo")).toBeNull();
    // What an award lacks, it doesn't draw.
    expect(third!.querySelector(".block-awards__year")).toBeNull();
    expect(fourth!.querySelector(".block-awards__issuer")).toBeNull();
    // Award titles are not headings.
    expect(section.querySelectorAll("h1, h2, h3, h4, h5, h6")).toHaveLength(1);
  });

  it("makes an award with an href one link, named by its title alone", async () => {
    const el = await render(<Awards title="Awards" items={items} />);
    const section = el.querySelector("section")!;
    const links = section.querySelectorAll("a");
    expect(links).toHaveLength(1);
    const [first, second] = awards(section);
    expect(first!.className).toBe("block-awards__item block-awards__item--linked");
    expect(second!.className).toBe("block-awards__item");

    const link = links[0]!;
    expect(link.getAttribute("href")).toBe("/awards/developer-tool");
    expect(link.textContent).toBe("Best developer tool");
    expect(link.classList.contains("block-awards__link")).toBe(true);
    expect(link.hasAttribute("data-block-link")).toBe(true);
    // The link is the title: the issuer, year and badge sit beside it, not in it.
    expect(link.parentElement!.className).toContain("block-awards__title");
    expect(link.querySelector(".block-awards__logo, .block-awards__issuer")).toBeNull();
  });

  it("follows a router link through renderLink or its own render, and calls its onClick", async () => {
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
      <Awards
        aria-label="Awards"
        renderLink={(link) => (link.href ? <Link to={`/app${link.href}`} /> : undefined)}
        items={[
          { title: "Best developer tool", href: "/developer-tool" },
          { title: "Most loved", render: <Link to="/loved" />, onClick },
        ]}
      />,
    );
    const [first, second] = [...el.querySelectorAll<HTMLAnchorElement>("a")];
    expect(first!.getAttribute("href")).toBe("/app/developer-tool");
    expect(first!.hasAttribute("data-router")).toBe(true);
    expect(second!.getAttribute("href")).toBe("/loved");
    expect(second!.closest("li")!.classList.contains("block-awards__item--linked")).toBe(true);
    await act(async () => second!.click());
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("gives each award a row in a list, the year at its end, with no columns", async () => {
    const el = await render(
      <Awards variant="list" align="start" title="Awards" columns={3} items={items} />,
    );
    const section = el.querySelector("section")!;
    expect(section.classList.contains("block-awards--list")).toBe(true);
    expect(section.classList.contains("block-awards--align-start")).toBe(true);
    expect(section.querySelector("ul")!.className).toBe("block-awards__list");
    const [first] = awards(section);
    expect(first!.lastElementChild!.className).toContain("block-awards__year");
  });

  it("takes its columns, a name with no title, its ref, its tone and another host", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <Awards
        ref={ref}
        tone="subtle"
        aria-label="Recognition"
        columns={3}
        items={items}
        render={<aside />}
      />,
    );
    const root = el.firstElementChild as HTMLElement;
    expect(ref.current).toBe(root);
    expect(root.tagName).toBe("ASIDE");
    expect(root.classList.contains("block-section--subtle")).toBe(true);
    expect(root.getAttribute("aria-label")).toBe("Recognition");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.querySelector(".section-header")).toBeNull();
    expect(root.querySelector("ul")!.className).toBe(
      "block-awards__list block-awards__list--cols-3",
    );
  });

  it("sets its title at headingLevel", async () => {
    const el = await render(<Awards title="Awards" headingLevel={3} items={items} />);
    expect(el.querySelector("h3")!.textContent).toBe("Awards");
    expect(el.querySelector("h2")).toBeNull();
  });

  it("renders the same markup right to left: its layout is all logical CSS", () => {
    for (const variant of ["grid", "list"] as const) {
      const ui = <Awards variant={variant} title="Awards" items={items} />;
      expect(renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>)).toBe(
        renderToStaticMarkup(ui),
      );
    }
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const variant of ["grid", "list"] as const) {
      const ui = <Awards variant={variant} title="Awards" items={items} />;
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
