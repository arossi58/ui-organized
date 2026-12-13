import { forwardRef, useId, type ReactNode } from "react";
import { AvatarLabel, SectionHeader } from "@ui-organized/react";
import {
  blockBlogPostsStyles,
  blockGridStyles,
  blogPostKey,
  blogPostLayout,
  blogPostsColumns,
  cx,
} from "@ui-organized/blocks-core";
import { Section } from "../Section/Section.js";
import { Entry } from "./Entry.js";
import type { BlogPost, BlogPostsProps } from "./BlogPosts.types.js";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * A post's byline: who wrote it, then when, then a short fact such as how long
 * it takes to read. The date is a `<time>` when the post gives the machine's
 * form of it, and plain text otherwise.
 */
function Byline({ post }: { post: BlogPost }): ReactNode {
  const { author, date, dateTime, detail } = post;
  if (author == null && date == null && detail == null) return null;
  return (
    <div className="block-entry__meta">
      {author != null && (
        <AvatarLabel
          className="block-entry__author"
          size="sm"
          name={author.name}
          description={author.description}
          src={author.avatar}
        />
      )}
      {(date != null || detail != null) && (
        <p className="block-entry__facts text-default-body-small">
          {date != null &&
            (dateTime != null ? (
              <time className="block-entry__date" dateTime={dateTime}>
                {date}
              </time>
            ) : (
              <span className="block-entry__date">{date}</span>
            ))}
          {detail != null && <span className="block-entry__detail">{detail}</span>}
        </p>
      )}
    </div>
  );
}

/**
 * A heading over a list of posts: equal cards, a row each, or the first post
 * large over the rest.
 *
 * The posts are a list, so a screen reader hears how many there are, and each
 * is an article whose title is a heading one level below the section's. A post
 * with a link is one link, its title, stretched over the whole card. The block
 * shows the posts it is given: it doesn't fetch, sort, page or filter them.
 */
export const BlogPosts = forwardRef<HTMLElement, BlogPostsProps>(function BlogPosts(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    posts,
    variant = "grid",
    columns,
    align = "start",
    noPosts,
    footer,
    renderLink,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const hasTitle = title != null;
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  // One level under the section's title, or the section's own level without one.
  const postLevel = (hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel) as Level;

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockBlogPostsStyles({ variant, align }), className)}
    >
      <div className="block-blog-posts__layout">
        {hasTitle && (
          <SectionHeader
            size="lg"
            align={align}
            eyebrow={eyebrow}
            title={<span id={titleId}>{title}</span>}
            description={description}
            actions={actions}
            headingLevel={headingLevel}
          />
        )}
        {posts.length > 0 ? (
          <ul
            className={cx(
              variant !== "list" &&
                blockGridStyles({ columns: blogPostsColumns(columns), gap: "md" }),
              "block-blog-posts__list",
            )}
          >
            {posts.map((post, index) => {
              const layout = blogPostLayout(variant, index);
              return (
                <li
                  key={blogPostKey(post, index)}
                  className={cx(
                    "block-blog-posts__item",
                    layout === "feature" && "block-blog-posts__item--featured",
                  )}
                >
                  <Entry
                    layout={layout}
                    level={postLevel}
                    image={post.image}
                    tags={post.tags}
                    tagsFirst
                    title={post.title}
                    text={post.excerpt}
                    link={post}
                    renderLink={renderLink}
                  >
                    <Byline post={post} />
                  </Entry>
                </li>
              );
            })}
          </ul>
        ) : (
          noPosts != null && <div className="block-blog-posts__empty">{noPosts}</div>
        )}
        {footer != null && <div className="block-blog-posts__footer">{footer}</div>}
      </div>
    </Section>
  );
});
