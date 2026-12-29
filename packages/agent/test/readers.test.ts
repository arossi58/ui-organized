import { describe, expect, it } from "vitest";
import { composite, contrast, distance, parseColor } from "../src/scan/color.js";
import { parseCss } from "../src/scan/css.js";
import { readTags, visibleText } from "../src/scan/markup.js";
import { stripComments } from "../src/scan/text.js";

const color = (value: string) => parseColor(value)!;

describe("colour", () => {
  it("reads every notation as the same colour", () => {
    for (const same of ["#ff0000", "#f00", "red", "rgb(255 0 0)", "rgba(255, 0, 0, 1)", "hsl(0 100% 50%)", "0 100% 50%", "oklch(0.62796 0.25768 29.23)"]) {
      expect(distance(color("#f00"), color(same)), same).toBeLessThan(0.01);
    }
  });
  it("matches WCAG's published ratios", () => {
    expect(contrast(color("#000"), color("#fff"))).toBeCloseTo(21, 5);
    expect(contrast(color("#767676"), color("#fff"))).toBeCloseTo(4.54, 2);
    expect(contrast(color("#777"), color("#fff"))).toBeLessThan(4.5);
  });
  it("blends translucent text the way browsers do", () => {
    // 50% black over white is #808080 in gamma space, not in linear light.
    expect(contrast(composite(color("rgb(0 0 0 / 50%)"), color("#fff")), color("#808080"))).toBeCloseTo(1, 1);
  });
  it("treats neighbouring near-blacks as the same", () => {
    expect(distance(color("#000"), color("#030303"))).toBeLessThan(0.02);
  });
  it("returns null for what isn't a colour", () => {
    for (const no of ["", "inherit", "var(--x)", "#12", "16px", "rgb(a b c)"]) expect(parseColor(no), no).toBeNull();
  });
});

describe("css", () => {
  it("keeps the scope of nested rules and skips braces in strings and urls", () => {
    const decls = parseCss(`@media (min-width: 40rem) { .a { &:hover { color: red } content: "}"; background: url(data:x;y{z) } } .b { gap: 1px }`);
    expect(decls.map((d) => [d.scope.join(" > "), d.prop])).toEqual([
      ["@media (min-width: 40rem) > .a > &:hover", "color"],
      ["@media (min-width: 40rem) > .a", "content"],
      ["@media (min-width: 40rem) > .a", "background"],
      [".b", "gap"],
    ]);
  });
  it("reports offsets into the original file", () => {
    const css = "/* one\n two */\n.a {\n  color: red;\n}";
    const [decl] = parseCss(stripComments(css, ".css"));
    expect(css.slice(decl!.offset, decl!.offset + 5)).toBe("color");
  });
});

describe("markup", () => {
  it("reads attributes holding arrows and objects, and the children between", () => {
    const [tag] = readTags(`<Button onClick={() => a > b} style={{ x: "}" }}>Save</Button>`);
    expect(tag).toMatchObject({ name: "Button", inner: "Save", selfClosing: false });
  });
  it("doesn't take generics or comparisons for tags", () => {
    expect(readTags("const [a] = useState<string>(); if (a <b) {}").map((t) => t.name)).toEqual([]);
  });
  it("closes a tag that follows text directly", () => {
    // `Reload</Button>`: a lookbehind for generics once hid this close tag.
    expect(readTags("<Button>Reload</Button><i/>").map((t) => t.inner)).toEqual(["Reload", ""]);
  });
  it("marks tags passed as props", () => {
    expect(readTags("<Trigger render={<Button />}>Open</Trigger>").map((t) => [t.name, t.inAttribute])).toEqual([["Trigger", false], ["Button", true]]);
  });
  it("tells text from an expression that might render some", () => {
    expect(visibleText("<Icon /> Save")).toEqual({ text: "Save", dynamic: false });
    expect(visibleText("<Icon />{label}").dynamic).toBe(true);
  });
});

it("leaves URLs alone when removing comments", () => {
  expect(stripComments("const a = 'https://x.dev' // note", ".ts")).toBe("const a = 'https://x.dev'        ");
});
