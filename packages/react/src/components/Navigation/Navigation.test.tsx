// @vitest-environment jsdom
/**
 * A nav row given an `href` is a real link, so a reader can open the page in a
 * new tab or copy its address. The parity gate compares the tag and the ARIA
 * and data attributes, not `href`, so this pins what it can't see.
 */
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NavItem, NavProvider, NavSubItem } from "./index.js";

function render(element: ReactElement): HTMLElement {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(element);
  return host;
}

describe("NavItem href", () => {
  it("renders a link to the page", () => {
    const row = render(<NavItem label="Home" href="/" selected />).querySelector(
      ".nav-item__trigger",
    )!;
    expect(row.tagName).toBe("A");
    expect(row.getAttribute("href")).toBe("/");
    expect(row.getAttribute("aria-current")).toBe("page");
    expect(row.hasAttribute("type")).toBe(false);
  });

  it("passes target and rel to the link", () => {
    const row = render(
      <NavItem label="Docs" href="/docs" target="_blank" rel="noopener" />,
    ).querySelector("a")!;
    expect([row.getAttribute("target"), row.getAttribute("rel")]).toEqual(["_blank", "noopener"]);
  });

  it("drops the href when disabled, and says so", () => {
    const row = render(<NavItem label="Home" href="/" disabled />).querySelector(
      ".nav-item__trigger",
    )!;
    expect(row.tagName).toBe("A");
    expect(row.hasAttribute("href")).toBe(false);
    expect(row.getAttribute("role")).toBe("link");
    expect(row.getAttribute("aria-disabled")).toBe("true");
  });

  it("stays a button while it shows its sub-list, and is the link on a rail", () => {
    const item = (
      <NavItem label="Reports" href="/reports">
        <NavSubItem label="Weekly" />
      </NavItem>
    );
    const open = render(item).querySelector(".nav-item__trigger")!;
    expect(open.tagName).toBe("BUTTON");
    expect(open.hasAttribute("href")).toBe(false);
    expect(open.hasAttribute("aria-expanded")).toBe(true);

    const rail = render(<NavProvider collapsed>{item}</NavProvider>).querySelector(
      ".nav-item__trigger",
    )!;
    expect(rail.tagName).toBe("A");
    expect(rail.getAttribute("href")).toBe("/reports");
    expect(rail.hasAttribute("aria-expanded")).toBe(false);
  });

  it("is a button with no href", () => {
    expect(render(<NavItem label="Home" />).querySelector(".nav-item__trigger")!.tagName).toBe(
      "BUTTON",
    );
  });
});

describe("NavSubItem href", () => {
  it("renders a link to the page", () => {
    const row = render(<NavSubItem label="Weekly" href="/reports/weekly" selected />).querySelector(
      ".nav-sub-item",
    )!;
    expect(row.tagName).toBe("A");
    expect(row.getAttribute("href")).toBe("/reports/weekly");
    expect(row.getAttribute("aria-current")).toBe("page");
  });

  it("drops the href when disabled, and says so", () => {
    const row = render(<NavSubItem label="Weekly" href="/reports/weekly" disabled />).querySelector(
      ".nav-sub-item",
    )!;
    expect(row.hasAttribute("href")).toBe(false);
    expect(row.getAttribute("aria-disabled")).toBe("true");
  });
});
