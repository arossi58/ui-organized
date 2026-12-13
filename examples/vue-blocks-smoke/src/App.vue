<script setup lang="ts">
import { Button, Tag } from "@ui-organized/vue";
import {
  Awards,
  Banner,
  CallToAction,
  ComparisonTable,
  Container,
  FAQ,
  FeatureGrid,
  FeatureTabs,
  Footer,
  Gallery,
  Grid,
  HeaderNav,
  Hero,
  Integrations,
  LogoCloud,
  Metrics,
  Pricing,
  Prose,
  Section,
  SplitSection,
  Team,
  Testimonials,
  Timeline,
  type AwardItem,
  type ComparisonGroup,
  type ComparisonPlan,
  type FAQItem,
  type FeatureItem,
  type FeatureTabsItem,
  type FooterColumn,
  type GalleryImage,
  type HeaderNavItem,
  type IntegrationItem,
  type IntegrationsFilter,
  type LogoCloudItem,
  type MetricItem,
  type PricingPeriod,
  type PricingTier,
  type TeamMember,
  type TestimonialItem,
  type TimelineItem,
} from "@ui-organized/vue-blocks";

const CELLS = ["Tokens", "Components", "Themes"];

// No icons or trend arrows of the app's own: the smoke gate fails on any
// console warning, so every icon drawn is a component's glyph from the set
// main.ts registers.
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

const NAV: HeaderNavItem[] = [
  { label: "Product", links: [{ label: "Reports", href: "#reports" }] },
  { label: "Pricing", href: "#pricing", current: true },
];

const LOGOS: LogoCloudItem[] = ["Ottermill", "Quillworks", "Tidewell"].map((name) => ({ name }));

const PERIODS: PricingPeriod[] = [
  { id: "month", label: "Monthly" },
  { id: "year", label: "Yearly", badge: "Save 20%" },
];

const TIERS: PricingTier[] = [
  {
    id: "free",
    name: "Free",
    price: { amount: "$0" },
    features: ["One project"],
    action: { label: "Start free", href: "#signup" },
  },
  {
    id: "pro",
    name: "Pro",
    highlighted: true,
    price: { month: { amount: "$10" }, year: { amount: "$8" } },
    features: ["Ten projects", "Exports"],
    action: { label: "Choose Pro", href: "#signup-pro" },
  },
];

const QUESTIONS: FAQItem[] = [
  { id: "trial", question: "Is there a trial?", answer: "Thirty days." },
  { id: "cancel", question: "Can I cancel?", answer: "At any time." },
];

const QUOTES: TestimonialItem[] = [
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
];

const PLANS: ComparisonPlan[] = [
  { id: "free", name: "Free" },
  {
    id: "pro",
    name: "Pro",
    highlighted: true,
    action: { label: "Choose Pro", href: "#signup-pro" },
  },
];

const GROUPS: ComparisonGroup[] = [
  {
    id: "all",
    features: [
      { id: "projects", label: "Projects", values: { free: "1", pro: "10" } },
      { id: "exports", label: "Exports", values: { free: false, pro: true } },
    ],
  },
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

const TABS: FeatureTabsItem[] = [
  {
    id: "reports",
    label: "Reports",
    title: "Numbers you can act on",
    description: "Totals by day, week or month.",
    action: { label: "See a report", href: "#reports" },
    media: "reports",
  },
  { id: "tasks", label: "Tasks", title: "One list", description: "Assign, date and close." },
];

const MEMBERS: TeamMember[] = [
  {
    name: "Rowan Hale",
    role: "Design lead",
    bio: "Draws the system.",
    links: [{ label: "Rowan Hale's site", href: "#rowan" }],
  },
  { name: "Iris Okafor", role: "Engineer" },
  { name: "Sam Whitby", role: "Founder" },
];

const HISTORY: TimelineItem[] = [
  {
    date: "March 2022",
    dateTime: "2022-03",
    title: "First release",
    description: "Twelve components.",
  },
  { date: "June 2024", dateTime: "2024-06", title: "Four frameworks", media: "frameworks" },
];

// Inline pictures, so the smoke build fetches nothing.
const PICTURE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 3'%3E%3C/svg%3E";
const PICTURES: GalleryImage[] = [
  {
    id: "dawn",
    src: PICTURE,
    alt: "Hills at dawn",
    caption: "First light",
    width: 400,
    height: 300,
  },
  { id: "noon", src: PICTURE, alt: "Ridges at midday", width: 400, height: 300 },
  { id: "dusk", src: PICTURE, alt: "Hills at dusk", caption: "Dusk", width: 400, height: 300 },
];

const AWARDS: AwardItem[] = [
  { title: "Best developer tool", issuer: "Product Awards", year: "2025", href: "#tool" },
  { title: "Design of the year", issuer: "Interface Prize", year: "2024", logo: "medal" },
];

const INTEGRATIONS: IntegrationItem[] = [
  {
    name: "Email",
    description: "A summary on a schedule.",
    categories: ["messages"],
    action: { label: "Set up email", href: "#email" },
  },
  { name: "Calendar", description: "Due dates.", categories: ["messages"], logo: "calendar" },
  { name: "Exports", description: "A file every morning.", categories: ["files"] },
];

const KINDS: IntegrationsFilter = {
  allLabel: "All",
  categories: [
    { id: "messages", label: "Messages" },
    { id: "files", label: "Files" },
  ],
};
</script>

<template>
  <Banner
    tone="brand"
    title="New:"
    message="Blocks now ship in every library."
    dismissible
    :countdown="{ to: '2999-01-01T00:00:00Z' }"
    :action="{ label: 'See what\'s new', href: '#new' }"
  />
  <HeaderNav :items="NAV">
    <template #brand><a href="#top">Blocks</a></template>
    <template #actions><Button href="#signup">Sign up</Button></template>
  </HeaderNav>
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
    <LogoCloud variant="marquee" align="start" title="Used by" :logos="LOGOS">
      <template #item-logo
        ><svg viewBox="0 0 96 32" width="96" height="32" aria-hidden="true"
      /></template>
    </LogoCloud>
    <FeatureTabs title="How it works" :items="TABS">
      <template #item-media="{ item }"
        ><div class="smoke-media">{{ item.media }}</div></template
      >
    </FeatureTabs>
    <Integrations
      title="Works with your tools"
      variant="cards"
      :items="INTEGRATIONS"
      :filter="KINDS"
      :search="{ placeholder: 'Search integrations' }"
    >
      <template #item-logo
        ><svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"
      /></template>
      <template #no-results><p>Nothing matches.</p></template>
    </Integrations>
    <Metrics title="By the numbers" :items="METRICS" />
    <Pricing title="Plans" :periods="PERIODS" :tiers="TIERS" />
    <CallToAction title="Start building today" variant="card">
      <template #actions><Button>Start for free</Button></template>
    </CallToAction>
    <FAQ layout="split" title="Questions" :default-open="['trial']" :items="QUESTIONS" />
    <Testimonials
      variant="carousel"
      :per-slide="2"
      title="What teams say"
      label="Customer reviews"
      :items="QUOTES"
    />
    <ComparisonTable title="Compare plans" :plans="PLANS" :groups="GROUPS" />
    <Team title="The team" variant="wall" :members="MEMBERS">
      <template #invite><Button href="#jobs" intent="secondary">Join us</Button></template>
    </Team>
    <Team variant="cards" aria-label="The team, in full" :members="MEMBERS" />
    <Timeline title="How we got here" reveal :items="HISTORY">
      <template #item-media="{ item }"
        ><div class="smoke-media">{{ item.media }}</div></template
      >
    </Timeline>
    <Gallery title="A year in pictures" variant="carousel" lightbox :images="PICTURES" />
    <Awards title="Recognition" :items="AWARDS">
      <template #item-logo
        ><svg viewBox="0 0 96 32" width="96" height="32" aria-hidden="true"
      /></template>
    </Awards>
    <Section width="sm">
      <Prose>
        <h2>Release notes</h2>
        <p>Every block, <a href="#notes">in every framework</a>.</p>
      </Prose>
    </Section>
    <Footer tagline="A design system for four frameworks." :columns="COLUMNS" legal="© 2026">
      <template #brand>UI Organized</template>
    </Footer>
  </main>
</template>
