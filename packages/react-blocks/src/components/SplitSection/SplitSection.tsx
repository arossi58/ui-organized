import { forwardRef, useId } from "react";
import { SectionHeader } from "@ui-organized/react";
import { blockSplitStyles, cx } from "@ui-organized/blocks-core";
import { Section } from "../Section/Section.js";
import type { SplitSectionProps } from "./SplitSection.types.js";

/**
 * A heading and its content beside a piece of media: the feature, about and
 * sign-up sections of a marketing page.
 *
 * Text first in the document whatever `mediaPosition` says, except `top`, so a
 * screen reader meets the heading before the picture it describes.
 */
export const SplitSection = forwardRef<HTMLElement, SplitSectionProps>(function SplitSection(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel,
    media,
    mediaPosition = "end",
    align = "center",
    className,
    children,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  const mediaColumn = <div className="block-split__media">{media}</div>;
  return (
    <Section
      ref={ref}
      aria-labelledby={named ? undefined : titleId}
      {...props}
      className={cx(blockSplitStyles({ mediaPosition, align }), className)}
    >
      <div className="block-split__layout">
        {mediaPosition === "top" && mediaColumn}
        <div className="block-split__body">
          <SectionHeader
            size="lg"
            eyebrow={eyebrow}
            title={<span id={titleId}>{title}</span>}
            description={description}
            headingLevel={headingLevel}
          />
          {/* Under the text, not beside the title as SectionHeader puts them:
              a half-width column has no room for both on one line. */}
          {actions != null && <div className="block-split__actions">{actions}</div>}
          {children != null && <div className="block-split__content">{children}</div>}
        </div>
        {mediaPosition !== "top" && mediaColumn}
      </div>
    </Section>
  );
});
