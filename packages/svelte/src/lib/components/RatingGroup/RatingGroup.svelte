<script lang="ts">
  import { RatingGroup as ArkRatingGroup } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import {
    CONTROL_ICON_SIZE,
    ratingFormValue,
    ratingGroupStyles,
    type ControlSize,
  } from "@ui-organized/core";
  import Icon from "../Icon/Icon.svelte";
  import FieldError from "../FieldError/FieldError.svelte";
  import type { RatingGroupProps } from "./RatingGroup.types.js";
  // The shared field chrome, ahead of this component's own sheet, which may override it.
  import "@ui-organized/core/components/Field/Field.css";
  import "@ui-organized/core/components/RatingGroup/RatingGroup.css";
  import { glyph } from "../../icons/glyph.js";
  import { keptValue } from "../../internal/kept.svelte.js";
  import { untrack } from "svelte";
  import { formReset, sameValue } from "../../internal/formReset.svelte.js";
  import { reportableInput } from "../../internal/reportableInput.js";

  const DEFAULT_COUNT = 5;

  let {
    label,
    helperText,
    error,
    count = DEFAULT_COUNT,
    value = $bindable(),
    defaultValue,
    onValueChange,
    allowHalf,
    size = "md",
    variant,
    readOnly,
    disabled,
    required,
    name,
    class: className,
  }: RatingGroupProps = $props();

  // Kept as well as written, so a change to a spread caller's props can't undo it.
  const kept = keptValue(() => value, (next) => (value = next));

  // A form reset brings back the starting value, the value at mount if
  // controlled, and reports it as an edit would (see formReset).
  let resetRoot = $state<HTMLElement | null>(null);
  const start = untrack(() => value ?? defaultValue);
  formReset(
    () => resetRoot,
    () => {
      const next = start ?? -1;
      if (kept.current === undefined || sameValue(kept.current, next)) return;
      kept.current = next;
      onValueChange?.(next);
    },
  );

  const isInvalid = $derived(!!error);
  const errorMessage = $derived(typeof error === "string" ? error : undefined);
  const iconSize = $derived(CONTROL_ICON_SIZE[size as ControlSize]);
  const hiddenInput = reportableInput("rating-group", '[data-part="item"][tabindex="0"]');
</script>

<ArkRatingGroup.Root
  bind:ref={resetRoot}
  class={clsx(ratingGroupStyles({ size, variant }), className)}
  {count}
  value={kept.current}
  {defaultValue}
  onValueChange={(details) => {
    kept.current = details.value;
    onValueChange?.(details.value);
  }}
  {allowHalf}
  {readOnly}
  {disabled}
  {required}
  {name}
>
  {#if label}
    <ArkRatingGroup.Label class="field__label">
      {label}
      {#if required}<span class="field__required" aria-hidden="true"></span>{/if}
    </ArkRatingGroup.Label>
  {/if}
  <ArkRatingGroup.Control class="rating-group__control">
    <!--
      `api.items` is the machine's index list — the source of truth for how many
      stars exist, so `count` never has to be walked twice. The Svelte context
      part hands the api over as an accessor, hence `api()`.
    -->
    <ArkRatingGroup.Context>
      {#snippet render(api)}
        {#each api().items as index (index)}
          <ArkRatingGroup.Item {index} class="rating-group__item">
            <Icon name={glyph("star")} size={iconSize} class="rating-group__star" />
            <!--
              The half state is a clipped copy laid over the empty star. Ark sets
              data-half on the item; the width is what does the clipping, so the
              two stars stay pixel-aligned.
            -->
            {#if allowHalf}
              <span class="rating-group__half" aria-hidden="true">
                <Icon name={glyph("star")} size={iconSize} class="rating-group__star" />
              </span>
            {/if}
          </ArkRatingGroup.Item>
        {/each}
      {/snippet}
    </ArkRatingGroup.Context>
  </ArkRatingGroup.Control>
  {#if helperText && !isInvalid}
    <span class="field__description">{helperText}</span>
  {/if}
  {#if isInvalid && errorMessage}
    <FieldError message={errorMessage} />
  {/if}
  <!--
    Empty while unrated, not Ark's -1, so a server never reads it as an answer
    and `required` blocks the submit; visually hidden rather than `hidden`, so
    the browser can say why. Focus moves on to the star that takes it.
  -->
  <ArkRatingGroup.Context>
    {#snippet render(api)}
      <ArkRatingGroup.HiddenInput {...hiddenInput} value={ratingFormValue(api().value)} />
    {/snippet}
  </ArkRatingGroup.Context>
</ArkRatingGroup.Root>
