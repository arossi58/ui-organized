<script lang="ts">
  import { AngleSlider as ArkAngleSlider } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import { angleSliderStyles } from "@ui-organized/core";
  import FieldError from "../FieldError/FieldError.svelte";
  import type { AngleSliderProps } from "./AngleSlider.types.js";
  // The shared field chrome, ahead of this component's own sheet, which may override it.
  import "@ui-organized/core/components/Field/Field.css";
  import "@ui-organized/core/components/AngleSlider/AngleSlider.css";
  import { keptValue } from "../../internal/kept.svelte.js";
  import { untrack } from "svelte";
  import { formReset, sameValue } from "../../internal/formReset.svelte.js";

  let {
    label,
    helperText,
    error,
    value = $bindable(),
    defaultValue,
    onValueChange,
    onValueChangeEnd,
    step,
    markers,
    // Shown by default, as in the React library: the dial's whole readout is
    // the angle, and a ring with no number in it says nothing.
    showValue = true,
    size,
    disabled,
    readOnly,
    name,
    class: className,
  }: AngleSliderProps = $props();

  // Kept as well as written, so a change to a spread caller's props can't undo it.
  const kept = keptValue(() => value, (next) => (value = next));

  // A form reset brings back the starting value, the value at mount if
  // controlled, and reports it as an edit would (see formReset).
  let resetRoot = $state<HTMLElement | null>(null);
  const start = untrack(() => value ?? defaultValue);
  formReset(
    () => resetRoot,
    () => {
      const next = start ?? 0;
      if (kept.current === undefined || sameValue(kept.current, next)) return;
      kept.current = next;
      onValueChange?.(next);
    },
  );

  const isInvalid = $derived(!!error);
  const errorMessage = $derived(typeof error === "string" ? error : undefined);
</script>

<ArkAngleSlider.Root
  bind:ref={resetRoot}
  class={clsx(angleSliderStyles({ size }), className)}
  value={kept.current}
  {defaultValue}
  onValueChange={(details) => {
    kept.current = details.value;
    onValueChange?.(details.value);
  }}
  onValueChangeEnd={onValueChangeEnd && ((details) => onValueChangeEnd(details.value))}
  {step}
  invalid={isInvalid}
  {disabled}
  {readOnly}
  {name}
>
  <ArkAngleSlider.Control class="angle-slider__control">
    {#if markers && markers.length > 0}
      <ArkAngleSlider.MarkerGroup class="angle-slider__markers">
        {#each markers as marker (marker)}
          <!-- A <span>, Ark's own element here and, since 5.40, Ark React's. -->
          <ArkAngleSlider.Marker value={marker} class="angle-slider__marker" />
        {/each}
      </ArkAngleSlider.MarkerGroup>
    {/if}
    <!--
      The readout sits in the hollow of the ring. It stays inside Control so it
      is centred on the dial rather than on the field column, and CSS makes it
      click-through so the dial still tracks a press on it. Same placement as the
      React library — `.angle-slider__readout` is the shared rule that positions
      it, and the header this used to render had no rule at all.
    -->
    {#if showValue || label}
      <div class="angle-slider__readout">
        <!--
          Ark's default text is the CSS angle (`135deg`). Supplying children
          overrides it, so the readout is typeset as a degree rather than spelled
          like a stylesheet value.

          ── Why the projected props are dropped ───────────────────────────────

          `@ark-ui/react` (5.40 still) never calls `getValueTextProps()` — it
          renders the caller's props and the degree text and nothing else — so
          its readout carries no `id`, `data-scope` or `data-part` at all. This is the
          wrapper, not the machine: both zag versions expose the getter. Ark
          Svelte does call it, so spreading here would give this library three
          attributes React's has none of, and an extra `id` shifts every later
          element's placeholder in the parity gate.

          So the element is written out in full rather than projected. When Ark
          React starts calling the getter, spread `props({ class: … })` instead —
          the gate goes red at that point, which is how you will find out.
        -->
        {#if showValue}
          <ArkAngleSlider.ValueText>
            {#snippet asChild()}
              <span class="angle-slider__value">
                <ArkAngleSlider.Context>
                  {#snippet render(api)}{`${api().value}°`}{/snippet}
                </ArkAngleSlider.Context>
              </span>
            {/snippet}
          </ArkAngleSlider.ValueText>
        {/if}
        {#if label}
          <ArkAngleSlider.Label class="angle-slider__label">{label}</ArkAngleSlider.Label>
        {/if}
      </div>
    {/if}
    <ArkAngleSlider.Thumb class="angle-slider__thumb" />
  </ArkAngleSlider.Control>
  {#if helperText && !isInvalid}
    <span class="field__description">{helperText}</span>
  {/if}
  {#if isInvalid && errorMessage}
    <FieldError message={errorMessage} />
  {/if}
  <!-- zag's hidden input leaves `disabled` off, so a disabled one was still sent (#323). -->
  <ArkAngleSlider.HiddenInput {disabled} />
</ArkAngleSlider.Root>
