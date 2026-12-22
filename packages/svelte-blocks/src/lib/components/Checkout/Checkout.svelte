<!--
  A checkout: a form in titled groups, and the order it pays for beside or over
  it.

  Each group is a fieldset of Contact's fields, of radio cards, or of the
  caller's own content, which is where a payment provider's element goes: the
  block draws no card field and takes no payment. It holds the values and
  validates them when the form submits: each error shows under its control, and
  focus moves to the first. It hands the caller the values only when every
  control is valid, and the caller sets `status` as its request goes. React's
  Checkout renders the same markup.
-->
<script lang="ts" generics="Group extends CheckoutSection = CheckoutSection">
  import { Alert, Button, RadioCardGroup } from "@ui-organized/svelte";
  import {
    CART_LABELS,
    CHECKOUT_LABELS,
    blockCheckoutStyles,
    checkoutChoiceLabel,
    checkoutInitialValues,
    checkoutSectionFields,
    checkoutSubmission,
    cx,
    filterCountLabel,
    firstInvalidCheckoutField,
    validateCheckout,
  } from "@ui-organized/blocks-core";
  import BlockField from "../../internal/BlockField.svelte";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import OrderSummary from "../../internal/OrderSummary.svelte";
  import ProductPrice from "../../internal/ProductPrice.svelte";
  import { fieldErrors } from "../../internal/errors.svelte.js";
  import { heldValue, keptValue } from "../../internal/held.svelte.js";
  import Section from "../Section/Section.svelte";
  import type { CheckoutProps, CheckoutSection } from "../../types.js";

  let {
    title,
    description,
    actions,
    headingLevel = 1,
    layout = "split",
    sections,
    values = $bindable(),
    defaultValues,
    onValuesChange,
    errors,
    messages,
    lines,
    summary,
    summaryTitle,
    summaryNote,
    submitLabel,
    status = "idle",
    errorMessage,
    onCheckoutSubmit,
    terms,
    sectionContent,
    lineQuantityLabel = CHECKOUT_LABELS.lineQuantity,
    choiceLabel = CHECKOUT_LABELS.choice,
    compareAtLabel = CART_LABELS.compareAt,
    priceLabel = CART_LABELS.price,
    link,
    class: className,
    ...rest
  }: CheckoutProps<Group> = $props();

  // What the reader filled in, kept past a change to a spread caller's props.
  const kept = keptValue(() => values, (next) => (values = next));

  // The title's id, and one from it for the order's heading.
  const titleId = $props.id();
  const summaryId = `${titleId}-summary`;
  const hasTitle = $derived(title != null);
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  // One level under the section's title, or the section's own level without one.
  const summaryLevel = $derived(hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel);
  const busy = $derived(status === "submitting");

  // The values the form starts with: read once, as React's `useState` reads them.
  // svelte-ignore state_referenced_locally
  const initialValues = checkoutInitialValues(sections, defaultValues);
  // Every control has a value, whatever the caller's record holds.
  const current = $derived(checkoutInitialValues(sections, kept.current ?? initialValues));

  // The block's own errors, from its last submit, with the caller's over
  // them; either leaves its control when the reader changes it.
  const problems = fieldErrors(() => errors);

  function change(name: string, value: string) {
    const next = { ...current, [name]: value };
    kept.current = next;
    onValuesChange?.(next);
    problems.answer(name);
  }

  let form: HTMLFormElement | undefined = $state();
  function focusControl(name: string) {
    const cell = [...(form?.querySelectorAll<HTMLElement>("[data-checkout-field]") ?? [])].find(
      (el) => el.dataset.checkoutField === name,
    );
    cell
      ?.querySelector<HTMLElement>(
        '.field__control, .select-field__trigger, input[type="radio"]:not(:disabled)',
      )
      ?.focus();
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (busy) return;
    const found = validateCheckout(sections, current, messages);
    problems.setOwn(found);
    const first = firstInvalidCheckoutField(sections, found);
    if (first != null) {
      focusControl(first);
      return;
    }
    onCheckoutSubmit?.(checkoutSubmission(sections, current));
  }
</script>

<Section
  aria-labelledby={hasTitle && !named ? titleId : undefined}
  {...rest}
  class={cx(blockCheckoutStyles({ layout }), className)}
>
  <div class="block-checkout__layout">
    {#if title != null}
      <BlockHeader {titleId} {title} {description} {actions} {headingLevel} />
    {/if}
    <div class="block-checkout__body">
      <div class="block-checkout__summary" role="group" aria-labelledby={summaryId}>
        <svelte:element
          this={`h${summaryLevel}`}
          id={summaryId}
          class="block-checkout__summary-title text-strong-heading-small"
        >
          {summaryTitle}
        </svelte:element>
        {#if lines != null && lines.length > 0}
          <ul class="block-checkout__lines">
            {#each lines as line (line.id)}
              <li class="block-checkout__line">
                {#if line.image != null}
                  <div class="block-checkout__media">
                    <img
                      class="block-checkout__image"
                      src={line.image.src}
                      alt={line.image.alt}
                      width={line.image.width}
                      height={line.image.height}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                {/if}
                <div class="block-checkout__text">
                  <p class="block-checkout__line-title text-emphasis-body-medium">
                    {#if line.href != null}
                      <BlockLinkButton
                        link={{ label: line.title, href: line.href }}
                        render={link}
                        class="block-checkout__link"
                      />
                    {:else}
                      {line.title}
                    {/if}
                  </p>
                  {#if line.description != null}
                    <p class="block-checkout__line-description text-default-body-small">
                      {line.description}
                    </p>
                  {/if}
                  <p class="block-checkout__line-quantity text-default-body-small">
                    {filterCountLabel(lineQuantityLabel, line.quantity)}
                  </p>
                  {#if line.note != null}
                    <p class="block-checkout__line-note text-default-body-small">{line.note}</p>
                  {/if}
                </div>
                {#if line.total != null}
                  <p class="block-checkout__money text-emphasis-body-medium">{line.total}</p>
                {:else}
                  <ProductPrice
                    price={line.price}
                    size="sm"
                    class="block-checkout__money text-emphasis-body-medium"
                    {compareAtLabel}
                    {priceLabel}
                  />
                {/if}
              </li>
            {/each}
          </ul>
        {/if}
        {#if summaryNote}
          <div class="block-checkout__summary-note">{@render summaryNote()}</div>
        {/if}
        <OrderSummary {summary} />
      </div>
      <form bind:this={form} class="block-checkout__form" novalidate onsubmit={submit}>
        {#each sections as section, index (section.id)}
          <fieldset class="block-checkout__section" data-checkout-section={section.id}>
            <legend class="block-checkout__legend text-strong-heading-small">
              {section.title}
            </legend>
            {#if section.description != null}
              <p class="block-checkout__section-description text-default-body-medium">
                {section.description}
              </p>
            {/if}
            {#if section.fields != null}
              <div class="block-checkout__fields">
                {#each checkoutSectionFields(sections, index) as field (field.name)}
                  <div
                    class={cx(
                      "block-checkout__field",
                      `block-checkout__field--${field.width === "half" ? "half" : "full"}`,
                    )}
                    data-checkout-field={field.name}
                  >
                    <BlockField
                      {field}
                      value={current[field.name] ?? ""}
                      error={problems.shown[field.name]}
                      onValueChange={(value) => change(field.name, value)}
                    />
                  </div>
                {/each}
              </div>
            {:else if section.choices != null}
              {@const name = section.name ?? ""}
              <!-- The form still decides the choice (`heldValue`): a card whose
                   change the caller doesn't make goes back. -->
              {@const choice = heldValue<string>(
                () => current[name] ?? "",
                (next) => {
                  if (next != null) change(name, next);
                },
              )}
              <div class="block-checkout__choices" data-checkout-field={section.name}>
                <RadioCardGroup
                  name={section.name}
                  options={section.choices.map((choice) => ({
                    value: choice.value,
                    label: checkoutChoiceLabel(choice, choiceLabel),
                    description: choice.description,
                    disabled: choice.disabled,
                  }))}
                  bind:value={choice.get, (next) => choice.set(next ?? undefined)}
                  error={problems.shown[name]}
                />
              </div>
            {:else}
              <div class="block-checkout__content">
                {#if sectionContent && section.content != null}
                  {@render sectionContent(section, index)}
                {/if}
              </div>
            {/if}
          </fieldset>
        {/each}
        {#if terms}
          <div class="block-checkout__terms">{@render terms()}</div>
        {/if}
        {#if status === "error" && errorMessage}
          <div class="block-checkout__alert">
            <Alert variant="error">{@render errorMessage()}</Alert>
          </div>
        {/if}
        <div class="block-checkout__submit">
          <Button type="submit" size="lg" loading={busy}>{submitLabel}</Button>
        </div>
      </form>
    </div>
  </div>
</Section>
