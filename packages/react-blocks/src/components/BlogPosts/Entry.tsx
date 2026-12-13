import { createElement, type ReactElement, type ReactNode } from "react";
import { Card, Tag } from "@ui-organized/react";
import {
  blockEntryStyles,
  cx,
  type BlockEntryLayout,
  type BlockImageData,
} from "@ui-organized/blocks-core";
import { blockLink } from "../../internal/link.js";
import type { BlockLink, RenderLink } from "../../types.js";

/** What an entry card is drawn from: a post in BlogPosts, a project in Portfolio. */
export interface EntryProps {
  /** How the picture and the text are arranged. */
  layout: BlockEntryLayout;
  /** The title's heading level. */
  level: 1 | 2 | 3 | 4 | 5 | 6;
  image?: BlockImageData;
  tags?: string[];
  /** Whether the tags go over the title (a post) or under the text (a project). */
  tagsFirst: boolean;
  title: ReactNode;
  /** The excerpt or the description. */
  text?: ReactNode;
  /** Where the entry lives: its `href`, or its own `render` element. */
  link: Pick<BlockLink, "id" | "href" | "render" | "onClick">;
  renderLink?: RenderLink;
  /** What follows the text: a post's byline. */
  children?: ReactNode;
}

/** The entry's tags, each a subtle neutral Tag, as a list. */
function Tags({ tags }: { tags: string[] | undefined }): ReactNode {
  if (!tags?.length) return null;
  return (
    <ul className="block-entry__tags">
      {tags.map((tag, index) => (
        <li key={`${index}-${tag}`}>
          <Tag variant="neutral" appearance="subtle" size="sm">
            {tag}
          </Tag>
        </li>
      ))}
    </ul>
  );
}

/**
 * The entry card BlogPosts and Portfolio share: an `<article>` holding a Card
 * with the picture, the tags, the title and the text.
 *
 * With a link, the title is the link, stretched over the whole card by CSS, so
 * the card is one tab stop named by its title. The picture is lazy, and its
 * `width` and `height` hold its space until it loads.
 */
export function Entry({
  layout,
  level,
  image,
  tags,
  tagsFirst,
  title,
  text,
  link,
  renderLink,
  children,
}: EntryProps): ReactElement {
  const linked = link.href != null || link.render != null;
  return (
    <article className={blockEntryStyles({ layout, linked })}>
      <Card padding="none" className="block-entry__card">
        {image != null && (
          <div className="block-entry__media">
            <img
              className="block-entry__image"
              src={image.src}
              alt={image.alt}
              width={image.width}
              height={image.height}
              loading="lazy"
              decoding="async"
            />
          </div>
        )}
        <div className="block-entry__body">
          {tagsFirst && <Tags tags={tags} />}
          {createElement(
            `h${level}`,
            {
              className: cx(
                "block-entry__title",
                layout === "feature" ? "text-strong-heading-medium" : "text-strong-heading-small",
              ),
            },
            linked
              ? blockLink(
                  {
                    id: link.id,
                    label: title,
                    href: link.href,
                    render: link.render,
                    onClick: link.onClick,
                  },
                  renderLink,
                  { className: "block-entry__link" },
                )
              : title,
          )}
          {text != null && <p className="block-entry__text text-default-body-medium">{text}</p>}
          {!tagsFirst && <Tags tags={tags} />}
          {children}
        </div>
      </Card>
    </article>
  );
}
