<!--
  A heading over a card per plan, with a switch between billing periods when
  there is more than one.

  The plans are a list, and each name is a heading one level below the
  section's. Amounts arrive formatted: the block only picks which one each tier
  shows for the chosen period. The block holds the period and hands it back to
  the switch, so the prices and the switch never disagree. React's Pricing
  renders the same markup.
-->
<script lang="ts">
  import {
    Card,
    Divider,
    Icon,
    internalGlyph as glyph,
    SegmentedControl,
    Tag,
  } from "@ui-organized/svelte";
  import {
    blockGridStyles,
    blockPricingStyles,
    cx,
    pricingColumns,
    resolveTierPrice,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import Section from "../Section/Section.svelte";
  import type { BlockLink, PricingPrice, PricingProps, PricingTier } from "../../types.js";
  import { keptValue } from "../../internal/held.svelte.js";

  let {
    title,
    description,
    actions,
    headingLevel = 2,
    tiers,
    periods,
    period = $bindable(),
    defaultPeriod,
    onPeriodChange,
    onTierSelect,
    periodLabel = "Billing period",
    align = "center",
    footer,
    link,
    class: className,
    ...rest
  }: PricingProps = $props();

  // The period chosen, kept past a change to a spread caller's props.
  const kept = keptValue(() => period, (next) => (period = next));

  const titleId = $props.id();
  const hasTitle = $derived(title != null);
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  // One level under the section's title, or the section's own level without one.
  const tierLevel = $derived(hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel);

  // The period chosen before any is given or picked: read once, as React's
  // `useState` reads it.
  // svelte-ignore state_referenced_locally
  const initial = defaultPeriod ?? periods?.[0]?.id;
  const chosen = $derived(kept.current ?? initial);
  const current = $derived(periods?.find((p) => p.id === chosen));

  function choose(next: string) {
    kept.current = next;
    onPeriodChange?.(next);
  }

  /** The tier's action without its `intent`, reporting the tier after its own click. */
  function actionOf(tier: PricingTier): BlockLink {
    const { intent: _intent, ...action } = tier.action;
    return {
      ...action,
      onClick:
        action.onClick || onTierSelect
          ? (event: MouseEvent) => {
              action.onClick?.(event);
              onTierSelect?.(tier.id, chosen);
            }
          : undefined,
    };
  }
</script>

{#snippet card(tier: PricingTier)}
  {@const price = resolveTierPrice<PricingPrice>(tier.price, chosen)}
  <Card
    padding="none"
    variant={tier.highlighted ? "elevated" : "default"}
    class="block-pricing__card"
  >
    <div class="block-pricing__header">
      <div class="block-pricing__name-row">
        <svelte:element
          this={`h${tierLevel}`}
          class="block-pricing__name text-strong-heading-small"
        >
          {tier.name}
        </svelte:element>
        {#if tier.badge != null}
          <Tag variant="brand" appearance="subtle" shape="pill" size="sm">{tier.badge}</Tag>
        {/if}
      </div>
      {#if tier.description != null}
        <p class="block-pricing__description text-default-body-medium">{tier.description}</p>
      {/if}
    </div>
    {#if price != null}
      <div class="block-pricing__price">
        <p class="block-pricing__amount-row">
          <span class="block-pricing__amount text-strong-display-medium">{price.amount}</span>
          {#if price.unit != null}
            <span class="block-pricing__unit text-default-body-medium">{price.unit}</span>
          {/if}
        </p>
        {#if price.note != null}
          <p class="block-pricing__note text-default-body-small">{price.note}</p>
        {/if}
      </div>
    {/if}
    {#if tier.features != null && tier.features.length > 0}
      <div class="block-pricing__features">
        <Divider />
        <ul class="block-pricing__feature-list">
          {#each tier.features as feature, index (index)}
            <li class="block-pricing__feature text-default-body-medium">
              <span class="block-pricing__check"><Icon name={glyph("check")} size={20} /></span>
              <span>{feature}</span>
            </li>
          {/each}
        </ul>
      </div>
    {/if}
    <div class="block-pricing__action">
      <BlockLinkButton
        link={actionOf(tier)}
        render={link}
        intent={tier.action.intent ?? (tier.highlighted ? "primary" : "secondary")}
        size="lg"
      />
    </div>
  </Card>
{/snippet}

<Section
  aria-labelledby={hasTitle && !named ? titleId : undefined}
  {...rest}
  class={cx(blockPricingStyles({ align }), className)}
>
  <div class="block-pricing__layout">
    {#if title != null}
      <BlockHeader {titleId} {align} {title} {description} {actions} {headingLevel} />
    {/if}
    {#if periods != null && periods.length > 1}
      <div class="block-pricing__period">
        <SegmentedControl
          aria-label={periodLabel}
          items={periods.map((p) => ({ value: p.id, label: p.label }))}
          value={chosen}
          onValueChange={choose}
        />
        {#if current?.badge != null}
          <Tag variant="brand" appearance="subtle" shape="pill" size="sm">{current.badge}</Tag>
        {/if}
      </div>
    {/if}
    <ul
      class={cx(
        blockGridStyles({ columns: pricingColumns(tiers.length), gap: "md" }),
        "block-pricing__tiers",
      )}
    >
      {#each tiers as tier (tier.id)}
        <li
          class={cx(
            "block-pricing__tier",
            tier.highlighted && "block-pricing__tier--highlighted",
          )}
        >
          {@render card(tier)}
        </li>
      {/each}
    </ul>
    {#if footer != null}
      <div class="block-pricing__footer">{@render footer()}</div>
    {/if}
  </div>
</Section>
