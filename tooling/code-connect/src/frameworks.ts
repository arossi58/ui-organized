/**
 * Per-framework code samples — the data behind the docs site's framework
 * switcher.
 *
 * The design constraint that shapes everything here: there is exactly one
 * hand-authored sample per example, and it is React's. The Svelte, Vue and
 * Angular samples are *derived* from the same args the React one is built from
 * (see `markup.ts`), never translated from React source and never hand-written a
 * second time. A translated sample would be a second copy of the truth that
 * drifts silently; a derived one is wrong only if the args are wrong, in which
 * case React is wrong too and you can see it.
 *
 * The other half is coverage. The four libraries do not ship the same
 * components, so every function that resolves a component into a framework can
 * return `undefined`, and callers are expected to say "not available in Svelte"
 * rather than show a React sample under a Svelte label. Which components a
 * framework ships is not stored here — it is read out of that package's own
 * public barrel by {@link parseBarrelExports}, so a component added to
 * `@ui-organized/vue` shows up in the docs with no edit to this file.
 *
 * Pure and browser-safe: the docs site, and anything else that renders a sample,
 * import it through `@ui-organized/code-connect/browser`.
 */

import { isNode, jsValue, jsxAttr, layoutElement, normalizeArgs, type MarkupAttr } from "./markup.js";
import type { Framework } from "./schema.js";

// ─── The frameworks the docs site can show ───────────────────────────────────

/**
 * `Framework` also covers `swiftui` and `compose`, which exist in the schema for
 * mappings that are not code the docs site can print. These four are the ones a
 * sample can be rendered for.
 */
// `satisfies` rather than a plain literal: a doc framework the manifest schema
// does not know about would let a mapping be written that no tool can read back.
export const DOC_FRAMEWORKS = [
  "react",
  "svelte",
  "vue",
  "angular",
] as const satisfies readonly Framework[];

export type DocFramework = (typeof DOC_FRAMEWORKS)[number];

export function isDocFramework(value: unknown): value is DocFramework {
  return typeof value === "string" && (DOC_FRAMEWORKS as readonly string[]).includes(value);
}

export interface FrameworkInfo {
  label: string;
  packageName: string;
  /** Language tag for a code block or a fenced snippet. */
  language: string;
}

export const FRAMEWORK_INFO: Record<DocFramework, FrameworkInfo> = {
  react: { label: "React", packageName: "@ui-organized/react", language: "tsx" },
  svelte: { label: "Svelte", packageName: "@ui-organized/svelte", language: "svelte" },
  vue: { label: "Vue", packageName: "@ui-organized/vue", language: "vue" },
  angular: { label: "Angular", packageName: "@ui-organized/angular", language: "ts" },
};

// ─── Reading a package's public surface ──────────────────────────────────────

/**
 * Value exports of a barrel file, in source order.
 *
 * This is how coverage is decided, so it is deliberately literal: it reports
 * what the package's own `index.ts` re-exports and nothing else. `export type`
 * lines are skipped — a type is not a component you can render.
 */
export function parseBarrelExports(source: string): string[] {
  const out: string[] = [];
  const clause = /export\s+(type\s+)?\{([\s\S]*?)\}\s*from/g;

  for (let m = clause.exec(source); m; m = clause.exec(source)) {
    if (m[1]) continue; // `export type { … }`
    for (const raw of (m[2] ?? "").split(",")) {
      const name = raw.trim();
      if (!name || name.startsWith("type ")) continue; // inline `type X` in a value clause
      // `default as IconProvider` and `X as Y` both publish the right-hand name.
      const alias = /\bas\s+([A-Za-z_$][\w$]*)/.exec(name);
      out.push(alias ? alias[1]! : name);
    }
  }

  return out;
}

/** Where an Angular directive attaches, and under what attribute. */
export interface AngularSelector {
  /**
   * Host element the caller writes — `button` in `<button uioButton>`, and the
   * element itself for a component with an element selector: `uio-dialog`.
   */
  element: string;
  /**
   * The directive's attribute, e.g. `uioButton`. Absent for a component that
   * *is* its own element — the overlays are all written that way.
   */
  attribute?: string;
  /**
   * Every host element the selector accepts for `attribute`, when it accepts
   * more than one: `["button", "a"]` for `button[uioButton], a[uioButton]`.
   * `element` is the first of them, the one a generated sample uses.
   */
  elements?: string[];
}

/**
 * `@Directive({ selector: "button[uioButton], a[uioButton]" })` → the element and
 * attribute a caller actually types, keyed by the exported class name.
 *
 * Most of Angular's components here are attribute directives on the caller's own
 * element, not custom elements. Getting that wrong is the single worst thing a
 * generated Angular sample can do — `<uio-button>` is not a tag that exists, and
 * nothing about it fails loudly — so the element name is read from the real
 * selector rather than guessed from the class name.
 *
 * The overlays are the other kind: `uio-dialog`, `uio-popover`, `uio-menu`,
 * `uio-sheet` and friends are element selectors, because they own the host that
 * projects their content. Rejecting those — which this did — made nine shipped,
 * parity-tested components read as "not available in Angular" on their own docs
 * pages. An element selector yields an `element` with no `attribute`.
 */
export function parseAngularSelectors(sources: Iterable<string>): Record<string, AngularSelector> {
  const out: Record<string, AngularSelector> = {};
  // Non-greedy up to the next `export class`, so the class a decorator sits on
  // is the one immediately after it even in a file declaring several.
  const decorated = /selector:\s*["'`]([^"'`]+)["'`][\s\S]*?export class (\w+)/g;

  const attributeSelector = /^([a-zA-Z][\w-]*)?\[([\w-]+)\]$/;
  for (const source of sources) {
    for (let m = decorated.exec(source); m; m = decorated.exec(source)) {
      const alternatives = (m[1] ?? "").split(",").map((part) => part.trim());
      const first = alternatives[0]!;
      const attributeForm = attributeSelector.exec(first);
      if (attributeForm) {
        const attribute = attributeForm[2]!;
        // A bare `[uioCard]` matches any element. The sample uses the element the
        // directive's own html example puts it on (`<section uioSection>`), and
        // `div`, the neutral choice, when the source has no example.
        const bare = documentedHost(source, attribute) ?? "div";
        const elements = alternatives.flatMap((part) => {
          const form = attributeSelector.exec(part);
          return form && form[2] === attribute ? [form[1] || bare] : [];
        });
        out[m[2]!] = {
          element: attributeForm[1] || bare,
          attribute,
          ...(elements.length > 1 ? { elements } : {}),
        };
        continue;
      }
      // An element selector — `uio-dialog`. Kebab-case with a hyphen, which is
      // what separates it from a bare tag name a directive might target.
      const elementForm = /^([a-z][\w]*-[\w-]+)$/.exec(first);
      if (elementForm) out[m[2]!] = { element: elementForm[1]! };
    }
  }

  return out;
}

/**
 * The element a bare attribute directive's ```html example puts it on: `section`
 * for `<section uioSection tone="subtle">`. Prose mentions outside the fence
 * (`<footer uioSection>` as an alternative) don't count.
 */
function documentedHost(source: string, attribute: string): string | undefined {
  const fences = source.matchAll(/```html\s*\n([\s\S]*?)```/g);
  const tag = new RegExp(`<([a-z][\\w-]*)\\s[^>]*?(?<![\\w-])${attribute}(?![\\w-])`);
  for (const [, body] of fences) {
    const hit = tag.exec(body!.replace(/^\s*\*/gm, ""));
    if (hit) return hit[1];
  }
  return undefined;
}

/**
 * The inputs each Angular class declares, keyed by exported class name.
 *
 * Angular's port is partial in two directions: it has fewer components than
 * React, and the ones it has do not always have every prop (there is no
 * `defaultChecked` on `UioSwitch` — `model()` makes the fork unnecessary). An
 * arg that is not an input renders as an ordinary HTML attribute: no error, no
 * warning, no effect. Reading the real inputs is what keeps a derived sample
 * from carrying one.
 *
 * A class with no inputs maps to an empty array; a class the sources never
 * declared is absent, which callers read as "don't filter" rather than "has no
 * props".
 */
export function parseAngularInputs(sources: Iterable<string>): Record<string, string[]> {
  return parseAngularMembers(sources, /readonly\s+(\w+)\s*=\s*(?:input|model)\b/g);
}

/**
 * Each Angular class's aliased inputs, field name to the name a template
 * writes. `UioTooltip` declares `content = input(…, { alias: "uioTooltip" })`:
 * the React example's `content` is `uioTooltip` in Angular, and since that is
 * also the directive's own attribute, the value goes on it
 * (`<button uioTooltip="Copy">`). {@link parseAngularInputs} lists only the
 * written names, which left `content` matching nothing.
 */
export function parseAngularInputAliases(
  sources: Iterable<string>,
): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  const declared = /readonly\s+(\w+)\s*=\s*(?:input|model)\b/g;
  for (const source of sources) {
    const classes = [...source.matchAll(/export\s+(?:abstract\s+)?class\s+(\w+)/g)];
    if (!classes.length) continue;
    for (const m of source.matchAll(declared)) {
      const owner = [...classes].reverse().find((c) => c.index! < m.index!)?.[1];
      if (!owner) continue;
      const end = source.indexOf(";", m.index);
      const decl = source.slice(m.index, end === -1 ? undefined : end);
      const alias = /alias:\s*["']([^"']+)["']/.exec(decl)?.[1];
      if (alias && alias !== m[1]) (out[owner] ??= {})[m[1]!] = alias;
    }
  }
  return out;
}

/**
 * The outputs each Angular class declares — `(checkedChange)`, where React and
 * Svelte take an `onCheckedChange` callback prop. Same keying as
 * {@link parseAngularInputs}.
 */
export function parseAngularOutputs(sources: Iterable<string>): Record<string, string[]> {
  return parseAngularMembers(sources, /readonly\s+(\w+)\s*=\s*output\b/g);
}

/**
 * The `model()` members — inputs that also bind two-way, `[(checked)]`. A
 * subset of {@link parseAngularInputs}, listed separately because the binding
 * syntax differs.
 */
export function parseAngularModels(sources: Iterable<string>): Record<string, string[]> {
  return parseAngularMembers(sources, /readonly\s+(\w+)\s*=\s*model\b/g);
}

/**
 * Members are collected per class and then inherited: `UioDateInput` declares
 * none of its own — `label`, `min`, `required` and the rest live on the abstract
 * `UioDateFieldBase` it extends, in another file — and reading only the class
 * body reported every one of them as a prop Angular hasn't got.
 */
function parseAngularMembers(
  sources: Iterable<string>,
  declared: RegExp,
): Record<string, string[]> {
  const own: Record<string, string[]> = {};
  const parents: Record<string, string> = {};

  for (const source of sources) {
    const classes = /export\s+(?:abstract\s+)?class\s+(\w+)(?:<[^{]*?>)?(?:\s+extends\s+(\w+))?/g;
    const bounds: Array<{ name: string; at: number }> = [];
    for (let m = classes.exec(source); m; m = classes.exec(source)) {
      bounds.push({ name: m[1]!, at: m.index });
      own[m[1]!] ??= [];
      if (m[2]) parents[m[1]!] = m[2];
    }
    if (!bounds.length) continue;

    declared.lastIndex = 0;
    for (let m = declared.exec(source); m; m = declared.exec(source)) {
      const owner = [...bounds].reverse().find((b) => b.at < m!.index);
      if (!owner) continue;
      // The template name is the alias when there is one: `ariaLabel` is written
      // `aria-label`, and `disabledInput` is written `disabled`.
      const end = source.indexOf(";", m.index);
      const decl = source.slice(m.index, end === -1 ? undefined : end);
      const alias = /alias:\s*["']([^"']+)["']/.exec(decl);
      own[owner.name]!.push(alias ? alias[1]! : m[1]!);
    }
  }

  const inherited = (name: string, seen: Set<string>): string[] => {
    const parent = parents[name];
    if (!parent || seen.has(parent) || !own[parent]) return own[name] ?? [];
    seen.add(parent);
    return [...new Set([...inherited(parent, seen), ...own[name]!])];
  };
  return Object.fromEntries(
    Object.keys(own).map((name) => [name, inherited(name, new Set([name]))]),
  );
}

// ─── Slots ───────────────────────────────────────────────────────────────────
//
// React takes content as a node prop: `actions={<Button />}`. The other three
// take it as a slot, and spell that three ways — a Svelte `Snippet` prop, a Vue
// named slot, an Angular `ng-content` filled by a marker directive. Each is read
// from the place that library declares it, never inferred from another library.

/**
 * One piece of content a component takes in a slot rather than as a prop,
 * filed under React's name for it: `actions`, or `children` for the default.
 */
export interface FrameworkSlot {
  /** What the framework calls it: the snippet prop, or Vue's own slot name (`item-media`). */
  name: string;
  /** Angular only: the marker directive the content sits in, e.g. `UioCallToActionActions`. */
  marker?: string;
  /** Angular only, and only on a resolved target: where that marker attaches. */
  selector?: AngularSelector;
  /**
   * Svelte and Vue: the component takes this content only here, with no prop
   * of the name that takes text. Text for it then goes in the slot too, as an
   * Angular template slot's does. Absent means unknown, or a prop takes text.
   */
  only?: true;
}

/** `item-media` → `itemMedia`, the React spelling a slot is filed under. */
function camelProp(name: string): string {
  return name.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
}

/**
 * Svelte's slots: the props a component types as `Snippet`, alone or in a
 * union (`string | Snippet`). Read by the scanner from the props it has just
 * resolved, and recorded as the entry's `slots` in
 * `manifest/frameworks/svelte.json`.
 *
 * A snippet that takes arguments — `Snippet<[DialogPropsFn]>`, a trigger that
 * spreads the props it is handed — is left out: what goes in it depends on
 * those arguments, so a placeholder derived from a React node would be a
 * snippet that compiles and does nothing.
 */
export function svelteSlotNames(props: ReadonlyArray<{ name: string; type: string }>): string[] {
  return props
    .filter((prop) => prop.type.split("|").some((member) => member.trim() === "Snippet"))
    .map((prop) => prop.name);
}

/**
 * Vue's slots: the `<slot>` tags in a component's own template, by Vue's name
 * for each (`default` for the unnamed one). Read by the scanner from the
 * component's `.vue` file, and recorded as the entry's `slots` in
 * `manifest/frameworks/vue.json`. `defineSlots` would be the other place to
 * look, but only some components declare one, and every slot a component
 * renders has a tag.
 *
 * A scoped slot (`<slot name="item-media" :item="item">`) is left out, for the
 * reason {@link svelteSlotNames} leaves out a snippet with arguments.
 */
export function vueSlotNames(source: string): string[] {
  // The template only: a `<slot>` in a script's comment or an HTML comment is
  // documentation, not a slot.
  const template = source.replace(/<script\b[\s\S]*?<\/script>/g, "").replace(/<!--[\s\S]*?-->/g, "");
  const names = new Set<string>();
  for (const [, attrs = ""] of template.matchAll(/<slot\b([^>]*?)\/?>/g)) {
    // Anything bound — `:item`, `v-bind`, a dynamic `:name` — makes it scoped.
    if (/(?:^|\s)(?::|v-bind)/.test(attrs)) continue;
    names.add(/(?:^|\s)name="([\w-]+)"/.exec(attrs)?.[1] ?? "default");
  }
  return [...names];
}

/**
 * Svelte's or Vue's slots, by component and then by React's prop name, from
 * the names each scan recorded ({@link svelteSlotNames}, {@link vueSlotNames}).
 * Vue's `default` is filed as `children` and `start-addon` as `startAddon`; a
 * Svelte snippet prop already has React's name.
 */
export function slotsFromNames(
  framework: "svelte" | "vue",
  names: Readonly<Record<string, readonly string[]>>,
  textSlots?: Readonly<Record<string, readonly string[]>>,
): Record<string, Record<string, FrameworkSlot>> {
  const out: Record<string, Record<string, FrameworkSlot>> = {};
  for (const [component, slotNames] of Object.entries(names)) {
    if (!slotNames.length) continue;
    const text = textSlots?.[component];
    out[component] = Object.fromEntries(
      slotNames.map((name) => {
        const prop = framework === "svelte" ? name : name === "default" ? "children" : camelProp(name);
        // The default slot's text is content between the tags already; `only`
        // is for a named slot whose text would otherwise land in an attribute.
        const only = text !== undefined && prop !== "children" && !text.includes(name);
        return [prop, only ? { name, only: true as const } : { name }];
      }),
    );
  }
  return out;
}

/** The part of a Svelte or Vue scan that says how each component takes its content. */
export interface ScannedSlots {
  components: ReadonlyArray<{
    codeName: string;
    slots?: readonly string[];
    props?: ReadonlyArray<{ name: string; type: string }>;
  }>;
}

/** Each component's recorded `slots` in a library's scan, by component name. */
export function slotNamesOf(scan: ScannedSlots): Record<string, readonly string[]> {
  return Object.fromEntries(
    scan.components.filter((c) => c.slots?.length).map((c) => [c.codeName, c.slots!] as const),
  );
}

/** A Svelte prop type that takes text: a union with `string`, `number` or a string literal. */
function takesText(type: string): boolean {
  return type.split("|").some((member) => {
    const m = member.trim();
    return m === "string" || m === "number" || /^(["'`]).*\1$/.test(m);
  });
}

/**
 * Each component's slots that a prop of the same name also takes as text, by
 * the library's own slot name. Svelte's `description: string | Snippet` takes
 * `description="Revenue"`; its `emptyColumn: Snippet` does not, so "No cards"
 * has to go in the snippet. A Vue slot has a prop beside it only when the
 * component declares one (`description` on a chart, `start-addon` on Input).
 *
 * Every component with slots and props is listed, with an empty list when no
 * slot takes text, so a component missing here means its props are unknown.
 */
export function textSlotNamesOf(
  framework: "svelte" | "vue",
  scan: ScannedSlots,
): Record<string, readonly string[]> {
  return Object.fromEntries(
    scan.components
      .filter((c) => c.slots?.length && c.props)
      .map((c) => {
        const text = c.slots!.filter((name) => {
          const propName = framework === "svelte" ? name : camelProp(name);
          const prop = c.props!.find((p) => p.name === propName);
          return prop !== undefined && (framework === "vue" || takesText(prop.type));
        });
        return [c.codeName, text] as const;
      }),
  );
}

/**
 * Angular's slots: a marker directive named for its host and the slot —
 * `UioCallToActionActions`, with `children` as `Uio<Host>Content` — that the
 * host itself projects, through `<ng-content select="[uioCallToActionActions]">`
 * or a `contentChild(UioCallToActionActions)`.
 *
 * The projection is what makes it a slot rather than a compound part.
 * `UioDialogTitle` is named like a marker, but `uio-dialog` never selects it, so
 * a React `title` node is not moved into one.
 *
 * A per-item template, `ng-template[uio<Block>Item<Field>]` (BLOCKS.md's
 * convention), is handed each item through `let-item`: it is the scoped slot
 * {@link vueSlotNames} leaves out, and is left out for the same reason.
 */
export function parseAngularSlots(
  sources: Iterable<string>,
  selectors: Record<string, AngularSelector>,
): Record<string, Record<string, FrameworkSlot>> {
  // What each class's own decorator and body project, keyed by class name. A
  // decorator opens a class's span and the next decorator closes it.
  const projects = new Map<string, { attributes: Set<string>; classes: Set<string> }>();
  for (const source of sources) {
    const starts = [...source.matchAll(/@(?:Component|Directive)\s*\(/g)].map((m) => m.index!);
    starts.forEach((start, i) => {
      const span = source.slice(start, starts[i + 1] ?? source.length);
      const owner = /export\s+(?:abstract\s+)?class\s+(\w+)/.exec(span)?.[1];
      if (!owner) return;
      const entry = projects.get(owner) ?? { attributes: new Set(), classes: new Set() };
      for (const m of span.matchAll(/select=["'](?:[a-z][\w-]*)?\[([\w-]+)\]["']/g)) entry.attributes.add(m[1]!);
      for (const m of span.matchAll(/contentChild(?:ren)?\s*(?:<[^()\n]*>)?\s*\(\s*(\w+)/g)) entry.classes.add(m[1]!);
      projects.set(owner, entry);
    });
  }

  const out: Record<string, Record<string, FrameworkSlot>> = {};
  for (const [host, projected] of projects) {
    for (const [marker, selector] of Object.entries(selectors)) {
      const suffix = marker.startsWith(host) ? marker.slice(host.length) : "";
      if (!/^[A-Z]/.test(suffix) || !selector.attribute) continue;
      if (!projected.attributes.has(selector.attribute) && !projected.classes.has(marker)) continue;
      if (selector.element === "ng-template" && /^Item[A-Z]/.test(suffix)) continue;
      const name = suffix === "Content" ? "children" : suffix.charAt(0).toLowerCase() + suffix.slice(1);
      (out[host] ??= {})[name] = { name, marker };
    }
  }
  return out;
}

/**
 * A framework's surface from the raw text of its source files — the one place
 * the docs site (Vite `?raw` globs) and the static spec generator (`fs`) both
 * build it, so the two cannot disagree about what a library ships.
 *
 * `table` is the data table's own package: its symbols are part of the surface
 * but import from that package, not the library.
 */
export function surfaceFromSources(
  framework: Exclude<DocFramework, "react">,
  sources: {
    barrels: string[];
    /**
     * Packages beside the library that export components of their own: the
     * data table (`@ui-organized/<framework>-table`) and the charts
     * (`@ui-organized/<framework>-charts`). Each symbol they export is imported
     * from its package rather than the library.
     */
    addOns?: { packageName: string; barrels: string[] }[];
    /** Angular only: every directive source, for selectors, inputs, outputs and slots. */
    angularSources?: string[];
    /**
     * Svelte and Vue: each component's slots, by its own name for them, as the
     * library's scan recorded them in `manifest/frameworks/<framework>.json` —
     * see {@link slotNamesOf}. Angular's are read from `angularSources`.
     */
    slotNames?: Readonly<Record<string, readonly string[]>>;
    /**
     * Svelte and Vue: the slots a prop of the same name also takes as text,
     * from {@link textSlotNamesOf}. Text for any other slot goes in the slot.
     */
    textSlotNames?: Readonly<Record<string, readonly string[]>>;
  },
): FrameworkSurface {
  const addOnExports = (sources.addOns ?? []).flatMap((addOn) =>
    addOn.barrels.flatMap(parseBarrelExports).map((symbol) => [symbol, addOn.packageName] as const),
  );
  const surface: FrameworkSurface = {
    exports: [...sources.barrels.flatMap(parseBarrelExports), ...addOnExports.map(([symbol]) => symbol)],
    ...(addOnExports.length ? { packages: Object.fromEntries(addOnExports) } : {}),
  };
  if (framework === "angular") {
    const all = sources.angularSources ?? [];
    surface.selectors = parseAngularSelectors(all);
    surface.inputs = parseAngularInputs(all);
    surface.inputAliases = parseAngularInputAliases(all);
    surface.outputs = parseAngularOutputs(all);
    surface.models = parseAngularModels(all);
    surface.slots = parseAngularSlots(all, surface.selectors);
  }
  if (framework !== "angular" && sources.slotNames) {
    surface.slots = slotsFromNames(framework, sources.slotNames, sources.textSlotNames);
  }
  return surface;
}

// ─── Resolving a component into a framework ──────────────────────────────────

/** What one framework needs to know to render a sample for one component. */
export interface FrameworkTarget {
  framework: DocFramework;
  /** Symbol to import, e.g. `Button` or `UioButton`. */
  symbol: string;
  /** Angular only — from {@link parseAngularSelectors}. */
  selector?: AngularSelector;
  /**
   * Props this framework's component really accepts. Present only where the
   * package's source makes them readable (Angular); absent means "don't filter",
   * not "takes nothing".
   */
  inputs?: readonly string[];
  /** Angular only: aliased inputs, field name to the name a template writes. */
  inputAliases?: Readonly<Record<string, string>>;
  /**
   * Package the symbol is imported from, when it isn't the library's own — the
   * data table lives in `@ui-organized/<framework>-table` and the charts in
   * `@ui-organized/<framework>-charts`. Absent means
   * {@link FRAMEWORK_INFO}'s `packageName`.
   */
  packageName?: string;
  /** Angular only — from {@link parseAngularOutputs}. */
  outputs?: readonly string[];
  /** Angular only — from {@link parseAngularModels}. */
  models?: readonly string[];
  /**
   * Content this component takes in a slot, by React's prop name. A node arg
   * named here renders as slot content instead of a prop. Absent means none is
   * known, and every arg stays a prop.
   */
  slots?: Readonly<Record<string, FrameworkSlot>>;
}

/** What a framework package publishes, as read from its own source. */
export interface FrameworkSurface {
  exports: readonly string[];
  /** Angular only. */
  selectors?: Record<string, AngularSelector>;
  /** Angular only — from {@link parseAngularInputs}. */
  inputs?: Record<string, readonly string[]>;
  /** Angular only — from {@link parseAngularInputAliases}. */
  inputAliases?: Record<string, Record<string, string>>;
  /**
   * Symbols exported by a package other than the library itself, mapped to that
   * package. A surface is a union of barrels, so without this every symbol
   * would be imported from the library and the table samples would not resolve.
   */
  packages?: Record<string, string>;
  /** Angular only — from {@link parseAngularOutputs}. */
  outputs?: Record<string, readonly string[]>;
  /** Angular only — from {@link parseAngularModels}. */
  models?: Record<string, readonly string[]>;
  /**
   * Each component's slots, by React's prop name — from {@link slotsFromNames}
   * for Svelte and Vue, or {@link parseAngularSlots}.
   */
  slots?: Record<string, Record<string, FrameworkSlot>>;
}

/**
 * Angular prefixes every export, so `Button` is `UioButton`. Svelte and Vue use
 * the React name unchanged, which is what makes coverage a plain set lookup.
 */
export function frameworkSymbol(framework: DocFramework, codeName: string): string {
  return framework === "angular" ? `Uio${codeName}` : codeName;
}

/**
 * The handful of components Angular spells differently. Neither of these is a
 * missing component, and both used to read as one on the docs site.
 *
 * `ToastProvider` has no Angular counterpart by design: the provider is a
 * root-injected service, and the thing a template writes is the region.
 */
const ANGULAR_ALIASES: Record<string, string> = {
  UioToastProvider: "UioToastRegion",
};

/**
 * The name Angular actually exports for a symbol, or `undefined` when it ships
 * no such thing.
 *
 * The case-insensitive pass exists for exactly one class of mismatch: Angular's
 * style guide capitalises an initialism as a word, so `QRCode` is `UioQrCode`.
 * A fold that matches is the same export under a different convention — treating
 * it as absent printed "not available in Angular" over a component that ships
 * and is compared against React by the parity gate on every run.
 */
function angularExport(symbol: string, exports: readonly string[]): string | undefined {
  if (exports.includes(symbol)) return symbol;
  const alias = ANGULAR_ALIASES[symbol];
  if (alias && exports.includes(alias)) return alias;
  const folded = symbol.toLowerCase();
  return exports.find((name) => name.toLowerCase() === folded);
}

/**
 * The target for a component, or `undefined` when the framework does not ship
 * it. Never falls back to another framework: a page that says "not available in
 * Angular" is right, and a React sample under an Angular heading is a bug
 * report waiting to happen.
 */
export function resolveTarget(
  framework: DocFramework,
  codeName: string,
  surface: FrameworkSurface,
): FrameworkTarget | undefined {
  const wanted = frameworkSymbol(framework, codeName);
  const symbol =
    framework === "angular"
      ? angularExport(wanted, surface.exports)
      : surface.exports.includes(wanted)
        ? wanted
        : undefined;
  if (!symbol) return undefined;

  const selector = surface.selectors?.[symbol];
  // A class with no selector is a service, a context or a token — something a
  // template never writes — so there is no sample to generate for it.
  if (framework === "angular" && !selector) return undefined;

  const inputs = surface.inputs?.[symbol];
  const inputAliases = surface.inputAliases?.[symbol];
  const packageName = surface.packages?.[symbol];
  const outputs = surface.outputs?.[symbol];
  const models = surface.models?.[symbol];
  const slots = slotsOf(symbol, surface);
  return {
    framework,
    symbol,
    ...(selector ? { selector } : {}),
    ...(inputs ? { inputs } : {}),
    ...(inputAliases ? { inputAliases } : {}),
    ...(packageName ? { packageName } : {}),
    ...(outputs ? { outputs } : {}),
    ...(models ? { models } : {}),
    ...(slots ? { slots } : {}),
  };
}

/**
 * A symbol's slots, with each Angular marker's selector attached. A marker the
 * package does not export, or whose selector was not parsed, can't be written
 * in a caller's template, so its slot is dropped and the arg stays unsupported.
 */
function slotsOf(symbol: string, surface: FrameworkSurface): Record<string, FrameworkSlot> | undefined {
  const own = surface.slots?.[symbol];
  if (!own) return undefined;
  const out: Record<string, FrameworkSlot> = {};
  for (const [prop, slot] of Object.entries(own)) {
    if (!slot.marker) {
      out[prop] = slot;
      continue;
    }
    const selector = surface.selectors?.[slot.marker];
    if (selector && surface.exports.includes(slot.marker)) out[prop] = { ...slot, selector };
  }
  return Object.keys(out).length ? out : undefined;
}

/**
 * Args the target's component does not accept, in the order they were given.
 *
 * `frameworkUsage()` drops these rather than emitting an inert attribute, which
 * makes the sample thinner than the example above it. Callers ask this first so
 * they can decline to show a sample at all and name the missing prop — "Checked"
 * above a switch that isn't is worse than no snippet.
 */
export function unsupportedArgs(
  target: FrameworkTarget,
  args: Record<string, unknown>,
  propOrder: string[] = [],
): string[] {
  if (!target.inputs) return [];
  // Compared under the name the framework's template uses — `className` is
  // `class`, and that is what the input list carries. Content that fills a
  // slot is not an input, and needs none.
  return normalizeArgs(args, propOrder)
    .attrs.filter((attr) => !slotFor(target, attr))
    .map((attr) => attr.name)
    .filter((name) => !accepts(target, name));
}

/**
 * The native attributes of the elements an Angular directive is written on.
 * `UioTagGroup` is the caller's own `<a>`, so its `href` is the anchor's, not an
 * input, and a sample carrying it is the same example React's is.
 */
const NATIVE_ATTRIBUTES: Record<string, ReadonlySet<string>> = {
  a: new Set(["href", "target", "rel", "download"]),
  button: new Set(["type", "disabled"]),
  img: new Set(["src", "alt", "width", "height"]),
};

/** Whether the target takes an arg: an input, or its Angular host's own attribute. */
function accepts(target: FrameworkTarget, name: string): boolean {
  if (target.inputs?.includes(propName(target, name))) return true;
  const element = target.framework === "angular" ? target.selector?.element : undefined;
  return element !== undefined && (NATIVE_ATTRIBUTES[element]?.has(name) ?? false);
}

/**
 * The slot an arg fills, if it fills one: the target takes content under that
 * name, and either the arg's React value is a node, or it is text the target
 * has no input for. A string stays a prop wherever the target takes it as one
 * (`title="Pricing"` is text, not content), but KanbanBoard takes `emptyColumn`
 * only as a slot in Svelte, Vue and Angular, so there "No cards" is the slot's
 * text. Angular says so through its inputs, Svelte and Vue through `only`.
 */
function slotFor(target: FrameworkTarget, attr: MarkupAttr): FrameworkSlot | undefined {
  if (attr.name === "children") return undefined;
  const slot = target.slots?.[attr.name];
  if (!slot) return undefined;
  if (isNode(attr.value)) return slot;
  const textOnlySlot =
    typeof attr.value === "string" &&
    (slot.only === true ||
      (target.inputs !== undefined && !target.inputs.includes(propName(target, attr.name))));
  return textOnlySlot ? slot : undefined;
}

/** What goes inside a slot: the arg's own text, or the placeholder for a node. */
function slotContent(attr: MarkupAttr): string {
  return typeof attr.value === "string" ? attr.value : CONTENT_PLACEHOLDER;
}

// ─── Prop names ──────────────────────────────────────────────────────────────

/**
 * Vue reserves `style`, so `IconProvider`'s outline/solid prop is `iconStyle`
 * there (`icon-style` in a template). A `style="solid"` reaches the component as
 * a parsed style *object*, which is truthy, is not `"solid"`, and produces
 * outline icons with no error anywhere — see the note in
 * `packages/vue/src/context/IconProvider.vue`. Nothing about that is derivable
 * from the React manifest, so it is written down; it is the only such rename,
 * and a second one belongs here rather than in a renderer.
 */
const VUE_PROP_RENAMES: Record<string, Record<string, string>> = {
  IconProvider: { style: "iconStyle" },
};

function kebabProp(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();
}

/**
 * React's uncontrolled `defaultValue`, in Angular, when the component has no such
 * input but has a `value` model. A one-way `value="…"` into a `model()` seeds it
 * and the component goes on writing its own signal — React's `defaultValue`
 * exactly, which is why Angular never grew the fork (`defaultChecked` → `checked`,
 * `defaultOpen` → `open`, …).
 */
function angularModelFor(target: FrameworkTarget, name: string): string | undefined {
  const m = /^default([A-Z]\w*)$/.exec(name);
  if (!m || !target.models || target.inputs?.includes(name)) return undefined;
  const model = m[1]!.charAt(0).toLowerCase() + m[1]!.slice(1);
  return target.models.includes(model) ? model : undefined;
}

/** React's `className` is `class` everywhere else. */
function propName(target: FrameworkTarget, name: string): string {
  if (target.framework === "react") return name;
  if (target.framework === "angular") {
    const model = angularModelFor(target, name);
    if (model) return model;
    const alias = target.inputAliases?.[name];
    if (alias) return alias;
  }
  const renamed = target.framework === "vue" ? VUE_PROP_RENAMES[target.symbol]?.[name] : undefined;
  const base = renamed ?? (name === "className" ? "class" : name);
  // Vue's own style guide writes props kebab-cased in templates; the compiler
  // accepts either, so this is convention rather than correctness.
  return target.framework === "vue" ? kebabProp(base) : base;
}

// ─── Attributes, per dialect ─────────────────────────────────────────────────

/** Escape a value that goes inside a double-quoted HTML attribute. */
function htmlAttrValue(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/\n/g, "&#10;");
}

function svelteAttr(name: string, value: unknown): string {
  if (value === true) return name; // Svelte reads a valueless attribute as `true`
  if (typeof value === "number") return `${name}={${value}}`;
  if (typeof value === "string") {
    return value.includes('"') || value.includes("\n")
      ? `${name}={${JSON.stringify(value)}}`
      : `${name}="${value}"`;
  }
  return `${name}={${jsValue(value)}}`;
}

function vueAttr(name: string, value: unknown): string {
  // `:prop="true"` rather than a bare attribute: a valueless attribute reaches a
  // Vue component as `""`, and whether that becomes `true` depends on the prop
  // being declared Boolean. Binding the literal is true regardless.
  if (typeof value === "string") return `${name}="${htmlAttrValue(value)}"`;
  if (value === true || typeof value === "number") return `:${name}="${value}"`;
  return `:${name}="${jsValue(value)}"`;
}

function angularAttr(name: string, value: unknown): string {
  if (typeof value === "string") return `${name}="${htmlAttrValue(value)}"`;
  if (value === true || typeof value === "number") return `[${name}]="${value}"`;
  return `[${name}]="${jsValue(value)}"`;
}

function attrFor(target: FrameworkTarget, attr: MarkupAttr): string {
  const name = propName(target, attr.name);
  switch (target.framework) {
    case "svelte":
      return svelteAttr(name, attr.value);
    case "vue":
      return vueAttr(name, attr.value);
    case "angular":
      return angularAttr(name, attr.value);
    case "react":
      return jsxAttr({ name, value: attr.value });
  }
}

// ─── Usage ───────────────────────────────────────────────────────────────────

const HANDLER_NOTE = "+ your own event handlers";

/**
 * What stands in for a node's content in a template — the same "content" the
 * default slot has always shown, as a comment so the template stays valid.
 */
const CONTENT_PLACEHOLDER = "<!-- content -->";

/** Elements that can't hold content, so a slot marker never goes on one. */
const VOID_ELEMENTS = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr",
]);

/**
 * One slot's content in the target's dialect: a Svelte 5 snippet, a Vue
 * `<template #name>`, or an Angular element carrying the marker. Angular's
 * marker goes on the element its own docs put it on (`ng-template` for a
 * template slot), or on a `div` where that element can't hold content: the
 * caller's `<img uioHeroMedia>` is their image, and the sample has none.
 */
function slotMarkup(target: FrameworkTarget, slot: FrameworkSlot, content: string): string {
  switch (target.framework) {
    case "svelte":
      return `{#snippet ${slot.name}()}${content}{/snippet}`;
    case "vue":
      return `<template #${slot.name}>${content}</template>`;
    default: {
      const selector = slot.selector!;
      const element = VOID_ELEMENTS.has(selector.element) ? "div" : selector.element;
      const open = selector.attribute ? `${element} ${selector.attribute}` : element;
      return `<${open}>${content}</${element}>`;
    }
  }
}

/**
 * The markup for one instance, plus the Angular marker directives it puts in
 * the template — each belongs in the caller's `imports` beside the host, and is
 * exported from the host's package. Empty outside Angular.
 */
export function frameworkMarkup(
  target: FrameworkTarget,
  args: Record<string, unknown>,
  propOrder: string[] = [],
): { markup: string; markers: string[] } {
  const { attrs, text, slotLabel, omittedHandlers } = normalizeArgs(args, propOrder);
  const angular = target.framework === "angular";
  const react = target.framework === "react";

  // "content" rather than the React-flavored "ReactNode": a Svelte reader has no
  // ReactNode. React keeps its own wording, so this function and `jsxFromArgs()`
  // stay byte-identical for `react` — the invariant that keeps the React docs
  // unchanged by the switcher.
  const slot = react ? slotLabel : slotLabel === "ReactNode" ? "content" : slotLabel;
  const content = text ?? (slot ? (react ? `{/* ${slot} */}` : `<!-- ${slot} -->`) : undefined);

  // A node arg the framework takes as a slot goes between the tags, not on the
  // element. React has no slots, so its args are never split.
  const slotted = attrs.flatMap((attr) => {
    const filled = react ? undefined : slotFor(target, attr);
    return filled ? [{ filled, content: slotContent(attr) }] : [];
  });
  const props = attrs.filter((attr) => react || !slotFor(target, attr));

  // An arg the component does not declare would render as an ordinary HTML
  // attribute — inert, and silent about it. Better a thinner sample than one
  // carrying a prop that does nothing; `unsupportedArgs()` is how the drift gets
  // noticed.
  const supported = target.inputs
    ? props.filter((attr) => accepts(target, attr.name))
    : props;
  const formatted = supported.map((attr) => attrFor(target, attr));

  const parts = slotted.map(({ filled, content }) => slotMarkup(target, filled, content));
  const markers = slotted.flatMap(({ filled }) => (filled.marker ? [filled.marker] : []));
  // Svelte and Vue take default content as-is. An Angular block projects only
  // what its `Uio<Block>Content` marker carries, so content left loose in the
  // host would never render.
  const defaultSlot = angular ? target.slots?.children : undefined;
  if (content !== undefined && defaultSlot?.marker) {
    parts.push(slotMarkup(target, defaultSlot, content));
    markers.push(defaultSlot.marker);
  } else if (content !== undefined) {
    parts.push(content);
  }

  const angularAttribute = angular ? target.selector!.attribute : undefined;
  // An input aliased to the directive's own attribute carries its value there:
  // `<button uioTooltip="Copy">`, not `uioTooltip uioTooltip="Copy"`.
  const ownIndex = angularAttribute
    ? supported.findIndex((attr) => propName(target, attr.name) === angularAttribute)
    : -1;
  const lead =
    ownIndex === -1 ? angularAttribute : attrFor(target, supported[ownIndex]!);
  if (ownIndex !== -1) formatted.splice(ownIndex, 1);
  const markup = layoutElement({
    tag: angular ? target.selector!.element : target.symbol,
    // The directive attribute leads, so the element reads as "a button that is a
    // uioButton" rather than the attribute being lost among the props. A
    // component with an element selector has none — `<uio-dialog>` is already
    // named by its tag.
    attrs: angular && lead ? [lead, ...formatted] : formatted,
    children: parts.length ? parts.join("\n") : undefined,
    // An Angular directive sits on a real HTML element, and `<span uioTag />` is
    // parsed as an unclosed `<span>` that swallows the rest of the template.
    selfClose: !angular,
  });

  if (!omittedHandlers) return { markup, markers };
  return {
    markup:
      target.framework === "react"
        ? `${markup}\n// ${HANDLER_NOTE}`
        : `${markup}\n<!-- ${HANDLER_NOTE} -->`,
    markers,
  };
}

/**
 * The markup for one instance — no imports, no file scaffolding.
 *
 * Use {@link frameworkSample} for something copyable; this is the part that goes
 * inside a template.
 */
export function frameworkUsage(
  target: FrameworkTarget,
  args: Record<string, unknown>,
  propOrder: string[] = [],
): string {
  return frameworkMarkup(target, args, propOrder).markup;
}

// ─── Complete samples ────────────────────────────────────────────────────────

export function importStatement(
  framework: DocFramework,
  symbols: string[],
  packageName: string = FRAMEWORK_INFO[framework].packageName,
): string {
  return `import { ${symbols.join(", ")} } from "${packageName}";`;
}

function indent(text: string, pad: string): string {
  return text
    .split("\n")
    .map((line) => (line ? `${pad}${line}` : line))
    .join("\n");
}

export interface FrameworkSampleOptions {
  /**
   * Overrides the derived import line. The React docs use the manifest's own
   * `importStatement`, which is scanned from the real export rather than
   * assembled from a package name.
   */
  importStatement?: string;
  /** Extra symbols on the import line, e.g. a compound component's parts. */
  extraSymbols?: string[];
}

/**
 * A complete, copyable sample: the import plus the usage, in the file shape that
 * framework actually uses.
 *
 * Complete is the point — a Svelte snippet with no `<script>` block leaves the
 * reader to work out where the import goes, and an Angular template fragment
 * with no `imports: []` array leaves them with a directive that silently does
 * nothing.
 */
export function frameworkSample(
  target: FrameworkTarget,
  args: Record<string, unknown>,
  propOrder: string[] = [],
  options: FrameworkSampleOptions = {},
): string {
  const { markup: usage, markers } = frameworkMarkup(target, args, propOrder);
  // A marker is exported beside its host, so it shares the host's import line.
  const symbols = [...new Set([target.symbol, ...markers, ...(options.extraSymbols ?? [])])];
  const line =
    options.importStatement ?? importStatement(target.framework, symbols, target.packageName);

  switch (target.framework) {
    case "react":
      return `${line}\n\n${usage}`;

    case "svelte":
      return `<script lang="ts">\n  ${line}\n</script>\n\n${usage}`;

    case "vue":
      return `<script setup lang="ts">\n${line}\n</script>\n\n<template>\n${indent(usage, "  ")}\n</template>`;

    case "angular":
      return [
        `import { Component } from "@angular/core";`,
        line,
        "",
        "@Component({",
        `  selector: "app-example",`,
        `  imports: [${symbols.join(", ")}],`,
        "  template: `",
        indent(usage, "    "),
        "  `,",
        "})",
        "export class ExampleComponent {}",
      ].join("\n");
  }
}

// ─── AI specs ────────────────────────────────────────────────────────────────

/**
 * The once-per-app imports an AI spec lists, in the order Get started documents
 * and the release smoke apps (`examples/*-table-smoke`) build with. `table`
 * adds the data table's stylesheet, which is separate in every library,
 * `charts` the charts' and `blocks` the marketing blocks', for the same reason.
 *
 * Only React's packages ship type declarations for the bare `/styles` subpath.
 * TypeScript 6 checks side-effect imports, so `svelte-check` and `vue-tsc`
 * reject `@ui-organized/vue/styles` in a fresh app: the other three get the
 * `.css` spelling, as Get started tells their readers.
 */
export function setupImportsFor(
  framework: DocFramework,
  options: { table?: boolean; charts?: boolean; blocks?: boolean } = {},
): string[] {
  const pkg = FRAMEWORK_INFO[framework].packageName;
  const styles = framework === "react" ? "styles" : "styles.css";
  const table = [
    ...(options.table ? [`${pkg}-table/${styles}`] : []),
    ...(options.charts ? [`${pkg}-charts/${styles}`] : []),
    ...(options.blocks ? [`${pkg}-blocks/${styles}`] : []),
  ];
  // Registers the icon set. Omit it and every icon renders nothing — no
  // library imports an icon package itself.
  const icons = `${pkg}/icons/lucide`;
  if (framework === "angular") {
    return [
      "@ui-organized/tokens/variables.css",
      "@angular/cdk/overlay-prebuilt.css",
      `${pkg}/styles.css`,
      `${pkg}/overlay.css`,
      ...table,
      icons,
    ];
  }
  return ["@ui-organized/tokens/variables.css", `${pkg}/${styles}`, ...table, icons];
}

/**
 * Where a component's published spec lives, relative to the site origin. React
 * keeps the original `/ai/<Component>.md` so links already shared still
 * resolve; the other libraries sit one level down.
 */
export function aiSpecPath(framework: DocFramework, codeName: string): string {
  return framework === "react" ? `/ai/${codeName}.md` : `/ai/${framework}/${codeName}.md`;
}

/**
 * Where a library's component index lives, relative to the site origin. React
 * keeps the original `/llms.txt`; each other library has its own, listing its
 * own symbols. Every spec, Copy for AI and the agent rules point here, so one
 * helper keeps a Vue spec from sending its reader to React's index.
 */
export function aiIndexPath(framework: DocFramework): string {
  return framework === "react" ? "/llms.txt" : `/llms-${framework}.txt`;
}
