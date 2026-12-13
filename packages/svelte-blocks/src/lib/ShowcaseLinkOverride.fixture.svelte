<!--
  Test fixture: FeatureTabs, Team, Banner, Awards and Integrations whose links
  render through each block's `link` snippet, as a router's link component
  would: an anchor with its own `href`, holding the content the block hands
  over (the label, an icon, a wall's avatar or an Integrations tile).
-->
<script lang="ts">
  import type { ButtonPropsFn } from "@ui-organized/svelte";
  import type { Snippet } from "svelte";
  import Awards from "./components/Awards/Awards.svelte";
  import Banner from "./components/Banner/Banner.svelte";
  import FeatureTabs from "./components/FeatureTabs/FeatureTabs.svelte";
  import Integrations from "./components/Integrations/Integrations.svelte";
  import Team from "./components/Team/Team.svelte";
  import type {
    AwardItem,
    BlockLink,
    FeatureTabsItem,
    IntegrationItem,
    TeamMember,
  } from "./types.js";

  let {
    features = [],
    members = [],
    wall = [],
    action,
    awards = [],
    integrations = [],
  }: {
    features?: FeatureTabsItem[];
    members?: TeamMember[];
    wall?: TeamMember[];
    action?: BlockLink;
    awards?: AwardItem[];
    integrations?: IntegrationItem[];
  } = $props();
</script>

{#snippet link(item: BlockLink, props: ButtonPropsFn, content: Snippet)}
  <a href={`#routed-${item.href?.slice(1)}`} data-router="" {...props()}>{@render content()}</a>
{/snippet}

<FeatureTabs title="Features" items={features} {link} />
<Team title="Team" variant="cards" {members} {link} />
<Team title="Everyone" variant="wall" members={wall} {link} />
<Banner message="News" {action} {link} />
<Awards title="Awards" items={awards} {link} />
<Integrations title="Tiles" items={integrations} {link} />
<Integrations title="Cards" variant="cards" items={integrations} {link} />
