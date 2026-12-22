<!--
  A contact form with the other ways to get in touch: beside it, under it, or
  as a row of cards over it.

  The block holds the form's values and validates them when it submits: each
  error shows under its field, and focus moves to the first. It hands the
  caller a submission only when every field is valid, and sends nothing
  itself: the caller does, and sets `status` as it goes. React's Contact
  renders the same markup.
-->
<script lang="ts">
  import { Card, FeaturedIcon } from "@ui-organized/svelte";
  import { blockContactStyles, contactAlign, cx } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import Section from "../Section/Section.svelte";
  import ContactForm from "./ContactForm.svelte";
  import type { ContactMethod, ContactProps } from "../../types.js";
  import { keptValue } from "../../internal/held.svelte.js";

  let {
    title,
    description,
    actions,
    headingLevel = 2,
    layout = "split",
    align: alignProp,
    fields,
    topics,
    topic = $bindable(),
    defaultTopic,
    onTopicChange,
    methods,
    submitLabel,
    status = "idle",
    successTitle,
    successMessage,
    errorTitle,
    errorMessage,
    onContactSubmit,
    errors,
    messages,
    honeypot,
    captcha,
    note,
    media,
    link,
    class: className,
    ...rest
  }: ContactProps = $props();

  // The topic picked, kept past a change to a spread caller's props.
  const kept = keptValue(() => topic, (next) => (topic = next));

  const titleId = $props.id();
  const hasTitle = $derived(title != null);
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  const align = $derived(contactAlign(layout, alignProp));
  // One level under the section's title, or the section's own level without one.
  const methodLevel = $derived(hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel);

  const split = $derived(layout === "split");
  const card = $derived(layout === "cards");
  const hasMethods = $derived(methods != null && methods.length > 0);
  const sideMedia = $derived(split && media != null);
</script>

<!-- One way to get in touch: its icon, what it is, a line about it, and the link itself. -->
{#snippet parts(method: ContactMethod)}
  {#if method.icon != null}
    <FeaturedIcon class="block-contact__method-icon" icon={method.icon} size={card ? "lg" : "md"} />
  {/if}
  <div class="block-contact__method-text">
    <svelte:element
      this={`h${methodLevel}`}
      class="block-contact__method-title text-strong-body-large"
    >
      {method.title}
    </svelte:element>
    {#if method.description != null}
      <p class="block-contact__method-description text-default-body-medium">
        {method.description}
      </p>
    {/if}
    {#if method.action != null}
      <div class="block-contact__method-action">
        <BlockLinkButton link={method.action} render={link} intent="link" />
      </div>
    {/if}
  </div>
{/snippet}

<!-- The methods are one list, placed by the layout. -->
{#snippet list()}
  {#if methods != null && methods.length > 0}
    <ul class="block-contact__methods">
      {#each methods as method, index (method.id ?? index)}
        <li class="block-contact__method">
          {#if card}
            <Card padding="none" class="block-contact__card">{@render parts(method)}</Card>
          {:else}
            {@render parts(method)}
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
{/snippet}

<Section
  aria-labelledby={hasTitle && !named ? titleId : undefined}
  {...rest}
  class={cx(blockContactStyles({ layout, align }), className)}
>
  <div class="block-contact__layout">
    {#if hasTitle || (split && (hasMethods || sideMedia))}
      <div class="block-contact__intro">
        {#if title != null}
          <BlockHeader {titleId} {align} {title} {description} {actions} {headingLevel} />
        {/if}
        {#if split}{@render list()}{/if}
        {#if split && media}
          <div class="block-contact__media">{@render media()}</div>
        {/if}
      </div>
    {/if}
    {#if card}{@render list()}{/if}
    {#if fields.length > 0}
      <div class="block-contact__panel">
        <ContactForm
          {fields}
          {topics}
          bind:topic={kept.get, kept.set}
          {defaultTopic}
          {onTopicChange}
          {status}
          {successTitle}
          {successMessage}
          {errorTitle}
          {errorMessage}
          {onContactSubmit}
          {errors}
          {messages}
          {honeypot}
          {captcha}
          {note}
          {submitLabel}
        />
      </div>
    {/if}
    {#if layout === "stacked"}{@render list()}{/if}
  </div>
</Section>
