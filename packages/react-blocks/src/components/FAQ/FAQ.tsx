import { forwardRef, useId } from "react";
import { Accordion, SectionHeader } from "@ui-organized/react";
import { blockFaqStyles, cx } from "@ui-organized/blocks-core";
import { Section } from "../Section/Section.js";
import type { FAQProps } from "./FAQ.types.js";

/**
 * A heading over a list of questions, each opening on its answer: an
 * Accordion, centred under the heading or beside it.
 *
 * Each question is a level 3 heading holding its button, so a screen reader
 * can move through the questions by heading, under the section's level 2.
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
          />
          {footer != null && <div className="block-faq__footer">{footer}</div>}
        </div>
      </div>
    </Section>
  );
});
