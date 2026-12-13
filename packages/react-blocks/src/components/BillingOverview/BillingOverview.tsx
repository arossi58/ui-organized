import { createElement, forwardRef, useId, type ReactNode } from "react";
import { Card, Icon, Meter, SectionHeader, Tag, internalGlyph as glyph } from "@ui-organized/react";
import {
  billingCardHeadingLevel,
  billingColumns,
  blockBillingOverviewStyles,
  cx,
  usageMeterKey,
  usageMeterPercent,
  usageMeterTone,
} from "@ui-organized/blocks-core";
import { OrderSummary } from "../../internal/order.js";
import { Section } from "../Section/Section.js";
import type { BillingOverviewProps, BillingUsageMeter } from "./BillingOverview.types.js";

const CARD = "block-billing-overview__card";

/** One allowance: its label and what is used, a meter when it has a `max`, and a line under it. */
function UsageMeter({ meter }: { meter: BillingUsageMeter }) {
  const percent = usageMeterPercent(meter);
  return (
    <li className="block-billing-overview__meter">
      <div className="block-billing-overview__meter-head">
        <span className="block-billing-overview__meter-label text-strong-body-medium">
          {meter.label}
        </span>
        <span className="block-billing-overview__meter-value text-default-body-medium">
          {meter.valueLabel}
        </span>
      </div>
      {percent != null && (
        <Meter value={percent} variant={usageMeterTone(meter)} size="sm" aria-label={meter.label} />
      )}
      {meter.description != null && (
        <p className="block-billing-overview__meter-description text-default-body-small">
          {meter.description}
        </p>
      )}
    </li>
  );
}

/**
 * A summary of an account's billing: the plan it is on, what it has used of
 * each allowance, how it pays and what is due next, with the page's own table
 * of past invoices under them.
 *
 * Display only. It holds no account and calls nothing: every amount and date
 * is the text it is given, and changing the plan or the card is the caller's
 * button in `planActions` and `paymentActions`. The payment method is a line
 * of text, never a field and never a number in full.
 *
 * Each usage meter is named by its label and sits beside the same figure in
 * words. A meter at or over its allowance is full and in the caution colour;
 * one without an allowance is text alone.
 */
export const BillingOverview = forwardRef<HTMLElement, BillingOverviewProps>(
  function BillingOverview(
    {
      eyebrow,
      title,
      description,
      actions,
      headingLevel = 2,
      plan,
      planActions,
      usage,
      usageTitle,
      paymentMethod,
      paymentTitle,
      paymentActions,
      upcoming,
      invoices,
      invoicesTitle,
      notice,
      columns,
      padding = "none",
      width = "full",
      className,
      ...props
    },
    ref,
  ) {
    const titleId = useId();
    const hasTitle = title != null;
    const named = props["aria-label"] != null || props["aria-labelledby"] != null;
    const hasPayment = paymentMethod != null || paymentActions != null;
    const hasAside = hasPayment || upcoming != null;
    const cardLevel = billingCardHeadingLevel(headingLevel, hasTitle);

    const cardTitle = (text: ReactNode) =>
      createElement(
        `h${cardLevel}`,
        { className: "block-billing-overview__card-title text-strong-body-large" },
        text,
      );

    return (
      <Section
        ref={ref}
        aria-labelledby={hasTitle && !named ? titleId : undefined}
        {...props}
        padding={padding}
        width={width}
        className={cx(
          blockBillingOverviewStyles({ columns: billingColumns(columns, hasAside) }),
          className,
        )}
      >
        <div className="block-billing-overview__layout">
          {hasTitle && (
            <SectionHeader
              size="lg"
              eyebrow={eyebrow}
              title={<span id={titleId}>{title}</span>}
              description={description}
              actions={actions}
              headingLevel={headingLevel}
            />
          )}
          {notice != null && <div className="block-billing-overview__notice">{notice}</div>}
          <div className="block-billing-overview__grid">
            <div className="block-billing-overview__column">
              <Card padding="none" className={cx(CARD, "block-billing-overview__plan")}>
                <div className="block-billing-overview__plan-head">
                  <div className="block-billing-overview__plan-text">
                    <div className="block-billing-overview__plan-title">
                      {createElement(
                        `h${cardLevel}`,
                        {
                          className: "block-billing-overview__plan-name text-strong-heading-small",
                        },
                        plan.name,
                      )}
                      {plan.badge != null && (
                        <Tag variant={plan.badgeTone ?? "neutral"} appearance="subtle" size="sm">
                          {plan.badge}
                        </Tag>
                      )}
                    </div>
                    {plan.description != null && (
                      <p className="block-billing-overview__plan-description text-default-body-medium">
                        {plan.description}
                      </p>
                    )}
                  </div>
                  {plan.price != null && (
                    <p className="block-billing-overview__price">
                      <span className="block-billing-overview__amount text-heavy-heading-medium">
                        {plan.price}
                      </span>
                      {plan.period != null && (
                        <span className="block-billing-overview__period text-default-body-medium">
                          {plan.period}
                        </span>
                      )}
                    </p>
                  )}
                </div>
                {plan.features != null && plan.features.length > 0 && (
                  <ul className="block-billing-overview__features text-default-body-medium">
                    {plan.features.map((feature, index) => (
                      <li key={`${index}-${feature}`} className="block-billing-overview__feature">
                        <span className="block-billing-overview__feature-icon">
                          <Icon name={glyph("check")} size={16} />
                        </span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {planActions != null && (
                  <div className="block-billing-overview__actions">{planActions}</div>
                )}
              </Card>
              {usage != null && usage.length > 0 && (
                <Card padding="none" className={cx(CARD, "block-billing-overview__usage")}>
                  {usageTitle != null && cardTitle(usageTitle)}
                  <ul className="block-billing-overview__meters">
                    {usage.map((meter) => (
                      <UsageMeter key={usageMeterKey(meter)} meter={meter} />
                    ))}
                  </ul>
                </Card>
              )}
            </div>
            {hasAside && (
              <div className="block-billing-overview__column">
                {hasPayment && (
                  <Card padding="none" className={cx(CARD, "block-billing-overview__payment")}>
                    {paymentTitle != null && cardTitle(paymentTitle)}
                    {paymentMethod != null && (
                      <div className="block-billing-overview__method">
                        {paymentMethod.icon != null && (
                          <span className="block-billing-overview__method-icon">
                            <Icon name={paymentMethod.icon} size={20} />
                          </span>
                        )}
                        <div className="block-billing-overview__method-text">
                          <p className="block-billing-overview__method-label text-strong-body-medium">
                            <span>{paymentMethod.label}</span>
                            {paymentMethod.badge != null && (
                              <Tag
                                variant={paymentMethod.badgeTone ?? "neutral"}
                                appearance="subtle"
                                size="sm"
                              >
                                {paymentMethod.badge}
                              </Tag>
                            )}
                          </p>
                          {paymentMethod.detail != null && (
                            <p className="block-billing-overview__method-detail text-default-body-small">
                              {paymentMethod.detail}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                    {paymentActions != null && (
                      <div className="block-billing-overview__actions">{paymentActions}</div>
                    )}
                  </Card>
                )}
                {upcoming != null && (
                  <Card padding="none" className={cx(CARD, "block-billing-overview__upcoming")}>
                    {cardTitle(upcoming.title)}
                    <OrderSummary summary={{ rows: upcoming.rows, total: upcoming.total }} />
                    {upcoming.note != null && (
                      <p className="block-billing-overview__note text-default-body-small">
                        {upcoming.note}
                      </p>
                    )}
                  </Card>
                )}
              </div>
            )}
          </div>
          {invoices != null && (
            <div className="block-billing-overview__invoices">
              {invoicesTitle != null && cardTitle(invoicesTitle)}
              {invoices}
            </div>
          )}
        </div>
      </Section>
    );
  },
);
