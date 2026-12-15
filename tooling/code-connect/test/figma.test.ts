import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { fetchFrame, parseFigmaUrl } from "../src/figma/rest.js";
import { resolveFrame, resolveProps, type ResolveContext } from "../src/figma/resolve.js";
import { libraryComponents, planSync } from "../src/figma/sync.js";
import type { FigmaDocument, FigmaNode } from "../src/figma/types.js";
import { reconcile } from "../src/scanner/manifest-writer.js";
import type { ComponentManifest, ComponentManifestEntry } from "../src/schema.js";
import { cssVarToFigmaVariable, figmaVariableIndex, parseTokens } from "../src/tokens/catalog.js";

function entry(codeName: string, key: string, props: ComponentManifestEntry["props"] = []): ComponentManifestEntry {
  return {
    figmaComponentKey: key,
    figmaComponentName: codeName,
    codeName,
    codePath: `packages/react/src/components/${codeName}.types.ts`,
    framework: "react",
    importStatement: `import { ${codeName} } from '@ui-organized/react';`,
    props,
    usageSnippet: "",
    propSignatureHash: "h",
    lastSyncedAt: "",
    status: key ? "active" : "draft",
  };
}

const button = entry("Button", "set-button", [
  { name: "intent", type: '"primary" | "ghost"', required: false, defaultValue: "primary" },
  { name: "size", type: '"sm" | "md"', required: false, defaultValue: "md" },
  { name: "iconPosition", type: '"left" | "right"', required: false, defaultValue: "left" },
  { name: "icon", type: "CanonicalIconName | IconComponent", required: false },
]);
const card = entry("Card", "set-card");
const cardBody = entry("CardBody", "");
const all = [button, card, cardBody];

const ctx: ResolveContext = {
  byKey: (key) => all.find((e) => e.figmaComponentKey === key),
  byName: (name) => all.find((e) => e.codeName === name),
  variableIndex: new Map([
    ["spacing/space-04", "--spacing-space-04"],
    ["surface/base", "--color-surface-base"],
  ]),
  variableNames: { "lib-key-spacing": "spacing/space-04", "VariableID:9:1": "surface/base" },
};

const doc = (document: FigmaNode, extra: Partial<FigmaDocument> = {}): FigmaDocument => ({
  document,
  components: {
    "1:1": { key: "variant-key", name: "intent=ghost, size=sm", componentSetId: "1:0" },
    "2:1": { key: "other-key", name: "Promo Banner" },
    "3:1": { key: "card-variant", name: "padding=md", componentSetId: "3:0" },
  },
  componentSets: { "1:0": { key: "set-button", name: "Button" }, "3:0": { key: "set-card", name: "Card" } },
  ...extra,
});

const instance = (properties: Record<string, string | boolean>, componentId = "1:1"): FigmaNode => ({
  id: "i",
  name: "Button",
  type: "INSTANCE",
  componentId,
  componentProperties: Object.fromEntries(
    Object.entries(properties).map(([k, value]) => [k, { type: "VARIANT" as const, value }]),
  ),
  children: [{ id: "t", name: "label", type: "TEXT", characters: "Save" }],
});

describe("resolveFrame", () => {
  it("resolves an instance through its set's key, because a variant's key differs", () => {
    const out = resolveFrame(doc(instance({ intent: "ghost", size: "sm", state: "default" })), ctx);
    expect(out.code).toContain('<Button intent="ghost" size="sm">Save</Button>');
    expect(out.imports).toEqual(["Button"]);
    expect(out.unmapped).toEqual([]);
  });

  it("omits default values and never sends internal layers", () => {
    const node = instance({ intent: "primary" });
    node.children!.push({ id: "v", name: "deep-internal-layer", type: "VECTOR" });
    const { code } = resolveFrame(doc(node), ctx);
    expect(code).toContain("<Button>Save</Button>");
    expect(code).not.toContain("deep-internal-layer");
  });

  it("drops a value outside the code's union and says so", () => {
    const out = resolveFrame(doc(instance({ intent: "banana" })), ctx);
    expect(out.code).not.toContain("banana");
    expect(out.warnings.join()).toContain('"banana" isn\'t valid for "intent"');
  });

  it("flags an unmapped instance and still shows its content", () => {
    const out = resolveFrame(doc(instance({}, "2:1")), ctx);
    expect(out.unmapped).toEqual(["Button"]);
    expect(out.code).toContain("CODE CONNECT");
    expect(out.code).toContain("Save");
    expect(out.imports).toEqual([]);
  });

  it("treats a detached frame as layout, never as the component it resembles", () => {
    const out = resolveFrame(doc({ id: "f", name: "Button", type: "FRAME" }), ctx);
    expect(out.imports).toEqual([]);
    expect(out.code).toBe("<div />");
  });

  it("uses tokens only for bound values and reports hand-set ones", () => {
    const frame: FigmaNode = {
      id: "f",
      name: "Panel",
      type: "FRAME",
      layoutMode: "VERTICAL",
      itemSpacing: 16,
      paddingTop: 13,
      fills: [{ boundVariables: { color: { id: "VariableID:9:1" } } }],
      strokes: [{ color: { r: 1, g: 0, b: 0 } }],
      boundVariables: { itemSpacing: { id: "VariableID:lib-key-spacing/5:5" } },
    };
    const out = resolveFrame(doc(frame), ctx);
    expect(out.code).toContain('gap: "var(--spacing-space-04)"');
    expect(out.code).toContain('background: "var(--color-surface-base)"');
    expect(out.code).not.toContain("13");
    expect(out.unbound).toEqual([
      { node: "Panel", property: "paddingTop" },
      { node: "Panel", property: "strokes" },
    ]);
  });

  it("reports a variable it can't name rather than guessing", () => {
    const frame: FigmaNode = {
      id: "f",
      name: "Panel",
      type: "FRAME",
      itemSpacing: 16,
      boundVariables: { itemSpacing: { id: "VariableID:unknown/1:1" } },
    };
    const out = resolveFrame(doc(frame), ctx);
    expect(out.code).toBe("<div />");
    expect(out.warnings.join()).toContain("couldn't be named");
  });

  it("descends into a compound component's slots", () => {
    const node: FigmaNode = {
      id: "c",
      name: "Card",
      type: "INSTANCE",
      componentId: "3:1",
      children: [
        { id: "b", name: "body", type: "FRAME", children: [instance({ intent: "ghost" })] },
        { id: "x", name: "shadow-layer", type: "VECTOR" },
      ],
    };
    const { code, imports } = resolveFrame(doc(node), ctx);
    expect(imports).toEqual(["Button", "Card", "CardBody"]);
    expect(code).toBe(
      `import { Button, Card, CardBody } from "@ui-organized/react";\n\n<Card>\n  <CardBody>\n    <Button intent="ghost">Save</Button>\n  </CardBody>\n</Card>`,
    );
  });

  it("skips hidden layers", () => {
    const frame: FigmaNode = {
      id: "f",
      name: "F",
      type: "FRAME",
      children: [{ id: "t", name: "T", type: "TEXT", characters: "Secret", visible: false }],
    };
    expect(resolveFrame(doc(frame), ctx).code).not.toContain("Secret");
  });

  it("names a swapped icon by its set, and passes over SLOT content", () => {
    const node: FigmaNode = {
      id: "i",
      name: "Button",
      type: "INSTANCE",
      componentId: "1:1",
      componentProperties: {
        "icon#1:2": { type: "INSTANCE_SWAP", value: "7:1" },
        ".button__slot#1:3": { type: "SLOT", value: "" },
      },
    };
    const base = doc(node);
    const out = resolveFrame(
      {
        ...base,
        components: { ...base.components, "7:1": { key: "icon-variant", name: "size=16", componentSetId: "7:0" } },
        componentSets: { ...base.componentSets, "7:0": { key: "icon-set", name: "lucide/trash" } },
      },
      ctx,
    );
    expect(out.warnings).toContain('Button: choose the "icon" value yourself; Figma uses "lucide/trash".');
    expect(out.warnings.join()).not.toContain("button__slot");
  });

  describe("an exposed instance", () => {
    const chart = entry("LineChart", "set-chart", [
      { name: "label", type: "string", required: true },
      { name: "description", type: "React.ReactNode", required: false },
      { name: "textSize", type: '"sm" | "md" | "lg"', required: false, defaultValue: "md" },
      { name: "tooltip", type: "boolean", required: false, defaultValue: "false" },
    ]);
    const chartCtx: ResolveContext = { ...ctx, byKey: (key) => (key === "set-chart" ? chart : ctx.byKey(key)) };
    const chartDoc = (node: FigmaNode): FigmaDocument => {
      const base = doc(node);
      return {
        ...base,
        components: {
          ...base.components,
          "5:1": { key: "chart-variant", name: "textSize=md", componentSetId: "5:0" },
          "6:1": { key: "caption-key", name: "_Chart/Caption" },
          "7:1": { key: "legend-key", name: "_Chart/Legend" },
        },
        componentSets: { ...base.componentSets, "5:0": { key: "set-chart", name: "LineChart" } },
      };
    };
    const caption = (exposed: boolean): FigmaNode => ({
      id: "cap",
      name: "caption",
      type: "INSTANCE",
      componentId: "6:1",
      isExposedInstance: exposed,
      componentProperties: {
        "label#2:0": { type: "TEXT", value: "Revenue by month" },
        "description#2:1": { type: "BOOLEAN", value: true },
        "description-text#2:2": { type: "TEXT", value: "In US dollars" },
      },
    });
    const lineChart = (own: FigmaNode["componentProperties"], children: FigmaNode[]): FigmaNode => ({
      id: "lc",
      name: "LineChart",
      type: "INSTANCE",
      componentId: "5:1",
      componentProperties: own,
      children,
    });
    const legend: FigmaNode = {
      id: "lg",
      name: "legend",
      type: "INSTANCE",
      componentId: "7:1",
      componentProperties: { "label#3:0": { type: "TEXT", value: "Q3" } },
    };

    it("resolves as the component's own properties, as Figma's panel shows them", () => {
      const node = lineChart({ textSize: { type: "VARIANT", value: "lg" }, "tooltip#1:1": { type: "BOOLEAN", value: true } }, [
        { id: "controls", name: "controls", type: "FRAME", children: [legend] },
        caption(true),
      ]);
      const out = resolveFrame(chartDoc(node), chartCtx);
      expect(out.code).toContain('<LineChart description="In US dollars" label="Revenue by month" textSize="lg" tooltip />');
      // The legend item is an instance too, but not exposed: its text is the chart's data.
      expect(out.code).not.toContain("Q3");
    });

    it("leaves an unexposed instance's properties to it", () => {
      const out = resolveFrame(chartDoc(lineChart({}, [caption(false)])), chartCtx);
      expect(out.code).toContain("<LineChart />");
    });

    it("yields to the component's own property of the same name", () => {
      const node = lineChart({ "label#9:9": { type: "TEXT", value: "Own label" } }, [caption(true)]);
      const out = resolveFrame(chartDoc(node), chartCtx);
      expect(out.code).toContain('label="Own label"');
      expect(out.code).not.toContain("Revenue by month");
    });
  });
});

describe("resolveProps", () => {
  it("applies the folds FIGMA-PARITY §7 documents", () => {
    expect(resolveProps(button, { state: "disabled", "icon-trailing": true, "icon-leading": false }).attrs).toEqual([
      "disabled",
      'iconPosition="right"',
    ]);
  });

  it("strips Figma's property suffix and takes children as content", () => {
    expect(resolveProps(button, { "children#12:0": "Go" }).content).toBe("Go");
  });

  it("won't guess an icon, but passes on what Figma used", () => {
    const out = resolveProps(button, { "icon#1:2": "5:5" }, () => "trash");
    expect(out.attrs).toEqual([]);
    expect(out.warnings.join()).toContain('Figma uses "trash"');
  });

  describe("a property figma:sync recorded under another name", () => {
    const faq = entry("FAQ", "k", [
      { name: "accordionVariant", type: '"default" | "bordered"', required: false, figmaVariantMapping: "list" },
    ]);
    const alert = entry("Alert", "k", [
      { name: "onDismiss", type: "() => void", required: false, figmaVariantMapping: "dismissible" },
    ]);

    it("sets the prop it was recorded for", () => {
      expect(resolveProps(faq, { list: "bordered" }).attrs).toEqual(['accordionVariant="bordered"']);
    });

    it("reads a BOOLEAN as the presence of a prop it can't write", () => {
      expect(resolveProps(alert, { "dismissible#1:0": true })).toMatchObject({
        attrs: [],
        warnings: ['Alert: "dismissible" is on in Figma; supply "onDismiss" yourself.'],
      });
      expect(resolveProps(alert, { "dismissible#1:0": false })).toEqual({ attrs: [], args: {}, warnings: [] });
    });
  });

  it("escapes values that would break an attribute", () => {
    const entryWithTitle = entry("X", "k", [{ name: "title", type: "string", required: false }]);
    expect(resolveProps(entryWithTitle, { title: 'a "b"' }).attrs).toEqual(['title={"a \\"b\\""}']);
  });

  describe("§5's BOOLEAN + `-text` pairs", () => {
    const input = entry("Input", "k", [
      { name: "label", type: "ReactNode", required: false },
      { name: "helperText", type: "ReactNode", required: false },
      { name: "startIcon", type: "IconName | IconComponent", required: false },
    ]);

    it("fills the prop from its text when the BOOLEAN shows it", () => {
      const out = resolveProps(input, {
        "label#347:0": true,
        "label-text#111:85": "Email",
        "helper#111:159": true,
        "helper-text#111:122": "We never share it",
      });
      expect(out.attrs).toEqual(['helperText="We never share it"', 'label="Email"']);
      expect(out.warnings).toEqual([]);
    });

    it("leaves the prop out when the BOOLEAN hides it, never writing a bare attribute", () => {
      const out = resolveProps(input, { "label#347:0": false, "label-text#111:85": "Email", "helper#111:159": false });
      expect(out.attrs).toEqual([]);
    });

    it("asks for content a BOOLEAN shows but no text carries", () => {
      const header = entry("PageHeader", "k", [{ name: "actions", type: "ReactNode", required: false }]);
      const out = resolveProps(header, { "actions#2647:12": true });
      expect(out.attrs).toEqual([]);
      expect(out.warnings).toEqual(['PageHeader: "actions" is on in Figma; supply "actions" yourself.']);
    });

    it("never writes an instance swap's node id as text", () => {
      const media = entry("X", "k", [{ name: "media", type: "ReactNode", required: false }]);
      expect(resolveProps(media, { "media#1:2": "12:34" }).attrs).toEqual([]);
    });

    it("maps a kebab-case property to its camelCase prop", () => {
      const sheet = entry("SheetContent", "k", [{ name: "showClose", type: "boolean", required: false }]);
      expect(resolveProps(sheet, { "show-close#2246:27": true }).attrs).toEqual(["showClose"]);
    });
  });

  describe("values in the prop's own type", () => {
    const control = entry("Control", "k", [
      { name: "checked", type: "boolean", required: false },
      { name: "showValue", type: "boolean", required: false, defaultValue: "true" },
      { name: "columns", type: "1 | 2 | 3 | 4", required: false },
      { name: "value", type: "number", required: false },
      { name: "range", type: "DateRangeValue", required: false },
      { name: "tone", type: "BlockTone", required: false },
    ]);

    it("writes a true/false variant as a boolean, never the truthy string", () => {
      expect(resolveProps(control, { checked: "true" }).attrs).toEqual(["checked"]);
      expect(resolveProps(control, { checked: "false" }).attrs).toEqual([]);
    });

    it("writes false where the prop defaults to true, and leaves the default out", () => {
      expect(resolveProps(control, { "show-value#1:1": false }).attrs).toEqual(["showValue={false}"]);
      expect(resolveProps(control, { "show-value#1:1": true }).attrs).toEqual([]);
    });

    it("drops a value a boolean prop can't take", () => {
      const out = resolveProps(control, { checked: "indeterminate" });
      expect(out.attrs).toEqual([]);
      expect(out.warnings).toEqual([`Control: "indeterminate" isn't valid for "checked" (boolean), so it was left out.`]);
    });

    it("writes numbers as numbers, inside a numeric union only", () => {
      expect(resolveProps(control, { columns: "2", value: "00" }).attrs).toEqual(["columns={2}", "value={0}"]);
      expect(resolveProps(control, { columns: "5" }).attrs).toEqual([]);
    });

    it("passes the same typed values to the other libraries", () => {
      expect(resolveProps(control, { checked: "true", columns: "3" }).args).toEqual({ checked: true, columns: 3 });
    });

    it("keeps free text out of a named type, but still writes a variant's value", () => {
      const out = resolveProps(control, { "range#1:1": "mm/dd/yyyy", tone: "muted" }, undefined, {
        "range#1:1": "TEXT",
        tone: "VARIANT",
      });
      expect(out.attrs).toEqual(['tone="muted"']);
      expect(out.warnings).toEqual([
        'Control: Figma shows "mm/dd/yyyy" for "range", which takes DateRangeValue; supply it yourself.',
      ]);
    });

    it("says nothing about content: SLOTs and item-count toggles", () => {
      const out = resolveProps(control, { ".control__body#1:2": "", "show-4#1:3": false }, undefined, {
        ".control__body#1:2": "SLOT",
      });
      expect(out).toEqual({ attrs: [], args: {}, warnings: [] });
    });
  });
});

describe("planSync", () => {
  const manifest = (components: ComponentManifestEntry[]): ComponentManifest => ({
    manifestVersion: 1,
    generatedAt: "t",
    components,
  });
  const set = (name: string, key = `k-${name}`, properties = {}) => ({ name, key, properties });

  it("links exact names only and marks them active", () => {
    const { manifest: next, report } = planSync(manifest([entry("Button", ""), entry("Tag", "")]), [
      set("Button"),
      set("Buton"),
    ]);
    expect(next.components[0]).toMatchObject({ figmaComponentKey: "k-Button", status: "active" });
    expect(next.components[1]).toMatchObject({ figmaComponentKey: "", status: "draft" });
    expect(report).toMatchObject({ linked: ["Button"], figmaOnly: ["Buton"], codeOnly: ["Tag"] });
  });

  it("is a no-op when run again", () => {
    const once = planSync(manifest([entry("Button", "")]), [set("Button")]).manifest;
    const twice = planSync(once, [set("Button")]);
    expect(twice.manifest).toEqual(once);
    expect(twice.report.changed).toEqual([]);
  });

  it("honours overrides and Figma-only components", () => {
    const { report } = planSync(manifest([entry("NavItem", "")]), [set("Nav Item"), set("Toast")], {
      components: { "Nav Item": "NavItem" },
      figmaOnly: ["Toast"],
    });
    expect(report).toMatchObject({ linked: ["NavItem"], figmaOnly: [] });
  });

  it("never links a deprecated component", () => {
    const old = { ...entry("Old", ""), status: "deprecated" as const };
    const { manifest: next, report } = planSync(manifest([old]), [set("Old")]);
    expect(next.components[0]!.figmaComponentKey).toBe("");
    expect(report.figmaOnly).toEqual(["Old"]);
  });

  it("keeps a link whose Figma component has gone, and reports it", () => {
    const { manifest: next, report } = planSync(manifest([entry("Button", "gone")]), []);
    expect(next.components[0]!.figmaComponentKey).toBe("gone");
    expect(report.linkGone).toEqual(["Button"]);
  });

  it("reports drift both ways and exempts documented folds", () => {
    const code = entry("Button", "", [{ name: "size", type: '"sm" | "md"', required: false }]);
    const { manifest: next, report } = planSync(manifest([code]), [
      set("Button", "k", {
        size: { type: "VARIANT", variantOptions: ["sm", "xl"] },
        state: { type: "VARIANT", variantOptions: ["default"] },
        "children#1:0": { type: "TEXT" },
        mystery: { type: "BOOLEAN" },
      }),
    ]);
    expect(report.drift).toEqual([
      'Button.size: Figma value "xl" isn\'t in the code',
      'Button.size: code value "md" isn\'t in Figma',
      'Button: Figma property "mystery" has no prop',
    ]);
    expect(next.components[0]!.props[0]!.figmaVariantMapping).toBe("size");
  });

  it("counts slots, item counts and text pairs as content, not drift", () => {
    const code = entry("Input", "", [{ name: "helperText", type: "ReactNode", required: false }]);
    const { manifest: next, report } = planSync(manifest([code]), [
      set("Input", "k", {
        "Slot#1:0": { type: "SLOT" },
        "show-4#1:1": { type: "BOOLEAN" },
        "helper#1:2": { type: "BOOLEAN" },
        "helper-text#1:3": { type: "TEXT" },
        "resize-handle#1:4": { type: "BOOLEAN" },
      }),
    ]);
    expect(report.drift).toEqual(['Input: Figma property "resize-handle" has no prop']);
    expect(next.components[0]!.props[0]!.figmaVariantMapping).toBe("helper");
  });

  it("checks an aliased property as its prop, and records the alias over an exact name", () => {
    const code = entry("Marker", "", [
      { name: "icon", type: "IconName | IconComponent", required: false },
      { name: "accordionVariant", type: '"default" | "bordered"', required: false },
    ]);
    const { manifest: next, report } = planSync(
      manifest([code]),
      [
        set("Marker", "k", {
          "icon#1:0": { type: "BOOLEAN" },
          "icon-glyph#1:1": { type: "INSTANCE_SWAP" },
          list: { type: "VARIANT", variantOptions: ["default", "bordered", "boxed"] },
          "remove#1:2": { type: "BOOLEAN" },
        }),
      ],
      { propertyAliases: { Marker: { "icon-glyph": "icon", list: "accordionVariant", remove: "onRemove" } } },
    );
    expect(report.drift).toEqual([
      'Marker.list: Figma value "boxed" isn\'t in the code',
      'Marker: Figma property "remove" is aliased to "onRemove", which isn\'t a prop',
    ]);
    expect(next.components[0]!.props.map((p) => p.figmaVariantMapping)).toEqual(["icon-glyph", "list"]);
  });

  it("skips values the overrides say one side draws another way", () => {
    const code = entry("SheetContent", "", [{ name: "side", type: '"left" | "right" | "start" | "end"', required: false }]);
    const { report } = planSync(
      manifest([code]),
      [set("SheetContent", "k", { side: { type: "VARIANT", variantOptions: ["left", "right", "none"] } })],
      { ignoreValues: { SheetContent: { side: ["start", "end", "none"] } } },
    );
    expect(report.drift).toEqual([]);
  });

  it("skips Figma-only families by prefix", () => {
    const { report } = planSync(manifest([]), [set("lucide/search"), set("lucide/x"), set("Promo")], {
      figmaOnlyPrefixes: ["lucide/"],
    });
    expect(report.figmaOnly).toEqual(["Promo"]);
  });
});

describe("libraryComponents", () => {
  it("takes sets and standalone components, not variants or internals", () => {
    const document: FigmaNode = {
      id: "0",
      name: "doc",
      type: "DOCUMENT",
      children: [
        { id: "s", name: "Button", type: "COMPONENT_SET", children: [{ id: "v", name: "size=sm", type: "COMPONENT" }] },
        { id: "c", name: "Divider", type: "COMPONENT" },
        { id: "i", name: "_Menu/Item", type: "COMPONENT" },
      ],
    };
    expect(libraryComponents(document, (n) => `key-${n.id}`).map((c) => c.name)).toEqual(["Button", "Divider"]);
  });
});

describe("parseFigmaUrl", () => {
  it("reads the file and node", () => {
    expect(parseFigmaUrl("https://www.figma.com/design/abc/Lib?node-id=1-2")).toEqual({ fileKey: "abc", nodeId: "1:2" });
  });
  it("prefers a branch key", () => {
    expect(parseFigmaUrl("https://www.figma.com/design/abc/branch/def/Lib")).toEqual({ fileKey: "def" });
  });
  it("rejects anything else", () => {
    expect(parseFigmaUrl("https://evil.example/design/abc")).toBeNull();
    expect(parseFigmaUrl("nope")).toBeNull();
  });
});

describe("variable names", () => {
  it("keeps a leaf's inner dashes", () => {
    expect(cssVarToFigmaVariable("--color-interactive-destructive-default-ghost")).toBe(
      "interactive/destructive-default-ghost",
    );
  });
  it("maps the documented families", () => {
    expect(cssVarToFigmaVariable("--spacing-space-04")).toBe("spacing/space-04");
    expect(cssVarToFigmaVariable("--border-radius-02")).toBe("radius/02");
    expect(cssVarToFigmaVariable("--Button-Small-vertical")).toBe("component/button/small-vertical");
    expect(cssVarToFigmaVariable("--grey-100")).toBeNull();
  });
  it("indexes only real semantic tokens", () => {
    const index = figmaVariableIndex(parseTokens(":root { --color-surface-base: #000; --grey-100: #fff; }"));
    expect([...index]).toEqual([["surface/base", "--color-surface-base"]]);
  });
});

describe("fetchFrame", () => {
  const respond = (body: unknown): Response => new Response(JSON.stringify(body));

  it("re-downloads a node only when the file's version moves", async () => {
    let version = "1";
    const nodeRequests: string[] = [];
    const fetcher = (async (url: string) => {
      if (String(url).includes("depth=1")) return respond({ version });
      nodeRequests.push(String(url));
      return respond({ nodes: { "1:2": { document: { id: "1:2", name: "F", type: "FRAME" } } } });
    }) as typeof fetch;

    await fetchFrame("cachefile", "1:2", "t", fetcher);
    await fetchFrame("cachefile", "1:2", "t", fetcher);
    expect(nodeRequests).toHaveLength(1);
    version = "2";
    await fetchFrame("cachefile", "1:2", "t", fetcher);
    expect(nodeRequests).toHaveLength(2);
  });

  it("explains a refused token", async () => {
    const fetcher = (async () => new Response("", { status: 403 })) as unknown as typeof fetch;
    await expect(fetchFrame("f", "1:2", "t", fetcher)).rejects.toThrow(/FIGMA_TOKEN was refused/);
  });
});

describe("a sync followed by a scan", () => {
  it("keeps the link and the active status", () => {
    const code = entry("Button", "", [{ name: "size", type: '"sm"', required: false }]);
    const synced = planSync({ manifestVersion: 1, generatedAt: "t", components: [code] }, [
      { name: "Button", key: "k", properties: { size: { type: "VARIANT", variantOptions: ["sm"] } } },
    ]).manifest;
    const { manifest } = reconcile(
      synced,
      [{ ...code, propSignatureHash: "h" } as unknown as Parameters<typeof reconcile>[1][number]],
      "later",
    );
    expect(manifest.components[0]).toMatchObject({ figmaComponentKey: "k", status: "active" });
    // The sync's variant mapping rides on a prop the scanner replaces; losing it
    // here is what failed the lint gate's rescan on the first committed sync.
    expect(manifest.components[0]!.props[0]!.figmaVariantMapping).toBe("size");
  });

  it("rescans a synced manifest byte-for-byte", () => {
    const code = entry("Button", "", [
      { name: "size", type: '"sm"', required: false },
      { name: "label", type: "string", required: true },
    ]);
    const synced = planSync({ manifestVersion: 1, generatedAt: "t", components: [code] }, [
      { name: "Button", key: "k", properties: { size: { type: "VARIANT", variantOptions: ["sm"] } } },
    ]).manifest;
    // The same code, scanned again: what the lint gate does before it diffs.
    const { manifest, changes } = reconcile(
      synced,
      [code as unknown as Parameters<typeof reconcile>[1][number]],
      "later",
    );
    expect(changes.map((c) => c.kind)).toEqual(["unchanged"]);
    expect(JSON.stringify(manifest.components)).toBe(JSON.stringify(synced.components));
  });
});

describe("against the real token build", () => {
  const css = readFileSync(resolve(__dirname, "../../../packages/tokens/output/variables.css"), "utf8");
  const index = figmaVariableIndex(parseTokens(css));

  it("resolves the variable names FIGMA-PARITY documents", () => {
    expect(index.get("surface/base")).toBe("--color-surface-base");
    expect(index.get("interactive/destructive-default-ghost")).toBe("--color-interactive-destructive-default-ghost");
    expect(index.get("spacing/space-04")).toBe("--spacing-space-04");
    expect(index.get("radius/02")).toBe("--border-radius-02");
    expect(index.get("size/body-medium")).toBe("--type-size-body-medium");
    expect(index.get("component/button/small-vertical")).toBe("--Button-Small-vertical");
  });

  it("gives every semantic token a distinct variable name", () => {
    const semantic = parseTokens(css).filter((t) => t.group && cssVarToFigmaVariable(t.name));
    expect(index.size).toBe(semantic.length);
  });
});

describe("resolveFrame — other libraries' markup", () => {
  const SELECTORS = {
    Button: { element: "button", attribute: "uioButton" },
    Card: { element: "div", attribute: "uioCard" },
    CardBody: { element: "div", attribute: "uioCardBody" },
  } as const;
  const markupCtx = (framework: "svelte" | "vue" | "angular", ship = ["Button", "Card", "CardBody"]): ResolveContext => ({
    ...ctx,
    markup: {
      framework,
      targetOf: (name) =>
        ship.includes(name)
          ? framework === "angular"
            ? { framework, symbol: `Uio${name}`, selector: SELECTORS[name as keyof typeof SELECTORS] }
            : { framework, symbol: name }
          : undefined,
    },
  });
  const frame: FigmaNode = {
    id: "f",
    name: "Panel",
    type: "FRAME",
    layoutMode: "VERTICAL",
    itemSpacing: 16,
    boundVariables: { itemSpacing: { type: "VARIABLE_ALIAS", id: "VariableID:lib-key-spacing/1:1" } },
    children: [instance({ intent: "ghost", size: "sm" })],
  };

  it("writes a Vue template with Vue's import and a CSS style string", () => {
    const out = resolveFrame(doc(frame), markupCtx("vue"));
    expect(out.code).toContain('import { Button } from "@ui-organized/vue";');
    expect(out.code).toContain('<div style="display: flex; flex-direction: column; gap: var(--spacing-space-04)">');
    expect(out.code).toContain('<Button intent="ghost" size="sm">Save</Button>');
    expect(out.code).not.toContain("{{");
  });

  it("writes Angular as a directive on its host element", () => {
    const out = resolveFrame(doc(instance({ intent: "ghost" })), markupCtx("angular"));
    expect(out.code).toContain('import { UioButton } from "@ui-organized/angular";');
    expect(out.code).toMatch(/<button uioButton intent="ghost">\s*Save\s*<\/button>/);
    expect(out.imports).toEqual(["UioButton"]);
  });

  it("imports the marker of an Angular slot the content goes in", () => {
    // A host that projects only its `Uio<Host>Content` marker drops loose
    // content, so the text goes in the marker, and the marker is imported.
    const withContent: ResolveContext = {
      ...ctx,
      markup: {
        framework: "angular",
        targetOf: (name) =>
          name === "Button"
            ? {
                framework: "angular",
                symbol: "UioButton",
                selector: SELECTORS.Button,
                slots: {
                  children: {
                    name: "children",
                    marker: "UioButtonContent",
                    selector: { element: "span", attribute: "uioButtonContent" },
                  },
                },
              }
            : undefined,
      },
    };
    const out = resolveFrame(doc(instance({ intent: "ghost" })), withContent);
    expect(out.code).toMatch(/<span uioButtonContent>\s*Save\s*<\/span>/);
    expect(out.code).toContain('import { UioButton, UioButtonContent } from "@ui-organized/angular";');
    expect(out.imports).toEqual(["UioButton", "UioButtonContent"]);
  });

  it("reports a component the library doesn't ship instead of writing React", () => {
    const out = resolveFrame(doc(instance({ intent: "ghost" })), markupCtx("svelte", []));
    expect(out.code).not.toContain("<Button");
    expect(out.unmapped).toEqual(["Button (not in this library)"]);
  });

  it("escapes template braces in text", () => {
    const text: FigmaNode = { id: "x", name: "t", type: "TEXT", characters: "Total {count}" };
    expect(resolveFrame(doc(text), markupCtx("svelte")).code).toContain("Total &#123;count&#125;");
  });
});
