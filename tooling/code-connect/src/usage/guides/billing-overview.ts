import type { UsageGuide } from "../types.js";

export const billingOverviewUsage: UsageGuide = {
  slug: "billing-overview",
  codeName: "BillingOverview",
  summary:
    "A summary of what an account pays for: the plan it is on, how much of each allowance it has used, the saved way of paying and the next amount due. It only displays. Every change is a button of yours.",
  useWhen: [
    "An account page needs one place that answers what the plan is, what is used and what is due.",
    "Usage has limits, and the reader should see how close each one is.",
    "A failed payment or an ending trial needs saying above everything else.",
  ],
  avoid: [
    {
      text: "Choosing between plans before signing up, on a public page.",
      instead: ["pricing"],
    },
    {
      text: "One measurement on its own, beside the thing it measures.",
      instead: ["meter"],
    },
    {
      text: "Headline numbers with no plan or payment around them.",
      instead: ["stat", "metrics"],
    },
    {
      text: "Collecting a card number or an address: this block shows a saved method and never takes one.",
    },
  ],
  guidance: [
    {
      do: "Write each meter's value as both numbers and their unit, such as 8 of 10 seats.",
      dont: "Show a bare percentage and leave the reader to work out what is left.",
      example: "meter-words",
    },
    {
      do: "Describe the saved method by its type and last four digits, with a button to change it.",
      dont: "Print a full number, or leave the method with no way to update it.",
      example: "payment-summary",
    },
    {
      do: "Let the page's shell pad the block: it adds no vertical padding and no width limit unless you set `padding` and `width`.",
      dont: "Give it a marketing section's padding inside a page that is already padded.",
    },
    {
      do: "Use the notice for the one thing that needs acting on now, such as a payment that failed.",
      dont: "Park routine news in the notice, where it teaches the reader to skip it.",
    },
  ],
  accessibility: [
    "Each meter is named by its label and sits beside the same figure in words, so the figure never depends on the bar.",
    "A meter at or over its allowance turns the caution colour and stays full, and the words beside it still say by how much.",
    "The plan, usage, payment and next amount each get a heading one level under the block's title.",
    "The buttons are yours: name each for what it changes, such as Change plan or Update card.",
  ],
  content: [
    "Pass amounts and dates as finished text, in the reader's currency and format.",
    "Keep each plan feature to a few words, since they read as a checklist.",
    "Say when the next amount is taken and from what, in the note under the total.",
  ],
  related: [
    { slug: "pricing", when: "the reader is comparing plans rather than reviewing their own." },
    { slug: "description-list", when: "the page lists account facts with no usage or payment." },
    { slug: "alert", when: "a billing problem has to be said somewhere other than this page." },
  ],
};
