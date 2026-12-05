import { Bubble, Trace, TraceStep } from "@ui-organized/react";
import type { UsageExampleSet } from "./types";

const FRAME = { maxWidth: 340, display: "flex", flexDirection: "column", gap: 12 } as const;

export const traceExamples: UsageExampleSet = {
  titles: {
    layout: "padded",
    Do: () => (
      <div style={FRAME}>
        <Trace aria-label="How Jordan checked">
          <TraceStep title="Looked up order #10471" description="Pod 2 and a seed pod set" />
          <TraceStep title="Checked delivery" description="Out for delivery, arriving by 8 PM" />
        </Trace>
      </div>
    ),
    // The result is in the titles, so the steps read as one block of text.
    Dont: () => (
      <div style={FRAME}>
        <Trace aria-label="How Jordan checked">
          <TraceStep title="Looked up order #10471 and found a Pod 2 and a seed pod set, paid by card" />
          <TraceStep title="Checked delivery with UPS, which says it's out for delivery and arrives by 8 PM" />
        </Trace>
      </div>
    ),
  },

  details: {
    layout: "padded",
    Do: () => (
      <div style={FRAME}>
        <Trace aria-label="How Jordan checked">
          <TraceStep title="Looked up order #10471">
            Pod 2 and a seed pod set, paid by card.
          </TraceStep>
          <TraceStep title="Checked delivery">UPS: on the van since 7:40 AM.</TraceStep>
        </Trace>
        <Bubble>It arrives today by 8 PM.</Bubble>
      </div>
    ),
    // Every step open: the answer is below the working, out of sight.
    Dont: () => (
      <div style={FRAME}>
        <Trace aria-label="How Jordan checked">
          <TraceStep title="Looked up order #10471" defaultOpen>
            Pod 2 and a seed pod set, paid by card.
          </TraceStep>
          <TraceStep title="Checked delivery" defaultOpen>
            UPS: on the van since 7:40 AM.
          </TraceStep>
        </Trace>
        <Bubble>It arrives today by 8 PM.</Bubble>
      </div>
    ),
  },
};
