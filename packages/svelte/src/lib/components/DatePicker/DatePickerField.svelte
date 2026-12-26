<!--
  Multiple mode's field: the picked dates as tags on one line with a "+N" for
  those that do not fit, as a multiple Select shows its choices. There is
  nothing to type: Ark's trigger, stretched under the tags (see DatePicker.css),
  is the field, and opens the calendar wherever it is clicked. It holds the
  dates as visually hidden text, and is named by the label and that text; the
  tags are aria-hidden and their remove buttons pointer-only, as Select's are.

  Every tag renders so it can be measured; the overflow is marked and hidden by
  CSS. Without layout (the server, jsdom) nothing is measured and all show.

  The form input after them sends the dates as the field shows them, joined as
  a TagsInput joins its tags, and carries `required`: visually hidden rather
  than `hidden`, so the browser can say why an empty one blocks a submit, and
  passing focus on to the field. React's MultipleField does the same.
-->
<script lang="ts">
  import { DatePicker as ArkDatePicker, useDatePickerContext } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import { measureTagRow, tagStyles } from "@ui-organized/core";
  import Icon from "../Icon/Icon.svelte";
  import { glyph } from "../../icons/glyph.js";
  import { reportableInput } from "../../internal/reportableInput.js";

  let {
    machineId,
    hasLabel,
    iconSize,
    interactive,
    name,
    required,
    disabled,
  }: {
    machineId: string;
    hasLabel: boolean;
    iconSize: number;
    interactive: boolean;
    name?: string;
    required?: boolean;
    disabled?: boolean;
  } = $props();

  /** The remove glyph is smaller than a content icon, as on Tag (and Select). */
  const REMOVE_ICON_SIZE = 12;

  const api = useDatePickerContext();
  const reportable = reportableInput("date-picker", '[data-part="trigger"]');
  let row = $state<HTMLDivElement | null>(null);
  let fits = $state<number | null>(null);

  const shown = $derived(api().valueAsString);
  const text = $derived(shown.join(", "));
  const valueId = $derived(`datepicker:${machineId}:value`);
  // With no label, the trigger's own name ("Open calendar") leads instead.
  const namedBy = $derived(
    hasLabel ? `datepicker:${machineId}:label:0` : `datepicker:${machineId}:trigger`,
  );

  $effect(() => {
    // Re-measure whenever the dates change, and whenever anything resizes.
    void shown.join("\u0000");
    const el = row;
    if (!el) return;
    const measure = () => (fits = measureTagRow(el, Number.parseFloat(getComputedStyle(el).columnGap) || 0));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    for (const tag of el.querySelectorAll(":scope > [data-tag]")) observer.observe(tag);
    return () => observer.disconnect();
  });

  const fitting = $derived(fits ?? shown.length);
  const more = $derived(shown.length - fitting);
  const tag = tagStyles({ variant: "neutral", size: "sm", appearance: "subtle" });

  function remove(index: number) {
    api().setValue(api().value.filter((_, at) => at !== index));
  }
</script>

<ArkDatePicker.Trigger class="date-picker__field" aria-labelledby={`${namedBy} ${valueId}`}>
  <span id={valueId} class="date-picker__value">{text}</span>
</ArkDatePicker.Trigger>
<div class="date-picker__tags" aria-hidden="true" bind:this={row}>
  {#each shown as date, index (api().value[index]?.toString() ?? index)}
    <span class={tag} data-tag="" data-overflowed={index >= fitting ? "" : undefined}>
      <span class="tag__label">{date}</span>
      {#if interactive}
        <button
          type="button"
          class="tag__remove"
          tabindex="-1"
          aria-label={`Remove ${date}`}
          onpointerdown={(event) => event.preventDefault()}
          onclick={() => remove(index)}
        >
          <Icon name={glyph("close")} size={REMOVE_ICON_SIZE} />
        </button>
      {/if}
    </span>
  {/each}
  {#if more > 0}
    <span class={clsx(tag, "date-picker__tag-more")}><span class="tag__label">+{more}</span></span>
  {/if}
</div>
<span class="date-picker__indicator" aria-hidden="true">
  <Icon name={glyph("calendar")} size={iconSize} />
</span>
<input {...reportable} {name} value={text} {required} {disabled} />
