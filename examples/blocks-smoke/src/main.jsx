import { createRoot } from "react-dom/client";
import { Button, SectionHeader } from "@ui-organized/react";
import { Container, Grid, Section } from "@ui-organized/react-blocks";
// The documented import order: tokens, the component library's styles, then
// the blocks'. The third resolves through @ui-organized/react-blocks' `exports`
// map to a file that physically lives in @ui-organized/blocks-core's dist.
import "@ui-organized/tokens/variables.css";
import "@ui-organized/react/styles";
import "@ui-organized/react-blocks/styles";

const FEATURES = ["Tokens", "Components", "Themes"];

createRoot(document.getElementById("root")).render(
  <main>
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
    <Container width="sm" render={<footer />}>
      Footer
    </Container>
  </main>,
);
