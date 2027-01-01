<!--
  Test fixture: what `useLocale` reads, with no provider, under an Ark
  LocaleProvider, or under a DirectionProvider.
-->
<script lang="ts">
  import { LocaleProvider } from "@ark-ui/svelte";
  import DirectionProvider from "./DirectionProvider.svelte";
  import LocaleText from "./LocaleText.fixture.svelte";

  let { provider }: { provider?: "locale" | "direction" } = $props();
</script>

{#if provider === "locale"}
  <LocaleProvider locale="de-DE"><LocaleText /></LocaleProvider>
{:else if provider === "direction"}
  <DirectionProvider dir="rtl"><LocaleText /></DirectionProvider>
{:else}
  <LocaleText />
{/if}
