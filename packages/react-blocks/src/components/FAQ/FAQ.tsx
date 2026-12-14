import { forwardRef, useId } from "react";
import { Accordion, SectionHeader } from "@ui-organized/react";
import { blockFaqStyles, cx } from "@ui-organized/blocks-core";
import { Section } from "../Section/Section.js";
import type { FAQProps } from "./FAQ.types.js";

/** One level below the title, and no deeper than the last level there is. */
const questionLevel = (title: 1 | 2 | 3 | 4 | 5 | 6) => Math.min(title + 1, 6) as 2 | 3 | 4 | 5 | 6;

/**
 * A heading over a list of questions, each opening on its answer: an
 * Accordion, centred under the heading or beside it.
 *
 * Each question is a heading holding its button, one level below the title
 * (level 3 under the default level 2), so a screen reader can move through the
 * questions by heading, under the section's own.
 */
export const FAQ = forwardRef<HTMLElement, FAQProps>(function FAQ(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    items,
    layout = "stacked",
    multiple = true,
    open,
    defaultOpen,
    onOpenChange,
    accordionVariant,
    footer,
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
      className={cx(blockFaqStyles({ layout }), className)}
    >
      <div className="block-faq__layout">
        <div className="block-faq__intro">
          <SectionHeader
            size="lg"
            align={layout === "split" ? "start" : "center"}
            eyebrow={eyebrow}
            title={<span id={titleId}>{title}</span>}
            description={description}
            headingLevel={headingLevel}
          />
          {actions != null && <div className="block-faq__actions">{actions}</div>}
        </div>
        <div className="block-faq__body">
          <Accordion
            className="block-faq__list"
            items={items.map(({ id, question, answer, disabled }) => ({
              value: id,
              title: question,
              content: answer,
              disabled,
            }))}
            multiple={multiple}
            value={open}
            defaultValue={defaultOpen}
            onValueChange={onOpenChange ? (value) => onOpenChange(value.map(String)) : undefined}
            variant={accordionVariant}
            size="lg"
            headingLevel={questionLevel(headingLevel)}
          />
          {footer != null && <div className="block-faq__footer">{footer}</div>}
        </div>
      </div>
    </Section>
  );
});
