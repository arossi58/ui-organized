import type { ReactElement, ReactNode } from "react";
import type { ButtonProps, IconComponent, IconName } from "@ui-organized/react";
import type { BlockStatusPageLayout, BlockStatusPageStatus } from "@ui-organized/blocks-core";
import type {
  BlockAlign,
  BlockHeadingProps,
  BlockLink,
  BlockSectionProps,
  RenderLink,
} from "../../types.js";

/** A button under a StatusPage's text: a link, drawn as a Button of its own `intent`. */
export type StatusPageAction = BlockLink & {
  /** Defaults to `primary` for the first action and `secondary` for the rest. */
  intent?: ButtonProps["intent"];
};

export interface StatusPageProps
  extends BlockSectionProps, Omit<BlockHeadingProps, "title" | "actions"> {
  /**
   * What the page reports: a page that wasn't found (`not-found`), something
   * that failed (`error`), something that worked (`success`) or a planned
   * outage (`maintenance`). It picks the icon, its colour and how the page is
   * announced: an `error` is `role="alert"`, a `success` `role="status"`, and
   * the others have no role. It says nothing about the copy. Defaults to
   * `not-found`.
   */
  status?: BlockStatusPageStatus;
  /**
   * `centered` is one column, at most 40rem wide. `split` puts `media` beside
   * the text once the section is 45rem wide, and under it narrower. Defaults
   * to `centered`.
   */
  layout?: BlockStatusPageLayout;
  /**
   * Where the text sits in its column: on its axis (`center`) or at its start
   * edge (`start`). Defaults to `center` when `centered` and `start` when
   * `split`.
   */
  align?: BlockAlign;
  /** An icon in place of the status's own. It keeps the status's colour. */
  icon?: IconName | IconComponent;
  /**
   * A large, quiet figure above the title, such as "404". Decoration: it is
   * hidden from a screen reader, so the title has to say what happened.
   */
  code?: string;
  /**
   * What happened, as a heading at `headingLevel`. It also names the section,
   * unless `aria-label` or `aria-labelledby` does.
   */
  title: ReactNode;
  /** The ways out, as buttons under the text, such as "Back to home". */
  actions?: StatusPageAction[];
  /** A fallback for actions without a `render`, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** `split` only: an illustration beside the text. */
  media?: ReactNode;
  /** Anything under the actions, such as a search field or an error's id. */
  children?: ReactNode;
  /**
   * The title's heading level. Defaults to 1, since this block is usually the
   * whole page.
   */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
