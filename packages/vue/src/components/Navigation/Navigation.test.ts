// @vitest-environment jsdom
/**
 * A nav row given an `href` is a real link, so a reader can open the page in a
 * new tab or copy its address. The parity gate compares the tag and the ARIA
 * and data attributes, not `href`, so this pins what it can't see.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { createSSRApp, h, type VNode } from "vue";
import { renderToString } from "vue/server-renderer";
import NavItem from "./NavItem.vue";
import NavProvider from "./NavProvider.vue";
import NavSubItem from "./NavSubItem.vue";

// No icon set is registered in a unit test, so the caret's icon says so.
beforeAll(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

async function render(node: () => VNode): Promise<HTMLElement> {
  const host = document.createElement("div");
  host.innerHTML = await renderToString(createSSRApp({ render: node }));
  return host;
}

describe("NavItem href", () => {
  it("renders a link to the page", async () => {
    const row = (
      await render(() => h(NavItem, { label: "Home", href: "/", selected: true }))
    ).querySelector(".nav-item__trigger")!;
    expect(row.tagName).toBe("A");
    expect(row.getAttribute("href")).toBe("/");
    expect(row.getAttribute("aria-current")).toBe("page");
    expect(row.hasAttribute("type")).toBe(false);
  });

  it("passes target and rel to the link", async () => {
    const row = (
      await render(() =>
        h(NavItem, { label: "Docs", href: "/docs", target: "_blank", rel: "noopener" }),
      )
    ).querySelector("a")!;
    expect([row.getAttribute("target"), row.getAttribute("rel")]).toEqual(["_blank", "noopener"]);
  });

  it("drops the href when disabled, and says so", async () => {
    const row = (
      await render(() => h(NavItem, { label: "Home", href: "/", disabled: true }))
    ).querySelector(".nav-item__trigger")!;
    expect(row.tagName).toBe("A");
    expect(row.hasAttribute("href")).toBe(false);
    expect(row.hasAttribute("disabled")).toBe(false);
    expect(row.getAttribute("role")).toBe("link");
    expect(row.getAttribute("aria-disabled")).toBe("true");
  });

  it("stays a button while it shows its sub-list, and is the link on a rail", async () => {
    const item = () =>
      h(
        NavItem,
        { label: "Reports", href: "/reports" },
        { default: () => h(NavSubItem, { label: "Weekly" }) },
      );
    const open = (await render(item)).querySelector(".nav-item__trigger")!;
    expect(open.tagName).toBe("BUTTON");
    expect(open.hasAttribute("href")).toBe(false);
    expect(open.hasAttribute("aria-expanded")).toBe(true);

    const rail = (
      await render(() => h(NavProvider, { collapsed: true }, { default: item }))
    ).querySelector(".nav-item__trigger")!;
    expect(rail.tagName).toBe("A");
    expect(rail.getAttribute("href")).toBe("/reports");
    expect(rail.hasAttribute("aria-expanded")).toBe(false);
  });

  it("is a button with no href", async () => {
    const row = (await render(() => h(NavItem, { label: "Home" }))).querySelector(
      ".nav-item__trigger",
    )!;
    expect(row.tagName).toBe("BUTTON");
    expect(row.getAttribute("type")).toBe("button");
  });
});

describe("NavSubItem href", () => {
  it("renders a link to the page", async () => {
    const row = (
      await render(() =>
        h(NavSubItem, { label: "Weekly", href: "/reports/weekly", selected: true }),
      )
    ).querySelector(".nav-sub-item")!;
    expect(row.tagName).toBe("A");
    expect(row.getAttribute("href")).toBe("/reports/weekly");
    expect(row.getAttribute("aria-current")).toBe("page");
  });

  it("drops the href when disabled, and says so", async () => {
    const row = (
      await render(() =>
        h(NavSubItem, { label: "Weekly", href: "/reports/weekly", disabled: true }),
      )
    ).querySelector(".nav-sub-item")!;
    expect(row.hasAttribute("href")).toBe(false);
    expect(row.getAttribute("aria-disabled")).toBe("true");
  });
});
