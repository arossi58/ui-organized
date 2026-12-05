import { forwardRef, useId, type CSSProperties, type ReactNode } from "react";
import { Icon, internalGlyph as glyph, SectionHeader, Tag } from "@ui-organized/react";
import { blockComparisonStyles, comparisonValue, cx } from "@ui-organized/blocks-core";
import { blockLink } from "../../internal/link.js";
import { Section } from "../Section/Section.js";
import type { ComparisonPlan, ComparisonTableProps } from "./ComparisonTable.types.js";

/**
 * A heading over a table of what each plan includes: a column a plan, a row a
 * feature, and the features in named groups.
 *
 * It is a real table, so a screen reader reads each value with its plan and
 * its feature, and hears a check or a dash as words. When the column is too
 * narrow for every plan, the table scrolls sideways in a group of its own,
 * named by the caption, which a keyboard can focus and scroll, with the
 * features held at the start. A group, not a region: the section is already a
 * region of the same name, and two landmarks may not share one.
 */
export const ComparisonTable = forwardRef<HTMLElement, ComparisonTableProps>(
  function ComparisonTable(
    {
      eyebrow,
      title,
      description,
      actions,
      headingLevel = 2,
      plans,
      groups,
      includedLabel = "Included",
      excludedLabel = "Not included",
      caption,
      label = "Plan comparison",
      align = "center",
      footer,
      renderLink,
      className,
      ...props
    },
    ref,
  ) {
    const titleId = useId();
    const captionId = useId();
    const hasTitle = title != null;
    const named = props["aria-label"] != null || props["aria-labelledby"] != null;
    const tableName = caption ?? title;

    const hasDescriptions = plans.some((plan) => plan.description != null);
    const hasActions = plans.some((plan) => plan.action != null);
    const headerRows = 1 + Number(hasDescriptions) + Number(hasActions);
    const highlighted = (plan: ComparisonPlan, part: string) =>
      plan.highlighted ? `block-comparison__${part}--highlighted` : undefined;

    const value = (raw: boolean | ReactNode): ReactNode => {
      const kind = comparisonValue(raw);
      if (kind === "content") return <span className="text-default-body-medium">{raw}</span>;
      const included = kind === "included";
      return (
        <>
          <span
            className={cx(
              "block-comparison__mark",
              included ? "block-comparison__mark--included" : "block-comparison__mark--excluded",
            )}
            aria-hidden="true"
          >
            <Icon name={glyph(included ? "check" : "minus")} size={20} />
          </span>
          <span className="block-comparison__sr">{included ? includedLabel : excludedLabel}</span>
        </>
      );
    };

    return (
      <Section
        ref={ref}
        aria-labelledby={hasTitle && !named ? titleId : undefined}
        {...props}
        className={cx(blockComparisonStyles({ align }), className)}
      >
        <div className="block-comparison__layout">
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
          {/* Focusable, so a keyboard can scroll a table wider than the column
              (axe's scrollable-region-focusable). A group, where the lint rule
              allows a region, because the section is already a region of the
              same name. */}
          <div
            className="block-comparison__scroller"
            role="group"
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
            aria-labelledby={tableName != null ? captionId : undefined}
            aria-label={tableName != null ? undefined : label}
          >
            <table
              className="block-comparison__table"
              style={{ "--block-comparison-plans": plans.length } as CSSProperties}
            >
              {tableName != null && (
                <caption id={captionId} className="block-comparison__caption">
                  {tableName}
                </caption>
              )}
              <thead>
                <tr className="block-comparison__names">
                  <td className="block-comparison__corner" rowSpan={headerRows} />
                  {plans.map((plan) => (
                    <th
                      key={plan.id}
                      scope="col"
                      className={cx("block-comparison__plan", highlighted(plan, "plan"))}
                    >
                      <span className="block-comparison__plan-name text-strong-body-large">
                        {plan.name}
                      </span>
                      {plan.badge != null && (
                        <Tag variant="brand" appearance="subtle" shape="pill" size="sm">
                          {plan.badge}
                        </Tag>
                      )}
                    </th>
                  ))}
                </tr>
                {hasDescriptions && (
                  <tr className="block-comparison__descriptions">
                    {plans.map((plan) => (
                      <td
                        key={plan.id}
                        className={cx(
                          "block-comparison__plan-description text-default-body-small",
                          highlighted(plan, "plan-description"),
                        )}
                      >
                        {plan.description}
                      </td>
                    ))}
                  </tr>
                )}
                {hasActions && (
                  <tr className="block-comparison__actions">
                    {plans.map((plan) => {
                      if (plan.action == null) {
                        return (
                          <td
                            key={plan.id}
                            className={cx("block-comparison__action", highlighted(plan, "action"))}
                          />
                        );
                      }
                      const { intent, ...link } = plan.action;
                      return (
                        <td
                          key={plan.id}
                          className={cx("block-comparison__action", highlighted(plan, "action"))}
                        >
                          <div className="block-comparison__action-inner">
                            {blockLink(link, renderLink, {
                              intent: intent ?? (plan.highlighted ? "primary" : "secondary"),
                            })}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                )}
              </thead>
              {groups.map((group) => (
                <tbody key={group.id} className="block-comparison__group">
                  {group.title != null && (
                    <tr className="block-comparison__group-row">
                      <th scope="rowgroup" className="block-comparison__group-title">
                        <span className="text-strong-body-medium">{group.title}</span>
                      </th>
                      {plans.map((plan) => (
                        <td
                          key={plan.id}
                          className={cx(
                            "block-comparison__group-cell",
                            highlighted(plan, "group-cell"),
                          )}
                        />
                      ))}
                    </tr>
                  )}
                  {group.features.map((feature) => (
                    <tr key={feature.id} className="block-comparison__row">
                      <th scope="row" className="block-comparison__feature">
                        <span className="block-comparison__feature-label text-default-body-medium">
                          {feature.label}
                        </span>
                        {feature.description != null && (
                          <span className="block-comparison__feature-description text-default-body-small">
                            {feature.description}
                          </span>
                        )}
                      </th>
                      {plans.map((plan) => (
                        <td
                          key={plan.id}
                          className={cx("block-comparison__value", highlighted(plan, "value"))}
                        >
                          {value(feature.values[plan.id])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
          {footer != null && <div className="block-comparison__footer">{footer}</div>}
        </div>
      </Section>
    );
  },
);
