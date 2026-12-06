import { Component, ViewChild, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UioNavItem, UioNavSubItem, type NavSubItem } from "./navigation.js";

/**
 * A nav row given an `href` is a real link, so a reader can open the page in a
 * new tab or copy its address. The parity gate compares the tag and the ARIA
 * and data attributes, not `href`, so this pins what it can't see.
 *
 * Inputs are replaced with writable signals rather than bound: JIT never
 * registers initializer-based inputs. See `select.spec.ts`.
 */
@Component({
  standalone: true,
  imports: [UioNavItem],
  template: `<div uioNavItem></div>`,
})
class ItemHost {
  @ViewChild(UioNavItem, { static: true }) item!: UioNavItem;
}

@Component({
  standalone: true,
  imports: [UioNavSubItem],
  template: `<a uioNavSubItem></a>`,
})
class SubLinkHost {
  @ViewChild(UioNavSubItem, { static: true }) sub!: UioNavSubItem;
}

@Component({
  standalone: true,
  imports: [UioNavSubItem],
  template: `<button uioNavSubItem></button>`,
})
class SubButtonHost {
  @ViewChild(UioNavSubItem, { static: true }) sub!: UioNavSubItem;
}

function setInputs(component: object, props: Record<string, unknown>) {
  const instance = component as Record<string, unknown>;
  for (const [key, value] of Object.entries(props)) instance[key] = signal(value);
}

describe("UioNavItem href", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    // No icon set is registered in a unit test, so the caret's icon says so.
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  const render = (props: Record<string, unknown>) => {
    const fixture = TestBed.createComponent(ItemHost);
    setInputs(fixture.componentInstance.item, { label: "Home", ...props });
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(".nav-item__trigger")!;
  };

  it("renders a link to the page", () => {
    const row = render({ href: "/", selected: true, target: "_blank", rel: "noopener" });
    expect(row.tagName).toBe("A");
    expect(row.getAttribute("href")).toBe("/");
    expect(row.getAttribute("aria-current")).toBe("page");
    expect([row.getAttribute("target"), row.getAttribute("rel")]).toEqual(["_blank", "noopener"]);
    expect(row.hasAttribute("type")).toBe(false);
  });

  it("drops the href when disabled, and says so", () => {
    const row = render({ href: "/", disabled: true });
    expect(row.tagName).toBe("A");
    expect(row.hasAttribute("href")).toBe(false);
    expect(row.getAttribute("role")).toBe("link");
    expect(row.getAttribute("aria-disabled")).toBe("true");
  });

  it("stays a button while it shows its sub-list, and is the link on a rail", () => {
    const subItems: NavSubItem[] = [{ label: "Weekly", href: "/reports/weekly" }];
    const open = render({ label: "Reports", href: "/reports", subItems });
    expect(open.tagName).toBe("BUTTON");
    expect(open.hasAttribute("href")).toBe(false);
    expect(open.hasAttribute("aria-expanded")).toBe(true);

    const rail = render({ label: "Reports", href: "/reports", subItems, collapsed: true });
    expect(rail.tagName).toBe("A");
    expect(rail.getAttribute("href")).toBe("/reports");
    expect(rail.hasAttribute("aria-expanded")).toBe(false);
  });

  // A sub-item's `href` arrives through `[href]` in this component's own
  // template, which JIT cannot bind to a signal input; the parity gate's
  // "sidebar links" test checks that path in the built package.

  it("is a button with no href", () => {
    expect(render({}).tagName).toBe("BUTTON");
  });
});

describe("UioNavSubItem on an <a>", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => TestBed.resetTestingModule());

  const render = (props: Record<string, unknown>) => {
    const fixture = TestBed.createComponent(SubLinkHost);
    setInputs(fixture.componentInstance.sub, { label: "Weekly", ...props });
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>("a")!;
  };

  it("links to the page, with no button attributes", () => {
    const row = render({ href: "/reports/weekly", selected: true });
    expect(row.getAttribute("href")).toBe("/reports/weekly");
    expect(row.getAttribute("aria-current")).toBe("page");
    expect(row.hasAttribute("type")).toBe(false);
    expect(row.hasAttribute("disabled")).toBe(false);
  });

  it("drops the href when disabled, and says so", () => {
    const row = render({ href: "/reports/weekly", disabled: true });
    expect(row.hasAttribute("href")).toBe(false);
    expect(row.hasAttribute("disabled")).toBe(false);
    expect(row.getAttribute("role")).toBe("link");
    expect(row.getAttribute("aria-disabled")).toBe("true");
  });

  it("is still a disabled button on a <button>", () => {
    const fixture = TestBed.createComponent(SubButtonHost);
    setInputs(fixture.componentInstance.sub, { label: "Weekly", disabled: true, href: "/ignored" });
    fixture.detectChanges();
    const row = (fixture.nativeElement as HTMLElement).querySelector("button")!;
    expect(row.getAttribute("type")).toBe("button");
    expect(row.disabled).toBe(true);
    expect(row.hasAttribute("href")).toBe(false);
    expect(row.hasAttribute("aria-disabled")).toBe(false);
  });
});
