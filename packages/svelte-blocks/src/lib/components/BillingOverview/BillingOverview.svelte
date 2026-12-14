<!--
  A summary of an account's billing: the plan it is on, what it has used of
  each allowance, how it pays and what is due next, with the page's own table
  of past invoices under them.

  Display only. It holds no account and calls nothing: every amount and date
  is the text it is given, and changing the plan or the card is the caller's
  button in `planActions` and `paymentActions`. The payment method is a line
  of text, never a field and never a number in full.

  Each usage meter is named by its label and sits beside the same figure in
  words. A meter at or over its allowance is full and in the caution colour;
  one without an allowance is text alone. React's BillingOverview renders the
  same markup.
-->
<script lang="ts">
  import { Card, Icon, Meter, Tag, internalGlyph as glyph } from "@ui-organized/svelte";
  import {
    billingCardHeadingLevel,
    billingColumns,
    blockBillingOverviewStyles,
    cx,
    usageMeterKey,
    usageMeterPercent,
    usageMeterTone,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import OrderSummary from "../../internal/OrderSummary.svelte";
  import Section from "../Section/Section.svelte";
  import type { BillingOverviewProps } from "../../types.js";

  let {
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
    class: className,
    ...rest
  }: BillingOverviewProps = $props();

  const CARD = "block-billing-overview__card";

  const titleId = $props.id();
  const hasTitle = $derived(title != null);
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  const hasPayment = $derived(paymentMethod != null || paymentActions != null);
  const hasAside = $derived(hasPayment || upcoming != null);
  const cardLevel = $derived(billingCardHeadingLevel(headingLevel, hasTitle));
</script>

{#snippet cardTitle(text: string)}
  <svelte:element
    this={`h${cardLevel}`}
    class="block-billing-overview__card-title text-strong-body-large"
  >
    {text}
  </svelte:element>
{/snippet}

<Section
  aria-labelledby={hasTitle && !named ? titleId : undefined}
  {...rest}
  {padding}
  {width}
  class={cx(blockBillingOverviewStyles({ columns: billingColumns(columns, hasAside) }), className)}
>
  <div class="block-billing-overview__layout">
    {#if title != null}
      <BlockHeader {titleId} {eyebrow} {title} {description} {actions} {headingLevel} />
    {/if}
    {#if notice}
      <div class="block-billing-overview__notice">{@render notice()}</div>
    {/if}
    <div class="block-billing-overview__grid">
      <div class="block-billing-overview__column">
        <Card padding="none" class={cx(CARD, "block-billing-overview__plan")}>
          <div class="block-billing-overview__plan-head">
            <div class="block-billing-overview__plan-text">
              <div class="block-billing-overview__plan-title">
                <svelte:element
                  this={`h${cardLevel}`}
                  class="block-billing-overview__plan-name text-strong-heading-small"
                >
                  {plan.name}
                </svelte:element>
                {#if plan.badge != null}
                  <Tag variant={plan.badgeTone ?? "neutral"} appearance="subtle" size="sm">
                    {plan.badge}
                  </Tag>
                {/if}
              </div>
              {#if plan.description != null}
                <p class="block-billing-overview__plan-description text-default-body-medium">
                  {plan.description}
                </p>
              {/if}
            </div>
            {#if plan.price != null}
              <p class="block-billing-overview__price">
                <span class="block-billing-overview__amount text-heavy-heading-medium">
                  {plan.price}
                </span>
                {#if plan.period != null}
                  <span class="block-billing-overview__period text-default-body-medium">
                    {plan.period}
                  </span>
                {/if}
              </p>
            {/if}
          </div>
          {#if plan.features != null && plan.features.length > 0}
            <ul class="block-billing-overview__features text-default-body-medium">
              {#each plan.features as feature, index (`${index}-${feature}`)}
                <li class="block-billing-overview__feature">
                  <span class="block-billing-overview__feature-icon">
                    <Icon name={glyph("check")} size={16} />
                  </span>
                  <span>{feature}</span>
                </li>
              {/each}
            </ul>
          {/if}
          {#if planActions}
            <div class="block-billing-overview__actions">{@render planActions()}</div>
          {/if}
        </Card>
        {#if usage != null && usage.length > 0}
          <Card padding="none" class={cx(CARD, "block-billing-overview__usage")}>
            {#if usageTitle != null}{@render cardTitle(usageTitle)}{/if}
            <ul class="block-billing-overview__meters">
              {#each usage as meter (usageMeterKey(meter))}
                {@const percent = usageMeterPercent(meter)}
                <li class="block-billing-overview__meter">
                  <div class="block-billing-overview__meter-head">
                    <span class="block-billing-overview__meter-label text-strong-body-medium">
                      {meter.label}
                    </span>
                    <span class="block-billing-overview__meter-value text-default-body-medium">
                      {meter.valueLabel}
                    </span>
                  </div>
                  {#if percent != null}
                    <Meter
                      value={percent}
                      variant={usageMeterTone(meter)}
                      size="sm"
                      aria-label={meter.label}
                    />
                  {/if}
                  {#if meter.description != null}
                    <p class="block-billing-overview__meter-description text-default-body-small">
                      {meter.description}
                    </p>
                  {/if}
                </li>
              {/each}
            </ul>
          </Card>
        {/if}
      </div>
      {#if hasAside}
        <div class="block-billing-overview__column">
          {#if hasPayment}
            <Card padding="none" class={cx(CARD, "block-billing-overview__payment")}>
              {#if paymentTitle != null}{@render cardTitle(paymentTitle)}{/if}
              {#if paymentMethod != null}
                <div class="block-billing-overview__method">
                  {#if paymentMethod.icon != null}
                    <span class="block-billing-overview__method-icon">
                      <Icon name={paymentMethod.icon} size={20} />
                    </span>
                  {/if}
                  <div class="block-billing-overview__method-text">
                    <p class="block-billing-overview__method-label text-strong-body-medium">
                      <span>{paymentMethod.label}</span>
                      {#if paymentMethod.badge != null}
                        <Tag
                          variant={paymentMethod.badgeTone ?? "neutral"}
                          appearance="subtle"
                          size="sm"
                        >
                          {paymentMethod.badge}
                        </Tag>
                      {/if}
                    </p>
                    {#if paymentMethod.detail != null}
                      <p class="block-billing-overview__method-detail text-default-body-small">
                        {paymentMethod.detail}
                      </p>
                    {/if}
                  </div>
                </div>
              {/if}
              {#if paymentActions}
                <div class="block-billing-overview__actions">{@render paymentActions()}</div>
              {/if}
            </Card>
          {/if}
          {#if upcoming != null}
            <Card padding="none" class={cx(CARD, "block-billing-overview__upcoming")}>
              {@render cardTitle(upcoming.title)}
              <OrderSummary summary={{ rows: upcoming.rows, total: upcoming.total }} />
              {#if upcoming.note != null}
                <p class="block-billing-overview__note text-default-body-small">{upcoming.note}</p>
              {/if}
            </Card>
          {/if}
        </div>
      {/if}
    </div>
    {#if invoices}
      <div class="block-billing-overview__invoices">
        {#if invoicesTitle != null}{@render cardTitle(invoicesTitle)}{/if}
        {@render invoices()}
      </div>
    {/if}
  </div>
</Section>
