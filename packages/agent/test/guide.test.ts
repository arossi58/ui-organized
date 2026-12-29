/** Offline: the shapes of the three sites, and what's picked from them. `pnpm guide:live` reads the real ones. */
import { describe, expect, it } from "vitest";
import { appleText, choose, findTopic, pages, plain, sections, topics } from "../src/guide/guide.js";

describe("guide", () => {
  it("finds a topic by its name or by what people call it", () => {
    expect(["tab-bars", "tab bar", "Tab Bars", "bottom navigation"].map((q) => findTopic("ios", q))).toEqual(["tab-bars", "tab-bars", "tab-bars", "tab-bars"]);
    expect(["navigation bar", "fab", "toast", "back gesture", "text field", "foldable", "bottom sheet"].map((q) => findTopic("android", q))).toEqual(["navigation-bar", "floating-action-button", "snackbar", "predictive-back", "text-fields", "postures", "bottom-sheets"]);
    expect(["fold", "dynamic island", "switch", "confirmation dialog", "permission"].map((q) => findTopic("ios", q))).toEqual(["designing-for-iphone-duo", "live-activities", "toggles", "action-sheets", "privacy"]);
    expect([findTopic("ios", "zebra"), findTopic("ios", "constructor")]).toEqual([undefined, undefined]);
  });
  it("only ever opens the three official sites", () => {
    for (const platform of ["ios", "android"] as const)
      for (const topic of topics(platform)) for (const url of pages(platform, topic)) expect(url).toMatch(/^https:\/\/(developer\.apple\.com\/design\/human-interface-guidelines|m3\.material\.io|developer\.android\.com)\/[a-z0-9/-]+$/);
  });
  it("reads Apple's page data, with its headings, lists, tables and links", () => {
    const p = (text: string): object => ({ type: "paragraph", inlineContent: [{ type: "text", text }] });
    const text = appleText({
      abstract: [{ type: "text", text: "In short." }],
      references: { r: { title: "Toolbars" } },
      primaryContentSections: [{ content: [{ type: "heading", level: 2, text: "Best practices" }, { type: "paragraph", inlineContent: [{ type: "text", text: "See " }, { type: "reference", identifier: "r" }, { type: "strong", inlineContent: [{ type: "text", text: " now" }] }] }, { type: "unorderedList", items: [{ content: [p("One")] }] }, { type: "table", rows: [[[p("Body")], [p("17")]]] }] }],
    } as never);
    expect(text).toBe("In short.\n\n## Best practices\nSee Toolbars now\n- One\nBody | 17\n");
  });
  it("shows what was asked for first, and names what it left out", () => {
    const all = sections("Intro\n## Usage\nWhen to use it\n## Badges\nA badge counts\n```\n# not a heading\n```\n## Empty\n");
    expect(all.map((s) => s.title)).toEqual(["Summary", "Usage", "Badges"]);
    expect(choose(all, ["badges"], 9000)).toEqual({ shown: [all[2]], rest: ["Summary", "Usage"] });
    expect(choose(all, [], 25).shown.map((s) => s.title)).toEqual(["Summary", "Usage"]);
    expect(choose(all, ["zebra"], 9000).shown).toEqual([]);
  });
  it("drops pictures and addresses from Markdown", () => {
    expect(plain("---\na: 1\n---\n![x](y)Use [insets](https://z) here")).toBe("Use insets here");
  });
});
