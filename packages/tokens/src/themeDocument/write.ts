/**
 * Writing mode groups back into a theme.json.
 *
 * A theme that fits the Light/Dark format is written in it, with no `version`,
 * so every reader that predates modes still reads it. Anything else gets
 * `version: 2`, `modeGroups` and `tokenModes`.
 */

import { isGroup, type Group } from "./dtcg.js";
import {
  BUILDER_EXTENSION,
  TOKEN_CATEGORIES,
  type ModeGroup,
  type TokenCategory,
} from "./model.js";
import { THEME_DOCUMENT_VERSION, v1DefaultMode } from "./read.js";

/** A group as theme.json records it: fixed key order, empty fields left out. */
export function serializeGroup(group: ModeGroup): Group {
  return {
    id: group.id,
    name: group.name,
    kind: group.kind,
    default: group.default,
    modes: group.modes.map((m) => ({
      id: m.id,
      name: m.name,
      ...(m.scheme ? { scheme: m.scheme } : {}),
      ...(m.scheme ? { contrast: m.contrast ?? "standard" } : {}),
      ...(m.media ? { media: m.media } : {}),
      ...(m.colorModes ? { colorModes: [...m.colorModes] } : {}),
      ...(m.overrides && Object.keys(m.overrides).length ? { overrides: m.overrides } : {}),
    })),
  };
}

const MODE_KEYS = ["version", "modeGroups", "tokenModes", "exportDefaultMode"];

/**
 * `doc` with its builder extension describing `groups` and `tokenModes`. The
 * category trees must already be nested as `tokenModes` says. Keys the
 * extension has besides the mode keys keep their place.
 */
export function withModes(
  doc: Group,
  groups: readonly ModeGroup[],
  tokenModes: Record<TokenCategory, readonly string[]>,
): Group {
  const extensions = isGroup(doc.$extensions) ? doc.$extensions : {};
  const ext = isGroup(extensions[BUILDER_EXTENSION])
    ? (extensions[BUILDER_EXTENSION] as Group)
    : {};
  const v1 = v1DefaultMode(groups, tokenModes);

  const next: Group = {};
  const modeFields: Group =
    v1 !== undefined
      ? { exportDefaultMode: v1 }
      : {
          version: THEME_DOCUMENT_VERSION,
          modeGroups: groups.map(serializeGroup),
          tokenModes: Object.fromEntries(TOKEN_CATEGORIES.map((c) => [c, [...tokenModes[c]]])),
        };
  let placed = false;
  const place = () => {
    if (placed) return;
    Object.assign(next, modeFields);
    placed = true;
  };
  for (const [key, value] of Object.entries(ext)) {
    if (MODE_KEYS.includes(key)) {
      // A Light/Dark document keeps exportDefaultMode where the builder writes
      // it; mode-group fields go where the first mode key was.
      place();
      continue;
    }
    next[key] = value;
    if (key === "themeName" && v1 === undefined) place();
  }
  place();

  return { ...doc, $extensions: { ...extensions, [BUILDER_EXTENSION]: next } };
}

const ALIAS = /^\{([^{}]+)\}$/;

/** The groups every alias in `tree` points into: `primitive.color.brand` for `{primitive.color.brand.500}`. */
export function aliasTargets(tree: unknown, out = new Set<string>()): Set<string> {
  if (!isGroup(tree)) return out;
  for (const [key, value] of Object.entries(tree)) {
    if (key === "$value" && typeof value === "string") {
      const match = ALIAS.exec(value.trim());
      if (match) out.add(match[1]!.split(".").slice(0, -1).join("."));
    } else if (isGroup(value)) {
      aliasTargets(value, out);
    }
  }
  return out;
}

/** Rewrite every alias into a renamed group: `renames` maps old group path → new. */
export function rewriteAliases<T>(tree: T, renames: ReadonlyMap<string, string>): T {
  if (!renames.size || !isGroup(tree)) return tree;
  const out: Group = {};
  for (const [key, value] of Object.entries(tree)) {
    if (key === "$value" && typeof value === "string") {
      const match = ALIAS.exec(value.trim());
      const ref = match?.[1];
      const parent = ref?.split(".").slice(0, -1).join(".");
      const renamed = parent !== undefined ? renames.get(parent) : undefined;
      out[key] = renamed ? `{${renamed}.${ref!.split(".").pop()}}` : value;
    } else {
      out[key] = isGroup(value) ? rewriteAliases(value, renames) : value;
    }
  }
  return out as T;
}

/**
 * Drop the primitive groups that `before` referenced and `after` no longer
 * does: a brand ramp only a filtered-out brand used. Groups nothing referenced
 * to begin with are kept, as the document had them.
 */
export function pruneOrphanedPrimitives(before: Group, after: Group): Group {
  const was = aliasTargets(before);
  const now = aliasTargets(after);
  const orphaned = [...was].filter((path) => path.startsWith("primitive.") && !now.has(path));
  if (!orphaned.length) return after;
  const remove = (node: unknown, parts: string[]): unknown => {
    if (!isGroup(node)) return node;
    const [head, ...rest] = parts;
    const out: Group = {};
    for (const [key, value] of Object.entries(node)) {
      if (key !== head) out[key] = value;
      else if (rest.length) out[key] = remove(value, rest);
    }
    return out;
  };
  let primitive: unknown = after.primitive;
  for (const path of orphaned) primitive = remove(primitive, path.split(".").slice(1));
  return { ...after, primitive };
}
