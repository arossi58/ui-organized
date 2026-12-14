import {
  Component,
  Directive,
  TemplateRef,
  computed,
  contentChild,
  inject,
  input,
  viewChildren,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioAvatarLabel,
  UioCard,
  UioCarousel,
  UioIcon,
  UioMarquee,
  UioSectionHeaderActions,
  internalGlyph as glyph,
  type CarouselSlide,
  type MarqueeItem,
} from "@ui-organized/angular";
import {
  blockGridStyles,
  blockTestimonialsStyles,
  cx,
  testimonialRating,
  testimonialStars,
  testimonialsColumns,
  type BlockAlign,
  type BlockTestimonialsColumns,
  type BlockTestimonialsVariant,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import { BlockItemView, itemViews } from "./block-item-view";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel, TestimonialItem, TestimonialItemContext } from "./types";

/** Testimonials' actions: buttons or links beside the heading. */
@Directive({ selector: "[uioTestimonialsActions]", standalone: true })
export class UioTestimonialsActions {}

/** Content under Testimonials' quotes, such as a link to every review. */
@Directive({ selector: "[uioTestimonialsFooter]", standalone: true })
export class UioTestimonialsFooter {}

/**
 * A quote's logo, usually the company's mark, drawn above the quote from the
 * item's `logo`: an `ng-template` given the item as `let-item` and its place
 * as `let-index="index"`. Only items with `logo` render it, in every copy a
 * marquee draws. Give an image an empty `alt` when `author.description`
 * already names the company.
 *
 * ```html
 * <ng-template uioTestimonialsItemLogo let-item>
 *   <img [src]="item.logo" alt="" />
 * </ng-template>
 * ```
 */
@Directive({ selector: "ng-template[uioTestimonialsItemLogo]", standalone: true })
export class UioTestimonialsItemLogo {
  readonly template = inject<TemplateRef<TestimonialItemContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: UioTestimonialsItemLogo,
    context: unknown,
  ): context is TestimonialItemContext {
    return true;
  }
}

const defaultRatingLabel = (rating: number, max: number) => `Rated ${rating} out of ${max}`;

/** A quote, with what its template needs worked out once. */
interface QuoteEntry {
  key: string;
  item: TestimonialItem;
  index: number;
  /** One per star, filled or not. Empty without a rating. */
  stars: boolean[];
  /** The rating in words. */
  rating: string;
  /** The logo template's context. */
  logo: TestimonialItemContext;
}

/**
 * A heading over what customers say: each quote with who said it, and their
 * rating if there is one.
 *
 * Each quote is a figure, its words a blockquote and its author the caption,
 * so a screen reader hears who said what. A rating's stars are decoration; the
 * rating is also written out. A marquee pauses from its button or while
 * hovered, and for readers who prefer less motion, does not move at all. The
 * title names the section, unless `aria-label` or `aria-labelledby` on the
 * host does.
 *
 * ```html
 * <section uioTestimonials title="Loved by product teams" [items]="quotes"></section>
 * ```
 */
@Component({
  selector: "[uioTestimonials]",
  standalone: true,
  imports: [
    BlockHeading,
    BlockItemView,
    NgTemplateOutlet,
    UioAvatarLabel,
    UioCard,
    UioCarousel,
    UioIcon,
    UioMarquee,
    UioSectionHeaderActions,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-testimonials__layout">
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
              <div uioSectionHeaderActions><ng-content select="[uioTestimonialsActions]" /></div>
            }
          </div>
        }
        @switch (variant()) {
          @case ("carousel") {
            <!-- One template a slide: a featured quote, or cards side by side. -->
            @for (slide of slides(); track slide.id) {
              <ng-template [uioBlockItemView]="slide.id">
                <div [class]="slideClass()">
                  @for (entry of slide.entries; track entry.key) {
                    @if (perSlide() === 1) {
                      <ng-container
                        [ngTemplateOutlet]="quote"
                        [ngTemplateOutletContext]="{ $implicit: entry, featured: true }"
                      />
                    } @else {
                      <ng-container
                        [ngTemplateOutlet]="card"
                        [ngTemplateOutletContext]="{ $implicit: entry }"
                      />
                    }
                  }
                </div>
              </ng-template>
            }
            <div
              uioCarousel
              class="block-testimonials__carousel"
              [label]="label()"
              [slides]="carouselSlides()"
              spacing="var(--spacing-space-06)"
            ></div>
          }
          @case ("marquee") {
            <!--
              One card template a quote, which the Marquee renders in every copy.
              The cards sit space-06 apart, as a slide's do, and the pause button
              is the Marquee's own, named for what it holds.
            -->
            @for (entry of entries(); track entry.key) {
              <ng-template [uioBlockItemView]="entry.key">
                <ng-container
                  [ngTemplateOutlet]="card"
                  [ngTemplateOutletContext]="{ $implicit: entry }"
                />
              </ng-template>
            }
            <div
              uioMarquee
              class="block-testimonials__marquee"
              [items]="marqueeItems()"
              [speed]="speed()"
              spacing="var(--spacing-space-06)"
              [pauseOnInteraction]="true"
              [pauseLabel]="pauseLabel()"
              [playLabel]="playLabel()"
            ></div>
          }
          @case ("featured") {
            <div class="block-testimonials__featured">
              @for (entry of entries(); track entry.key) {
                <ng-container
                  [ngTemplateOutlet]="quote"
                  [ngTemplateOutletContext]="{ $implicit: entry, featured: true }"
                />
              }
            </div>
          }
          @default {
            <ul [class]="listClass()">
              @for (entry of entries(); track entry.key) {
                <li class="block-testimonials__item">
                  <ng-container
                    [ngTemplateOutlet]="card"
                    [ngTemplateOutletContext]="{ $implicit: entry }"
                  />
                </li>
              }
            </ul>
          }
        }
        @if (footer()) {
          <div class="block-testimonials__footer">
            <ng-content select="[uioTestimonialsFooter]" />
          </div>
        }
      </div>
    </div>

    <ng-template #card let-entry>
      <div uioCard [padding]="'none'" class="block-testimonials__card">
        <ng-container
          [ngTemplateOutlet]="quote"
          [ngTemplateOutletContext]="{ $implicit: entry, featured: false }"
        />
      </div>
    </ng-template>

    <!-- One quote, as a figure: what was said, then who said it. -->
    <ng-template #quote let-entry let-featured="featured">
      <figure
        [class]="featured ? 'block-testimonial block-testimonial--featured' : 'block-testimonial'"
      >
        @if (entry.item.logo != null && itemLogo(); as logo) {
          <div class="block-testimonial__logo">
            <ng-container
              [ngTemplateOutlet]="logo.template"
              [ngTemplateOutletContext]="entry.logo"
            />
          </div>
        }
        @if (entry.item.rating != null) {
          <div class="block-testimonial__rating">
            <span class="block-testimonial__stars" aria-hidden="true">
              @for (filled of entry.stars; track $index) {
                <span
                  [class]="
                    filled
                      ? 'block-testimonial__star block-testimonial__star--filled'
                      : 'block-testimonial__star'
                  "
                  ><span uioIcon [name]="star" [size]="featured ? 24 : 20"></span
                ></span>
              }
            </span>
            <span class="block-testimonial__sr">{{ entry.rating }}</span>
          </div>
        }
        <blockquote
          [class]="
            featured
              ? 'block-testimonial__quote text-default-heading-medium'
              : 'block-testimonial__quote text-default-body-large'
          "
        >
          <p>{{ entry.item.quote }}</p>
        </blockquote>
        <figcaption class="block-testimonial__author">
          <div
            uioAvatarLabel
            [name]="entry.item.author.name"
            [description]="entry.item.author.description"
            [src]="entry.item.author.avatar"
            [size]="featured ? 'lg' : 'md'"
          ></div>
        </figcaption>
      </figure>
    </ng-template>
  `,
})
export class UioTestimonials extends TitledBlockSection {
  /** A word or two above the title naming the section's topic, such as "Testimonials". */
  readonly eyebrow = input<string | undefined>(undefined);
  /** The section's title, an `<h2>` unless `headingLevel` says otherwise. Without one there's no heading. */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The quotes, in reading order. */
  readonly items = input<readonly TestimonialItem[]>([]);
  /**
   * `grid` puts each quote in a card, in rows. `carousel` shows `perSlide` at
   * a time, with buttons and dots to move between them. `marquee` scrolls the
   * cards in one row, with a button to pause it. `featured` sets each quote
   * large, with no card, for one or two that carry the page. Defaults to `grid`.
   */
  readonly variant = input<BlockTestimonialsVariant>("grid");
  /**
   * Whether the heading, and a featured quote, centre or start at the edge.
   * Quotes in cards always start at the edge. Defaults to `center`.
   */
  readonly align = input<BlockAlign>("center");
  /**
   * The grid's columns at its widest: one at first, two from md, and three
   * from lg when set. Defaults to two for up to two quotes or for four, and
   * three otherwise.
   */
  readonly columns = input<BlockTestimonialsColumns | undefined>(undefined);
  /**
   * A carousel's quotes to a slide. One is set large, as `featured` is; two or
   * three are cards, side by side from md (three from lg) and stacked
   * narrower. Defaults to 1.
   */
  readonly perSlide = input<1 | 2 | 3>(1);
  /** The most stars a rating has. Defaults to 5. */
  readonly ratingMax = input(5);
  /**
   * The rating in words, which a screen reader hears in place of the stars.
   * Defaults to "Rated 4 out of 5".
   */
  readonly ratingLabel = input<(rating: number, max: number) => string>(defaultRatingLabel);
  /** What a screen reader calls the carousel. Defaults to "Testimonials". */
  readonly label = input("Testimonials");
  /** A marquee's speed, in pixels a second. Defaults to 30. */
  readonly speed = input(30);
  /** The marquee's pause button, while it moves. Defaults to "Pause testimonials". */
  readonly pauseLabel = input("Pause testimonials");
  /** The marquee's button, while it is paused. Defaults to "Play testimonials". */
  readonly playLabel = input("Play testimonials");

  protected readonly actions = contentChild(UioTestimonialsActions);
  protected readonly footer = contentChild(UioTestimonialsFooter);
  protected readonly itemLogo = contentChild(UioTestimonialsItemLogo);
  private readonly views = viewChildren(BlockItemView);

  protected readonly star = glyph("star");

  protected readonly entries = computed<QuoteEntry[]>(() => {
    const max = this.ratingMax();
    const label = this.ratingLabel();
    return this.items().map((item, index) => ({
      key: item.id ?? item.author.name,
      item,
      index,
      stars: item.rating != null ? testimonialStars(item.rating, max) : [],
      rating: item.rating != null ? label(testimonialRating(item.rating, max), max) : "",
      logo: { $implicit: item, index },
    }));
  });

  protected readonly listClass = computed(() =>
    cx(
      blockGridStyles({
        columns: this.columns() ?? testimonialsColumns(this.items().length),
        gap: "md",
      }),
      "block-testimonials__list",
    ),
  );

  protected readonly slideClass = computed(() =>
    cx("block-testimonials__slide", `block-testimonials__slide--${this.perSlide()}`),
  );

  /** The quotes in groups of `perSlide`, each slide keyed by its quotes' keys. */
  protected readonly slides = computed(() => {
    const entries = this.entries();
    const perSlide = this.perSlide();
    const slides: { id: string; entries: QuoteEntry[] }[] = [];
    for (let start = 0; start < entries.length; start += perSlide) {
      const group = entries.slice(start, start + perSlide);
      slides.push({ id: group.map((entry) => entry.key).join("|"), entries: group });
    }
    return slides;
  });

  protected readonly carouselSlides = computed<CarouselSlide[]>(() => {
    const templates = itemViews(this.views);
    return this.slides().map((slide) => ({ id: slide.id, content: templates.get(slide.id) }));
  });

  protected readonly marqueeItems = computed<MarqueeItem[]>(() => {
    const templates = itemViews(this.views);
    return this.entries().map((entry) => ({ id: entry.key, content: templates.get(entry.key) }));
  });

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockTestimonialsStyles({ variant: this.variant(), align: this.align() });
  }
}
