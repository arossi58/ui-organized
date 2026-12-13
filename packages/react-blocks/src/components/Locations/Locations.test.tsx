// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { Locations, type Location } from "../../index.js";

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

const locations: Location[] = [
  {
    id: "lisbon",
    name: "Lisbon studio",
    address: ["Rua das Flores 12", "1200-195 Lisbon", "Portugal"],
    details: [
      { label: "Hours", value: "Mon to Fri, 9 to 18" },
      { label: "Phone", value: "+351 21 000 0000", href: "tel:+351210000000" },
    ],
    action: { label: "Get directions", href: "/directions/lisbon" },
  },
  {
    name: "Oslo office",
    address: ["Storgata 4", "0155 Oslo"],
    details: [{ label: "Hours", value: "By appointment" }],
  },
  { name: "Remote" },
];

const map = <img src="/map.png" alt="A map of both offices" />;
const places = (el: Element) => [...el.querySelectorAll(".block-locations__list > li")];
const buttons = (el: Element) => [
  ...el.querySelectorAll<HTMLButtonElement>("button.block-location__select"),
];

describe("Locations", () => {
  it("sets a list of places beside a map, each a card named by a heading", async () => {
    const el = await render(
      <Locations eyebrow="Visit" title="Where to find us" locations={locations} map={map} />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-locations block-locations--split block-locations--map-end block-locations--align-start block-locations--with-map",
    );
    const header = section.querySelector(".block-locations__layout > .section-header")!;
    expect(header.className).not.toContain("section-header--center");
    const title = header.querySelector("h2")!;
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);

    // The list, then the map: the map is at the end.
    const body = section.querySelector(".block-locations__body")!;
    expect([...body.children].map((c) => c.className)).toEqual([
      "block-locations__list",
      "block-locations__map",
    ]);
    const frame = body.querySelector(".block-locations__map")!;
    expect(frame.getAttribute("role")).toBe("group");
    expect(frame.getAttribute("aria-label")).toBe("Map");
    expect(frame.querySelector("img")!.getAttribute("alt")).toBe("A map of both offices");

    const [lisbon, oslo, remote] = places(section);
    expect(lisbon!.className).toBe("block-location");
    const card = lisbon!.querySelector(
      ":scope > .card.block-location__card > .block-location__body",
    )!;
    expect([...card.children].map((c) => c.className.split(" ")[0])).toEqual([
      "block-location__name",
      "block-location__address",
      "description-list",
      "block-location__action",
    ]);

    // The name is a heading one level below the title, and plain text.
    const name = card.querySelector(".block-location__name")!;
    expect(name.tagName).toBe("H3");
    expect(name.textContent).toBe("Lisbon studio");
    expect(name.querySelector("button")).toBeNull();

    // The address, a line each.
    const address = card.querySelector("address")!;
    expect([...address.children].map((c) => [c.tagName, c.className, c.textContent])).toEqual([
      ["SPAN", "block-location__line", "Rua das Flores 12"],
      ["SPAN", "block-location__line", "1200-195 Lisbon"],
      ["SPAN", "block-location__line", "Portugal"],
    ]);

    // The details are a small DescriptionList; a detail with an href is a link.
    const details = card.querySelector("dl")!;
    expect(details.className).toContain("description-list--sm");
    expect(details.classList.contains("block-location__details")).toBe(true);
    expect([...details.querySelectorAll("dt")].map((dt) => dt.textContent)).toEqual([
      "Hours",
      "Phone",
    ]);
    const [hours, phone] = [...details.querySelectorAll("dd")];
    expect(hours!.textContent).toBe("Mon to Fri, 9 to 18");
    expect(hours!.querySelector("a")).toBeNull();
    const tel = phone!.querySelector("a.block-location__detail-link")!;
    expect(tel.getAttribute("href")).toBe("tel:+351210000000");
    expect(tel.textContent).toBe("+351 21 000 0000");

    const action = card.querySelector(".block-location__action a")!;
    expect(action.getAttribute("href")).toBe("/directions/lisbon");
    expect(action.className).toContain("btn--link");
    expect(action.textContent).toBe("Get directions");

    // What a place lacks is not drawn.
    expect(oslo!.querySelector(".block-location__action")).toBeNull();
    expect(remote!.querySelector("address, dl, .block-location__action")).toBeNull();
    expect(remote!.querySelector("h3")!.textContent).toBe("Remote");
  });

  it("puts the map first at the start, and above a grid of places when stacked", async () => {
    const start = await render(
      <Locations aria-label="Offices" mapPosition="start" locations={locations} map={map} />,
    );
    const root = start.querySelector("section")!;
    expect(root.classList.contains("block-locations--map-start")).toBe(true);
    expect(
      [...root.querySelector(".block-locations__body")!.children].map((c) => c.className),
    ).toEqual(["block-locations__map", "block-locations__list"]);

    const stacked = await render(
      <Locations aria-label="Offices" layout="stacked" locations={locations} map={map} />,
    );
    const section = stacked.querySelector("section")!;
    expect(section.classList.contains("block-locations--stacked")).toBe(true);
    expect(
      [...section.querySelector(".block-locations__body")!.children].map((c) => c.className),
    ).toEqual([
      "block-locations__map",
      "block-grid block-grid--cols-3 block-grid--gap-md block-locations__list",
    ]);
  });

  it("is a grid of places across the full width with no map", async () => {
    const el = await render(<Locations title="Offices" locations={locations.slice(0, 2)} />);
    const section = el.querySelector("section")!;
    expect(section.classList.contains("block-locations--no-map")).toBe(true);
    expect(section.querySelector(".block-locations__map")).toBeNull();
    expect(section.querySelector("ul")!.className).toBe(
      "block-grid block-grid--cols-2 block-grid--gap-md block-locations__list",
    );
  });

  it("makes each name a toggle button when selectable, and marks the one pressed", async () => {
    const onLocationActivate = vi.fn();
    const el = await render(
      <Locations
        title="Offices"
        selectable
        locations={locations}
        map={map}
        onLocationActivate={onLocationActivate}
      />,
    );
    const names = buttons(el);
    expect(names.map((b) => b.textContent)).toEqual(["Lisbon studio", "Oslo office", "Remote"]);
    expect(names.map((b) => b.getAttribute("type"))).toEqual(["button", "button", "button"]);
    expect(names.every((b) => b.parentElement!.tagName === "H3")).toBe(true);
    // Nothing is selected at first.
    expect(names.map((b) => b.getAttribute("aria-pressed"))).toEqual(["false", "false", "false"]);
    expect(el.querySelector(".block-location--selected")).toBeNull();

    await act(async () => names[1]!.click());
    expect(onLocationActivate).toHaveBeenLastCalledWith("Oslo office");
    expect(buttons(el).map((b) => b.getAttribute("aria-pressed"))).toEqual([
      "false",
      "true",
      "false",
    ]);
    expect(places(el).map((li) => li.className)).toEqual([
      "block-location",
      "block-location block-location--selected",
      "block-location",
    ]);

    // An id is what a place with one is known by.
    await act(async () => buttons(el)[0]!.click());
    expect(onLocationActivate).toHaveBeenLastCalledWith("lisbon");
    expect(places(el)[0]!.className).toContain("block-location--selected");
    expect(places(el)[1]!.className).toBe("block-location");

    // Pressing the selected place says so again, and it stays selected.
    await act(async () => buttons(el)[0]!.click());
    expect(onLocationActivate).toHaveBeenCalledTimes(3);
    expect(buttons(el)[0]!.getAttribute("aria-pressed")).toBe("true");
  });

  it("starts from defaultSelected, and follows selected when controlled", async () => {
    const own = await render(
      <Locations aria-label="Offices" selectable defaultSelected="lisbon" locations={locations} />,
    );
    expect(buttons(own).map((b) => b.getAttribute("aria-pressed"))).toEqual([
      "true",
      "false",
      "false",
    ]);

    const onLocationActivate = vi.fn();
    const controlled = await render(
      <Locations
        aria-label="Offices"
        selectable
        selected="Oslo office"
        locations={locations}
        onLocationActivate={onLocationActivate}
      />,
    );
    await act(async () => buttons(controlled)[2]!.click());
    expect(onLocationActivate).toHaveBeenCalledWith("Remote");
    // The caller hasn't moved it, so it hasn't moved.
    expect(buttons(controlled).map((b) => b.getAttribute("aria-pressed"))).toEqual([
      "false",
      "true",
      "false",
    ]);

    // An id the list doesn't have selects nothing; null clears.
    const unknown = await render(
      <Locations aria-label="Offices" selectable selected="paris" locations={locations} />,
    );
    expect(unknown.querySelector('[aria-pressed="true"], .block-location--selected')).toBeNull();
  });

  it("selects nothing when it isn't selectable", async () => {
    const el = await render(
      <Locations aria-label="Offices" selected="lisbon" locations={locations} />,
    );
    expect(el.querySelector("button, .block-location--selected")).toBeNull();
  });

  it("renders actions through renderLink, or their own render, as router links", async () => {
    const Link = React.forwardRef<HTMLAnchorElement, { to: string; children?: React.ReactNode }>(
      function Link({ to, children, ...rest }, ref) {
        return (
          <a ref={ref} href={to} data-router="" {...rest}>
            {children}
          </a>
        );
      },
    );
    const onClick = vi.fn((event: React.MouseEvent) => event.preventDefault());
    const el = await render(
      <Locations
        aria-label="Offices"
        renderLink={(link) => (link.href ? <Link to={`/app${link.href}`} /> : undefined)}
        locations={[
          { name: "Lisbon", action: { label: "Directions", href: "/lisbon" } },
          { name: "Oslo", action: { label: "Directions", render: <Link to="/oslo" />, onClick } },
        ]}
      />,
    );
    const [lisbon, oslo] = [...el.querySelectorAll<HTMLAnchorElement>(".block-location__action a")];
    expect(lisbon!.getAttribute("href")).toBe("/app/lisbon");
    expect(lisbon!.hasAttribute("data-router")).toBe(true);
    expect(oslo!.getAttribute("href")).toBe("/oslo");
    await act(async () => oslo!.click());
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("takes a map label, a name with no title, its ref, its tone and another host", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <Locations
        ref={ref}
        tone="inverse"
        aria-label="Offices"
        align="center"
        mapLabel="Map of our offices"
        locations={locations}
        map={map}
        render={<div />}
      />,
    );
    const root = el.firstElementChild as HTMLElement;
    expect(ref.current).toBe(root);
    expect(root.tagName).toBe("DIV");
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.getAttribute("aria-label")).toBe("Offices");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.classList.contains("block-locations--align-center")).toBe(true);
    expect(root.querySelector(".section-header")).toBeNull();
    expect(root.querySelector(".block-locations__map")!.getAttribute("aria-label")).toBe(
      "Map of our offices",
    );
    // With no title, a name takes the section's own level.
    expect(root.querySelector(".block-location__name")!.tagName).toBe("H2");
  });

  it("sets its title at headingLevel, and each name one below, never past h6", async () => {
    const el = await render(<Locations title="Offices" headingLevel={3} locations={locations} />);
    expect(el.querySelector("h3")!.textContent).toBe("Offices");
    expect(el.querySelector(".block-location__name")!.tagName).toBe("H4");
    const deep = await render(<Locations title="Offices" headingLevel={6} locations={locations} />);
    expect(deep.querySelector(".block-location__name")!.tagName).toBe("H6");
  });

  it("renders the same markup in a right-to-left page: its sides are logical", () => {
    const ui = <Locations title="Offices" selectable locations={locations} map={map} />;
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    expect(rtl).toBe(ltr);
    expect(ltr).not.toContain("dir=");
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const layout of ["split", "stacked"] as const) {
      const ui = (
        <Locations
          layout={layout}
          title="Offices"
          selectable
          defaultSelected="lisbon"
          locations={locations}
          map={map}
        />
      );
      host = document.createElement("div");
      host.innerHTML = renderToString(ui);
      document.body.appendChild(host);
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      let root: ReturnType<typeof hydrateRoot> | undefined;
      await act(async () => {
        root = hydrateRoot(host, ui);
      });
      expect(errors, layout).not.toHaveBeenCalled();
      errors.mockRestore();
      // It works once hydrated.
      await act(async () => buttons(host)[1]!.click());
      expect(buttons(host)[1]!.getAttribute("aria-pressed")).toBe("true");
      await act(async () => root!.unmount());
      host.remove();
    }
  });
});
