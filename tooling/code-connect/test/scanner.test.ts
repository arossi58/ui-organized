import { describe, it, expect } from "vitest";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  scanReact,
  scanLibrary,
  LIBRARIES,
  firstSentence,
  joinTypes,
  mergeUnionProps,
  unionParts,
} from "../src/scanner/scan-react.js";
import { reconcile } from "../src/scanner/manifest-writer.js";
import { hashProps } from "../src/hash.js";
import type { ComponentManifest } from "../src/schema.js";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const scanned = scanReact(REPO);
const button = scanned.find((s) => s.codeName === "Button");

describe("scanReact", () => {
  it("finds the real component library", () => {
    expect(scanned.length).toBeGreaterThan(20);
  });

  it("extracts Button's real, component-specific props (not inherited DOM attrs)", () => {
    expect(button).toBeDefined();
    const names = button!.props.map((p) => p.name);
    expect(names).toContain("intent");
    expect(names).toContain("size");
    expect(names).not.toContain("onClick"); // inherited, not an own member
    const size = button!.props.find((p) => p.name === "size");
    expect(size?.type).toContain('"sm"');
    expect(size?.defaultValue).toBe("md");
  });

  it("produces the canonical import statement", () => {
    expect(button!.importStatement).toBe("import { Button } from '@ui-organized/react';");
  });

  it("lists `render` where a component declares it, and only there", () => {
    expect(button!.props.find((p) => p.name === "render")).toMatchObject({
      type: "React.ReactElement",
      required: false,
    });
    const declaring = scanned
      .filter((s) => s.props.some((p) => p.name === "render"))
      .map((s) => s.codeName);
    expect(declaring).toEqual(
      expect.arrayContaining([
        "Button",
        "DialogTrigger",
        "PopoverTrigger",
        "MenuTrigger",
        "SheetTrigger",
      ]),
    );
    expect(declaring).not.toContain("Card");
    expect(declaring).not.toContain("DialogContent");
  });

  it("keeps a note whole through an `e.g.`, and still ends it at the first sentence", () => {
    expect(
      firstSentence("Locks the crop box to a ratio, e.g. `1` for square. Omit it for freeform."),
    ).toBe("Locks the crop box to a ratio, e.g. `1` for square.");
    expect(firstSentence("The value, i.e. a string. More.")).toBe("The value, i.e. a string.");
    const meter = scanned
      .find((s) => s.codeName === "Meter")!
      .props.find((p) => p.name === "format")!;
    expect(meter.description).toBe(
      'Options to format the displayed value (e.g. `{ style: "percent" }`).',
    );
  });
});

describe("type text — named unions spelled out", () => {
  const typeOf = (list: typeof scanned, name: string, prop: string) =>
    list.find((s) => s.codeName === name)!.props.find((p) => p.name === prop)!.type;

  it("inlines React's literal aliases, as it does Svelte's and Vue's", () => {
    expect(typeOf(scanned, "Tooltip", "side")).toBe('"top" | "right" | "bottom" | "left"');
    expect(typeOf(scanned, "Tooltip", "align")).toBe('"start" | "center" | "end"');
    expect(typeOf(scanned, "MenuContent", "align")).toBe('"start" | "center" | "end"');
  });

  it("reads a cva recipe's variants through its VariantProps alias", () => {
    expect(typeOf(scanned, "SheetContent", "side")).toBe(
      '"top" | "end" | "bottom" | "start" | "right" | "left"',
    );
    expect(typeOf(scanned, "AlertDialogContent", "size")).toBe('"sm" | "md" | "lg" | "fullscreen"');
    // Vue spells it `NonNullable<SheetVariants["side"]>`.
    expect(typeOf(scanLibrary(REPO, LIBRARIES.vue), "SheetContent", "side")).toBe(
      '"top" | "end" | "bottom" | "start" | "right" | "left"',
    );
  });
});

describe("props declared as a union of branches", () => {
  it("splits a type at its top-level bars only", () => {
    expect(unionParts('"a" | Array<"b" | "c"> | ((v: string | number) => void)')).toEqual([
      '"a"',
      'Array<"b" | "c">',
      "((v: string | number) => void)",
    ]);
    // The `>` of an arrow closes nothing.
    expect(unionParts("(v: string) => void | null")).toEqual(["(v: string) => void", "null"]);
  });

  it("joins branch types into one union, read the way a person writes it", () => {
    expect(joinTypes(["false", "true"])).toBe("boolean");
    expect(joinTypes(['"default" | "ghost"', '"default"'])).toBe('"default" | "ghost"');
    expect(joinTypes(["(value: string) => void", "(value: string[]) => void"])).toBe(
      "((value: string) => void) | ((value: string[]) => void)",
    );
    // `never` says "not in this branch", which is no part of what the prop takes.
    expect(joinTypes(["never", "(value: DateRangeValue) => void"])).toBe(
      "(value: DateRangeValue) => void",
    );
  });

  it("lists each prop once, required only when every branch requires it", () => {
    const merged = mergeUnionProps([
      [
        { name: "options", type: "Option[]", required: true },
        { name: "value", type: "string", required: false, description: "The value." },
      ],
      [
        { name: "multiple", type: "true", required: true },
        { name: "options", type: "Option[]", required: true },
        { name: "value", type: "string[]", required: false },
      ],
    ]);
    expect(merged).toEqual([
      { name: "multiple", type: "true", required: false },
      { name: "options", type: "Option[]", required: true },
      { name: "value", type: "string | string[]", required: false, description: "The value." },
    ]);
  });

  it("reads Select's union props, through Omit<…> on the multiple branch", () => {
    const select = scanned.find((s) => s.codeName === "Select")!;
    const prop = (name: string) => select.props.find((p) => p.name === name);
    expect(prop("multiple")).toMatchObject({ type: "boolean", required: false });
    expect(prop("value")?.type).toBe("string | string[]");
    expect(prop("options")?.required).toBe(true);
    expect(prop("variant")?.type).toBe('"default" | "ghost"');
  });

  it("reads a base intersected with a parenthesized union of branches", () => {
    // `type CareersProps = CareersBaseProps & (CareersWithFilter | CareersWithoutFilter)`
    const careers = scanned.find((s) => s.codeName === "Careers")!;
    const prop = (name: string) => careers.props.find((p) => p.name === name);
    expect(prop("jobs")?.required).toBe(true);
    expect(prop("filter")?.type).toContain('"none"');
    expect(prop("filter")?.required).toBe(false);
    expect(prop("allLabel")?.required).toBe(false);
  });

  it("follows Partial<Pick<…>> as well as Omit<…> on a local interface", () => {
    const provider = scanned.find((s) => s.codeName === "IconProvider")!;
    expect(provider.props.find((p) => p.name === "baseSize")).toMatchObject({ required: false });
    expect(provider.props.find((p) => p.name === "library")).toMatchObject({ required: true });
  });

  it("widens a switch-like type parameter, and leaves a row type alone", () => {
    const svelte = scanLibrary(REPO, LIBRARIES.svelte);
    const select = svelte.find((s) => s.codeName === "Select")!;
    expect(select.props.find((p) => p.name === "multiple")?.type).toBe("boolean");
    expect(select.props.find((p) => p.name === "value")?.type).toBe("string | string[]");
    const typed = scanned.flatMap((s) => s.props).map((p) => p.type);
    expect(typed.some((t) => t.includes("TableRowModel<T>"))).toBe(true);
    expect(typed.some((t) => t.includes("<RowData>"))).toBe(false);
  });
});

describe("referencedTypes — what a prop's named types are", () => {
  const byName = (name: string) => scanned.find((s) => s.codeName === name)!;

  it("writes out the option type Select's options name", () => {
    const select = byName("Select");
    expect(select.props.find((p) => p.name === "options")!.type).toBe("SelectOption[]");
    expect(select.referencedTypes).toEqual({
      SelectOption: "{ value: string; label: string; disabled?: boolean }",
    });
  });

  it("lists a recursive type once, its shape referring back to its own name", () => {
    const tree = byName("TreeView");
    // Only TreeViewNode: the icon types are aliases of `string` and React's
    // `ComponentType`, so they stay names rather than shapes.
    expect(Object.keys(tree.referencedTypes!)).toEqual(["TreeViewNode"]);
    expect(tree.referencedTypes!.TreeViewNode).toContain("children?: TreeViewNode[]");
  });

  it("follows a type a shape names, one level at a time", () => {
    const tour = byName("Tour");
    expect(Object.keys(tour.referencedTypes!)).toEqual(["TourStep", "TourStepAction"]);
    expect(tour.referencedTypes!.TourStepAction).toBe(
      '{ label: string; action?: "next" | "prev" | "dismiss" | "skip" }',
    );
  });

  it("finds table types in table-core and leaves TanStack's alone", () => {
    const table = byName("DataTable");
    expect(table.referencedTypes!.DataTableQuery).toMatch(
      /^\{ sorting: TableSortSpec\[\]; filters: TableFilterCondition\[\];/,
    );
    expect(table.referencedTypes!.TableSize).toBe('"sm" | "md" | "lg"');
    // `TableColumn` renames table-core's, which is TanStack's `ColumnDef`.
    expect(table.referencedTypes).not.toHaveProperty("TableColumn");
    // A multi-line union's `// Sets` headings don't survive onto one line.
    expect(table.referencedTypes!.BuiltInFilterOperator).not.toContain("//");
  });

  it("isn't part of the prop signature: a shape alone changing is no drift", () => {
    const select = byName("Select");
    expect(select.propSignatureHash).toBe(hashProps(select.props));

    const now = "2026-07-02T00:00:00.000Z";
    // The manifest as it was before the field existed.
    const before = reconcile(null, scanned, now).manifest;
    const old: ComponentManifest = {
      ...before,
      components: before.components.map(({ referencedTypes: _, ...rest }) => rest),
    };
    const later = "2026-07-03T00:00:00.000Z";
    const widened = scanned.map((s) =>
      s.codeName === "Select"
        ? {
            ...s,
            referencedTypes: {
              SelectOption: "{ value: string; label: string; disabled?: boolean; group?: string }",
            },
          }
        : s,
    );
    const { manifest, latestHashes, changes } = reconcile(old, widened, later);
    const entry = manifest.components.find((c) => c.codeName === "Select")!;

    expect(entry.referencedTypes!.SelectOption).toContain("group?: string");
    expect(entry.propSignatureHash).toBe(select.propSignatureHash);
    expect(entry.lastSyncedAt).toBe(now);
    expect(changes.every((c) => c.kind === "unchanged")).toBe(true);
    expect(manifest.generatedAt).toBe(now);
    expect(latestHashes.hashes).toEqual(reconcile(null, scanned, now).latestHashes.hashes);
  });
});

describe("reconcile", () => {
  const now = "2026-07-02T00:00:00.000Z";

  it("creates new components as draft with no Figma mapping", () => {
    const { manifest, changes } = reconcile(null, scanned, now);
    expect(manifest.components.every((c) => c.status === "draft")).toBe(true);
    expect(manifest.components.every((c) => c.figmaComponentKey === "")).toBe(true);
    expect(changes.every((c) => c.kind === "created")).toBe(true);
  });

  it("preserves a Figma mapping across a re-scan and keeps active status", () => {
    const first = reconcile(null, scanned, now).manifest;
    // Simulate a designer mapping Button in the plugin:
    const mapped: ComponentManifest = {
      ...first,
      components: first.components.map((c) =>
        c.figmaComponentName === "Button"
          ? { ...c, figmaComponentKey: "fig-btn", status: "active" as const }
          : c,
      ),
    };
    const { manifest } = reconcile(mapped, scanned, "2026-07-03T00:00:00.000Z");
    const btn = manifest.components.find((c) => c.figmaComponentName === "Button")!;
    expect(btn.figmaComponentKey).toBe("fig-btn");
    expect(btn.status).toBe("active");
  });

  it("deprecates (never deletes) a mapped component removed from code", () => {
    const first = reconcile(null, scanned, now).manifest;
    const mapped: ComponentManifest = {
      ...first,
      components: first.components.map((c) =>
        c.figmaComponentName === "Button"
          ? { ...c, figmaComponentKey: "fig-btn", status: "active" as const }
          : c,
      ),
    };
    const withoutButton = scanned.filter((s) => s.codeName !== "Button");
    const { manifest, changes } = reconcile(mapped, withoutButton, now);
    const btn = manifest.components.find((c) => c.figmaComponentName === "Button")!;
    expect(btn).toBeDefined();
    expect(btn.status).toBe("deprecated");
    expect(btn.figmaComponentKey).toBe("fig-btn");
    expect(changes.find((c) => c.component === "Button")?.kind).toBe("deprecated");
  });

  it("drops an unmapped component removed from code, even one already deprecated", () => {
    const first = reconcile(null, scanned, now).manifest;
    const stale: ComponentManifest = {
      ...first,
      components: first.components.map((c) =>
        c.codeName === "Card" ? { ...c, status: "deprecated" as const } : c,
      ),
    };
    const without = scanned.filter((s) => s.codeName !== "Button" && s.codeName !== "Card");
    const { manifest, changes } = reconcile(stale, without, "2026-07-03T00:00:00.000Z");
    expect(manifest.components.some((c) => c.codeName === "Button")).toBe(false);
    expect(manifest.components.some((c) => c.codeName === "Card")).toBe(false);
    expect(changes.find((c) => c.component === "Button")?.kind).toBe("removed");
    expect(changes.find((c) => c.component === "Card")?.kind).toBe("removed");
    // A removal is a change, so the timestamp moves with the files.
    expect(manifest.generatedAt).toBe("2026-07-03T00:00:00.000Z");
  });
});

describe("scanLibrary — Svelte and Vue, from their own source", () => {
  const svelte = scanLibrary(REPO, LIBRARIES.svelte);
  const vue = scanLibrary(REPO, LIBRARIES.vue);
  const byName = (list: typeof svelte, name: string) => list.find((s) => s.codeName === name);

  it("covers the same component set as React, bar React-only plumbing and the blocks", () => {
    const react = new Set(scanned.map((s) => s.codeName));
    // The marketing blocks ship for React first (BLOCKS.md); each block PR adds
    // its components here, and each port (svelte-blocks, vue-blocks) takes its
    // blocks out as it ships them, until the list is empty.
    // The blocks not yet ported to Svelte and Vue (BLOCKS.md, "Ports"). Empty
    // once a wave's ports land; a wave's React blocks go in until they do.
    const REACT_ONLY: string[] = [];
    for (const list of [svelte, vue]) {
      const missing = [...react].filter((n) => !list.some((s) => s.codeName === n));
      expect(missing.sort()).toEqual(["TableProvider", ...REACT_ONLY].sort());
    }
  });

  it("keeps Vue's asChild, which React's scan skips as plumbing", () => {
    const names = byName(vue, "Button")!.props.map((p) => p.name);
    expect(names).toContain("asChild");
    expect(names).toContain("intent");
    expect(byName(vue, "Button")!.importStatement).toBe(
      "import { Button } from '@ui-organized/vue';",
    );
  });

  it("reports Vue's v-model prop, not React's", () => {
    const names = byName(vue, "Select")!.props.map((p) => p.name);
    expect(names).toContain("modelValue");
    expect(names).not.toContain("onValueChange");
  });

  it("reads props declared inside a .svelte file, with destructured defaults", () => {
    const actions = byName(svelte, "TableActions")!;
    expect(actions.codePath).toMatch(/TableActions\.svelte$/);
    expect(actions.props.map((p) => p.name)).toEqual(["actions", "class"]);
  });

  it("writes out the option types from each library's own declarations", () => {
    for (const list of [svelte, vue]) {
      expect(byName(list, "Select")!.referencedTypes).toEqual({
        SelectOption: "{ value: string; label: string; disabled?: boolean }",
      });
    }
    // Svelte's own content type, not React's.
    expect(byName(svelte, "Tabs")!.referencedTypes!.TabItem).toContain("content: string | Snippet");
  });

  it("lists a Vue compound part that declares no props of its own", () => {
    const header = byName(vue, "CardHeader")!;
    expect(header.codePath).toMatch(/CardHeader\.vue$/);
    expect(header.props).toEqual([]);
  });

  it("records the slots each takes content in, by its own name for them", () => {
    // Svelte's are `Snippet` props; Vue's are `<slot>` tags, the unnamed one `default`.
    expect(byName(svelte, "CallToAction")!.slots).toEqual(expect.arrayContaining(["actions"]));
    expect(byName(vue, "CallToAction")!.slots).toEqual(expect.arrayContaining(["actions"]));
    expect(byName(vue, "Footer")!.slots).toEqual(expect.arrayContaining(["brand", "social"]));
    // Divider's props live in `Divider.types.ts`; its slot is read from `Divider.vue`.
    expect(byName(vue, "Divider")!.codePath).toMatch(/Divider\.types\.ts$/);
    expect(byName(vue, "Divider")!.slots).toEqual(["default"]);
    // A per-item template takes the item it is handed, so it isn't recorded.
    expect(byName(svelte, "FeatureGrid")!.slots ?? []).not.toContain("itemMedia");
    expect(byName(vue, "FeatureGrid")!.slots ?? []).not.toContain("item-media");
    // A component that takes no content records no field at all.
    expect(byName(svelte, "Spinner")!.slots).toBeUndefined();
    // React's content is a prop: it records none.
    expect(scanned.some((s) => s.slots)).toBe(false);
  });

  it("keeps slots out of the prop signature, and never carries old ones over", () => {
    const now = "2026-07-02T00:00:00.000Z";
    const first = reconcile(null, vue, now).manifest;
    const later = "2026-07-03T00:00:00.000Z";
    const fewer = vue.map((s) => (s.codeName === "CallToAction" ? { ...s, slots: ["actions"] } : s));
    const { manifest, changes } = reconcile(first, fewer, later);
    const entry = manifest.components.find((c) => c.codeName === "CallToAction")!;

    expect(entry.slots).toEqual(["actions"]);
    expect(entry.propSignatureHash).toBe(byName(vue, "CallToAction")!.propSignatureHash);
    expect(entry.lastSyncedAt).toBe(now);
    expect(changes.every((c) => c.kind === "unchanged")).toBe(true);
    // Written last, after `referencedTypes`, the same on a created entry and a rewritten one.
    expect(Object.keys(entry)).toEqual(Object.keys(first.components.find((c) => c.codeName === "CallToAction")!));
    const gone = reconcile(first, vue.map(({ slots: _, ...s }) => s), later).manifest;
    expect(gone.components.some((c) => c.slots)).toBe(false);
  });
});

describe("scanAngular — signal inputs, through the type checker", async () => {
  const { scanAngular } = await import("../src/scanner/scan-angular.js");
  const angular = scanAngular(REPO);
  const byName = (name: string) => angular.find((s) => s.codeName === name);

  it("reads selectors from the decorator", () => {
    expect(byName("UioButton")!.selector).toBe("button[uioButton], a[uioButton]");
    expect(byName("UioTag")!.selector).toBe("span[uioTag]");
  });

  it("resolves an aliased input type to its literal union, with its default", () => {
    const variant = byName("UioTag")!.props.find((p) => p.name === "variant")!;
    // Members, not spelling: the checker prints a union in the order it first
    // met each literal anywhere in the program, so a new component that uses
    // "caution" earlier reorders Tag's union without changing it.
    expect(variant.type.split(" | ").sort()).toEqual([
      '"brand"',
      '"caution"',
      '"error"',
      '"info"',
      '"info-secondary"',
      '"neutral"',
      '"success"',
    ]);
    expect(variant.defaultValue).toBe("success");
    const intent = byName("UioButton")!.props.find((p) => p.name === "intent")!;
    expect(intent.type).toContain('"destructive-ghost"');
  });

  it("infers an untyped input's type from its default", () => {
    expect(byName("UioTag")!.props.find((p) => p.name === "emphasized")!.type).toBe("boolean");
  });

  it("marks input.required as required and imports from the table package", () => {
    const table = byName("UioDataTable")!;
    expect(table.props.find((p) => p.name === "columns")!.required).toBe(true);
    expect(table.importStatement).toBe(
      "import { UioDataTable } from '@ui-organized/angular-table';",
    );
  });

  it("never leaves a type unresolved", () => {
    expect(
      angular.flatMap((c) => c.props).filter((p) => p.type === "unknown" || p.type === "any"),
    ).toEqual([]);
  });

  it("reads the inputs a class inherits from a base of ours", () => {
    // UioDateInput declares none of its own: they live on UioDateFieldBase, in
    // another file, and the scan used to report it with no props at all.
    expect(byName("UioDateInput")!.props.map((p) => p.name)).toEqual(
      expect.arrayContaining(["label", "min", "max", "value"]),
    );
    // Two levels down: UioLineChart extends UioXYChart extends UioChartBase.
    const line = byName("UioLineChart")!;
    expect(line.props.map((p) => p.name)).toEqual(
      expect.arrayContaining(["curve", "data", "series", "label", "hiddenSeries"]),
    );
    expect(line.props.find((p) => p.name === "label")!.required).toBe(true);
    expect(line.importStatement).toBe(
      "import { UioLineChart } from '@ui-organized/angular-charts';",
    );
  });

  it("prints a union of numbers in order, whatever order the checker met them in", () => {
    expect(byName("UioSparkline")!.props.find((p) => p.name === "color")!.type).toBe(
      '1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | "other" | "brand"',
    );
  });

  it("writes out the types its inputs name, through the checker", () => {
    expect(byName("UioSelect")!.referencedTypes).toEqual({
      SelectOption: "{ value: string; label: string; disabled?: boolean }",
    });
    const tree = byName("UioTreeView")!.referencedTypes!;
    expect(tree.TreeViewNode).toContain("children?: TreeViewNode[]");
    // `IconGlyph` is branded — only `glyph()` makes one — so it stays a name.
    expect(tree.TreeViewNode).toContain("IconGlyph");
    expect(tree).not.toHaveProperty("IconGlyph");
    // An alias `formatType` already spelled out has nothing left to explain.
    expect(byName("UioButton")!.referencedTypes).toBeUndefined();
  });
});
