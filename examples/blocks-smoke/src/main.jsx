import { createRoot } from "react-dom/client";
import { Button, SectionHeader } from "@ui-organized/react";
import {
  Container,
  FeatureGrid,
  Grid,
  Hero,
  Section,
  SplitSection,
} from "@ui-organized/react-blocks";
// The documented import order: tokens, the component library's styles, then
// the blocks'. The third resolves through @ui-organized/react-blocks' `exports`
// map to a file that physically lives in @ui-organized/blocks-core's dist.
import "@ui-organized/tokens/variables.css";
import "@ui-organized/react/styles";
import "@ui-organized/react-blocks/styles";

const FEATURES = ["Tokens", "Components", "Themes"];

createRoot(document.getElementById("root")).render(
  <main>
    <Hero
      title="Ship the page"
      description="Sections that follow your theme."
      actions={<Button>Get started</Button>}
      media={<img src="/screen.png" alt="The product" width={1600} height={900} />}
    />
    <FeatureGrid
      variant="cards"
      title="Why it helps"
      items={[
        { title: "Fast", description: "Ships today.", action: { label: "How", href: "/how" } },
        { title: "Themed", description: "Follows your tokens." },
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
    <Container width="sm" render={<footer />}>
      Footer
    </Container>
  </main>,
);
