<!--
  Test fixture: Contact, Locations and StatusPage whose links render through
  each block's `link` snippet, as a router's link component would: an anchor
  with its own `href`, holding the label the block hands over.
-->
<script lang="ts">
  import type { ButtonPropsFn } from "@ui-organized/svelte";
  import type { Snippet } from "svelte";
  import Contact from "./components/Contact/Contact.svelte";
  import Locations from "./components/Locations/Locations.svelte";
  import StatusPage from "./components/StatusPage/StatusPage.svelte";
  import type { BlockLink, ContactMethod, Location, StatusPageAction } from "./types.js";

  let {
    methods = [],
    locations = [],
    actions = [],
  }: {
    methods?: ContactMethod[];
    locations?: Location[];
    actions?: StatusPageAction[];
  } = $props();
</script>

{#snippet link(item: BlockLink, props: ButtonPropsFn, content: Snippet)}
  <a href={`#routed-${item.href?.slice(1)}`} data-router="" {...props()}>{@render content()}</a>
{/snippet}

<Contact title="Contact" fields={[]} {methods} {link} />
<Locations title="Offices" {locations} {link} />
<StatusPage title="Not found" {actions} {link} />
