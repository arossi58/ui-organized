<!--
  Test fixture: Wave 3's bindable state (CollectionHeader's `category` and
  `query`, Portfolio's `category` and Careers' `department`), each bound to
  the caller's own state, which it writes out beside them.
-->
<script lang="ts">
  import Careers from "./components/Careers/Careers.svelte";
  import CollectionHeader from "./components/CollectionHeader/CollectionHeader.svelte";
  import Portfolio from "./components/Portfolio/Portfolio.svelte";
  import type { BlockCategoryData, CareersJob, PortfolioItem } from "./types.js";

  let {
    categories,
    items,
    jobs,
    departments,
  }: {
    categories: BlockCategoryData[];
    items: PortfolioItem[];
    jobs: CareersJob[];
    departments: BlockCategoryData[];
  } = $props();

  let topic = $state<string | null>("guides");
  let query = $state("");
  let category = $state<string | null>("brand");
  let department = $state<string | null>("design");
</script>

{#snippet none()}<p data-slot="none">Nothing</p>{/snippet}

<CollectionHeader
  title="Journal"
  {categories}
  allLabel="All"
  search={{}}
  bind:category={topic}
  bind:query
/>
<Portfolio
  title="Work"
  {items}
  filter={{ categories, allLabel: "All work" }}
  noResults={none}
  bind:category
/>
<Careers title="Roles" {jobs} {departments} allLabel="All" noJobs={none} bind:department />
<output data-bound="topic">{String(topic)}</output>
<output data-bound="query">{query}</output>
<output data-bound="category">{String(category)}</output>
<output data-bound="department">{String(department)}</output>
<button type="button" data-set="topic" onclick={() => (topic = null)}>All topics</button>
<button type="button" data-set="query" onclick={() => (query = "tokens")}>Tokens</button>
<button type="button" data-set="category" onclick={() => (category = null)}>All work</button>
<button type="button" data-set="department" onclick={() => (department = null)}>All roles</button>
