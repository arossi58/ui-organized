<script setup lang="ts">
import { Button, Tag } from "@ui-organized/vue";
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
  type FeatureItem,
  type FooterColumn,
  type MetricItem,
} from "@ui-organized/vue-blocks";

const CELLS = ["Tokens", "Components", "Themes"];

// No icons or trend arrows: this app registers no icon set, and the smoke
// gate fails on any console warning.
const FEATURES: FeatureItem[] = [
  {
    title: "Tokens",
    description: "Colour, type and space as variables.",
    action: { label: "Read the guide", href: "#tokens" },
  },
  { title: "Components", description: "Four libraries, one stylesheet.", media: "components" },
  { title: "Themes", description: "A brand in a few minutes." },
];

const METRICS: MetricItem[] = [
  { label: "Components", value: "120", delta: "+12", description: "since 6.0" },
  { label: "Frameworks", value: "4" },
  { label: "Themes", value: "37" },
];

const COLUMNS: FooterColumn[] = [
  {
    title: "Product",
    links: [
      { label: "Blocks", href: "#blocks", current: true },
      { label: "Pricing", href: "#pricing" },
    ],
  },
  { title: "Company", links: [{ label: "About", href: "#about" }] },
];
</script>

<template>
  <main>
    <Section tone="inverse">
      <h2>Ship the page</h2>
      <Grid>
        <div v-for="cell in CELLS" :key="cell">{{ cell }}</div>
      </Grid>
    </Section>
    <Container>
      <p>Sections that follow your theme.</p>
    </Container>
    <Hero title="Ship the page" description="Blocks built from the components you already use.">
      <template #badge><Tag>New</Tag></template>
      <template #actions><Button href="#start">Get started</Button></template>
    </Hero>
    <SplitSection
      eyebrow="Blocks"
      title="Every section of a marketing page"
      description="Laid out against their container."
    >
      <template #media><div class="smoke-media">Screenshot</div></template>
      <template #actions><Button intent="secondary">Browse</Button></template>
    </SplitSection>
    <FeatureGrid title="What you get" variant="cards" :items="FEATURES">
      <template #item-media="{ item }"
        ><div class="smoke-media">{{ item.media }}</div></template
      >
    </FeatureGrid>
    <Metrics title="By the numbers" :items="METRICS" />
    <CallToAction title="Start building today" variant="card">
      <template #actions><Button>Start for free</Button></template>
    </CallToAction>
    <Section width="sm">
      <Prose>
        <h2>Release notes</h2>
        <p>Seven blocks, <a href="#notes">in every framework</a>.</p>
      </Prose>
    </Section>
    <Footer tagline="A design system for four frameworks." :columns="COLUMNS" legal="© 2026">
      <template #brand>UI Organized</template>
    </Footer>
  </main>
</template>
