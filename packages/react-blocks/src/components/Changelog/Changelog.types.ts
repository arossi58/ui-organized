import type { ReactElement, ReactNode } from "react";
import type {
  BlockChangelogChangeData,
  BlockChangelogChangeType,
  BlockChangelogReleaseData,
  BlockChangelogVariant,
} from "@ui-organized/blocks-core";
import type { BlockAlign, BlockHeadingProps, BlockSectionProps, RenderLink } from "../../types.js";

/** One line in a release: blocks-core's `BlockChangelogChangeData`, as it is. */
export type ChangelogChange = BlockChangelogChangeData;

/** One release: blocks-core's `BlockChangelogReleaseData`, its text widened. */
export interface ChangelogRelease extends Omit<BlockChangelogReleaseData, "title" | "summary"> {
  /** A headline for the release, such as "Charts in every library". */
  title?: ReactNode;
  /** A sentence or two under the headline. */
  summary?: ReactNode;
  /**
   * Longer prose under the summary, such as a Prose block of migration notes.
   * The block styles nothing inside it.
   */
  content?: ReactNode;
}

export interface ChangelogProps extends BlockSectionProps, BlockHeadingProps {
  /**
   * The releases, newest first: the block draws them in the order given, and
   * sorts nothing.
   */
  releases: ChangelogRelease[];
  /**
   * `rail` sets each release's version, badge and date in a narrow column at
   * the start once the section is 45rem wide, where they stay in view while
   * the release scrolls, beside a line with a dot per release; narrower, it is
   * `list`. `list` sets one release under another, the version and date as a
   * heading line. Defaults to `rail`.
   */
  variant?: BlockChangelogVariant;
  /**
   * The Tag text of each kind of change. Defaults to "Added", "Changed",
   * "Fixed", "Removed" and "Security"; name only the ones to replace.
   */
  changeLabels?: Partial<Record<BlockChangelogChangeType, string>>;
  /**
   * Gather a release's changes by kind, under one Tag per kind, in the order
   * added, changed, fixed, removed, security, then those with no kind. False
   * keeps the order given, with a Tag on each line. Defaults to true.
   */
  groupChanges?: boolean;
  /**
   * The name of the link at the end of a change that has an `href`, which is
   * drawn as an icon. The change's text follows it, so each link's name is its
   * own. Defaults to "View change".
   */
  changeLinkLabel?: string;
  /** Under the list, such as a link to older releases. */
  footer?: ReactNode;
  /** Whether the heading, and the column under it, centres or starts at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** A fallback for a change's link, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
