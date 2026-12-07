import { forwardRef, useId } from "react";
import { SectionHeader } from "@ui-organized/react";
import { blockCallToActionStyles, cx } from "@ui-organized/blocks-core";
import { Section } from "../Section/Section.js";
import type { CallToActionProps } from "./CallToAction.types.js";

/**
 * A band that asks the reader to do one thing: a heading, and the actions or
 * the form that do it.
 *
 * The heading comes first in the document at every alignment, so a screen
 * reader hears what is asked before the button that does it.
 */
export const CallToAction = forwardRef<HTMLElement, CallToActionProps>(function CallToAction(
  {
    eyebrow,
    title,
    description,
    actions,
    form,
    media,
    headingLevel = 2,
    align = "center",
    variant = "plain",
    className,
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
      {...props}
      className={cx(blockCallToActionStyles({ variant, align }), className)}
    >
      <div className="block-cta__panel">
        <div className="block-cta__layout">
          <SectionHeader
            size="lg"
            align={align}
            eyebrow={eyebrow}
            title={<span id={titleId}>{title}</span>}
            description={description}
            headingLevel={headingLevel}
          />
          {(form != null || actions != null) && (
            <div className="block-cta__aside">
              {form != null && <div className="block-cta__form">{form}</div>}
              {actions != null && <div className="block-cta__actions">{actions}</div>}
            </div>
          )}
        </div>
        {media != null && <div className="block-cta__media">{media}</div>}
      </div>
    </Section>
  );
});
