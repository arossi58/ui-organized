<!--
  A heading over a list of posts: equal cards, a row each, or the first post
  large over the rest.

  The posts are a list, so a screen reader hears how many there are, and each
  is an article whose title is a heading one level below the section's. A post
  with a link is one link, its title, stretched over the whole card. The block
  shows the posts it is given: it doesn't fetch, sort, page or filter them.
  React's BlogPosts renders the same markup.
-->
<script lang="ts">
  import { AvatarLabel } from "@ui-organized/svelte";
  import {
    blockBlogPostsStyles,
    blockGridStyles,
    blogPostKey,
    blogPostLayout,
    blogPostsColumns,
    cx,
  } from "@ui-organized/blocks-core";
  import BlockEntry from "../../internal/BlockEntry.svelte";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import Section from "../Section/Section.svelte";
  import type { BlogPost, BlogPostsProps } from "../../types.js";

  let {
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
    link,
    class: className,
    ...rest
  }: BlogPostsProps = $props();

  const titleId = $props.id();
  const hasTitle = $derived(title != null);
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  // One level under the section's title, or the section's own level without one.
  const postLevel = $derived(hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel);
</script>

<!--
  A post's byline: who wrote it, then when, then a short fact such as how long
  it takes to read. The date is a `<time>` when the post gives the machine's
  form of it, and plain text otherwise.
-->
{#snippet byline(post: BlogPost)}
  {#if post.author != null || post.date != null || post.detail != null}
    <div class="block-entry__meta">
      {#if post.author != null}
        <AvatarLabel
          class="block-entry__author"
          size="sm"
          name={post.author.name}
          description={post.author.description}
          src={post.author.avatar}
        />
      {/if}
      {#if post.date != null || post.detail != null}
        <p class="block-entry__facts text-default-body-small">
          {#if post.date != null}
            {#if post.dateTime != null}
              <time class="block-entry__date" datetime={post.dateTime}>{post.date}</time>
            {:else}
              <span class="block-entry__date">{post.date}</span>
            {/if}
          {/if}
          {#if post.detail != null}
            <span class="block-entry__detail">{post.detail}</span>
          {/if}
        </p>
      {/if}
    </div>
  {/if}
{/snippet}

<Section
  aria-labelledby={hasTitle && !named ? titleId : undefined}
  {...rest}
  class={cx(blockBlogPostsStyles({ variant, align }), className)}
>
  <div class="block-blog-posts__layout">
    {#if title != null}
      <BlockHeader {titleId} {align} {eyebrow} {title} {description} {actions} {headingLevel} />
    {/if}
    {#if posts.length > 0}
      <ul
        class={cx(
          variant !== "list" && blockGridStyles({ columns: blogPostsColumns(columns), gap: "md" }),
          "block-blog-posts__list",
        )}
      >
        {#each posts as post, index (blogPostKey(post, index))}
          {@const layout = blogPostLayout(variant, index)}
          <li
            class={cx(
              "block-blog-posts__item",
              layout === "feature" && "block-blog-posts__item--featured",
            )}
          >
            <BlockEntry
              {layout}
              level={postLevel}
              image={post.image}
              tags={post.tags}
              tagsFirst
              title={post.title}
              text={post.excerpt}
              link={post}
              render={link}
            >
              {@render byline(post)}
            </BlockEntry>
          </li>
        {/each}
      </ul>
    {:else if noPosts}
      <div class="block-blog-posts__empty">{@render noPosts()}</div>
    {/if}
    {#if footer}
      <div class="block-blog-posts__footer">{@render footer()}</div>
    {/if}
  </div>
</Section>
