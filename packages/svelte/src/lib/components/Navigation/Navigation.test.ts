import { describe, it, expect } from "vitest";
import { render } from "@testing-library/svelte";
import { createRawSnippet, tick } from "svelte";
import Fixture from "./Navigation.fixture.svelte";
import NavItem from "./NavItem.svelte";
import NavSubItem from "./NavSubItem.svelte";

/**
 * That the rail reaches items that are already on the page.
 *
 * The parity gate renders once, so every collapsed case it compares was
 * collapsed before the item existed. The transition is the part that can break,
 * and it breaks silently: `useNavContext` returning `accessor.current` rather
 * than a live getter type-checks, renders, and hands each item the value it had
 * at initialisation. The symptom is a 56px rail with full-width labels in it.
 */
describe("Navigation", () => {
  it("collapses items that were already mounted when the sidebar toggles", async () => {
    const { container } = render(Fixture);
    const item = container.querySelector<HTMLElement>(".nav-item")!;
    const toggle = container.querySelector<HTMLElement>(".sidebar__toggle")!;

    expect(item.classList.contains("nav-item--collapsed")).toBe(false);

    toggle.click();
    await tick();

    expect(container.querySelector(".sidebar")!.classList.contains("sidebar--collapsed")).toBe(
      true,
    );
    expect(item.classList.contains("nav-item--collapsed")).toBe(true);
  });
});

/**
 * A nav row given an `href` is a real link, so a reader can open the page in a
 * new tab or copy its address. The parity gate compares the tag and the ARIA
 * and data attributes, not `href`, so this pins what it can't see.
 */
describe("NavItem href", () => {
  const trigger = (container: HTMLElement) =>
    container.querySelector<HTMLElement>(".nav-item__trigger")!;

  it("renders a link to the page", () => {
    const row = trigger(render(NavItem, { label: "Home", href: "/", selected: true }).container);
    expect(row.tagName).toBe("A");
    expect(row.getAttribute("href")).toBe("/");
    expect(row.getAttribute("aria-current")).toBe("page");
    expect(row.hasAttribute("type")).toBe(false);
  });

  it("passes target and rel to the link", () => {
    const { container } = render(NavItem, {
      // Under `props`, because `target` is also one of the renderer's options.
      props: { label: "Docs", href: "/docs", target: "_blank", rel: "noopener" },
    });
    const row = container.querySelector("a")!;
    expect([row.getAttribute("target"), row.getAttribute("rel")]).toEqual(["_blank", "noopener"]);
  });

  it("drops the href when disabled, and says so", () => {
    const row = trigger(render(NavItem, { label: "Home", href: "/", disabled: true }).container);
    expect(row.tagName).toBe("A");
    expect(row.hasAttribute("href")).toBe(false);
    expect(row.getAttribute("role")).toBe("link");
    expect(row.getAttribute("aria-disabled")).toBe("true");
  });

  it("stays a button while it shows its sub-list, and is the link on a rail", () => {
    const children = createRawSnippet(() => ({ render: () => "<span>Weekly</span>" }));
    const open = trigger(
      render(NavItem, { label: "Reports", href: "/reports", children }).container,
    );
    expect(open.tagName).toBe("BUTTON");
    expect(open.hasAttribute("href")).toBe(false);
    expect(open.hasAttribute("aria-expanded")).toBe(true);

    const rail = trigger(
      render(NavItem, { label: "Reports", href: "/reports", children, collapsed: true }).container,
    );
    expect(rail.tagName).toBe("A");
    expect(rail.getAttribute("href")).toBe("/reports");
    expect(rail.hasAttribute("aria-expanded")).toBe(false);
  });

  it("is a button with no href", () => {
    expect(trigger(render(NavItem, { label: "Home" }).container).tagName).toBe("BUTTON");
  });
});

describe("NavSubItem href", () => {
  it("renders a link to the page", () => {
    const { container } = render(NavSubItem, {
      label: "Weekly",
      href: "/reports/weekly",
      selected: true,
    });
    const row = container.querySelector<HTMLElement>(".nav-sub-item")!;
    expect(row.tagName).toBe("A");
    expect(row.getAttribute("href")).toBe("/reports/weekly");
    expect(row.getAttribute("aria-current")).toBe("page");
  });

  it("drops the href when disabled, and says so", () => {
    const { container } = render(NavSubItem, {
      label: "Weekly",
      href: "/reports/weekly",
      disabled: true,
    });
    const row = container.querySelector<HTMLElement>(".nav-sub-item")!;
    expect(row.hasAttribute("href")).toBe(false);
    expect(row.getAttribute("aria-disabled")).toBe("true");
  });
});
