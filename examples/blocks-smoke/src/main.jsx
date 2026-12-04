import { createRoot } from "react-dom/client";
import { Button, SectionHeader } from "@ui-organized/react";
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
} from "@ui-organized/react-blocks";
// The documented import order: tokens, the component library's styles, then
// the blocks'. The third resolves through @ui-organized/react-blocks' `exports`
// map to a file that physically lives in @ui-organized/blocks-core's dist.
import "@ui-organized/tokens/variables.css";
import "@ui-organized/react/styles";
import "@ui-organized/react-blocks/styles";
// An icon set, as every app registers one: Pricing draws its checks with it.
import "@ui-organized/react/icons/lucide";

const FEATURES = ["Tokens", "Components", "Themes"];

createRoot(document.getElementById("root")).render(
  <>
    <HeaderNav
      brand={<a href="/">Blocks</a>}
      items={[
        { label: "Product", links: [{ label: "Reports", href: "/reports" }] },
        { label: "Pricing", href: "/pricing", current: true },
      ]}
      actions={<Button href="/signup">Sign up</Button>}
    />
    <main>
      <Hero
        title="Ship the page"
        description="Sections that follow your theme."
        actions={<Button>Get started</Button>}
        media={<img src="/screen.png" alt="The product" width={1600} height={900} />}
      />
      <LogoCloud
        variant="marquee"
        align="start"
        title="Used by"
        logos={["Ottermill", "Quillworks", "Tidewell"].map((name) => ({
          name,
          logo: <svg viewBox="0 0 96 32" width={96} height={32} />,
        }))}
      />
      <FeatureGrid
        variant="cards"
        title="Why it helps"
        items={[
          { title: "Fast", description: "Ships today.", action: { label: "How", href: "/how" } },
          { title: "Themed", description: "Follows your tokens." },
        ]}
      />
      <Metrics
        variant="cards"
        title="By the numbers"
        items={[
          { label: "Teams", value: "12,400", delta: "+18%", trend: "up", description: "this year" },
          { label: "Uptime", value: "99.98%" },
          { label: "Countries", value: "140" },
        ]}
      />
      <Section aria-labelledby="features">
        <SectionHeader
          size="lg"
          eyebrow="Features"
          title={<span id="features">Everything in one place</span>}
        />
        <Grid columns={3} render={<ul />}>
          {FEATURES.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </Grid>
      </Section>
      <Section tone="inverse" padding="lg" aria-labelledby="cta">
        <SectionHeader
          title={<span id="cta">Start today</span>}
          actions={<Button>Get started</Button>}
        />
      </Section>
      <SplitSection
        mediaPosition="start"
        title="See every order"
        actions={<Button>Start</Button>}
        media={<img src="/screen.png" alt="The orders screen" width={1200} height={900} />}
      />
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
      <CallToAction
        variant="card"
        align="start"
        title="Start today"
        actions={<Button>Create an account</Button>}
      />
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
        <Prose size="lg" render={<article />}>
          <h2>Release notes</h2>
          <p>
            Lead with what changed. <a href="/guide">The upgrade guide</a> has the rest.
          </p>
          <ul>
            <li>What changed</li>
            <li>Who it affects</li>
          </ul>
        </Prose>
      </Section>
      <Container width="sm" render={<aside />}>
        Aside
      </Container>
    </main>
    <Footer
      brand={<strong>Blocks</strong>}
      tagline="Sections for marketing pages."
      columns={[
        { title: "Product", links: [{ label: "Pricing", href: "/pricing" }] },
        { title: "Company", links: [{ label: "About", href: "/about" }] },
      ]}
      legal="© 2026"
      legalLinks={[{ label: "Privacy", href: "/privacy" }]}
    />
  </>,
);
