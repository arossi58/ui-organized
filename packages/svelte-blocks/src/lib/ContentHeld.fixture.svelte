<!--
  Test fixture: Wave 3's bindable state held by a caller that doesn't move it,
  which is a binding whose setter ignores what is written (React's controlled
  prop with no handler).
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
    onChange,
  }: {
    categories: BlockCategoryData[];
    items: PortfolioItem[];
    jobs: CareersJob[];
    departments: BlockCategoryData[];
    onChange: (what: string, next: string | null) => void;
  } = $props();
</script>

{#snippet none()}<p data-slot="none">Nothing</p>{/snippet}

<CollectionHeader
  title="Journal"
  {categories}
  allLabel="All"
  search={{}}
  bind:category={() => "brand", () => {}}
  bind:query={() => "grid", () => {}}
  onCategoryChange={(next) => onChange("topic", next)}
  onQueryChange={(next) => onChange("query", next)}
/>
<Portfolio
  title="Work"
  {items}
  filter={{ categories, allLabel: "All work" }}
  noResults={none}
  bind:category={() => "brand", () => {}}
  onCategoryChange={(next) => onChange("category", next)}
/>
<Careers
  title="Roles"
  {jobs}
  {departments}
  allLabel="All"
  noJobs={none}
  bind:department={() => "design", () => {}}
  onDepartmentChange={(next) => onChange("department", next)}
/>
