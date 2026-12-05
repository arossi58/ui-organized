import type { UsageGuide } from "../types.js";

export const traceUsage: UsageGuide = {
  slug: "trace",
  codeName: "TraceStep",
  summary:
    "The steps an assistant took on its way to a reply: what it looked up, what it ran, what failed. Each step shows its status, a step with details opens them from its title, and a running step opens on its own while it works.",
  useWhen: [
    "An assistant looks things up or runs tools before it answers, and the reader may want to check its work.",
    "A long task runs in steps, and the reader should see which one it's on.",
    "A step's result, such as a query or a record, is worth showing on request but not by default.",
  ],
  avoid: [
    {
      text: "For the stages of a form or a task the reader works through themselves.",
      instead: ["steps"],
    },
    {
      text: "For a single state with nothing to show, such as Jordan is typing.",
      instead: ["marker"],
    },
  ],
  guidance: [
    {
      do: "Title each step with what it did in a few words, and put what it found in the description or its details.",
      dont: "Put the whole result in the title, so the trace reads as a wall of text.",
      example: "titles",
    },
    {
      do: "Keep finished steps closed, so the answer comes first and the reader opens a step only to check it.",
      dont: "Open every step's details to start, which buries the answer under the working.",
      example: "details",
    },
  ],
  accessibility: [
    "Each step's status is read after its title, so pass `statusLabel` in the reader's language.",
    "A step with details is a button that says whether it's open; a step without them is plain text.",
    "Name the list with `aria-label`, such as How Jordan checked, when it isn't the only one on the page.",
    "With reduced motion the running title stops shimmering, and the spinner and the status still say it's running.",
  ],
  content: [
    "Write titles as what the step did, such as Looked up order #10471.",
    "Say why a step failed in its description, such as No slots this week.",
  ],
  related: [
    { slug: "message", when: "the reply the trace sits in." },
    { slug: "marker", when: "a single state, such as typing." },
    { slug: "code-block", when: "a query or a result in a step's details." },
    { slug: "steps", when: "a task the reader works through themselves." },
  ],
};
