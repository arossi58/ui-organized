import { Button } from "@ui-organized/react";
import { FAQ, type FAQItem } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.

const asked: FAQItem[] = [
  { id: "cancel", question: "How do I cancel?", answer: "From Settings, at any time." },
  { id: "invoice", question: "Where are my invoices?", answer: "Under Billing, by month." },
  { id: "move", question: "Can I move my work over?", answer: "Yes, from a file or a link." },
];

const topics: FAQItem[] = [
  { id: "cancel", question: "Cancellation", answer: "From Settings, at any time." },
  { id: "invoice", question: "Billing", answer: "Under Billing, by month." },
  { id: "move", question: "Importing", answer: "Yes, from a file or a link." },
];

export const faqExamples: UsageExampleSet = {
  ask: {
    layout: "fullscreen",
    Do: () => <FAQ padding="sm" headingLevel={3} title="Questions" items={asked} />,
    // Topics say what an answer is about, not what it answers.
    Dont: () => <FAQ padding="sm" headingLevel={3} title="Questions" items={topics} />,
  },

  short: {
    layout: "fullscreen",
    Do: () => (
      <FAQ
        padding="sm"
        headingLevel={3}
        title="Questions"
        defaultOpen={["move"]}
        items={[
          {
            id: "move",
            question: "Can I move my work over?",
            answer: (
              <>
                Yes, from a file or a link.{" "}
                <Button intent="link" size="sm" href="#import">
                  Read the guide
                </Button>
              </>
            ),
          },
        ]}
      />
    ),
    // A whole article in one answer pushes every other question off the screen.
    Dont: () => (
      <FAQ
        padding="sm"
        headingLevel={3}
        title="Questions"
        defaultOpen={["move"]}
        items={[
          {
            id: "move",
            question: "Can I move my work over?",
            answer:
              "Yes. First export your work from the tool you use now, as a file. Then open Settings, choose Import, and pick the file. Check that each folder came across, then each item in it, then the people it is shared with. If anything is missing, start again from the first step with a smaller file, and repeat until it is all there.",
          },
        ]}
      />
    ),
  },
};
