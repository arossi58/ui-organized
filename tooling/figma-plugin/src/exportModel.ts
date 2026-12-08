/**
 * Figma Variables back into a theme.json, worked out from a snapshot of the
 * collections without touching Figma.
 *
 * Each Figma mode is mapped back to its combination of modes: by the record
 * the import left (`uio:modes`), else by its name ("Acme · Dark"). The
 * categories are then rebuilt nested by the groups they vary by, and the
 * builder extension's mode groups rewritten to the modes the file actually
 * has, so a file that only had room for Light exports a Light theme.
 *
 * A mode a designer added to a collection that varies by one group ("High
 * contrast" beside Light and Dark) becomes a new mode of that group. The Theme
 * Builder can't derive it from its inputs, so it says so; react-vite and the
 * CLI use its values as they are.
 */

import {
  BUILDER_EXTENSION,
  COLOR_GROUP_ID,
  canonicalGroups,
  combinations,
  comboKey,
  defaultSelection,
  filterDocument,
  foldedGroups,
  implicitV1Groups,
  nestByDeps,
  readDocumentModes,
  readThemeDocument,
  restrictingGroups,
  withModes,
  type ModeGroup,
  type Selection,
  type TokenCategory,
} from "@ui-organized/tokens/theme-document";
import { rgbaToCss, type RGBA } from "./color";
import {
  CATEGORY_HOME,
  COLLECTION_CATEGORIES,
  PRIMITIVES,
  SCALE,
  SEMANTIC,
  TYPOGRAPHY,
  VALUE_MODE,
} from "./collections";
import type { InventoryRow, PlanCell } from "./plan";
import { PLACEHOLDER, selectionFromName, type StoredModes } from "./reconcileModes";

export interface SnapshotCollection {
  id: string;
  name: string;
  /** In Figma's order: the first is the default. */
  modes: Array<{ modeId: string; name: string }>;
  stored?: StoredModes;
}

export interface SnapshotVariable {
  id: string;
  name: string;
  collectionId: string;
  resolvedType: string;
  valuesByMode: Record<string, unknown>;
}

export interface Snapshot {
  collections: SnapshotCollection[];
  variables: SnapshotVariable[];
  /** What the last import stashed: the theme's `$description` and `$extensions`. */
  meta?: { $description?: unknown; $extensions?: unknown };
}

export interface ExportModel {
  doc: Record<string, unknown>;
  warnings: string[];
  /** Every variable read, with its value in each Figma mode: the export table. */
  inventory: InventoryRow[];
  /** Each collection's Figma modes, in order: the table's columns. */
  modeOrder: Record<string, string[]>;
}

interface DtcgToken {
  $type: string;
  $value: string | number;
}
type Tree = Record<string, unknown>;

const DEFAULT_DESCRIPTION = "Exported from Figma via UI Organized - Theme Import";

function isAlias(v: unknown): v is { type: "VARIABLE_ALIAS"; id: string } {
  return typeof v === "object" && v !== null && (v as { type?: string }).type === "VARIABLE_ALIAS";
}
function isRgba(v: unknown): v is RGBA {
  return typeof v === "object" && v !== null && "r" in v && "g" in v && "b" in v;
}

/** Assign `token` at a slash-delimited path inside a nested DTCG group. */
function setPath(root: Tree, parts: string[], token: DtcgToken): void {
  let node = root;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i]!;
    node[key] = (node[key] as Tree) ?? {};
    node = node[key] as Tree;
  }
  node[parts[parts.length - 1]!] = token;
}

/** A mode id from a Figma mode name: "High contrast" → "high-contrast". */
function slug(name: string, taken: readonly string[]): string {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .replace(/^(?=[0-9])/, "m-") || "mode";
  let id = base;
  for (let n = 2; taken.includes(id); n++) id = `${base}-${n}`;
  return id;
}

/** The groups the stashed metadata describes; Light/Dark without it. */
function metaGroups(meta: Snapshot["meta"], warnings: string[]) {
  const $extensions = (meta?.$extensions ?? undefined) as Tree | undefined;
  if (!$extensions?.[BUILDER_EXTENSION]) {
    warnings.push(
      "No builder metadata stored in this file — exported with default $extensions. " +
        "The theme builder will fall back to defaults for brand family, type-scale ratio and icons.",
    );
    return {
      $description: DEFAULT_DESCRIPTION,
      $extensions: { [BUILDER_EXTENSION]: { themeName: "Figma Theme" } } as Tree,
      groups: implicitV1Groups("light"),
      tokenModes: undefined,
    };
  }
  const $description =
    typeof meta?.$description === "string" ? meta.$description : DEFAULT_DESCRIPTION;
  try {
    const { groups, tokenModes } = readDocumentModes({ $extensions } as Tree);
    return { $description, $extensions, groups, tokenModes };
  } catch (err) {
    warnings.push(
      `The stored theme metadata doesn't read (${err instanceof Error ? err.message : String(err)}); exported as Light/Dark.`,
    );
    return { $description, $extensions, groups: implicitV1Groups("light"), tokenModes: undefined };
  }
}

/**
 * Each mode's colour modes, as the file has them. Figma lists only the
 * combinations a brand has, so a collection that varies by colour mode says
 * which colour modes each mode of its other groups comes in: a brand with no
 * Dark there comes in Light only, and one a designer gave a Dark comes in Dark
 * too. A mode keeps what every such collection agrees on. Modes
 * no such collection covers keep the theme's lists. The default mode keeps the
 * default colour mode, so the default combination stays one; a gap there is
 * the completeness check's to report.
 */
function withColorModesFromFile(
  groups: readonly ModeGroup[],
  present: ReadonlyMap<string, string[]>,
  collections: Iterable<{ deps: string[]; modes: Map<string, string> }>,
  warnings: string[],
): ModeGroup[] {
  const colorIds = present.get(COLOR_GROUP_ID) ?? [];
  const color = groups.find((g) => g.id === COLOR_GROUP_ID);
  if (!color || !colorIds.length) return [...groups];
  const colorDefault = colorIds.includes(color.default) ? color.default : colorIds[0]!;
  const seen = new Map<string, Set<string>>(); // `${group}\u0000${mode}` → colour modes
  for (const m of collections) {
    const ci = m.deps.indexOf(COLOR_GROUP_ID);
    if (ci < 0) continue;
    // A mode comes in each colour mode it has in any combination here: Globex
    // with a Dark beside Mobile but not beside Default still comes in Dark.
    const here = new Map<string, Set<string>>();
    for (const key of m.modes.keys()) {
      const parts = key.split("|");
      m.deps.forEach((other, oi) => {
        if (oi === ci) return;
        const k = `${other}\u0000${parts[oi]}`;
        if (!here.has(k)) here.set(k, new Set());
        here.get(k)!.add(parts[ci]!);
      });
    }
    for (const [k, set] of here) {
      const before = seen.get(k);
      seen.set(k, before ? new Set([...before].filter((c) => set.has(c))) : set);
    }
  }
  const name = (id: string) => color.modes.find((m) => m.id === id)?.name ?? id;
  return groups.map((g) => {
    if (g.id === COLOR_GROUP_ID) return g;
    return {
      ...g,
      modes: g.modes.map((mode) => {
        const had = colorIds.filter((c) => !mode.colorModes || mode.colorModes.includes(c));
        const inFile = seen.get(`${g.id}\u0000${mode.id}`);
        let list = inFile ? colorIds.filter((c) => inFile.has(c)) : had;
        // None left: the completeness check below drops the mode, and says so.
        if (!list.length) list = had;
        if (mode.id === g.default && !list.includes(colorDefault)) {
          list = colorIds.filter((c) => c === colorDefault || list.includes(c));
        }
        const lost = had.filter((c) => !list.includes(c));
        if (lost.length && present.get(g.id)?.includes(mode.id)) {
          warnings.push(
            `${mode.name} has no ${lost.map(name).join(" or ")} mode in Figma, so it's exported without ${lost.length === 1 ? "it" : "them"}.`,
          );
        }
        const { colorModes: _, ...rest } = mode;
        return list.length < colorIds.length ? { ...rest, colorModes: list } : rest;
      }),
    };
  });
}

export function exportModel(snapshot: Snapshot): ExportModel {
  const warnings: string[] = [];
  const inventory: InventoryRow[] = [];
  const modeOrder: Record<string, string[]> = {};
  const meta = metaGroups(snapshot.meta, warnings);
  let groups: ModeGroup[] = meta.groups.map((g) => ({ ...g, modes: [...g.modes] }));

  const byName = new Map(snapshot.collections.map((c) => [c.name, c] as const));
  const inCollection = (c: SnapshotCollection | undefined) =>
    c ? snapshot.variables.filter((v) => v.collectionId === c.id) : [];
  for (const c of snapshot.collections) modeOrder[c.name] = c.modes.map((m) => m.name);

  // ─── Primitives → primitive.color (+ alias lookup) ──────────────────────────
  const primColor: Record<string, Record<string, DtcgToken>> = {};
  const primRef = new Map<string, string>(); // variable id → "group.step"
  const primCol = byName.get(PRIMITIVES);
  if (!primCol) warnings.push(`No "${PRIMITIVES}" collection found.`);
  const primMode = primCol?.modes[0]?.modeId;
  for (const v of inCollection(primCol)) {
    const [group, step] = v.name.split("/");
    if (!group || !step) continue;
    primRef.set(v.id, `${group}.${step}`);
    const val = primMode ? v.valuesByMode[primMode] : undefined;
    if (isRgba(val)) {
      const css = rgbaToCss(val);
      (primColor[group] ??= {})[step] = { $type: "color", $value: css };
      inventory.push({
        collection: PRIMITIVES,
        name: v.name,
        kind: "color",
        cells: [{ mode: VALUE_MODE, display: css, color: css }],
      });
    }
  }
  // Stable order: groups alphabetical, steps numeric (matches the builder).
  const primitiveColor: Record<string, Record<string, DtcgToken>> = {};
  for (const group of Object.keys(primColor).sort()) {
    const steps = primColor[group]!;
    const ordered: Record<string, DtcgToken> = {};
    for (const step of Object.keys(steps).sort((a, b) => Number(a) - Number(b)))
      ordered[step] = steps[step]!;
    primitiveColor[group] = ordered;
  }

  // ─── Each varying collection's modes, as combinations ───────────────────────
  interface Mapped {
    collection: SnapshotCollection;
    deps: string[];
    /** Combination key over `deps` → Figma mode id. */
    modes: Map<string, string>;
  }
  const mapped = new Map<string, Mapped>();
  for (const name of [SEMANTIC, SCALE, TYPOGRAPHY]) {
    const collection = byName.get(name);
    if (!collection) {
      warnings.push(`No "${name}" collection found.`);
      continue;
    }
    const known = new Set(groups.map((g) => g.id));
    const parsed = collection.modes.map((m) => {
      const key = collection.stored?.modes[m.modeId];
      if (key !== undefined && collection.stored) {
        const parts = collection.stored.deps.length ? key.split("|") : [];
        const sel: Selection = {};
        collection.stored.deps.forEach((id, i) => {
          if (known.has(id) && parts[i]) sel[id] = parts[i]!;
        });
        return { mode: m, selection: sel as Selection | undefined };
      }
      return { mode: m, selection: selectionFromName(groups, m.name) };
    });
    const deps = collection.stored
      ? canonicalGroups(groups)
          .map((g) => g.id)
          .filter((id) => collection.stored!.deps.includes(id))
      : canonicalGroups(groups)
          .map((g) => g.id)
          .filter((id) => parsed.some((p) => p.selection && id in p.selection));
    if (name === SEMANTIC && !deps.includes(COLOR_GROUP_ID)) deps.push(COLOR_GROUP_ID);

    const modes = new Map<string, string>();
    const unmatched: string[] = [];
    for (const { mode, selection } of parsed) {
      if (!deps.length) {
        // Nothing varies it: its default mode is the value.
        if (mode.modeId === collection.modes[0]?.modeId) modes.set("", mode.modeId);
        else unmatched.push(mode.name);
        continue;
      }
      const covers = selection && deps.every((id) => selection[id] !== undefined);
      if (covers) {
        const key = comboKey(deps, selection!);
        if (!modes.has(key)) modes.set(key, mode.modeId);
        continue;
      }
      if (PLACEHOLDER.test(mode.name) && mode.modeId === collection.modes[0]?.modeId) {
        // A collection nothing has imported into yet: its first mode is the default.
        const key = comboKey(deps, defaultSelection(groups));
        if (!modes.has(key)) modes.set(key, mode.modeId);
        continue;
      }
      if (deps.length === 1 && !(selection && Object.keys(selection).length)) {
        // A mode a designer added beside a single group's: that group's new mode.
        const groupIndex = groups.findIndex((g) => g.id === deps[0]);
        const group = groups[groupIndex]!;
        const id = slug(
          mode.name,
          group.modes.map((m) => m.id),
        );
        const dark = /dark/i.test(mode.name);
        group.modes.push({
          id,
          name: mode.name,
          ...(group.id === COLOR_GROUP_ID
            ? {
                scheme: dark ? "dark" : "light",
                contrast: /contrast|\bhc\b/i.test(mode.name) ? "high" : "standard",
              }
            : {}),
        } as ModeGroup["modes"][number]);
        groups[groupIndex] = group;
        modes.set(comboKey(deps, { [group.id]: id }), mode.modeId);
        warnings.push(
          `"${mode.name}" in ${name} isn't one of the theme's modes, so it's exported as a new ${group.name} mode, "${id}". ` +
            `The Theme Builder can't derive it from the theme's inputs; @ui-organized/react-vite and the CLI use its values as they are.`,
        );
        continue;
      }
      unmatched.push(mode.name);
    }
    if (unmatched.length) {
      warnings.push(
        deps.length
          ? `${name}: ${unmatched.join(", ")} ${unmatched.length === 1 ? "isn't a combination" : "aren't combinations"} of the theme's modes, so ${unmatched.length === 1 ? "it isn't" : "they aren't"} exported.`
          : `${name} varies by no mode group, so only its first mode is exported; ${unmatched.join(", ")} ${unmatched.length === 1 ? "isn't" : "aren't"}. ` +
              "To vary these tokens by mode, add a mode group in the Theme Builder.",
      );
    }
    mapped.set(name, { collection, deps, modes });
  }

  // ─── The modes the file has, as complete combinations ───────────────────────
  // A group keeps the modes every collection that varies by it has, and then
  // only as many as leave each collection every combination: a plan's limit
  // stops an import part-way through one.
  const present = new Map<string, string[]>();
  const notEverywhere = (group: ModeGroup, id: string) =>
    warnings.push(
      `${group.modes.find((m) => m.id === id)?.name ?? id} isn't in every collection that varies by ${group.name}, so it isn't exported.`,
    );
  for (const group of groups) {
    let modes = group.modes.map((m) => m.id);
    for (const m of mapped.values()) {
      const i = m.deps.indexOf(group.id);
      if (i < 0) continue;
      const seen = new Set([...m.modes.keys()].map((key) => key.split("|")[i]));
      modes = modes.filter((id) => seen.has(id));
    }
    for (const mode of group.modes) if (!modes.includes(mode.id)) notEverywhere(group, mode.id);
    present.set(group.id, modes);
  }
  groups = withColorModesFromFile(groups, present, mapped.values(), warnings);
  const missing = (m: Mapped) =>
    combinations(
      groups.map((g) => ({
        ...g,
        modes: g.modes.filter((x) => present.get(g.id)!.includes(x.id)),
      })),
      m.deps,
    ).filter((sel) => !m.modes.has(comboKey(m.deps, sel)));
  for (let guard = 0; guard < 100; guard++) {
    const gaps = [...mapped.values()].flatMap((m) => missing(m).map((sel) => ({ m, sel })));
    if (!gaps.length) break;
    // Drop the latest non-default mode of the earliest group a gap involves:
    // an import fills combinations in order, so that is the one cut short.
    let dropped = false;
    for (const group of canonicalGroups(groups)) {
      const modes = present.get(group.id)!;
      const culprit = [...modes]
        .reverse()
        .find((id) => id !== group.default && gaps.some(({ sel }) => sel[group.id] === id));
      if (culprit) {
        present.set(
          group.id,
          modes.filter((id) => id !== culprit),
        );
        notEverywhere(group, culprit);
        dropped = true;
        break;
      }
    }
    if (!dropped) break;
  }
  const keptColor = present.get(COLOR_GROUP_ID) ?? [];
  groups = groups.map((g) => {
    const keep = present.get(g.id)!;
    const modes = g.modes
      .filter((m) => keep.includes(m.id))
      .map((m) => {
        // A colour mode dropped above leaves the lists that named it.
        if (!m.colorModes) return m;
        const { colorModes, ...rest } = m;
        const left = keptColor.filter((id) => colorModes.includes(id));
        return left.length && left.length < keptColor.length ? { ...rest, colorModes: left } : rest;
      });
    if (!modes.length) return g;
    if (!keep.includes(g.default)) {
      warnings.push(
        `${g.name}'s default mode isn't in the file; ${modes[0]!.name} is the default now.`,
      );
      return { ...g, modes, default: modes[0]!.id };
    }
    return { ...g, modes };
  });
  const defaults = defaultSelection(groups);

  // ─── Values, per category and combination ────────────────────────────────────
  const trees = new Map<string, Tree>(); // `${category}\u0000${key over the collection's deps}` → tree
  const treeAt = (category: TokenCategory, key: string): Tree => {
    const id = `${category}\u0000${key}`;
    let tree = trees.get(id);
    if (!tree) {
      tree = {};
      trees.set(id, tree);
    }
    return tree;
  };
  const categoryOf = (
    collection: string,
    name: string,
  ): { category: TokenCategory; path: string } | undefined => {
    for (const category of COLLECTION_CATEGORIES[collection] ?? []) {
      const { prefix } = CATEGORY_HOME[category];
      if (prefix ? name.startsWith(prefix) : true)
        return { category, path: name.slice(prefix.length) };
    }
    return undefined;
  };

  for (const [name, m] of mapped) {
    const keyOf = new Map([...m.modes].map(([key, modeId]) => [modeId, key] as const));
    for (const v of inCollection(m.collection)) {
      const home = categoryOf(name, v.name);
      const cells: PlanCell[] = [];
      for (const mode of m.collection.modes) {
        const val = v.valuesByMode[mode.modeId];
        if (val === undefined) continue;
        let token: DtcgToken | undefined;
        let cell: PlanCell | undefined;
        if (isAlias(val)) {
          const ref = primRef.get(val.id);
          if (ref) {
            const [group, step] = ref.split(".");
            token = { $type: "color", $value: `{primitive.color.${ref}}` };
            const swatch = primColor[group!]?.[step!]?.$value as string | undefined;
            cell = {
              mode: mode.name,
              display: `${group}/${step}`,
              color: swatch,
              token: `${group}/${step}`,
            };
          } else {
            warnings.push(`${v.name} (${mode.name}) aliases a non-primitive variable; skipped.`);
          }
        } else if (isRgba(val)) {
          const css = rgbaToCss(val);
          token = { $type: "color", $value: css };
          cell = { mode: mode.name, display: css, color: css };
        } else if (typeof val === "number") {
          const kind = v.name.split("/")[0];
          token =
            name === TYPOGRAPHY && kind === "weight"
              ? { $type: "fontWeight", $value: val }
              : { $type: "dimension", $value: `${val}px` };
          cell = { mode: mode.name, display: String(token.$value) };
        } else if (typeof val === "string") {
          token = { $type: "fontFamily", $value: val };
          cell = { mode: mode.name, display: val };
        }
        if (cell) cells.push(cell);
        if (!token || !home) continue;
        // Only the modes that map to a combination of the theme's.
        const key = keyOf.get(mode.modeId);
        if (key === undefined) continue;
        setPath(treeAt(home.category, key), home.path.split("/"), token);
      }
      if (cells.length) {
        const kind =
          v.resolvedType === "COLOR" ? "color" : v.resolvedType === "STRING" ? "string" : "number";
        inventory.push({ collection: name, name: v.name, kind, cells });
      }
    }
  }

  // ─── Each category nested by the groups it varies by ─────────────────────────
  const tokenModes = {} as Record<TokenCategory, string[]>;
  const categories: Partial<Record<TokenCategory, Tree>> = {};
  for (const category of [
    "color",
    "type",
    "spacing",
    "border-radius",
    "component",
    "dimension",
  ] as TokenCategory[]) {
    const m = mapped.get(CATEGORY_HOME[category].collection);
    if (!m) {
      tokenModes[category] = category === "color" ? [COLOR_GROUP_ID] : [];
      continue;
    }
    const keyFor = (sel: Selection) => comboKey(m.deps, { ...defaults, ...sel });
    const json = (sel: Selection) =>
      JSON.stringify(trees.get(`${category}\u0000${keyFor(sel)}`) ?? {});
    // A group the category varies by: the file has values that differ across
    // its modes, or the theme said so, which keeps a coincidence of values
    // from changing the file's shape.
    const varies = (id: string) =>
      combinations(groups, m.deps).some((sel) => {
        const group = groups.find((g) => g.id === id)!;
        return group.modes.some((x) => json({ ...sel, [id]: x.id }) !== json(sel));
      });
    let deps = m.deps.filter((id) => varies(id) || meta.tokenModes?.[category]?.includes(id));
    if (category === "color" && !deps.includes(COLOR_GROUP_ID)) deps = [...deps, COLOR_GROUP_ID];
    // A category that varies by colour mode varies by a brand that lacks one,
    // even from a collection that doesn't: `keyFor` reads only the
    // collection's own groups, so each brand repeats the same values.
    if (deps.includes(COLOR_GROUP_ID)) {
      const restricting = restrictingGroups(groups).map((g) => g.id);
      deps = [...deps, ...restricting.filter((id) => !deps.includes(id))];
    }
    if (category === "dimension" && deps.length) {
      warnings.push(
        "The layout constants (dimension/…) can't vary by mode; exported the default mode's.",
      );
      deps = [];
    }
    deps = canonicalGroups(groups)
      .map((g) => g.id)
      .filter((id) => deps.includes(id));
    tokenModes[category] = deps;
    const tree = nestByDeps(
      groups,
      deps,
      (sel) => (trees.get(`${category}\u0000${keyFor(sel)}`) ?? {}) as never,
    );
    if (Object.keys(tree).length) categories[category] = tree;
  }

  let doc: Record<string, unknown> = withModes(
    {
      $description: meta.$description,
      $extensions: meta.$extensions,
      primitive: { color: primitiveColor },
      ...categories,
    },
    groups,
    tokenModes,
  );

  // A group left with one mode folds into the theme, as `--modes` folds one.
  if (foldedGroups(groups).length) {
    try {
      doc = filterDocument(doc, {});
    } catch {
      // Reported below with the rest.
    }
  }
  try {
    readThemeDocument(doc);
  } catch (err) {
    warnings.push(
      `The exported theme.json won't build as CSS: ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  return { doc, warnings, inventory, modeOrder };
}
