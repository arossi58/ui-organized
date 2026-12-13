<!--
  A heading over a product's releases, newest first: each an article with its
  version, date, a headline and what changed.

  Each release takes its `id` (or its version) as its element's id, and its
  version is a heading holding a link to that anchor, so `/changelog#6.4.0`
  lands on it and a reader can copy the link. The date is a `<time>`. A
  release's changes are gathered by kind under a Tag each, or kept in the
  order given with a Tag a line. The block sorts, dates and fetches nothing.
  React's Changelog renders the same markup.
-->
<script lang="ts" generics="Release extends ChangelogRelease">
  import { internalGlyph as glyph, Tag } from "@ui-organized/svelte";
  import {
    CHANGELOG_CHANGE_LABELS,
    CHANGELOG_CHANGE_VARIANTS,
    blockChangelogStyles,
    changelogReleaseId,
    cx,
    groupChangelogChanges,
    type BlockChangelogChangeType,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import Section from "../Section/Section.svelte";
  import type { ChangelogChange, ChangelogProps, ChangelogRelease } from "../../types.js";

  let {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    releases,
    variant = "rail",
    changeLabels,
    groupChanges = true,
    changeLinkLabel = "View change",
    itemContent,
    footer,
    align = "start",
    link,
    class: className,
    ...rest
  }: ChangelogProps<Release> = $props();

  const titleId = $props.id();
  const hasTitle = $derived(title != null);
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  // One level under the section's title, or the section's own level without one.
  const versionLevel = $derived(hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel);
</script>

<!-- The Tag that names a kind of change. A change with no kind, or one outside the vocabulary, has none. -->
{#snippet kind(type: BlockChangelogChangeType | undefined)}
  {#if type != null && type in CHANGELOG_CHANGE_LABELS}
    <Tag
      class="block-changelog__kind"
      variant={CHANGELOG_CHANGE_VARIANTS[type]}
      appearance="subtle"
      size="sm"
    >
      {changeLabels?.[type] ?? CHANGELOG_CHANGE_LABELS[type]}
    </Tag>
  {/if}
{/snippet}

<!-- A change's text, then its link as an icon named for the change. -->
{#snippet line(change: ChangelogChange)}
  <span class="block-changelog__change-text">{change.text}</span>
  {#if change.href != null}
    <BlockLinkButton
      link={{ label: "", href: change.href }}
      render={link}
      intent="ghost"
      size="sm"
      icon={glyph("arrow-up")}
      class="block-changelog__change-link"
      aria-label={`${changeLinkLabel}: ${change.text}`}
    />
  {/if}
{/snippet}

{#snippet changesOf(changes: ChangelogChange[] | undefined)}
  {#if changes != null && changes.length > 0}
    {#if !groupChanges}
      <ul
        class="block-changelog__changes block-changelog__changes--flat text-default-body-medium"
      >
        {#each changes as change, index (index)}
          <li class="block-changelog__change">
            {@render kind(change.type)}
            <span class="block-changelog__change-main">{@render line(change)}</span>
          </li>
        {/each}
      </ul>
    {:else}
      <ul class="block-changelog__groups">
        {#each groupChangelogChanges(changes) as group (group.type ?? "")}
          <li class="block-changelog__group">
            {@render kind(group.type)}
            <ul class="block-changelog__changes text-default-body-medium">
              {#each group.changes as change, index (index)}
                <li class="block-changelog__change">{@render line(change)}</li>
              {/each}
            </ul>
          </li>
        {/each}
      </ul>
    {/if}
  {/if}
{/snippet}

<Section
  aria-labelledby={hasTitle && !named ? titleId : undefined}
  {...rest}
  class={cx(blockChangelogStyles({ variant, align }), className)}
>
  <div class="block-changelog__layout">
    {#if title != null}
      <BlockHeader {titleId} {align} {eyebrow} {title} {description} {actions} {headingLevel} />
    {/if}
    <ol class="block-changelog__list">
      {#each releases as release, index (changelogReleaseId(release))}
        {@const id = changelogReleaseId(release)}
        <li class="block-changelog__item">
          <article {id} class="block-changelog__release">
            <div class="block-changelog__meta">
              <svelte:element
                this={`h${versionLevel}`}
                class="block-changelog__version text-strong-heading-small"
              >
                <a class="block-changelog__anchor" href={`#${id}`}>{release.version}</a>
              </svelte:element>
              {#if release.badge != null}
                <Tag class="block-changelog__badge" variant="brand" appearance="subtle" size="sm">
                  {release.badge}
                </Tag>
              {/if}
              {#if release.date != null}
                <time
                  class="block-changelog__date text-default-body-small"
                  datetime={release.dateTime}
                >
                  {release.date}
                </time>
              {/if}
            </div>
            <div class="block-changelog__body">
              {#if release.title != null}
                <p class="block-changelog__title text-strong-body-large">{release.title}</p>
              {/if}
              {#if release.summary != null}
                <p class="block-changelog__summary text-default-body-medium">{release.summary}</p>
              {/if}
              {#if release.content != null && itemContent}
                <div class="block-changelog__content">{@render itemContent(release, index)}</div>
              {/if}
              {@render changesOf(release.changes)}
            </div>
          </article>
        </li>
      {/each}
    </ol>
    {#if footer}
      <div class="block-changelog__footer">{@render footer()}</div>
    {/if}
  </div>
</Section>
