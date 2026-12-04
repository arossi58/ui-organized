import { createElement, forwardRef, useId, useState, type MouseEvent, type ReactNode } from "react";
import {
  Card,
  Divider,
  Icon,
  internalGlyph as glyph,
  SectionHeader,
  SegmentedControl,
  Tag,
} from "@ui-organized/react";
import {
  blockGridStyles,
  blockPricingStyles,
  cx,
  pricingColumns,
  resolveTierPrice,
} from "@ui-organized/blocks-core";
import { blockLink } from "../../internal/link.js";
import { Section } from "../Section/Section.js";
import type { PricingPrice, PricingProps, PricingTier } from "./Pricing.types.js";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * A heading over a card per plan, with a switch between billing periods when
 * there is more than one.
 *
 * The plans are a list, and each name is a heading one level below the
 * section's. Amounts arrive formatted: the block only picks which one each
 * tier shows for the chosen period.
 */
export const Pricing = forwardRef<HTMLElement, PricingProps>(function Pricing(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    tiers,
    periods,
    period: periodProp,
    defaultPeriod,
    onPeriodChange,
    onTierSelect,
    periodLabel = "Billing period",
    align = "center",
    footer,
    renderLink,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const hasTitle = title != null;
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  const tierLevel = (hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel) as Level;

  const [ownPeriod, setOwnPeriod] = useState(defaultPeriod ?? periods?.[0]?.id);
  const period = periodProp ?? ownPeriod;
  const choose = (next: string) => {
    if (periodProp === undefined) setOwnPeriod(next);
    onPeriodChange?.(next);
  };
  const current = periods?.find((p) => p.id === period);

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockPricingStyles({ align }), className)}
    >
      <div className="block-pricing__layout">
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
        {periods != null && periods.length > 1 && (
          <div className="block-pricing__period">
            <SegmentedControl
              aria-label={periodLabel}
              items={periods.map((p) => ({ value: p.id, label: p.label }))}
              value={period}
              onValueChange={choose}
            />
            {current?.badge != null && (
              <Tag variant="brand" appearance="subtle" shape="pill" size="sm">
                {current.badge}
              </Tag>
            )}
          </div>
        )}
        <ul
          className={cx(
            blockGridStyles({ columns: pricingColumns(tiers.length), gap: "md" }),
            "block-pricing__tiers",
          )}
        >
          {tiers.map((tier) => (
            <li
              key={tier.id}
              className={cx(
                "block-pricing__tier",
                tier.highlighted && "block-pricing__tier--highlighted",
              )}
            >
              <PricingCard
                tier={tier}
                period={period}
                level={tierLevel}
                renderLink={renderLink}
                onTierSelect={onTierSelect}
              />
            </li>
          ))}
        </ul>
        {footer != null && <div className="block-pricing__footer">{footer}</div>}
      </div>
    </Section>
  );
});

function PricingCard({
  tier,
  period,
  level,
  renderLink,
  onTierSelect,
}: {
  tier: PricingTier;
  period: string | undefined;
  level: Level;
  renderLink: PricingProps["renderLink"];
  onTierSelect: PricingProps["onTierSelect"];
}): ReactNode {
  const price = resolveTierPrice<PricingPrice>(tier.price, period);
  const { intent, ...link } = tier.action;
  const action = {
    ...link,
    onClick:
      link.onClick || onTierSelect
        ? (event: MouseEvent<HTMLElement>) => {
            link.onClick?.(event);
            onTierSelect?.(tier.id, period);
          }
        : undefined,
  };

  return (
    <Card
      padding="none"
      variant={tier.highlighted ? "elevated" : "default"}
      className="block-pricing__card"
    >
      <div className="block-pricing__header">
        <div className="block-pricing__name-row">
          {createElement(
            `h${level}`,
            { className: "block-pricing__name text-strong-heading-small" },
            tier.name,
          )}
          {tier.badge != null && (
            <Tag variant="brand" appearance="subtle" shape="pill" size="sm">
              {tier.badge}
            </Tag>
          )}
        </div>
        {tier.description != null && (
          <p className="block-pricing__description text-default-body-medium">{tier.description}</p>
        )}
      </div>
      {price != null && (
        <div className="block-pricing__price">
          <p className="block-pricing__amount-row">
            <span className="block-pricing__amount text-strong-display-medium">{price.amount}</span>
            {price.unit != null && (
              <span className="block-pricing__unit text-default-body-medium">{price.unit}</span>
            )}
          </p>
          {price.note != null && (
            <p className="block-pricing__note text-default-body-small">{price.note}</p>
          )}
        </div>
      )}
      {tier.features != null && tier.features.length > 0 && (
        <div className="block-pricing__features">
          <Divider />
          <ul className="block-pricing__feature-list">
            {tier.features.map((feature, index) => (
              <li
                key={typeof feature === "string" ? feature : index}
                className="block-pricing__feature text-default-body-medium"
              >
                <span className="block-pricing__check">
                  <Icon name={glyph("check")} size={20} />
                </span>
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="block-pricing__action">
        {blockLink(action, renderLink, {
          intent: intent ?? (tier.highlighted ? "primary" : "secondary"),
          size: "lg",
        })}
      </div>
    </Card>
  );
}
