<!--
  Test fixture: Pricing's `period`, FAQ's `open` and HeaderNav's `open`, each
  bound to the caller's own state, which it writes out beside them.
-->
<script lang="ts">
  import FAQ from "./components/FAQ/FAQ.svelte";
  import HeaderNav from "./components/HeaderNav/HeaderNav.svelte";
  import Pricing from "./components/Pricing/Pricing.svelte";
  import type { FAQItem, HeaderNavItem, PricingPeriod, PricingTier } from "./types.js";

  let {
    periods,
    tiers,
    questions,
    items,
  }: {
    periods: PricingPeriod[];
    tiers: PricingTier[];
    questions: FAQItem[];
    items: HeaderNavItem[];
  } = $props();

  let period = $state("year");
  let open = $state<string[]>([]);
  let sheet = $state(false);
</script>

<Pricing title="Plans" {periods} {tiers} bind:period />
<FAQ title="Questions" items={questions} bind:open />
<HeaderNav {items} bind:open={sheet} />
<output data-bound="period">{period}</output>
<output data-bound="open">{open.join(",")}</output>
<output data-bound="sheet">{String(sheet)}</output>
<button type="button" data-set="month" onclick={() => (period = "month")}>Monthly</button>
<button type="button" data-set="sheet" onclick={() => (sheet = true)}>Open the sheet</button>
