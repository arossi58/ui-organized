<!--
  What customers scored something, and what they said: a summary (the average,
  its stars and how the scores are spread) and the reviews.

  The reviews are a list of articles, each with its author, its rating in
  stars and in words, its date as a `<time>`, and its title as a heading one
  level below the section's. Each distribution row is a meter named for its
  score. The block does no fetching, sorting or averaging: the numbers come in
  as they are shown. React's Reviews renders the same markup.
-->
<script lang="ts">
  import { AvatarLabel, Meter, RatingGroup, Tag } from "@ui-organized/svelte";
  import {
    blockReviewsStyles,
    cx,
    formatReviewAverage,
    reviewDistribution,
    reviewDistributionLabel,
    reviewKey,
    reviewRatingLabel,
    reviewStars,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import Section from "../Section/Section.svelte";
  import type { ReviewsProps } from "../../types.js";

  let {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    summary,
    reviews,
    layout = "stacked",
    max = 5,
    summaryLabel,
    ratingLabel = "{rating} out of {max} stars",
    distributionLabel = "{stars} stars",
    action,
    footer,
    noReviews,
    align = "center",
    class: className,
    ...rest
  }: ReviewsProps = $props();

  const titleId = $props.id();
  const hasTitle = $derived(title != null);
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  // One level under the section's title, or the section's own level without one.
  const reviewLevel = $derived(hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel);
  const average = $derived(summary ? formatReviewAverage(summary.average) : "");
  const rows = $derived(summary?.distribution != null ? reviewDistribution(summary, max) : []);
  // The list's column is drawn only when something goes in it.
  const hasMain = $derived(reviews.length > 0 || noReviews != null || footer != null);
</script>

<!--
  A rating: RatingGroup's stars, to the nearest half, and the rating in words.
  The stars are a picture here, so they are `aria-hidden` and `inert` (a
  read-only RatingGroup still takes focus), and the words say it once.
-->
{#snippet stars(rating: number, label: string, size: "sm" | "lg")}
  <div class="block-reviews__rating">
    <span class="block-reviews__stars" aria-hidden="true" inert>
      <RatingGroup readOnly allowHalf count={max} value={reviewStars(rating, max)} {size} />
    </span>
    <span class="block-reviews__sr">{label}</span>
  </div>
{/snippet}

<Section
  aria-labelledby={hasTitle && !named ? titleId : undefined}
  {...rest}
  class={cx(blockReviewsStyles({ layout, align }), className)}
>
  <div class="block-reviews__layout">
    {#if title != null}
      <BlockHeader {titleId} {align} {eyebrow} {title} {description} {actions} {headingLevel} />
    {/if}
    <div class="block-reviews__body">
      {#if summary != null}
        <div class="block-reviews__summary">
          <div class="block-reviews__score">
            <p class="block-reviews__average" aria-hidden="true">{average}</p>
            {@render stars(summary.average, reviewRatingLabel(ratingLabel, average, max), "lg")}
            {#if summaryLabel != null}
              <p class="block-reviews__count text-default-body-medium">{summaryLabel}</p>
            {/if}
          </div>
          {#if rows.length > 0}
            <ul class="block-reviews__distribution">
              {#each rows as row (row.stars)}
                {@const label = reviewDistributionLabel(distributionLabel, row.stars)}
                <li class="block-reviews__row">
                  <span class="block-reviews__row-label text-default-body-small" aria-hidden="true">
                    {label}
                  </span>
                  <Meter class="block-reviews__bar" size="sm" value={row.percent} aria-label={label} />
                  <span class="block-reviews__row-count text-default-body-small">{row.count}</span>
                </li>
              {/each}
            </ul>
          {/if}
          {#if action}
            <div class="block-reviews__action">{@render action()}</div>
          {/if}
        </div>
      {/if}
      {#if hasMain}
        <div class="block-reviews__main">
          {#if reviews.length > 0}
            <ul class="block-reviews__list">
              {#each reviews as review (reviewKey(review))}
                <li class="block-review">
                  <article class="block-review__article">
                    <div class="block-review__header">
                      <AvatarLabel
                        class="block-review__author"
                        name={review.author.name}
                        description={review.author.description}
                        src={review.author.avatar}
                      />
                      {#if review.badge != null}
                        <Tag
                          class="block-review__badge"
                          variant="neutral"
                          appearance="subtle"
                          size="sm"
                        >
                          {review.badge}
                        </Tag>
                      {/if}
                    </div>
                    <div class="block-review__meta">
                      {@render stars(
                        review.rating,
                        reviewRatingLabel(ratingLabel, reviewStars(review.rating, max), max),
                        "sm",
                      )}
                      {#if review.date != null}
                        <time
                          class="block-review__date text-default-body-small"
                          datetime={review.dateTime}
                        >
                          {review.date}
                        </time>
                      {/if}
                    </div>
                    {#if review.title != null}
                      <svelte:element
                        this={`h${reviewLevel}`}
                        class="block-review__title text-strong-body-large"
                      >
                        {review.title}
                      </svelte:element>
                    {/if}
                    <div class="block-review__body text-default-body-medium">
                      <p>{review.body}</p>
                    </div>
                  </article>
                </li>
              {/each}
            </ul>
          {:else if noReviews}
            <div class="block-reviews__empty">{@render noReviews()}</div>
          {/if}
          {#if footer}
            <div class="block-reviews__footer">{@render footer()}</div>
          {/if}
        </div>
      {/if}
    </div>
  </div>
</Section>
