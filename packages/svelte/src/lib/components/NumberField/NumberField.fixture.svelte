<!--
  Test fixture: a NumberField in a form, under an Ark LocaleProvider when
  `locale` is given. With `fed`, the page holds the value and feeds each
  number the field reports straight back, and a button sets it to 5.
-->
<script lang="ts">
  import { untrack } from "svelte";
  import { LocaleProvider } from "@ark-ui/svelte";
  import NumberField from "./NumberField.svelte";

  let {
    locale,
    format,
    defaultValue,
    value: start,
    fed = false,
  }: {
    locale?: string;
    format?: Intl.NumberFormatOptions;
    defaultValue?: number;
    value?: number | null;
    fed?: boolean;
  } = $props();

  // The page's own value, starting from the one it was given.
  let value = $state(untrack(() => (fed ? (start ?? null) : start)));
</script>

{#snippet field()}
  {#if fed}
    <NumberField
      name="n"
      label="Price"
      {format}
      {value}
      onValueChange={(next) => (value = next)}
      formValue="data"
    />
    <button type="button" data-testid="five" onclick={() => (value = 5)}>Five</button>
  {:else}
    <NumberField name="n" label="Price" {format} {defaultValue} {value} formValue="data" />
  {/if}
{/snippet}

<form>
  {#if locale}
    <LocaleProvider {locale}>{@render field()}</LocaleProvider>
  {:else}
    {@render field()}
  {/if}
</form>
