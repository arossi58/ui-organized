<!--
  A heading over the prizes and recognition a product has won: badges in a
  grid, or a row each.

  The awards are a list. A badge is decoration beside the title and issuer
  that say what it shows. An award with a link is one link, its title,
  stretched over the whole award, so a click anywhere on it follows the link
  and a screen reader hears the title as its name. React's Awards renders the
  same markup.
-->
<script lang="ts" generics="Item extends AwardItem">
  import { awardKey, awardsColumns, blockAwardsStyles, cx } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import Section from "../Section/Section.svelte";
  import type { AwardItem, AwardsProps } from "../../types.js";

  let {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    items,
    variant = "grid",
    align = "center",
    columns,
    itemLogo,
    link,
    class: className,
    ...rest
  }: AwardsProps<Item> = $props();

  const titleId = $props.id();
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
</script>

<Section
  aria-labelledby={title != null && !named ? titleId : undefined}
  {...rest}
  class={cx(blockAwardsStyles({ variant, align }), className)}
>
  <div class="block-awards__layout">
    {#if title != null}
      <BlockHeader {titleId} {align} {eyebrow} {title} {description} {actions} {headingLevel} />
    {/if}
    <ul
      class={cx(
        "block-awards__list",
        variant === "grid" && `block-awards__list--cols-${columns ?? awardsColumns(items.length)}`,
      )}
    >
      {#each items as item, index (awardKey(item))}
        {@const linked = item.href != null}
        <li class={cx("block-awards__item", linked && "block-awards__item--linked")}>
          {#if item.logo != null && itemLogo}
            <div class="block-awards__logo block-logo-cloud__logo" aria-hidden="true">
              {@render itemLogo(item, index)}
            </div>
          {/if}
          <div class="block-awards__text">
            <p class="block-awards__title text-strong-body-large">
              {#if linked}
                <BlockLinkButton
                  link={{
                    id: item.id,
                    label: item.title,
                    href: item.href,
                    onClick: item.onClick,
                  }}
                  render={link}
                  class="block-awards__link"
                />
              {:else}
                {item.title}
              {/if}
            </p>
            {#if item.issuer != null}
              <p class="block-awards__issuer text-default-body-medium">{item.issuer}</p>
            {/if}
          </div>
          {#if item.year != null}
            <p class="block-awards__year text-default-body-medium">{item.year}</p>
          {/if}
        </li>
      {/each}
    </ul>
  </div>
</Section>
