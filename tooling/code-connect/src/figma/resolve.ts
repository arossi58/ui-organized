/**
 * Figma frame → compact JSX skeleton.
 *
 * The saving comes from what's left out: a recognised instance becomes one element
 * and its internal layers are never sent. The contract comes from what's flagged:
 * an unmapped instance, an invalid value or an unbound colour is reported and never
 * approximated, because a plausible guess is the failure this package exists to stop.
 *
 * Figma properties don't always equal props. `FIGMA-PARITY.md` §7 records where they
 * deliberately differ, and the differences that affect output are handled here.
 *
 * Pure, so the published MCP server and the tests share it.
 */

import { parseEnumValues } from "../controls-core.js";
import { frameworkMarkup, importStatement, type DocFramework, type FrameworkTarget } from "../frameworks.js";
import { buildAnnotation } from "../flagging/annotation.js";
import { entryId } from "../schema.js";
import type { ComponentManifestEntry, LatestHashes, PropDefinition } from "../schema.js";
import { computeStalenessCore } from "../staleness-core.js";
import type { FigmaAlias, FigmaComponentProperty, FigmaDocument, FigmaNode, FigmaPaint, FigmaVariableNames } from "./types.js";

export interface ResolveContext {
  /** Live entries by Figma component (set) key. */
  byKey: (key: string) => ComponentManifestEntry | undefined;
  /** Live entries by code name, to find a compound component's parts. */
  byName: (name: string) => ComponentManifestEntry | undefined;
  latest?: LatestHashes;
  /** Figma Variable name → CSS custom property. */
  variableIndex: Map<string, string>;
  variableNames: FigmaVariableNames;
  /**
   * Write the skeleton in another library's markup. `targetOf` maps a React
   * export to what that library ships (`resolveTarget`); undefined means it
   * doesn't, and the instance is reported rather than written as React.
   * Omitted, the output is JSX, exactly as before.
   */
  markup?: {
    framework: Exclude<DocFramework, "react">;
    targetOf: (codeName: string) => FrameworkTarget | undefined;
  };
}

export interface UnboundValue {
  node: string;
  property: string;
}

export interface Skeleton {
  imports: string[];
  code: string;
  unmapped: string[];
  /** Values a designer set by hand. There's no token to use, so they're left out. */
  unbound: UnboundValue[];
  warnings: string[];
  truncated: boolean;
}

const MAX_NODES = 2000;
/** `disabled` is folded into this axis (§7.1). The other values have no static prop. */
const STATE_AXIS = "state";

/** `label#123:0` → `label`. Figma suffixes non-variant property names. */
export function propertyName(raw: string): string {
  return raw.split("#")[0]!;
}

function quoted(value: string): string {
  return value.includes('"') || value.includes("\n") ? `{${JSON.stringify(value)}}` : `"${value}"`;
}

function jsxText(value: string): string {
  return /[{}<>]/.test(value) ? `{${JSON.stringify(value)}}` : value;
}

function comment(text: string): string {
  return `{/* ${text.replace(/\*\//g, "* /")} */}`;
}

/** `buildAnnotation`'s `//` lines, as a comment that's legal between JSX elements. */
function jsxAnnotation(annotation: string): string {
  return comment(annotation.split("\n").map((line) => line.replace(/^\/\/ /, "")).join(" "));
}

export interface ResolvedProps {
  attrs: string[];
  /** The same props as values, for rendering in a library other than React. */
  args: Record<string, string | boolean | number>;
  /** Text for the element's children. */
  content?: string;
  warnings: string[];
}

const camel = (name: string): string => name.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());

/**
 * The prop a Figma property sets, by the conventions FIGMA-PARITY §2 and §5 record: the
 * name itself, then its camelCase (`show-close` → `showClose`), then that plus `Text`
 * (`helper` → `helperText`). A property named `<x>-text` fills prop `<x>` by the same
 * steps (`label-text` → `label`, `helper-text` → `helperText`). Exact transforms only:
 * nothing is matched by similarity, so a name that fits none of them maps to nothing.
 */
export function propForProperty(
  props: ReadonlyMap<string, PropDefinition>,
  name: string,
): PropDefinition | undefined {
  const base = name.endsWith("-text") ? name.slice(0, -"-text".length) : name;
  for (const candidate of [base, camel(base), `${camel(base)}Text`]) {
    const prop = props.get(candidate);
    if (prop) return prop;
  }
  return undefined;
}

const acceptsBoolean = (prop: PropDefinition): boolean => /\bboolean\b/.test(prop.type);

const typeParts = (prop: PropDefinition): string[] => prop.type.split("|").map((part) => part.trim());

/** `number`, `number | null` or `1 | 2 | 3 | 4`: Figma's string becomes `{2}`. */
const isNumeric = (prop: PropDefinition): boolean =>
  typeParts(prop).every((part) => /^(number|null|undefined|-?\d+(\.\d+)?)$/.test(part));

/**
 * A named type such as `BlockTone` or `DateRangeValue`: whether it takes a string can't
 * be read from its name. A VARIANT's value is still written, since those aliases are
 * mostly string unions; a TEXT value is free text, so it is reported instead.
 */
const isOpaque = (prop: PropDefinition): boolean =>
  !/\b(string|boolean|number)\b|ReactNode|ReactElement/.test(prop.type) && !parseEnumValues(prop.type);

/** A BOOLEAN ending in a number (`show-4`) sets how many repeated items show: array data, not a prop (§2). */
const isCountToggle = (name: string, value: FigmaComponentProperty["value"]): boolean =>
  typeof value === "boolean" && /-\d+$/.test(name);

/**
 * Figma properties → valid props for one entry. Anything invalid is dropped and reported.
 *
 * A BOOLEAN that maps to a prop which isn't a boolean, or which a text property also
 * fills, is that prop's presence (§5: `label` BOOLEAN + `label-text` TEXT is the `label`
 * prop). Off, the prop is left out; on, its value comes from the text property, and
 * without one the caller is told to supply it. It is never written as a bare attribute.
 *
 * A value is written in the prop's own type. Figma's variants are strings, so `"false"`
 * on a boolean prop is `false`, never the truthy string, and `"2"` on `1 | 2 | 3` is `{2}`.
 *
 * `types`, Figma's type for each property where the caller has it (a frame does; a
 * caller passing values alone doesn't), leaves out SLOT content, which the frame
 * reports as text, and keeps free TEXT out of a prop whose named type may not be a string.
 */
export function resolveProps(
  entry: ComponentManifestEntry,
  properties: Record<string, FigmaComponentProperty["value"]>,
  iconNameOf: (value: string) => string | undefined = () => undefined,
  types: Record<string, FigmaComponentProperty["type"]> = {},
): ResolvedProps {
  const attrs = new Map<string, string>();
  const args: Record<string, string | boolean | number> = {};
  const warnings: string[] = [];
  let content: string | undefined;
  const props = new Map(entry.props.map((prop) => [prop.name, prop]));
  const fields = Object.entries(properties).filter(([raw]) => types[raw] !== "SLOT");
  // By convention first; then the prop figma:sync recorded this property for, which is
  // how an alias in figma-overrides.json (`list` → `accordionVariant`) reaches a frame.
  const lookup = (name: string): PropDefinition | undefined =>
    propForProperty(props, name) ?? entry.props.find((prop) => prop.figmaVariantMapping === name);

  /** Writes a boolean prop, leaving it out where it equals the default. */
  const setBoolean = (prop: PropDefinition, on: boolean): void => {
    if (on === (prop.defaultValue === "true")) return;
    attrs.set(prop.name, on ? prop.name : `${prop.name}={false}`);
    args[prop.name] = on;
  };
  const booleanText = (prop: PropDefinition, value: string): boolean =>
    acceptsBoolean(prop) && (value === "true" || value === "false");

  // Which props a string property fills, and which BOOLEANs only show or hide one.
  const filled = new Set<string>();
  const shown = new Map<string, boolean>();
  for (const [raw, value] of fields) {
    const prop = lookup(propertyName(raw));
    if (prop && typeof value === "string" && !booleanText(prop, value)) filled.add(prop.name);
  }
  for (const [raw, value] of fields) {
    const prop = lookup(propertyName(raw));
    if (prop && typeof value === "boolean" && (filled.has(prop.name) || !acceptsBoolean(prop))) {
      shown.set(prop.name, value);
    }
  }

  for (const [raw, value] of fields) {
    const name = propertyName(raw);

    if (name === STATE_AXIS) {
      if (value === "disabled") {
        attrs.set("disabled", "disabled");
        args.disabled = true;
      } else if (value === "error" && props.has("error")) {
        attrs.set("error", "error");
        args.error = true;
      }
      continue;
    }
    // §7.1: `iconPosition` is two booleans in Figma. `left` is the code's default.
    if (name === "icon-trailing" && props.has("iconPosition")) {
      if (value === true) {
        attrs.set("iconPosition", 'iconPosition="right"');
        args.iconPosition = "right";
      }
      continue;
    }
    if (name === "icon-leading" && props.has("iconPosition")) continue;

    if (typeof value === "string" && name === "children") {
      content = value;
      continue;
    }
    const prop = lookup(name);
    if (!prop) {
      if (!isCountToggle(name, value)) {
        warnings.push(`${entry.codeName}: Figma property "${name}" has no prop, so it was left out.`);
      }
      continue;
    }
    if (typeof value === "boolean") {
      if (shown.has(prop.name)) {
        if (value && !filled.has(prop.name)) {
          warnings.push(`${entry.codeName}: "${name}" is on in Figma; supply "${prop.name}" yourself.`);
        }
      } else {
        setBoolean(prop, value);
      }
      continue;
    }
    if (shown.get(prop.name) === false) continue; // hidden in the design
    // An INSTANCE_SWAP's value is a node id, never text. A TEXT value is the design's
    // words, which a `ReactNode` prop takes as they are.
    const swapped = /^I?\d+:\d+/.test(value);
    if (prop.name === "icon" || /Icon|ComponentType/.test(prop.type) || (swapped && /ReactNode/.test(prop.type))) {
      const icon = iconNameOf(value);
      warnings.push(`${entry.codeName}: choose the "${prop.name}" value yourself${icon ? `; Figma uses "${icon}"` : ""}.`);
      continue;
    }
    const invalid = (valid: string): void => {
      warnings.push(`${entry.codeName}: "${value}" isn't valid for "${prop.name}" (${valid}), so it was left out.`);
    };
    if (booleanText(prop, value)) {
      setBoolean(prop, value === "true");
      continue;
    }
    if (prop.type.trim() === "boolean") {
      invalid("boolean");
      continue;
    }
    if (isNumeric(prop)) {
      const literals = typeParts(prop).filter((part) => /^-?\d/.test(part));
      if (!/^-?\d+(\.\d+)?$/.test(value) || (literals.length && !literals.includes(value))) {
        invalid(prop.type);
        continue;
      }
      if (prop.defaultValue !== undefined && Number(prop.defaultValue) === Number(value)) continue;
      attrs.set(prop.name, `${prop.name}={${Number(value)}}`);
      args[prop.name] = Number(value);
      continue;
    }
    const allowed = parseEnumValues(prop.type);
    if (allowed && !allowed.includes(value)) {
      invalid(allowed.join(", "));
      continue;
    }
    if (types[raw] === "TEXT" && isOpaque(prop)) {
      warnings.push(`${entry.codeName}: Figma shows "${value}" for "${prop.name}", which takes ${prop.type}; supply it yourself.`);
      continue;
    }
    if (prop.defaultValue === value) continue;
    attrs.set(prop.name, `${prop.name}=${quoted(value)}`);
    args[prop.name] = value;
  }

  return { attrs: [...attrs.values()].sort(), args, ...(content !== undefined ? { content } : {}), warnings };
}

function pascal(name: string): string {
  return name
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part[0]!.toUpperCase() + part.slice(1))
    .join("");
}

function first(bound: FigmaAlias | FigmaAlias[] | undefined): FigmaAlias | undefined {
  return Array.isArray(bound) ? bound[0] : bound;
}

function visiblePaint(paints: FigmaPaint[] | undefined): FigmaPaint | undefined {
  return paints?.find((paint) => paint.visible !== false);
}

/**
 * The instances a component exposes, as Figma's panel shows them: those marked exposed
 * that aren't inside another instance of their own (whose internals are its business).
 */
export function exposedInstances(node: FigmaNode): FigmaNode[] {
  const found: FigmaNode[] = [];
  const walk = (child: FigmaNode): void => {
    if (child.type === "INSTANCE") {
      if (child.isExposedInstance) found.push(child);
      return;
    }
    child.children?.forEach(walk);
  };
  node.children?.forEach(walk);
  return found;
}

export function resolveFrame(doc: FigmaDocument, ctx: ResolveContext): Skeleton {
  const imports = new Set<string>();
  const unmapped = new Set<string>();
  const unbound: UnboundValue[] = [];
  const warnings = new Set<string>();
  let visited = 0;
  let truncated = false;

  const entryFor = (node: FigmaNode): ComponentManifestEntry | undefined => {
    const meta = node.componentId ? doc.components?.[node.componentId] : undefined;
    if (!meta) return undefined;
    // An instance points at one variant, which has its own key. The manifest holds the set's.
    const set = meta.componentSetId ? doc.componentSets?.[meta.componentSetId] : undefined;
    return ctx.byKey(set?.key ?? meta.key);
  };

  /** A variable's CSS property. `undefined` when it can't be named; never a guess. */
  const tokenOf = (node: FigmaNode, property: string, alias: FigmaAlias): string | undefined => {
    // Library variables have ids shaped `VariableID:<key>/<local>`, and the key is the stable part.
    const key = /^VariableID:([^/]+)\//.exec(alias.id)?.[1];
    const name = ctx.variableNames[alias.id] ?? (key ? ctx.variableNames[key] : undefined);
    const css = name ? ctx.variableIndex.get(name) : undefined;
    if (!css) {
      warnings.add(
        name
          ? `Figma Variable "${name}" (${node.name}, ${property}) has no matching token.`
          : `A bound variable on "${node.name}" (${property}) couldn't be named. Run figma:sync to refresh the variable names.`,
      );
    }
    return css;
  };

  const styleOf = (node: FigmaNode): Array<[string, string]> => {
    const style: Array<[string, string]> = [];
    const add = (cssProp: string, figmaProp: string, set: boolean, alias: FigmaAlias | undefined): void => {
      if (alias) {
        const css = tokenOf(node, figmaProp, alias);
        if (css) style.push([cssProp, `var(${css})`]);
      } else if (set) {
        unbound.push({ node: node.name, property: figmaProp });
      }
    };
    const bound = node.boundVariables ?? {};

    if (node.type !== "TEXT") {
      if (node.layoutMode === "HORIZONTAL" || node.layoutMode === "VERTICAL") {
        style.push(["display", "flex"]);
        if (node.layoutMode === "VERTICAL") style.push(["flexDirection", "column"]);
      }
      add("gap", "itemSpacing", (node.itemSpacing ?? 0) > 0, first(bound.itemSpacing));
      add("paddingTop", "paddingTop", (node.paddingTop ?? 0) > 0, first(bound.paddingTop));
      add("paddingRight", "paddingRight", (node.paddingRight ?? 0) > 0, first(bound.paddingRight));
      add("paddingBottom", "paddingBottom", (node.paddingBottom ?? 0) > 0, first(bound.paddingBottom));
      add("paddingLeft", "paddingLeft", (node.paddingLeft ?? 0) > 0, first(bound.paddingLeft));
      add(
        "borderRadius",
        "cornerRadius",
        (node.cornerRadius ?? 0) > 0,
        first(bound.topLeftRadius) ?? first(bound.cornerRadius),
      );
      const stroke = visiblePaint(node.strokes);
      add("borderColor", "strokes", Boolean(stroke), stroke?.boundVariables?.color);
    }

    const fill = visiblePaint(node.fills);
    add(node.type === "TEXT" ? "color" : "background", "fills", Boolean(fill), fill?.boundVariables?.color);
    if (node.type === "TEXT") {
      add("fontSize", "fontSize", false, first(bound.fontSize));
    }
    return style;
  };

  const texts = (node: FigmaNode, out: string[] = []): string[] => {
    if (node.visible === false) return out;
    if (node.type === "TEXT" && node.characters) out.push(node.characters);
    node.children?.forEach((child) => texts(child, out));
    return out;
  };

  const indent = (lines: string[]): string[] => lines.map((line) => `  ${line}`);

  // ─── Dialect: JSX, or another library's template markup ────────────────────
  const markup = ctx.markup;
  /** Package → symbols, for another library's imports (the table ships separately). */
  const frameworkImports = new Map<string, Set<string>>();
  const note = (text: string): string =>
    markup ? `<!-- ${text.replace(/--/g, "- -")} -->` : comment(text);
  const annotate = (annotation: string): string =>
    markup
      ? note(annotation.split("\n").map((line) => line.replace(/^\/\/ /, "")).join(" "))
      : jsxAnnotation(annotation);
  /** Template text: braces open expressions in Svelte, Vue and Angular, so escape them. */
  const textOf = (value: string): string =>
    markup
      ? value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\{/g, "&#123;").replace(/\}/g, "&#125;")
      : jsxText(value);
  const styleAttr = (style: Array<[string, string]>): string => {
    if (!style.length) return "";
    if (!markup) return ` style={{ ${style.map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(", ")} }}`;
    const kebab = (k: string) => k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    return ` style="${style.map(([k, v]) => `${kebab(k)}: ${v}`).join("; ")}"`;
  };

  const wrap = (open: string, close: string, inner: string[]): string[] =>
    inner.length
      ? [open, ...indent(inner), close]
      : // An empty `<div />` is JSX; in a template it's an unclosed element.
        [markup ? `${open}${close}` : `${open.slice(0, -1)} />`];

  /** Another library's element for a React export, split into open and close tags. */
  const SENTINEL = "\u0000";
  const recordTarget = (target: FrameworkTarget, markers: string[] = []): void => {
    const pkg = target.packageName ?? "";
    const set = frameworkImports.get(pkg) ?? new Set<string>();
    set.add(target.symbol);
    // An Angular slot's marker (`UioHeroContent`) ships beside its host.
    for (const marker of markers) set.add(marker);
    frameworkImports.set(pkg, set);
  };
  /** Another library's markup for a React export, with any slot markers it uses imported. */
  const usageOf = (target: FrameworkTarget, args: Record<string, unknown>, propOrder?: string[]): string => {
    const { markup, markers } = frameworkMarkup(target, args, propOrder);
    if (markers.length) recordTarget(target, markers);
    return markup;
  };
  const tagsFor = (target: FrameworkTarget, args: Record<string, string | boolean | number>): [string, string] => {
    const html = usageOf(target, { ...args, children: SENTINEL });
    const at = html.indexOf(SENTINEL);
    return [html.slice(0, at).trim(), html.slice(at + 1).trim()];
  };

  const renderChildren = (node: FigmaNode): string[] => (node.children ?? []).flatMap(render);

  /** Slot layers of a compound component (`header` in Card → `CardHeader`). */
  const slotsOf = (node: FigmaNode, root: ComponentManifestEntry): string[] | undefined => {
    const slots = (node.children ?? []).flatMap((child) => {
      if (child.visible === false) return [];
      const part = ctx.byName(`${root.codeName}${pascal(child.name)}`);
      if (!part) return [];
      if (markup) {
        const target = markup.targetOf(part.codeName);
        if (!target) {
          unmapped.add(`${part.codeName} (not in this library)`);
          return [annotate(buildAnnotation({ codeName: part.codeName, confidence: "none", figmaNodeName: child.name })), ...renderChildren(child)];
        }
        recordTarget(target);
        const [open, close] = tagsFor(target, {});
        return [open, ...indent(renderChildren(child)), close];
      }
      imports.add(part.codeName);
      return wrap(`<${part.codeName}>`, `</${part.codeName}>`, renderChildren(child));
    });
    return slots.length ? slots : undefined;
  };

  const renderInstance = (node: FigmaNode, entry: ComponentManifestEntry): string[] => {
    const target = markup?.targetOf(entry.codeName);
    if (markup && !target) {
      // The design uses something this library doesn't ship: report it, never write React.
      unmapped.add(`${entry.codeName} (not in this library)`);
      return [annotate(buildAnnotation({ codeName: entry.codeName, confidence: "none", figmaNodeName: node.name })), ...renderChildren(node)];
    }
    if (target) recordTarget(target);
    else imports.add(entry.codeName);
    // An exposed instance's properties sit on this instance's own panel in Figma (a chart's
    // caption: `label`, `description`, `description-text`), so they resolve as its own.
    // Where both have one by the same name, this instance's wins.
    const own = Object.entries(node.componentProperties ?? {});
    const ownNames = new Set(own.map(([raw]) => propertyName(raw)));
    const fields = [
      ...exposedInstances(node)
        .flatMap((child) => Object.entries(child.componentProperties ?? {}))
        .filter(([raw]) => !ownNames.has(propertyName(raw))),
      ...own,
    ];
    const properties = Object.fromEntries(fields.map(([name, property]) => [name, property.value]));
    const types = Object.fromEntries(fields.map(([name, property]) => [name, property.type]));
    // A swapped-in icon is one variant of a set (`size=16`); the set's name is the icon's.
    const iconName = (value: string): string | undefined => {
      const meta = doc.components?.[value];
      const set = meta?.componentSetId ? doc.componentSets?.[meta.componentSetId] : undefined;
      return set?.name ?? meta?.name;
    };
    const resolved = resolveProps(entry, properties, iconName, types);
    resolved.warnings.forEach((warning) => warnings.add(warning));

    const lines: string[] = [];
    const id = entryId(entry.codePath, entry.codeName);
    const staleness = computeStalenessCore(entry, ctx.latest?.hashes?.[id], ctx.latest?.props?.[id]);
    if (staleness.isStale) {
      lines.push(
        annotate(
          buildAnnotation({
            codeName: entry.codeName,
            confidence: "exact",
            isStale: true,
            figmaNodeName: node.name,
          }),
        ),
      );
    }

    const attrs = resolved.attrs.length ? ` ${resolved.attrs.join(" ")}` : "";
    const slots = slotsOf(node, entry);
    if (slots) {
      if (target) {
        const [open, close] = tagsFor(target, resolved.args);
        return [...lines, open, ...indent(slots), close];
      }
      return [...lines, `<${entry.codeName}${attrs}>`, ...indent(slots), `</${entry.codeName}>`];
    }

    // Internals are collapsed, but their words are the design's content.
    let content = resolved.content;
    const rest = content === undefined ? texts(node) : [];
    if (content === undefined && rest.length === 1) content = rest[0];
    else if (rest.length > 1) warnings.add(`${entry.codeName} ("${node.name}") holds this text: ${rest.join(" | ")}`);

    if (target) {
      const args = content === undefined ? resolved.args : { ...resolved.args, children: textOf(content) };
      return [...lines, ...usageOf(target, args, entry.props.map((p) => p.name)).split("\n")];
    }
    if (content === undefined) return [...lines, `<${entry.codeName}${attrs} />`];
    return [...lines, `<${entry.codeName}${attrs}>${jsxText(content)}</${entry.codeName}>`];
  };

  function render(node: FigmaNode): string[] {
    if (node.visible === false) return [];
    if (++visited > MAX_NODES) {
      truncated = true;
      return [];
    }

    if (node.type === "INSTANCE") {
      const entry = entryFor(node);
      if (entry) return renderInstance(node, entry);
      // `_Menu/Item`-style parts stand in for array props (§7.1); they're data, not components.
      unmapped.add(node.name);
      return [
        annotate(buildAnnotation({ codeName: node.name, confidence: "none", figmaNodeName: node.name })),
        ...renderChildren(node),
      ];
    }

    if (node.type === "TEXT") {
      return [`<p${styleAttr(styleOf(node))}>${textOf(node.characters ?? "")}</p>`];
    }

    if (["FRAME", "GROUP", "SECTION", "COMPONENT"].includes(node.type)) {
      return wrap(`<div${styleAttr(styleOf(node))}>`, "</div>", renderChildren(node));
    }

    // Vectors and shapes have no component and no token.
    return [note(`${node.type.toLowerCase()}: "${node.name}"`)];
  }

  const body = render(doc.document);
  if (markup) {
    const names = [...frameworkImports.values()].flatMap((set) => [...set]).sort();
    const importLines = [...frameworkImports]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([pkg, set]) => importStatement(markup.framework, [...set].sort(), pkg || undefined));
    return {
      imports: names,
      code: [...(importLines.length ? [...importLines, ""] : []), ...body].join("\n"),
      unmapped: [...unmapped].sort(),
      unbound,
      warnings: [...warnings],
      truncated,
    };
  }
  const names = [...imports].sort();
  const code = [
    ...(names.length ? [`import { ${names.join(", ")} } from "@ui-organized/react";`, ""] : []),
    ...body,
  ].join("\n");

  return {
    imports: names,
    code,
    unmapped: [...unmapped].sort(),
    unbound,
    warnings: [...warnings],
    truncated,
  };
}
