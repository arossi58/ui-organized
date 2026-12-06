import { Carousel as ArkCarousel, useCarouselContext } from "@ark-ui/react";
import { clsx } from "clsx";
import { useEffect, useRef, type RefObject } from "react";
import { Button } from "../Button/index.js";
import { carouselStyles, keepCarouselOnPage } from "@ui-organized/core";
import type { CarouselProps } from "./Carousel.types.js";
import "@ui-organized/core/components/Carousel/Carousel.css";
import { glyph } from "../../icons/glyph.js";

/**
 * Default gap between slides.
 *
 * zag resolves `spacing` into `--slide-spacing` at runtime and never sees the
 * token, but the *authored* default is still a token — so the gap is themed even
 * though the value zag computes from it is not.
 */
const DEFAULT_SPACING = "var(--spacing-space-04)";

/**
 * Puts the strip back on its page when a scroll ends between two, which zag
 * 1.49 leaves undone after a resize mid-scroll. See `keepCarouselOnPage`.
 */
function StayOnPage({
  strip,
  horizontal,
}: {
  strip: RefObject<HTMLDivElement | null>;
  horizontal: boolean;
}) {
  const carousel = useCarouselContext();
  const latest = useRef({ carousel, horizontal });
  useEffect(() => {
    latest.current = { carousel, horizontal };
  });
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    return keepCarouselOnPage(el, {
      snapPoint: () => latest.current.carousel.pageSnapPoints[latest.current.carousel.page],
      horizontal: () => latest.current.horizontal,
    });
  }, [strip]);
  return null;
}

export function Carousel({
  slides,
  label,
  page,
  defaultPage,
  onPageChange,
  slidesPerPage,
  spacing = DEFAULT_SPACING,
  loop,
  autoplay,
  orientation = "horizontal",
  size = "md",
  variant = "default",
  showIndicators = true,
  className,
}: CarouselProps) {
  const strip = useRef<HTMLDivElement>(null);
  return (
    <ArkCarousel.Root
      className={clsx(carouselStyles({ size, variant }), className)}
      // `slideCount` is required by the machine and derived here, never exposed:
      // a count out of step with `slides` desyncs the snap points silently.
      slideCount={slides.length}
      page={page}
      defaultPage={defaultPage}
      onPageChange={onPageChange && ((details) => onPageChange(details.page))}
      slidesPerPage={slidesPerPage}
      spacing={spacing}
      loop={loop}
      autoplay={autoplay}
      orientation={orientation}
      aria-label={label}
    >
      <StayOnPage strip={strip} horizontal={orientation !== "vertical"} />
      <ArkCarousel.ItemGroup ref={strip} className="carousel__items">
        {slides.map((slide, index) => (
          <ArkCarousel.Item key={slide.id} index={index} className="carousel__item">
            {slide.content}
          </ArkCarousel.Item>
        ))}
      </ArkCarousel.ItemGroup>

      <ArkCarousel.Control className="carousel__control">
        {variant !== "minimal" && (
          <ArkCarousel.PrevTrigger asChild>
            <Button intent="ghost" size={size} icon={glyph("chevron-left")} aria-label="Previous slide" />
          </ArkCarousel.PrevTrigger>
        )}

        {showIndicators && (
          <ArkCarousel.IndicatorGroup className="carousel__indicators">
            {slides.map((slide, index) => (
              <ArkCarousel.Indicator
                key={slide.id}
                index={index}
                className="carousel__indicator"
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </ArkCarousel.IndicatorGroup>
        )}

        {variant !== "minimal" && (
          <ArkCarousel.NextTrigger asChild>
            <Button intent="ghost" size={size} icon={glyph("chevron-right")} aria-label="Next slide" />
          </ArkCarousel.NextTrigger>
        )}
      </ArkCarousel.Control>
    </ArkCarousel.Root>
  );
}
