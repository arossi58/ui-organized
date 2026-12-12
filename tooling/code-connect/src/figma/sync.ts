/**
 * Links a Figma library to the manifest. Pure; `scripts/figma-sync.ts` does the I/O.
 *
 * Names match exactly or not at all. `FIGMA-PARITY.md` makes a component set's name
 * its export name, so anything else is either a real exception, recorded in
 * `manifest/figma-overrides.json` where it can be reviewed, or a mistake worth
 * reporting. A fuzzy match would turn that mistake into a wrong component in
 * someone's generated code.
 */

import { parseEnumValues } from "../controls-core.js";
import type { ComponentManifest, ComponentManifestEntry } from "../schema.js";
import { propertyName, propForProperty } from "./resolve.js";
import type { FigmaNode, FigmaPropertyDefinition } from "./types.js";

export interface FigmaLibraryComponent {
  key: string;
  name: string;
  properties: Record<string, FigmaPropertyDefinition>;
}

export interface FigmaOverrides {
  /** Figma name → code name, where the two legitimately differ. */
  components?: Record<string, string>;
  /** Figma names with no code component on purpose (`Toast`, §7.1). */
  figmaOnly?: string[];
  /**
   * Name prefixes of Figma-only sets, for families too large to list: the icon sets
   * (`lucide/`), which code draws through `Icon` by name rather than as components.
   */
  figmaOnlyPrefixes?: string[];
  /**
   * Figma properties no single prop answers to, by code name: state the code derives
   * (`DataTable`'s `body`), counts of array items (`Metrics`' `fourth`), a compound part's
   * presence (`SheetContent`'s `footer`) and Figma-only conveniences. FIGMA-PARITY names
   * each one's mapping.
   */
  ignoreProperties?: Record<string, string[]>;
  /**
   * Figma property → the prop it sets, by code name, where FIGMA-PARITY names the two
   * differently: `FAQ`'s `list` is `accordionVariant`, `Alert`'s `dismissible` is
   * `onDismiss`'s presence. It is checked as that prop and recorded as the prop's
   * `figmaVariantMapping`, which is how `get_figma_frame` finds it. An alias to a prop
   * that doesn't exist is drift.
   */
  propertyAliases?: Record<string, Record<string, string>>;
  /**
   * Variant values one side has and the other draws another way, by code name and prop:
   * `SheetContent.side`'s `start` and `end` are drawn as `left` and `right` (§7.1).
   */
  ignoreValues?: Record<string, Record<string, string[]>>;
}

/** Axes §7.1 folds across every component, handled by the resolver. */
const FOLDED_PROPERTIES = new Set(["state", "icon-leading", "icon-trailing"]);

/**
 * Published-or-not component sets and standalone components, in document order.
 * REST gives a set only its own property definitions, so an exposed instance's
 * properties (a chart's caption) are missing here; the plugin export folds them in.
 */
export function libraryComponents(document: FigmaNode, keyOf: (node: FigmaNode) => string | undefined): FigmaLibraryComponent[] {
  const found: FigmaLibraryComponent[] = [];
  const walk = (node: FigmaNode): void => {
    if (node.type === "COMPONENT_SET" || node.type === "COMPONENT") {
      const key = keyOf(node);
      if (key && !node.name.startsWith("_")) {
        found.push({ key, name: node.name, properties: node.componentPropertyDefinitions ?? {} });
      }
      return; // A set's variants aren't components of their own.
    }
    node.children?.forEach(walk);
  };
  walk(document);
  return found;
}

export interface SyncReport {
  linked: string[];
  /** Links that this run added or changed. */
  changed: string[];
  /** In Figma, with no code component. */
  figmaOnly: string[];
  /** Live in code, not in Figma. */
  codeOnly: string[];
  /** Was linked; its Figma component has gone. The stale key stays until someone decides. */
  linkGone: string[];
  drift: string[];
}

export function planSync(
  manifest: ComponentManifest,
  library: FigmaLibraryComponent[],
  overrides: FigmaOverrides = {},
): { manifest: ComponentManifest; report: SyncReport } {
  const report: SyncReport = { linked: [], changed: [], figmaOnly: [], codeOnly: [], linkGone: [], drift: [] };
  const live = new Map(
    manifest.components.filter((e) => e.status !== "deprecated").map((e) => [e.codeName, e]),
  );
  const links = new Map<string, FigmaLibraryComponent>();

  for (const component of library) {
    if (overrides.figmaOnly?.includes(component.name)) continue;
    if (overrides.figmaOnlyPrefixes?.some((prefix) => component.name.startsWith(prefix))) continue;
    const codeName = overrides.components?.[component.name] ?? component.name;
    if (!live.has(codeName)) {
      report.figmaOnly.push(component.name);
      continue;
    }
    links.set(codeName, component);
  }

  const keys = new Set(library.map((component) => component.key));
  const components = manifest.components.map((entry): ComponentManifestEntry => {
    const link = links.get(entry.codeName);
    if (entry.status === "deprecated" || !link) {
      if (entry.status === "deprecated") return entry;
      if (entry.figmaComponentKey && !keys.has(entry.figmaComponentKey)) report.linkGone.push(entry.codeName);
      else if (!entry.figmaComponentKey) report.codeOnly.push(entry.codeName);
      return entry;
    }

    report.linked.push(entry.codeName);
    if (entry.figmaComponentKey !== link.key || entry.figmaComponentName !== link.name) {
      report.changed.push(entry.codeName);
    }
    report.drift.push(...driftOf(entry, link, overrides));

    // Each prop's Figma property: an alias the overrides declare, else the one named exactly
    // like it, else the first that maps to it by convention.
    const aliases = overrides.propertyAliases?.[entry.codeName] ?? {};
    const propsByName = new Map(entry.props.map((prop) => [prop.name, prop]));
    const figmaNameOf = new Map<string, string>();
    const declared = new Set<string>();
    for (const name of Object.keys(link.properties).map(propertyName)) {
      const alias = aliases[name];
      const prop = alias ? propsByName.get(alias) : propForProperty(propsByName, name);
      if (!prop || declared.has(prop.name)) continue;
      if (alias) declared.add(prop.name);
      if (alias || name === prop.name || !figmaNameOf.has(prop.name)) figmaNameOf.set(prop.name, name);
    }
    return {
      ...entry,
      figmaComponentKey: link.key,
      figmaComponentName: link.name,
      // The rule `reconcile` applies on the next scan: mapped means active.
      status: "active",
      props: entry.props.map((prop) => {
        const { figmaVariantMapping: _old, ...rest } = prop;
        const figmaName = figmaNameOf.get(prop.name);
        return figmaName ? { ...rest, figmaVariantMapping: figmaName } : rest;
      }),
    };
  });

  for (const list of Object.values(report)) list.sort();
  return { manifest: { ...manifest, components }, report };
}

function driftOf(entry: ComponentManifestEntry, link: FigmaLibraryComponent, overrides: FigmaOverrides): string[] {
  const props = new Map(entry.props.map((prop) => [prop.name, prop]));
  const ignored = overrides.ignoreProperties?.[entry.codeName] ?? [];
  const aliases = overrides.propertyAliases?.[entry.codeName] ?? {};
  const drift: string[] = [];

  for (const [raw, definition] of Object.entries(link.properties)) {
    const name = propertyName(raw);
    if (FOLDED_PROPERTIES.has(name) || ignored.includes(name)) continue;
    const alias = aliases[name];
    if (alias && !props.has(alias)) {
      drift.push(`${entry.codeName}: Figma property "${name}" is aliased to "${alias}", which isn't a prop`);
      continue;
    }
    const prop = alias ? props.get(alias) : propForProperty(props, name);
    if (!prop) {
      // Content, not a prop: inherited attributes like `children` aren't in `props`, and
      // TEXT and SLOT are how Figma carries content. A BOOLEAN ending in a number
      // (`show-4`, `chip-2`) sets how many repeated items show, which is array data (§2).
      const content = definition.type === "TEXT" || definition.type === "SLOT";
      const count = definition.type === "BOOLEAN" && /-\d+$/.test(name);
      if (!content && !count) drift.push(`${entry.codeName}: Figma property "${name}" has no prop`);
      continue;
    }
    const allowed = parseEnumValues(prop.type);
    if (!allowed || definition.type !== "VARIANT") continue;
    const otherwise = overrides.ignoreValues?.[entry.codeName]?.[prop.name] ?? [];
    for (const option of definition.variantOptions ?? []) {
      if (!allowed.includes(option) && !otherwise.includes(option)) {
        drift.push(`${entry.codeName}.${name}: Figma value "${option}" isn't in the code`);
      }
    }
    for (const value of allowed) {
      if (!definition.variantOptions?.includes(value) && !otherwise.includes(value)) {
        drift.push(`${entry.codeName}.${name}: code value "${value}" isn't in Figma`);
      }
    }
  }
  return drift;
}
