import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SIDEBAR_NAVIGATION_SELECTOR, isSidebarNavigation } from "./Navigation.styles.js";

/** Just enough of an Element: the closest control the selector finds, and whether it is disabled. */
function target(control: { disabled?: boolean; inside?: boolean } | null) {
  const found = control && {
    matches: (selector: string) => {
      expect(selector).toContain(":disabled");
      return !!control.disabled;
    },
  };
  return {
    closest: (selector: string) => {
      expect(selector).toBe(SIDEBAR_NAVIGATION_SELECTOR);
      return found;
    },
    found,
    inside: control?.inside ?? true,
  };
}

const sidebar = (t: ReturnType<typeof target>) => ({
  contains: (node: unknown) => node === t.found && t.inside,
});

describe("isSidebarNavigation", () => {
  it("counts links, sub-items and items with no sub-pages", () => {
    expect(SIDEBAR_NAVIGATION_SELECTOR).toBe(
      "a[href], .nav-sub-item, .nav-item__trigger:not([aria-expanded])",
    );
    const t = target({});
    expect(isSidebarNavigation(t, sidebar(t))).toBe(true);
  });

  it("does not count a click on nothing that navigates, or outside the sidebar", () => {
    const none = target(null);
    expect(isSidebarNavigation(none, sidebar(none))).toBe(false);
    const outside = target({ inside: false });
    expect(isSidebarNavigation(outside, sidebar(outside))).toBe(false);
    expect(isSidebarNavigation(null, sidebar(none))).toBe(false);
  });

  it("does not count a disabled control", () => {
    const t = target({ disabled: true });
    expect(isSidebarNavigation(t, sidebar(t))).toBe(false);
  });
});

describe("sidebar nav fade", () => {
  // Without scroll-driven animations the fade animation runs once with no
  // duration and sticks on its last frame: the top edge faded for good, the
  // bottom never (Firefox). So it must only apply where the timeline exists.
  it("applies the scroll-driven fade only inside an @supports guard", () => {
    const css = readFileSync("src/components/Navigation/Navigation.css", "utf8");
    const guard = "@supports (animation-timeline: scroll())";
    const at = css.indexOf(guard);
    expect(at).toBeGreaterThan(-1);
    const [before, inside] = [css.slice(0, at), css.slice(at + guard.length)];
    for (const decl of ["animation-timeline:", "animation: sidebar-nav-fade", "mask-image:"]) {
      expect(before, decl).not.toContain(decl);
      expect(inside, decl).toContain(decl);
    }
  });
});
