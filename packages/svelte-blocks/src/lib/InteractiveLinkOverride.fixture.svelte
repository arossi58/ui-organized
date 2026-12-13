<!--
  Test fixture: Pricing, LogoCloud, ComparisonTable and HeaderNav whose links
  render through each block's `link` snippet, as a router's link component
  would: an anchor with its own `href`, holding the content the block hands
  over (the label, or a LogoCloud's logo).
-->
<script lang="ts">
  import type { ButtonPropsFn } from "@ui-organized/svelte";
  import type { Snippet } from "svelte";
  import ComparisonTable from "./components/ComparisonTable/ComparisonTable.svelte";
  import HeaderNav from "./components/HeaderNav/HeaderNav.svelte";
  import LogoCloud from "./components/LogoCloud/LogoCloud.svelte";
  import Pricing from "./components/Pricing/Pricing.svelte";
  import type {
    BlockLink,
    ComparisonGroup,
    ComparisonPlan,
    HeaderNavItem,
    LogoCloudItem,
    PricingTier,
  } from "./types.js";

  let {
    tiers = [],
    onTierSelect,
    logos = [],
    plans = [],
    groups = [],
    items = [],
  }: {
    tiers?: PricingTier[];
    onTierSelect?: (tierId: string, period: string | undefined) => void;
    logos?: LogoCloudItem[];
    plans?: ComparisonPlan[];
    groups?: ComparisonGroup[];
    items?: HeaderNavItem[];
  } = $props();
</script>

{#snippet link(item: BlockLink, props: ButtonPropsFn, content: Snippet)}
  <a href={`#routed-${item.href?.slice(1)}`} data-router="" {...props()}>{@render content()}</a>
{/snippet}

{#snippet logo(item: LogoCloudItem)}
  <img src={`/${item.name}.svg`} alt="" data-logo={item.name} />
{/snippet}

<Pricing title="Plans" {tiers} {onTierSelect} {link} />
<LogoCloud title="Customers" {logos} itemLogo={logo} {link} />
<ComparisonTable title="Compare" {plans} {groups} {link} />
<HeaderNav {items} defaultOpen {link} />
