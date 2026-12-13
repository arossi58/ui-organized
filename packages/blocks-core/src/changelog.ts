/**
 * Changelog: its class recipe, the words and colours of a change's kind, and
 * the grouping of a release's changes by kind.
 *
 * The markup each adapter renders is written out at the top of
 * `styles/changelog.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockAlign } from "./layout.js";
import type {
  BlockChangelogChangeData,
  BlockChangelogChangeType,
  BlockChangelogReleaseData,
  BlockChangelogVariant,
} from "./content.js";

/**
 * A Changelog's root, on top of the section classes: whether each release sits
 * beside a rail that holds its version and date, and whether the heading (and
 * the column of releases under it) centres or starts at the edge.
 */
export const blockChangelogStyles = cva("block-changelog", {
  variants: {
    variant: {
      rail: "block-changelog--rail",
      list: "block-changelog--list",
    } satisfies Record<BlockChangelogVariant, string>,
    align: {
      start: "block-changelog--align-start",
      center: "block-changelog--align-center",
    } satisfies Record<BlockAlign, string>,
  },
  defaultVariants: { variant: "rail", align: "start" },
});

export type BlockChangelogVariants = VariantProps<typeof blockChangelogStyles>;

/** The kinds of change, in the order a release's groups are drawn. */
export const CHANGELOG_CHANGE_TYPES: readonly BlockChangelogChangeType[] = [
  "added",
  "changed",
  "fixed",
  "removed",
  "security",
];

/**
 * The Tag text of each kind of change, unless the block's `changeLabels` says
 * otherwise. The block's only default visible words: the kinds are a fixed
 * vocabulary, so they have names where other copy has none.
 */
export const CHANGELOG_CHANGE_LABELS: Readonly<Record<BlockChangelogChangeType, string>> = {
  added: "Added",
  changed: "Changed",
  fixed: "Fixed",
  removed: "Removed",
  security: "Security",
};

/** The library Tag `variant` each kind of change is drawn in. */
export const CHANGELOG_CHANGE_VARIANTS: Readonly<
  Record<BlockChangelogChangeType, "success" | "info" | "neutral" | "error" | "caution">
> = {
  added: "success",
  changed: "info",
  fixed: "neutral",
  removed: "error",
  security: "caution",
};

/** A release's key in the list, and its anchor's `id`: its own `id`, or its version. */
export function changelogReleaseId(
  release: Pick<BlockChangelogReleaseData, "id" | "version">,
): string {
  return release.id ?? release.version;
}

/** The changes of one kind in a release. `type` is undefined for those that name none. */
export interface ChangelogChangeGroup<C extends Pick<BlockChangelogChangeData, "type">> {
  type: BlockChangelogChangeType | undefined;
  changes: C[];
}

/**
 * A release's changes gathered by kind: one group per kind that has any, in
 * `CHANGELOG_CHANGE_TYPES` order (added, changed, fixed, removed, security),
 * then one last group, its `type` undefined, of the changes that name no kind
 * or one that isn't in the vocabulary. Within a group the changes keep the
 * order they were given in. No changes, no groups.
 */
export function groupChangelogChanges<C extends Pick<BlockChangelogChangeData, "type">>(
  changes: readonly C[] | undefined,
): ChangelogChangeGroup<C>[] {
  if (!changes?.length) return [];
  const known = new Set<unknown>(CHANGELOG_CHANGE_TYPES);
  const groups: ChangelogChangeGroup<C>[] = [];
  for (const type of CHANGELOG_CHANGE_TYPES) {
    const ofType = changes.filter((change) => change.type === type);
    if (ofType.length > 0) groups.push({ type, changes: ofType });
  }
  const rest = changes.filter((change) => !known.has(change.type));
  if (rest.length > 0) groups.push({ type: undefined, changes: rest });
  return groups;
}
