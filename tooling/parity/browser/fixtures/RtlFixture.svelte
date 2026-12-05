<!--
  A fixture inside Svelte's DirectionProvider, for a right-to-left scenario.
  The provider renders no element, so the DOM under #mount is the fixture's own.
-->
<script lang="ts">
  import type { Component } from "svelte";
  import { DirectionProvider } from "@ui-organized/svelte";

  let {
    fixture: Fixture,
    props,
  }: { fixture: Component<Record<string, unknown>>; props: Record<string, unknown> } = $props();
</script>

<DirectionProvider dir="rtl">
  <Fixture {...props} />
</DirectionProvider>
