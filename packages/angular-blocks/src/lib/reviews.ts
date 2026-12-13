import { Component, Directive, computed, contentChild, input } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioAvatarLabel,
  UioMeter,
  UioRatingGroup,
  UioSectionHeaderActions,
  UioTag,
} from "@ui-organized/angular";
import {
  blockReviewsStyles,
  formatReviewAverage,
  reviewDistribution,
  reviewDistributionLabel,
  reviewKey,
  reviewRatingLabel,
  reviewStars,
  type BlockAlign,
  type BlockReviewsLayout,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel, Review, ReviewSummary } from "./types";

/** Reviews' actions: buttons or links beside the heading. */
@Directive({ selector: "[uioReviewsActions]", standalone: true })
export class UioReviewsActions {}

/** Under the summary, such as a "Write a review" button. Only drawn with a `summary`. */
@Directive({ selector: "[uioReviewsAction]", standalone: true })
export class UioReviewsAction {}

/** Under the list, such as a "Show more" button or a Pagination. */
@Directive({ selector: "[uioReviewsFooter]", standalone: true })
export class UioReviewsFooter {}

/** What shows in the list's place when there are no reviews. */
@Directive({ selector: "[uioReviewsNoReviews]", standalone: true })
export class UioReviewsNoReviews {}

/**
 * What customers scored something, and what they said: a summary (the
 * average, its stars and how the scores are spread) and the reviews.
 *
 * The reviews are a list of articles, each with its author, its rating in
 * stars and in words, its date as a `<time>`, and its title as a heading one
 * level below the section's. The stars are a picture (`aria-hidden` and
 * `inert`), and the words beside them say the rating once. Each distribution
 * row is a meter named for its score. The block does no fetching, sorting or
 * averaging: the numbers come in as they are shown. The title names the
 * section, unless `aria-label` or `aria-labelledby` on the host does.
 *
 * ```html
 * <section
 *   uioReviews
 *   title="What customers say"
 *   [summary]="{ average: 4.6, count: 128, distribution: [2, 3, 9, 30, 84] }"
 *   summaryLabel="Based on 128 reviews"
 *   [reviews]="reviews"
 * ></section>
 * ```
 */
@Component({
  selector: "[uioReviews]",
  standalone: true,
  imports: [
    BlockHeading,
    NgTemplateOutlet,
    UioAvatarLabel,
    UioMeter,
    UioRatingGroup,
    UioSectionHeaderActions,
    UioTag,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-reviews__layout">
        @if (title() != null) {
          <div
            uioBlockHeading
            [size]="'lg'"
            [align]="align()"
            [eyebrow]="eyebrow()"
            [title]="title()!"
            [description]="description()"
            [headingLevel]="headingLevel()"
            [titleId]="titleId"
          >
            @if (actions()) {
              <div uioSectionHeaderActions><ng-content select="[uioReviewsActions]" /></div>
            }
          </div>
        }
        <div class="block-reviews__body">
          @if (summary(); as numbers) {
            <div class="block-reviews__summary">
              <div class="block-reviews__score">
                <p class="block-reviews__average" aria-hidden="true">{{ average() }}</p>
                <ng-container
                  [ngTemplateOutlet]="rating"
                  [ngTemplateOutletContext]="{
                    stars: stars(numbers.average),
                    words: ratingWords(average()),
                    size: 'lg',
                  }"
                />
                @if (summaryLabel() != null) {
                  <p class="block-reviews__count text-default-body-medium">{{ summaryLabel() }}</p>
                }
              </div>
              @if (rows().length > 0) {
                <ul class="block-reviews__distribution">
                  @for (row of rows(); track row.stars) {
                    <li class="block-reviews__row">
                      <span
                        class="block-reviews__row-label text-default-body-small"
                        aria-hidden="true"
                        >{{ row.label }}</span
                      >
                      <div
                        uioMeter
                        class="block-reviews__bar"
                        [size]="'sm'"
                        [value]="row.percent"
                        [aria-label]="row.label"
                      ></div>
                      <span class="block-reviews__row-count text-default-body-small">{{
                        row.count
                      }}</span>
                    </li>
                  }
                </ul>
              }
              @if (action()) {
                <div class="block-reviews__action"><ng-content select="[uioReviewsAction]" /></div>
              }
            </div>
          }
          @if (reviews().length > 0 || noReviews() || footer()) {
            <div class="block-reviews__main">
              @if (reviews().length > 0) {
                <ul class="block-reviews__list">
                  @for (entry of entries(); track entry.key) {
                    <li class="block-review">
                      <article class="block-review__article">
                        <div class="block-review__header">
                          <div
                            uioAvatarLabel
                            class="block-review__author"
                            [name]="entry.review.author.name"
                            [description]="entry.review.author.description"
                            [src]="entry.review.author.avatar"
                          ></div>
                          @if (entry.review.badge != null) {
                            <span
                              uioTag
                              class="block-review__badge"
                              [variant]="'neutral'"
                              [appearance]="'subtle'"
                              [size]="'sm'"
                              >{{ entry.review.badge }}</span
                            >
                          }
                        </div>
                        <div class="block-review__meta">
                          <ng-container
                            [ngTemplateOutlet]="rating"
                            [ngTemplateOutletContext]="{
                              stars: entry.stars,
                              words: ratingWords(entry.stars),
                              size: 'sm',
                            }"
                          />
                          @if (entry.review.date != null) {
                            <time
                              class="block-review__date text-default-body-small"
                              [attr.datetime]="entry.review.dateTime"
                              >{{ entry.review.date }}</time
                            >
                          }
                        </div>
                        @if (entry.review.title != null) {
                          @switch (reviewLevel()) {
                            @case (1) {
                              <h1 class="block-review__title text-strong-body-large">
                                {{ entry.review.title }}
                              </h1>
                            }
                            @case (2) {
                              <h2 class="block-review__title text-strong-body-large">
                                {{ entry.review.title }}
                              </h2>
                            }
                            @case (4) {
                              <h4 class="block-review__title text-strong-body-large">
                                {{ entry.review.title }}
                              </h4>
                            }
                            @case (5) {
                              <h5 class="block-review__title text-strong-body-large">
                                {{ entry.review.title }}
                              </h5>
                            }
                            @case (6) {
                              <h6 class="block-review__title text-strong-body-large">
                                {{ entry.review.title }}
                              </h6>
                            }
                            @default {
                              <h3 class="block-review__title text-strong-body-large">
                                {{ entry.review.title }}
                              </h3>
                            }
                          }
                        }
                        <div class="block-review__body text-default-body-medium">
                          <p>{{ entry.review.body }}</p>
                        </div>
                      </article>
                    </li>
                  }
                </ul>
              } @else if (noReviews()) {
                <div class="block-reviews__empty">
                  <ng-content select="[uioReviewsNoReviews]" />
                </div>
              }
              @if (footer()) {
                <div class="block-reviews__footer"><ng-content select="[uioReviewsFooter]" /></div>
              }
            </div>
          }
        </div>
      </div>
    </div>

    <!--
      A rating: RatingGroup's stars, to the nearest half, and the rating in
      words. The stars are a picture here, so they are hidden and inert (a
      read-only RatingGroup still takes focus), and the words say it once.
    -->
    <ng-template #rating let-stars="stars" let-words="words" let-size="size">
      <div class="block-reviews__rating">
        <span class="block-reviews__stars" aria-hidden="true" [attr.inert]="''">
          <div
            uioRatingGroup
            [readOnly]="true"
            [allowHalf]="true"
            [count]="max()"
            [value]="stars"
            [size]="size"
          ></div>
        </span>
        <span class="block-reviews__sr">{{ words }}</span>
      </div>
    </ng-template>
  `,
})
export class UioReviews extends TitledBlockSection {
  /** A word or two above the title naming the section's topic, such as "Reviews". */
  readonly eyebrow = input<string | undefined>(undefined);
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise.
   * Without one there's no heading, and a review's title takes its level.
   */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level; each review's title is one below it. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /**
   * The numbers over the reviews: the average, how many there are, and, with
   * `distribution`, how many gave each score, from one star up. Without it
   * there is no summary.
   */
  readonly summary = input<ReviewSummary | undefined>(undefined);
  /** The reviews, in the order to show them. */
  readonly reviews = input<readonly Review[]>([]);
  /**
   * `stacked` sets the summary over the reviews. `split` sets it beside them
   * from the `md` breakpoint. Defaults to `stacked`.
   */
  readonly layout = input<BlockReviewsLayout>("stacked");
  /** The stars in a rating, and the rows in the distribution. Defaults to 5. */
  readonly max = input(5);
  /**
   * The line under the summary's stars, such as "Based on 128 reviews". The
   * block never writes it from `summary.count`.
   */
  readonly summaryLabel = input<string | undefined>(undefined);
  /**
   * A rating in words, with `{rating}` and `{max}` standing for the numbers.
   * Defaults to "{rating} out of {max} stars".
   */
  readonly ratingLabel = input("{rating} out of {max} stars");
  /**
   * A distribution row's label and its meter's name, with `{stars}` standing
   * for the score. Defaults to "{stars} stars".
   */
  readonly distributionLabel = input("{stars} stars");
  /** Whether the heading centres or starts at the edge. Defaults to `center`. */
  readonly align = input<BlockAlign>("center");

  protected readonly actions = contentChild(UioReviewsActions);
  protected readonly action = contentChild(UioReviewsAction);
  protected readonly footer = contentChild(UioReviewsFooter);
  protected readonly noReviews = contentChild(UioReviewsNoReviews);

  /** One level under the section's title, or the section's own level without one. */
  protected readonly reviewLevel = computed(() =>
    this.title() != null ? Math.min(this.headingLevel() + 1, 6) : this.headingLevel(),
  );
  protected readonly average = computed(() => {
    const summary = this.summary();
    return summary ? formatReviewAverage(summary.average) : "";
  });
  protected readonly rows = computed(() => {
    const summary = this.summary();
    if (summary?.distribution == null) return [];
    const template = this.distributionLabel();
    return reviewDistribution(summary, this.max()).map((row) => ({
      ...row,
      label: reviewDistributionLabel(template, row.stars),
    }));
  });
  protected readonly entries = computed(() => {
    const max = this.max();
    return this.reviews().map((review) => ({
      key: reviewKey(review),
      review,
      stars: reviewStars(review.rating, max),
    }));
  });

  protected stars(rating: number): number {
    return reviewStars(rating, this.max());
  }

  protected ratingWords(rating: number | string): string {
    return reviewRatingLabel(this.ratingLabel(), rating, this.max());
  }

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockReviewsStyles({ layout: this.layout(), align: this.align() });
  }
}
