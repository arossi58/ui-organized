<!--
  Test fixture: one of the date components, inside an Ark LocaleProvider when
  `provided` is set, and on its own when it isn't.
-->
<script lang="ts">
  import type { Component } from "svelte";
  import { LocaleProvider } from "@ark-ui/svelte";

  let {
    component: Inner,
    props = {},
    provided,
  }: {
    // Any of three components, each with props of its own.
    component: Component<any>;
    props?: Record<string, unknown>;
    provided?: string;
  } = $props();
</script>

{#if provided}
  <LocaleProvider locale={provided}><Inner {...props} /></LocaleProvider>
{:else}
  <Inner {...props} />
{/if}
