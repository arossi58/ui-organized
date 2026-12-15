<!--
  Test fixture: a FeatureGrid and a Footer whose links render through the
  block's `link` snippet, as a router's link component would: an anchor with
  its own `href` for a link that has one, a `<button>` for one that doesn't.
-->
<script lang="ts">
  import type { ButtonPropsFn } from "@ui-organized/svelte";
  import FeatureGrid from "./components/FeatureGrid/FeatureGrid.svelte";
  import Footer from "./components/Footer/Footer.svelte";
  import type { BlockLink, FeatureItem } from "./types.js";

  let {
    items = [],
    links = [],
  }: { items?: FeatureItem[]; links?: BlockLink[] } = $props();
</script>

{#snippet link(item: BlockLink, props: ButtonPropsFn)}
  {#if item.href}
    <a href={`#routed-${item.href.slice(1)}`} data-router="" {...props()}>{item.label}</a>
  {:else}
    <button type="button" data-router="" {...props()}>{item.label}</button>
  {/if}
{/snippet}

<FeatureGrid title="Features" {items} {link} />
<Footer {links} {link} />
