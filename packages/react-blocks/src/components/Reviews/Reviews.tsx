import { createElement, forwardRef, useId, version } from "react";
import { AvatarLabel, Meter, RatingGroup, SectionHeader, Tag } from "@ui-organized/react";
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
import { Section } from "../Section/Section.js";
import type { ReviewsProps } from "./Reviews.types.js";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * `inert` on the stars. React 19 knows the attribute as a boolean; 18 does
 * not, and passes it through as a string, where an empty one is the attribute
 * being present.
 */
const INERT = (Number.parseInt(version, 10) >= 19 ? { inert: true } : { inert: "" }) as object;

/**
 * A rating: RatingGroup's stars, to the nearest half, and the rating in
 * words. The stars are a picture here, so they are `aria-hidden` and `inert`
 * (a read-only RatingGroup still takes focus), and the words say it once.
 */
function Rating({
  rating,
  max,
  label,
  size,
}: {
  rating: number;
  max: number;
  label: string;
  size: "sm" | "lg";
}) {
  return (
    <div className="block-reviews__rating">
      <span className="block-reviews__stars" aria-hidden="true" {...INERT}>
        <RatingGroup readOnly allowHalf count={max} value={reviewStars(rating, max)} size={size} />
      </span>
      <span className="block-reviews__sr">{label}</span>
    </div>
  );
}

/**
 * What customers scored something, and what they said: a summary (the
 * average, its stars and how the scores are spread) and the reviews.
 *
 * The reviews are a list of articles, each with its author, its rating in
 * stars and in words, its date as a `<time>`, and its title as a heading one
 * level below the section's. Each distribution row is a meter named for its
 * score. The block does no fetching, sorting or averaging: the numbers come
 * in as they are shown.
 */
export const Reviews = forwardRef<HTMLElement, ReviewsProps>(function Reviews(
  {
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
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const hasTitle = title != null;
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  const reviewLevel = (hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel) as Level;
  const average = summary ? formatReviewAverage(summary.average) : "";
  const rows = summary?.distribution != null ? reviewDistribution(summary, max) : [];
  // The list's column is drawn only when something goes in it.
  const hasMain = reviews.length > 0 || noReviews != null || footer != null;

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockReviewsStyles({ layout, align }), className)}
    >
      <div className="block-reviews__layout">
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
        <div className="block-reviews__body">
          {summary != null && (
            <div className="block-reviews__summary">
              <div className="block-reviews__score">
                <p className="block-reviews__average" aria-hidden="true">
                  {average}
                </p>
                <Rating
                  rating={summary.average}
                  max={max}
                  label={reviewRatingLabel(ratingLabel, average, max)}
                  size="lg"
                />
                {summaryLabel != null && (
                  <p className="block-reviews__count text-default-body-medium">{summaryLabel}</p>
                )}
              </div>
              {rows.length > 0 && (
                <ul className="block-reviews__distribution">
                  {rows.map((row) => {
                    const label = reviewDistributionLabel(distributionLabel, row.stars);
                    return (
                      <li key={row.stars} className="block-reviews__row">
                        <span
                          className="block-reviews__row-label text-default-body-small"
                          aria-hidden="true"
                        >
                          {label}
                        </span>
                        <Meter
                          className="block-reviews__bar"
                          size="sm"
                          value={row.percent}
                          aria-label={label}
                        />
                        <span className="block-reviews__row-count text-default-body-small">
                          {row.count}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
              {action != null && <div className="block-reviews__action">{action}</div>}
            </div>
          )}
          {hasMain && (
            <div className="block-reviews__main">
              {reviews.length > 0 ? (
                <ul className="block-reviews__list">
                  {reviews.map((review) => (
                    <li key={reviewKey(review)} className="block-review">
                      <article className="block-review__article">
                        <div className="block-review__header">
                          <AvatarLabel
                            className="block-review__author"
                            name={review.author.name}
                            description={review.author.description}
                            src={review.author.avatar}
                          />
                          {review.badge != null && (
                            <Tag
                              className="block-review__badge"
                              variant="neutral"
                              appearance="subtle"
                              size="sm"
                            >
                              {review.badge}
                            </Tag>
                          )}
                        </div>
                        <div className="block-review__meta">
                          <Rating
                            rating={review.rating}
                            max={max}
                            label={reviewRatingLabel(
                              ratingLabel,
                              reviewStars(review.rating, max),
                              max,
                            )}
                            size="sm"
                          />
                          {review.date != null && (
                            <time
                              className="block-review__date text-default-body-small"
                              dateTime={review.dateTime}
                            >
                              {review.date}
                            </time>
                          )}
                        </div>
                        {review.title != null &&
                          createElement(
                            `h${reviewLevel}`,
                            { className: "block-review__title text-strong-body-large" },
                            review.title,
                          )}
                        <div className="block-review__body text-default-body-medium">
                          {typeof review.body === "string" ? <p>{review.body}</p> : review.body}
                        </div>
                      </article>
                    </li>
                  ))}
                </ul>
              ) : (
                noReviews != null && <div className="block-reviews__empty">{noReviews}</div>
              )}
              {footer != null && <div className="block-reviews__footer">{footer}</div>}
            </div>
          )}
        </div>
      </div>
    </Section>
  );
});
