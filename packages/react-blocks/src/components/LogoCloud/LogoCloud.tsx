import { forwardRef, useId } from "react";
import { Marquee } from "@ui-organized/react";
import { blockLogoCloudStyles, cx, logoCloudColumns } from "@ui-organized/blocks-core";
import { Section } from "../Section/Section.js";
import { blockLink } from "../../internal/link.js";
import type { LogoCloudItem, LogoCloudProps } from "./LogoCloud.types.js";

/** The logo as a picture with a name, whatever it is drawn with. */
function Mark({ name, logo }: LogoCloudItem) {
  return (
    <span className="block-logo-cloud__logo" role="img" aria-label={name}>
      {logo}
    </span>
  );
}

/**
 * The names a product is known by, as a row of logos under or beside a line
 * that says who they are.
 *
 * Each logo is a picture named by its `name`, so a screen reader hears the
 * names, not the file names. In a grid they are a list, and a logo with an
 * `href` is a link.
 */
export const LogoCloud = forwardRef<HTMLElement, LogoCloudProps>(function LogoCloud(
  {
    title,
    headingLevel = 2,
    logos,
    variant = "grid",
    align = "center",
    columns,
    speed,
    renderLink,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const hasTitle = title != null;
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  const Title = `h${headingLevel}` as const;
  const key = (logo: LogoCloudItem) => logo.id ?? logo.name;

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockLogoCloudStyles({ variant, align }), className)}
    >
      <div className="block-logo-cloud__layout">
        {hasTitle && (
          <Title id={titleId} className="block-logo-cloud__title text-emphasis-body-large">
            {title}
          </Title>
        )}
        {variant === "marquee" ? (
          // Marquee sets its items twice `spacing` apart: the gap, plus half of
          // it on each side of every item. So the logos sit four space-06
          // steps apart, about as far as a grid's are at its widest.
          <Marquee
            className="block-logo-cloud__marquee"
            items={logos.map((logo) => ({ id: key(logo), content: <Mark {...logo} /> }))}
            speed={speed}
            spacing="calc(var(--spacing-space-06) * 2)"
            pauseOnInteraction
          />
        ) : (
          <ul
            className={cx(
              "block-logo-cloud__list",
              `block-logo-cloud__list--cols-${columns ?? logoCloudColumns(logos.length)}`,
            )}
          >
            {logos.map((logo) => (
              <li key={key(logo)} className="block-logo-cloud__item">
                {logo.href != null || logo.render != null ? (
                  blockLink({ ...logo, label: <Mark {...logo} /> }, renderLink)
                ) : (
                  <Mark {...logo} />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Section>
  );
});
