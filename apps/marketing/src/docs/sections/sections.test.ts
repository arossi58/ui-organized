import { describe, expect, it } from "vitest";
import { FIXED_LINKS } from "../components/DocsNav";
import { CATEGORY_ORDER, getDocsCategories, getDocsComponent } from "../registry";
import { DESIGN, getDocsSection, getDocsSections, sectionPath } from "./sections";

describe("docs section cards", () => {
  const sections = getDocsSections();

  it("follow the sidebar: Foundations, then the categories in rail order", () => {
    const rail = getDocsCategories()
      .map((category) => category.name)
      .filter((name) => name !== "Foundation" && name !== "Foundations");
    expect(sections.map((section) => section.name)).toEqual(["Foundations", ...rail]);
  });

  it("give every sidebar category its Figma tone and motif", () => {
    for (const name of ["Foundations", ...CATEGORY_ORDER]) {
      expect(DESIGN[name], name).toBeDefined();
      expect(DESIGN[name]!.motif, name).toMatch(/^<svg/);
    }
  });

  it("list Foundations as the rail does: the fixed pages first", () => {
    const foundations = getDocsSection("foundations")!;
    const fixed = foundations.links.slice(0, FIXED_LINKS.length);
    expect(fixed.map((link) => link.to)).toEqual(FIXED_LINKS.map((link) => link.to));
    for (const link of fixed) expect(link.description, link.to).toBeTruthy();
    for (const link of foundations.links) expect(link.motif, link.to).toMatch(/^<svg/);
  });

  it("link every component card to a real component page", () => {
    for (const section of sections.filter((entry) => entry.name !== "Foundations")) {
      expect(section.links.length, section.name).toBeGreaterThan(0);
      for (const link of section.links) {
        expect(getDocsComponent(link.to.replace("/docs/", "")), link.to).toBeDefined();
      }
    }
  });

  it("route under /docs/components/, clear of component slugs", () => {
    expect(sectionPath("data-display")).toBe("/docs/components/data-display");
    expect(getDocsComponent("components")).toBeUndefined();
  });
});
