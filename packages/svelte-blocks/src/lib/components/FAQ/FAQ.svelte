<!--
  A heading over a list of questions, each opening on its answer: an
  Accordion, centred under the heading or beside it.

  Each question is a heading holding its button, one level below the title
  (level 3 under the default level 2), so a screen reader can move through the
  questions by heading, under the section's own. React's FAQ renders the same
  markup.
-->
<script lang="ts">
  import { Accordion } from "@ui-organized/svelte";
  import { blockFaqStyles, cx } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import Section from "../Section/Section.svelte";
  import type { FAQProps } from "../../types.js";

  let {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    items,
    layout = "stacked",
    multiple = true,
    open = $bindable(),
    defaultOpen,
    onOpenChange,
    accordionVariant,
    footer,
    class: className,
    ...rest
  }: FAQProps = $props();

  const titleId = $props.id();
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  // One level below the title, and no deeper than the last level there is.
  const questionLevel = $derived(Math.min(headingLevel + 1, 6) as 2 | 3 | 4 | 5 | 6);
</script>

<Section
  aria-labelledby={named ? undefined : titleId}
  {...rest}
  class={cx(blockFaqStyles({ layout }), className)}
>
  <div class="block-faq__layout">
    <div class="block-faq__intro">
      <BlockHeader
        {titleId}
        align={layout === "split" ? "start" : "center"}
        {eyebrow}
        {title}
        {description}
        {headingLevel}
      />
      {#if actions != null}
        <div class="block-faq__actions">{@render actions()}</div>
      {/if}
    </div>
    <div class="block-faq__body">
      <Accordion
        class="block-faq__list"
        items={items.map(({ id, question, answer, disabled }) => ({
          value: id,
          title: question,
          content: answer,
          disabled,
        }))}
        {multiple}
        value={open}
        defaultValue={defaultOpen}
        onValueChange={(value) => {
          open = value.map(String);
          onOpenChange?.(open);
        }}
        variant={accordionVariant}
        size="lg"
        headingLevel={questionLevel}
      />
      {#if footer != null}
        <div class="block-faq__footer">{@render footer()}</div>
      {/if}
    </div>
  </div>
</Section>
