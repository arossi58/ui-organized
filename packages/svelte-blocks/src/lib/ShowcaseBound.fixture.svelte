<!--
  Test fixture: FeatureTabs' `value` and Integrations' `category` and `query`,
  each bound to the caller's own state, which it writes out beside them.
-->
<script lang="ts">
  import FeatureTabs from "./components/FeatureTabs/FeatureTabs.svelte";
  import Integrations from "./components/Integrations/Integrations.svelte";
  import type { FeatureTabsItem, IntegrationItem, IntegrationsFilter } from "./types.js";

  let {
    features,
    integrations,
    filter,
  }: {
    features: FeatureTabsItem[];
    integrations: IntegrationItem[];
    filter: IntegrationsFilter;
  } = $props();

  let value = $state("tasks");
  let category = $state<string | null>("data");
  let query = $state("");
</script>

{#snippet none()}<p data-slot="noResults">Nothing</p>{/snippet}

<FeatureTabs title="Features" items={features} bind:value />
<Integrations
  title="Integrations"
  items={integrations}
  {filter}
  search={{}}
  noResults={none}
  bind:category
  bind:query
/>
<output data-bound="value">{value}</output>
<output data-bound="category">{String(category)}</output>
<output data-bound="query">{query}</output>
<button type="button" data-set="files" onclick={() => (value = "files")}>Files</button>
<button type="button" data-set="all" onclick={() => (category = null)}>All</button>
<button type="button" data-set="query" onclick={() => (query = "export")}>Export</button>
