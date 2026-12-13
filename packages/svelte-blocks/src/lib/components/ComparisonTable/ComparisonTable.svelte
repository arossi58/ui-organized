<!--
  A heading over a table of what each plan includes: a column a plan, a row a
  feature, and the features in named groups.

  It is a real table, so a screen reader reads each value with its plan and its
  feature, and hears a check or a dash as words. When the column is too narrow
  for every plan, the table scrolls sideways in a group of its own, named by the
  caption, which a keyboard can focus and scroll, with the features held at the
  start. A group, not a region: the section is already a region of the same
  name, and two landmarks may not share one. React's ComparisonTable renders the
  same markup.
-->
<script lang="ts">
  import { Icon, internalGlyph as glyph, Tag } from "@ui-organized/svelte";
  import { blockComparisonStyles, comparisonValue, cx } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import Section from "../Section/Section.svelte";
  import type { ComparisonPlan, ComparisonTableProps } from "../../types.js";

  let {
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
    link,
    class: className,
    ...rest
  }: ComparisonTableProps = $props();

  const uid = $props.id();
  const titleId = `${uid}-title`;
  const captionId = `${uid}-caption`;
  const hasTitle = $derived(title != null);
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  const tableName = $derived(caption ?? title);

  const hasDescriptions = $derived(plans.some((plan) => plan.description != null));
  const hasActions = $derived(plans.some((plan) => plan.action != null));
  const headerRows = $derived(1 + Number(hasDescriptions) + Number(hasActions));
  const highlighted = (plan: ComparisonPlan, part: string) =>
    plan.highlighted ? `block-comparison__${part}--highlighted` : undefined;
</script>

{#snippet value(raw: boolean | string | undefined)}
  {@const kind = comparisonValue(raw)}
  {#if kind === "content"}
    <span class="text-default-body-medium">{raw}</span>
  {:else}
    <span
      class={cx(
        "block-comparison__mark",
        kind === "included" ? "block-comparison__mark--included" : "block-comparison__mark--excluded",
      )}
      aria-hidden="true"
    >
      <Icon name={glyph(kind === "included" ? "check" : "minus")} size={20} />
    </span>
    <span class="block-comparison__sr">{kind === "included" ? includedLabel : excludedLabel}</span>
  {/if}
{/snippet}

<Section
  aria-labelledby={hasTitle && !named ? titleId : undefined}
  {...rest}
  class={cx(blockComparisonStyles({ align }), className)}
>
  <div class="block-comparison__layout">
    {#if title != null}
      <BlockHeader {titleId} {align} {eyebrow} {title} {description} {actions} {headingLevel} />
    {/if}
    <!-- Focusable, so a keyboard can scroll a table wider than the column
         (axe's scrollable-region-focusable). A group, where the lint rule
         allows a region, because the section is already a region of the same
         name. -->
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div
      class="block-comparison__scroller"
      role="group"
      tabindex="0"
      aria-labelledby={tableName != null ? captionId : undefined}
      aria-label={tableName != null ? undefined : label}
    >
      <table class="block-comparison__table" style:--block-comparison-plans={plans.length}>
        {#if tableName != null}
          <caption id={captionId} class="block-comparison__caption">{tableName}</caption>
        {/if}
        <thead>
          <tr class="block-comparison__names">
            <td class="block-comparison__corner" rowspan={headerRows}></td>
            {#each plans as plan (plan.id)}
              <th scope="col" class={cx("block-comparison__plan", highlighted(plan, "plan"))}>
                <span class="block-comparison__plan-name text-strong-body-large">{plan.name}</span>
                {#if plan.badge != null}
                  <Tag variant="brand" appearance="subtle" shape="pill" size="sm">{plan.badge}</Tag>
                {/if}
              </th>
            {/each}
          </tr>
          {#if hasDescriptions}
            <tr class="block-comparison__descriptions">
              {#each plans as plan (plan.id)}
                <td
                  class={cx(
                    "block-comparison__plan-description text-default-body-small",
                    highlighted(plan, "plan-description"),
                  )}
                >
                  {plan.description}
                </td>
              {/each}
            </tr>
          {/if}
          {#if hasActions}
            <tr class="block-comparison__actions">
              {#each plans as plan (plan.id)}
                <td class={cx("block-comparison__action", highlighted(plan, "action"))}>
                  {#if plan.action != null}
                    {@const { intent, ...action } = plan.action}
                    <div class="block-comparison__action-inner">
                      <BlockLinkButton
                        link={action}
                        render={link}
                        intent={intent ?? (plan.highlighted ? "primary" : "secondary")}
                      />
                    </div>
                  {/if}
                </td>
              {/each}
            </tr>
          {/if}
        </thead>
        {#each groups as group (group.id)}
          <tbody class="block-comparison__group">
            {#if group.title != null}
              <tr class="block-comparison__group-row">
                <th scope="rowgroup" class="block-comparison__group-title">
                  <span class="text-strong-body-medium">{group.title}</span>
                </th>
                {#each plans as plan (plan.id)}
                  <td
                    class={cx("block-comparison__group-cell", highlighted(plan, "group-cell"))}
                  ></td>
                {/each}
              </tr>
            {/if}
            {#each group.features as feature (feature.id)}
              <tr class="block-comparison__row">
                <th scope="row" class="block-comparison__feature">
                  <span class="block-comparison__feature-label text-default-body-medium">
                    {feature.label}
                  </span>
                  {#if feature.description != null}
                    <span
                      class="block-comparison__feature-description text-default-body-small"
                    >
                      {feature.description}
                    </span>
                  {/if}
                </th>
                {#each plans as plan (plan.id)}
                  <td class={cx("block-comparison__value", highlighted(plan, "value"))}>
                    {@render value(feature.values[plan.id])}
                  </td>
                {/each}
              </tr>
            {/each}
          </tbody>
        {/each}
      </table>
    </div>
    {#if footer != null}
      <div class="block-comparison__footer">{@render footer()}</div>
    {/if}
  </div>
</Section>
