import { createElement, forwardRef, useId } from "react";
import { blockHeroStyles, cx } from "@ui-organized/blocks-core";
import { Section } from "../Section/Section.js";
import type { HeroProps } from "./Hero.types.js";

/**
 * The top of a page: its title, a badge, a lead, the main actions and a
 * picture of the product.
 *
 * The text comes first in the document at every alignment, so the title is
 * the first thing a screen reader meets.
 */
export const Hero = forwardRef<HTMLElement, HeroProps>(function Hero(
  {
    title,
    description,
    badge,
    actions,
    media,
    align = "center",
    headingLevel = 1,
    padding = "lg",
    className,
    children,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  return (
    <Section
      ref={ref}
      aria-labelledby={named ? undefined : titleId}
      padding={padding}
      {...props}
      className={cx(blockHeroStyles({ align }), className)}
    >
      <div className="block-hero__layout">
        <div className="block-hero__body">
          <div className="block-hero__heading">
            {badge != null && <div className="block-hero__badge">{badge}</div>}
            {createElement(
              `h${headingLevel}`,
              { id: titleId, className: "block-hero__title text-strong-display-medium" },
              title,
            )}
            {description != null && (
              <p className="block-hero__description text-default-body-large">{description}</p>
            )}
          </div>
          {actions != null && <div className="block-hero__actions">{actions}</div>}
          {children != null && <div className="block-hero__content">{children}</div>}
        </div>
        {media != null && <div className="block-hero__media">{media}</div>}
      </div>
    </Section>
  );
});
