import { Button, Card, CardBody, SectionHeader } from "@ui-organized/react";
import { Grid, Section } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

const Line = ({ children }: { children: string }) => (
  <p className="text-default-body-medium" style={{ margin: 0 }}>
    {children}
  </p>
);

const Tile = ({ children }: { children: string }) => (
  <Card>
    <CardBody>
      <span className="text-strong-body-medium">{children}</span>
    </CardBody>
  </Card>
);

export const sectionExamples: UsageExampleSet = {
  inverse: {
    layout: "fullscreen",
    Do: () => (
      <>
        <Section padding="sm">
          <Line>Everything in one place.</Line>
        </Section>
        <Section padding="sm">
          <Line>Set up in an afternoon.</Line>
        </Section>
        <Section tone="inverse" padding="sm">
          <SectionHeader title="Start today" actions={<Button>Get started</Button>} />
        </Section>
      </>
    ),
    // Every other band inverted, so the call to action is one stripe of many.
    Dont: () => (
      <>
        <Section tone="inverse" padding="sm">
          <Line>Everything in one place.</Line>
        </Section>
        <Section padding="sm">
          <Line>Set up in an afternoon.</Line>
        </Section>
        <Section tone="inverse" padding="sm">
          <SectionHeader title="Start today" actions={<Button>Get started</Button>} />
        </Section>
      </>
    ),
  },

  heading: {
    layout: "fullscreen",
    Do: () => (
      <Section padding="sm">
        <SectionHeader title="What you get" />
        <Grid columns={2} style={{ marginTop: 16 }}>
          <Tile>Themes</Tile>
          <Tile>Components</Tile>
        </Grid>
      </Section>
    ),
    // Cards with nothing above them: no heading for the outline to land on.
    Dont: () => (
      <Section padding="sm">
        <Grid columns={2}>
          <Tile>Themes</Tile>
          <Tile>Components</Tile>
        </Grid>
      </Section>
    ),
  },
};
