import { Avatar, Bubble, Marker, Message } from "@ui-organized/react";
import type { UsageExampleSet } from "./types";

const COLUMN = { display: "flex", flexDirection: "column", gap: 12, maxWidth: 420 } as const;

export const markerExamples: UsageExampleSet = {
  dates: {
    layout: "padded",
    Do: () => (
      <div style={COLUMN}>
        <Marker variant="separator">Today</Marker>
        <Message header="Riley, 09:12">
          <Bubble>Your new pods have shipped.</Bubble>
        </Message>
        <Message header="Riley, 09:13">
          <Bubble>They arrive on Thursday.</Bubble>
        </Message>
      </div>
    ),
    // The full date in every header.
    Dont: () => (
      <div style={COLUMN}>
        <Message header="Riley, Monday 30 November, 09:12">
          <Bubble>Your new pods have shipped.</Bubble>
        </Message>
        <Message header="Riley, Monday 30 November, 09:13">
          <Bubble>They arrive on Thursday.</Bubble>
        </Message>
      </div>
    ),
  },

  events: {
    layout: "padded",
    Do: () => (
      <div style={COLUMN}>
        <Message align="end">
          <Bubble variant="brand">Thanks, that&apos;s sorted.</Bubble>
        </Message>
        <Marker>Riley set the status to Solved</Marker>
      </div>
    ),
    // The event in a bubble, as if someone said it.
    Dont: () => (
      <div style={COLUMN}>
        <Message align="end">
          <Bubble variant="brand">Thanks, that&apos;s sorted.</Bubble>
        </Message>
        <Message>
          <Bubble>Riley set the status to Solved</Bubble>
        </Message>
      </div>
    ),
  },

  typing: {
    layout: "padded",
    Do: () => (
      <div style={COLUMN}>
        <Message align="end">
          <Bubble variant="brand">Can I change the address?</Bubble>
        </Message>
        <Marker align="start" pending>
          Riley is typing
        </Marker>
      </div>
    ),
    // Still typing after the reply arrived.
    Dont: () => (
      <div style={COLUMN}>
        <Message align="end">
          <Bubble variant="brand">Can I change the address?</Bubble>
        </Message>
        <Message avatar={<Avatar name="Riley Park" size="sm" />}>
          <Bubble>Yes, until it ships.</Bubble>
        </Message>
        <Marker align="start" pending>
          Riley is typing
        </Marker>
      </div>
    ),
  },
};
