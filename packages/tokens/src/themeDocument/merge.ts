/**
 * Several themes → one theme with a new mode group: `uiorg theme merge`.
 *
 * Two Theme Builder exports, Acme and Globex, become one theme with a Brand
 * group whose modes are Acme and Globex. The inputs must share their other
 * groups (both Light/Dark, say), and the result keeps them:
 * Brand × Color.
 *
 * Token space, not inputs: the values each input carries are kept exactly,
 * Figma edits included. The builder inputs each mode differs by are recorded
 * as its overrides, so the Theme Builder can open the result and re-derive it.
 */

import { isGroup, leaves, type Group } from "./dtcg.js";
import { diffInputs } from "./inputs.js";
import {
  BUILDER_EXTENSION,
  COLOR_GROUP_ID,
  TOKEN_CATEGORIES,
  canonicalGroups,
  type ModeGroup,
  type ModeGroupKind,
  type Selection,
  type TokenCategory,
} from "./model.js";
import {
  ThemeDocumentError,
  builderExtension,
  readBuilderInputs,
  readDocumentModes,
  readThemeDocument,
} from "./read.js";
import { nestByDeps, nestingPath, subtreeAt } from "./tree.js";
import { rewriteAliases, withModes } from "./write.js";

const SLUG = /^[a-z][a-z0-9-]*$/;

export interface MergeInput {
  /** A parsed theme.json. */
  doc: unknown;
  /** The mode this theme becomes: its attribute value, `data-brand="globex"`. */
  modeId: string;
  /** The mode's display name; the theme's own name by default. */
  name?: string;
}

export interface MergeOptions {
  /** The new group. Its id is the attribute: `brand` → `data-brand`. */
  group: { id: string; name?: string; kind?: ModeGroupKind };
  /** The merged theme's name; the first input's by default. */
  themeName?: string;
}

export interface MergeResult {
  doc: Group;
  /** Things the merge resolved by taking the first input's choice. */
  warnings: string[];
}

const json = (v: unknown) => JSON.stringify(v);

function themeNameOf(doc: Group): string | undefined {
  const name = builderExtension(doc).themeName;
  return typeof name === "string" && name.trim() ? name.trim() : undefined;
}

/** A group's structure: what has to match across inputs for their modes to line up. */
const structure = (g: ModeGroup) =>
  json({
    id: g.id,
    kind: g.kind,
    modes: g.modes.map((m) => [m.id, m.scheme, m.contrast ?? null, m.colorModes ?? null]),
  });
/** What may differ, with a warning: names, the default, media, overrides. */
const details = (g: ModeGroup) =>
  json({
    name: g.name,
    default: g.default,
    modes: g.modes.map((m) => [m.name, m.media, m.overrides]),
  });

/**
 * The parent groups of every token under `primitive`: the units a ramp is
 * shared or renamed by (`primitive.color.brand`).
 */
function primitiveUnits(doc: Group): Map<string, Group> {
  const units = new Map<string, Group>();
  if (!isGroup(doc.primitive)) return units;
  for (const leaf of leaves(doc.primitive)) {
    const path = ["primitive", ...leaf.path.slice(0, -1)];
    const node = subtreeAt(doc, path);
    if (isGroup(node)) units.set(path.join("."), node);
  }
  return units;
}

function setAt(root: Group, path: readonly string[], value: Group): void {
  let node = root;
  for (const key of path.slice(0, -1)) {
    if (!isGroup(node[key])) node[key] = {};
    node = node[key] as Group;
  }
  node[path[path.length - 1]!] = value;
}

/**
 * Merge themes into one, each becoming a mode of a new group. Throws a
 * `ThemeDocumentError` when an input doesn't read, ids clash, or the inputs'
 * shared groups don't line up.
 */
export function mergeThemeDocuments(
  inputs: readonly MergeInput[],
  options: MergeOptions,
): MergeResult {
  const problems: string[] = [];
  const warnings: string[] = [];
  const { id: groupId } = options.group;
  if (inputs.length < 2) problems.push("merging needs at least two themes");
  if (!SLUG.test(groupId)) {
    problems.push(
      `group id "${groupId}" isn't valid: lower-case letters, digits and hyphens, starting with a letter`,
    );
  }
  if (groupId === COLOR_GROUP_ID) {
    problems.push(`"${COLOR_GROUP_ID}" is the colour group; choose another id, such as "brand"`);
  }
  const seen = new Set<string>();
  for (const { modeId } of inputs) {
    if (!SLUG.test(modeId)) problems.push(`mode id "${modeId}" isn't valid`);
    if (seen.has(modeId)) problems.push(`mode id "${modeId}" is used twice`);
    seen.add(modeId);
  }
  if (problems.length) throw new ThemeDocumentError(problems.join("\n"), problems);

  // Every input has to read on its own.
  const docs = inputs.map(({ doc, modeId }) => {
    try {
      readThemeDocument(doc);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      throw new ThemeDocumentError(`${modeId}: ${message}`);
    }
    return doc as Group;
  });
  const modes = docs.map((doc) => readDocumentModes(doc));
  const label = (i: number) => inputs[i]!.name ?? themeNameOf(docs[i]!) ?? inputs[i]!.modeId;

  // The groups the inputs share.
  const base = modes[0]!;
  if (base.groups.some((g) => g.id === groupId)) {
    problems.push(`${label(0)} already has a "${groupId}" group; choose another id`);
  }
  modes.forEach((m, i) => {
    if (i === 0) return;
    const ids = (ms: typeof m) => ms.groups.map((g) => g.id).join(", ");
    if (ids(m) !== ids(base)) {
      problems.push(`${label(i)} has mode groups ${ids(m)}; ${label(0)} has ${ids(base)}`);
      return;
    }
    m.groups.forEach((g, j) => {
      const b = base.groups[j]!;
      if (structure(g) !== structure(b)) {
        problems.push(
          `${label(i)}'s ${g.name} modes (${g.modes.map((x) => x.id).join(", ")}) don't match ` +
            `${label(0)}'s (${b.modes.map((x) => x.id).join(", ")})`,
        );
      } else if (details(g) !== details(b)) {
        warnings.push(
          `${label(i)}'s ${g.name} group differs from ${label(0)}'s in its names, default, media ` +
            `queries or overrides; the merged theme uses ${label(0)}'s.`,
        );
      }
    });
  });
  if (problems.length) throw new ThemeDocumentError(problems.join("\n"), problems);

  // Primitives: shared when identical, renamed per mode when not.
  const units = new Map<string, Group>(); // path → content, in the merged document
  const renames = docs.map(() => new Map<string, string>());
  docs.forEach((doc, i) => {
    for (const [path, content] of primitiveUnits(doc)) {
      const existing = units.get(path);
      if (!existing) {
        units.set(path, content);
        continue;
      }
      if (json(existing) === json(content)) continue;
      const shared = [...units.entries()].find(
        ([p, c]) => p.startsWith(`${path}-`) && json(c) === json(content),
      );
      if (shared) {
        renames[i]!.set(path, shared[0]);
        continue;
      }
      const modeId = inputs[i]!.modeId;
      let candidate = `${path}-${modeId}`;
      if (units.has(candidate)) candidate = `${path}-${groupId}-${modeId}`;
      for (let n = 2; units.has(candidate); n++) candidate = `${path}-${modeId}-${n}`;
      units.set(candidate, content);
      renames[i]!.set(path, candidate);
    }
  });
  const primitive: Group = {};
  for (const [path, content] of units) setAt(primitive, path.split(".").slice(1), content);

  // The new group.
  const baseInputs = readBuilderInputs(docs[0]);
  const newGroup: ModeGroup = {
    id: groupId,
    name: options.group.name ?? groupId.charAt(0).toUpperCase() + groupId.slice(1),
    kind: options.group.kind ?? (groupId === "brand" || groupId === "density" ? groupId : "custom"),
    default: inputs[0]!.modeId,
    modes: inputs.map((input, i) => {
      const overrides = i === 0 ? {} : diffInputs(readBuilderInputs(docs[i]), baseInputs);
      return {
        id: input.modeId,
        name: input.name ?? themeNameOf(docs[i]!) ?? input.modeId,
        ...(Object.keys(overrides).length ? { overrides: { ...overrides } } : {}),
      };
    }),
  };
  const groups = canonicalGroups([newGroup, ...base.groups]);

  // Categories: each varies by the groups any input's does, plus the new
  // group if the inputs' values differ.
  const out: Group = { ...docs[0]!, primitive };
  const tokenModes = {} as Record<TokenCategory, string[]>;
  for (const category of TOKEN_CATEGORIES) {
    if (category === "dimension") {
      tokenModes.dimension = [];
      continue;
    }
    const union = canonicalGroups(base.groups)
      .map((g) => g.id)
      .filter((id) => modes.some((m) => m.tokenModes[category].includes(id)));
    const valueFor = (i: number, selection: Selection): Group => {
      const node = subtreeAt(
        docs[i]![category],
        nestingPath(modes[i]!.tokenModes[category], selection),
      );
      return rewriteAliases(isGroup(node) ? node : {}, renames[i]!);
    };
    const varies = docs.some(
      (_, i) =>
        nestByDepsJson(base.groups, union, (sel) => valueFor(i, sel)) !==
        nestByDepsJson(base.groups, union, (sel) => valueFor(0, sel)),
    );
    const deps = varies ? [groupId, ...union] : union;
    tokenModes[category] = deps;
    if (!docs.some((d) => category in d)) continue;
    out[category] = nestByDeps(groups, deps, (selection) =>
      valueFor(varies ? inputs.findIndex((x) => x.modeId === selection[groupId]) : 0, selection),
    );
  }

  const icons = docs.map((d) => json(builderExtension(d).icons));
  if (icons.some((x) => x !== icons[0])) {
    warnings.push(`The themes use different icon settings; the merged theme uses ${label(0)}'s.`);
  }

  const named = options.themeName
    ? {
        ...out,
        $extensions: {
          ...(isGroup(out.$extensions) ? out.$extensions : {}),
          [BUILDER_EXTENSION]: {
            ...builderExtension(out),
            themeName: options.themeName,
          },
        },
      }
    : out;
  const doc = withModes(named, groups, tokenModes);
  readThemeDocument(doc); // a merge that doesn't read back is a bug here, not in the inputs
  return { doc, warnings };
}

function nestByDepsJson(
  groups: readonly ModeGroup[],
  deps: readonly string[],
  valueFor: (selection: Selection) => Group,
): string {
  return json(nestByDeps(groups, deps, valueFor));
}
