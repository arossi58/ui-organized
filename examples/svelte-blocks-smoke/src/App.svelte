<script lang="ts">
  import { Button } from "@ui-organized/svelte";
  import {
    CallToAction,
    Container,
    FeatureGrid,
    Footer,
    Grid,
    Hero,
    Metrics,
    Prose,
    Section,
    SplitSection,
  } from "@ui-organized/svelte-blocks";
  import Spark from "./Spark.svelte";

  const CELLS = ["Plan", "Build", "Ship"];
</script>

<main>
  <Hero title="Ship the page" description="Sections that follow your theme.">
    {#snippet actions()}<Button>Get started</Button>{/snippet}
    {#snippet media()}<img src="/screen.png" alt="The product" width="1600" height="900" />{/snippet}
  </Hero>
  <FeatureGrid
    variant="cards"
    title="Why it helps"
    items={[
      {
        title: "Fast",
        description: "Ships today.",
        icon: Spark,
        action: { label: "How", href: "/how" },
      },
      { title: "Themed", description: "Follows your tokens.", media: "/themes.png" },
    ]}
  >
    {#snippet itemMedia(item)}<img src={String(item.media)} alt="" width="640" height="360" />{/snippet}
  </FeatureGrid>
  <!-- No `trend`: its arrow is a glyph from an icon set, and this app registers none. -->
  <Metrics
    variant="cards"
    title="By the numbers"
    items={[
      { label: "Teams", value: "12,400", delta: "+18%", description: "this year" },
      { label: "Uptime", value: "99.98%" },
      { label: "Countries", value: "140" },
    ]}
  />
  <Section tone="inverse" aria-labelledby="smoke-title">
    <h2 id="smoke-title">Blocks smoke</h2>
    <Grid>
      {#each CELLS as cell (cell)}
        <div>{cell}</div>
      {/each}
    </Grid>
  </Section>
  <SplitSection mediaPosition="start" title="See every order">
    {#snippet actions()}<Button>Start</Button>{/snippet}
    {#snippet media()}<img src="/screen.png" alt="The orders screen" width="1200" height="900" />{/snippet}
  </SplitSection>
  <CallToAction variant="card" align="start" title="Start today">
    {#snippet actions()}<Button>Create an account</Button>{/snippet}
  </CallToAction>
  <Section width="sm">
    <Prose size="lg" as="article">
      <h2>Release notes</h2>
      <p>Lead with what changed. <a href="/guide">The upgrade guide</a> has the rest.</p>
      <ul>
        <li>What changed</li>
        <li>Who it affects</li>
      </ul>
    </Prose>
  </Section>
  <Container>
    <p>A bare Container between sections.</p>
  </Container>
</main>
<Footer
  tagline="Sections for marketing pages."
  columns={[
    { title: "Product", links: [{ label: "Pricing", href: "/pricing", current: true }] },
    { title: "Company", links: [{ label: "About", href: "/about" }] },
  ]}
  legal="© 2026"
  legalLinks={[{ label: "Privacy", href: "/privacy" }]}
>
  {#snippet brand()}<strong>Blocks</strong>{/snippet}
</Footer>
