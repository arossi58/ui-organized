import { forwardRef, useId } from "react";
import { SectionHeader, Stat } from "@ui-organized/react";
import { blockGridStyles, blockMetricsStyles, cx, metricsColumns } from "@ui-organized/blocks-core";
import { Section } from "../Section/Section.js";
import type { MetricsProps } from "./Metrics.types.js";

/**
 * A heading over a row of numbers, each a Stat: a label, the number, and how
 * it has moved.
 *
 * The numbers are a list, so a screen reader announces how many there are. A
 * delta's arrow is decoration: Stat writes the direction out for a screen
 * reader too.
 */
export const Metrics = forwardRef<HTMLElement, MetricsProps>(function Metrics(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    items,
    columns,
    variant = "plain",
    align = "start",
    footer,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const hasTitle = title != null;
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockMetricsStyles({ variant, align }), className)}
    >
      <div className="block-metrics__layout">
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
        <ul
          className={cx(
            blockGridStyles({
              columns: columns ?? metricsColumns(items.length),
              gap: variant === "cards" ? "md" : "lg",
            }),
            "block-metrics__list",
          )}
        >
          {items.map(({ id, label, ...stat }, index) => (
            <li
              key={id ?? (typeof label === "string" ? label : index)}
              className="block-metrics__item"
            >
              <Stat
                {...stat}
                label={label}
                size="lg"
                variant={variant === "cards" ? "card" : "plain"}
              />
            </li>
          ))}
        </ul>
        {footer != null && <div className="block-metrics__footer">{footer}</div>}
      </div>
    </Section>
  );
});
