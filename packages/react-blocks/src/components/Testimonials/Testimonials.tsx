import { forwardRef, useId, useState } from "react";
import {
  AvatarLabel,
  Button,
  Card,
  Carousel,
  Icon,
  internalGlyph as glyph,
  Marquee,
  SectionHeader,
} from "@ui-organized/react";
import {
  blockGridStyles,
  blockTestimonialsStyles,
  cx,
  testimonialRating,
  testimonialsColumns,
  testimonialStars,
} from "@ui-organized/blocks-core";
import { Section } from "../Section/Section.js";
import type { TestimonialItem, TestimonialsProps } from "./Testimonials.types.js";

const defaultRatingLabel = (rating: number, max: number) => `Rated ${rating} out of ${max}`;

const key = (item: TestimonialItem) => item.id ?? item.author.name;

interface QuoteProps {
  item: TestimonialItem;
  featured?: boolean;
  ratingMax: number;
  ratingLabel: (rating: number, max: number) => string;
}

/** One quote, as a figure: what was said, then who said it. */
function Quote({ item, featured, ratingMax, ratingLabel }: QuoteProps) {
  const { quote, author, rating, logo } = item;
  return (
    <figure className={cx("block-testimonial", featured && "block-testimonial--featured")}>
      {logo != null && <div className="block-testimonial__logo">{logo}</div>}
      {rating != null && (
        <div className="block-testimonial__rating">
          <span className="block-testimonial__stars" aria-hidden="true">
            {testimonialStars(rating, ratingMax).map((filled, index) => (
              <span
                key={index}
                className={cx(
                  "block-testimonial__star",
                  filled && "block-testimonial__star--filled",
                )}
              >
                <Icon name={glyph("star")} size={featured ? 24 : 20} />
              </span>
            ))}
          </span>
          <span className="block-testimonial__sr">
            {ratingLabel(testimonialRating(rating, ratingMax), ratingMax)}
          </span>
        </div>
      )}
      <blockquote
        className={cx(
          "block-testimonial__quote",
          featured ? "text-default-heading-medium" : "text-default-body-large",
        )}
      >
        {typeof quote === "string" ? <p>{quote}</p> : quote}
      </blockquote>
      <figcaption className="block-testimonial__author">
        <AvatarLabel
          name={author.name}
          description={author.description}
          src={author.avatar}
          size={featured ? "lg" : "md"}
        />
      </figcaption>
    </figure>
  );
}

/**
 * A heading over what customers say: each quote with who said it, and their
 * rating if there is one.
 *
 * Each quote is a figure, its words a blockquote and its author the caption,
 * so a screen reader hears who said what. A rating's stars are decoration; the
 * rating is also written out. A marquee pauses from its button or while
 * hovered, and for readers who prefer less motion, does not move at all.
 */
export const Testimonials = forwardRef<HTMLElement, TestimonialsProps>(function Testimonials(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    items,
    variant = "grid",
    align = "center",
    columns,
    perSlide = 1,
    ratingMax = 5,
    ratingLabel = defaultRatingLabel,
    label = "Testimonials",
    speed = 30,
    pauseLabel = "Pause testimonials",
    playLabel = "Play testimonials",
    footer,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const [paused, setPaused] = useState(false);
  const hasTitle = title != null;
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  const quote = { ratingMax, ratingLabel };
  const card = (item: TestimonialItem) => (
    <Card key={key(item)} padding="none" className="block-testimonials__card">
      <Quote item={item} {...quote} />
    </Card>
  );

  let body;
  if (variant === "carousel") {
    const slides = [];
    for (let start = 0; start < items.length; start += perSlide) {
      const group = items.slice(start, start + perSlide);
      slides.push({
        id: group.map(key).join("|"),
        content: (
          <div
            className={cx("block-testimonials__slide", `block-testimonials__slide--${perSlide}`)}
          >
            {perSlide === 1
              ? group.map((item) => <Quote key={key(item)} item={item} featured {...quote} />)
              : group.map(card)}
          </div>
        ),
      });
    }
    body = (
      <Carousel
        className="block-testimonials__carousel"
        label={label}
        slides={slides}
        spacing="var(--spacing-space-06)"
      />
    );
  } else if (variant === "marquee") {
    body = (
      <div className="block-testimonials__track" data-paused={paused ? "" : undefined}>
        <div className="block-testimonials__controls">
          <Button
            intent="secondary"
            size="sm"
            icon={glyph(paused ? "play" : "pause")}
            aria-label={paused ? playLabel : pauseLabel}
            onClick={() => setPaused((was) => !was)}
          />
        </div>
        {/* Marquee sets its items twice `spacing` apart: the gap, plus half
            of it on each side of every item. So the cards sit space-06 apart,
            as a slide's do. */}
        <Marquee
          className="block-testimonials__marquee"
          items={items.map((item) => ({ id: key(item), content: card(item) }))}
          speed={speed}
          spacing="var(--spacing-space-03)"
          pauseOnInteraction
        />
      </div>
    );
  } else if (variant === "featured") {
    body = (
      <div className="block-testimonials__featured">
        {items.map((item) => (
          <Quote key={key(item)} item={item} featured {...quote} />
        ))}
      </div>
    );
  } else {
    body = (
      <ul
        className={cx(
          blockGridStyles({ columns: columns ?? testimonialsColumns(items.length), gap: "md" }),
          "block-testimonials__list",
        )}
      >
        {items.map((item) => (
          <li key={key(item)} className="block-testimonials__item">
            {card(item)}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockTestimonialsStyles({ variant, align }), className)}
    >
      <div className="block-testimonials__layout">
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
        {body}
        {footer != null && <div className="block-testimonials__footer">{footer}</div>}
      </div>
    </Section>
  );
});
