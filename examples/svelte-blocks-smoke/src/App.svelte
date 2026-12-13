<script lang="ts">
  import { Button, IconProvider, type IconSet } from "@ui-organized/svelte";
  import {
    CallToAction,
    ComparisonTable,
    Container,
    FAQ,
    FeatureGrid,
    Footer,
    Grid,
    HeaderNav,
    Hero,
    LogoCloud,
    Metrics,
    Pricing,
    Prose,
    Section,
    SplitSection,
    Testimonials,
  } from "@ui-organized/svelte-blocks";
  import Spark from "./Spark.svelte";

  const CELLS = ["Plan", "Build", "Ship"];

  // The interactive blocks draw the components' own glyphs (Pricing's checks,
  // Testimonials' stars, ComparisonTable's marks, HeaderNav's menu button)
  // from an icon set. This app installs no icon library, so it passes a set of
  // its own, the provider's documented route, with Spark standing in for each.
  // A glyph a set leaves out renders nothing, silently.
  const ICONS: IconSet = {
    library: "lucide",
    outline: { check: Spark, minus: Spark, star: Spark, menu: Spark },
    svgProps: (size) => ({ size }),
  };
</script>

<IconProvider icons={ICONS}>
  <HeaderNav
    items={[
      { label: "Product", links: [{ label: "Reports", href: "/reports" }] },
      { label: "Pricing", href: "/pricing", current: true },
    ]}
  >
    {#snippet brand()}<a href="/">Blocks</a>{/snippet}
    {#snippet actions()}<Button href="/signup">Sign up</Button>{/snippet}
  </HeaderNav>
  <main>
    <Hero title="Ship the page" description="Sections that follow your theme.">
      {#snippet actions()}<Button>Get started</Button>{/snippet}
      {#snippet media()}<img src="/screen.png" alt="The product" width="1600" height="900" />{/snippet}
    </Hero>
    <LogoCloud
      variant="marquee"
      align="start"
      title="Used by"
      logos={["Ottermill", "Quillworks", "Tidewell"].map((name) => ({ name }))}
    >
      {#snippet itemLogo()}<svg viewBox="0 0 96 32" width="96" height="32"></svg>{/snippet}
    </LogoCloud>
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
    <Pricing
      title="Plans"
      periods={[
        { id: "month", label: "Monthly" },
        { id: "year", label: "Yearly", badge: "Save 20%" },
      ]}
      tiers={[
        {
          id: "free",
          name: "Free",
          price: { amount: "$0" },
          features: ["One project"],
          action: { label: "Start free", href: "/signup" },
        },
        {
          id: "pro",
          name: "Pro",
          highlighted: true,
          price: { month: { amount: "$10" }, year: { amount: "$8" } },
          features: ["Ten projects", "Exports"],
          action: { label: "Choose Pro", href: "/signup?plan=pro" },
        },
      ]}
    />
    <CallToAction variant="card" align="start" title="Start today">
      {#snippet actions()}<Button>Create an account</Button>{/snippet}
    </CallToAction>
    <FAQ
      layout="split"
      title="Questions"
      defaultOpen={["trial"]}
      items={[
        { id: "trial", question: "Is there a trial?", answer: "Thirty days." },
        { id: "cancel", question: "Can I cancel?", answer: "At any time." },
      ]}
    />
    <Testimonials
      variant="carousel"
      perSlide={2}
      title="What teams say"
      label="Customer reviews"
      items={[
        {
          quote: "We shipped a month early.",
          author: { name: "Rowan Hale", description: "Design lead, Ottermill" },
          rating: 5,
        },
        {
          quote: "Our handoffs got quieter.",
          author: { name: "Iris Okafor", description: "Engineer, Tidewell" },
          rating: 4,
        },
        {
          quote: "Dark mode took an afternoon.",
          author: { name: "Sam Whitby", description: "Founder, Larkspur" },
          rating: 5,
        },
      ]}
    />
    <ComparisonTable
      title="Compare plans"
      plans={[
        { id: "free", name: "Free" },
        {
          id: "pro",
          name: "Pro",
          highlighted: true,
          action: { label: "Choose Pro", href: "/signup?plan=pro" },
        },
      ]}
      groups={[
        {
          id: "all",
          features: [
            { id: "projects", label: "Projects", values: { free: "1", pro: "10" } },
            { id: "exports", label: "Exports", values: { free: false, pro: true } },
          ],
        },
      ]}
    />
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
</IconProvider>
