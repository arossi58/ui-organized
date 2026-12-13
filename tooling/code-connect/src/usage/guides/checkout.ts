import type { UsageGuide } from "../types.js";

export const checkoutUsage: UsageGuide = {
  slug: "checkout",
  codeName: "Checkout",
  summary:
    "The page where an order is paid for: a form in titled sections for who is buying, where it goes and how it gets there, beside a summary of the order. It holds its values, checks them and hands them over. Taking the payment is yours.",
  useWhen: [
    "A single page that collects an address and a delivery choice, shows the order, and has one button that pays.",
    "A payment provider's own element that needs a form around it, set in a `content` section.",
    "A short order form that needs checking, a busy state and a clear failure, without wiring each by hand.",
  ],
  avoid: [
    {
      text: "The list a reader still edits, with quantities to change and lines to remove.",
      instead: ["cart"],
    },
    {
      text: "A message form with ways to get in touch beside it.",
      instead: ["contact"],
    },
    {
      text: "A flow split over several pages, each saved before the next. This block is one form with one submit.",
      instead: ["steps"],
    },
  ],
  guidance: [
    {
      do: "Give every field the `autoComplete` token for what it holds, so the browser can fill an address in one press.",
      dont: "Leave the tokens off, so a reader on a phone types every line of an address they have typed a hundred times.",
    },
    {
      do: "Ask only for what the order needs, and split it into sections a reader can name.",
      dont: "Put every field under one title, or ask for a phone number and a birthday the order never uses.",
      example: "sections",
    },
    {
      do: "Say the amount in `submitLabel`, the same amount as the `total` of `summary`.",
      dont: "Label the button Continue, so the reader can't tell whether this press takes their money.",
      example: "submit",
    },
    {
      do: "Set `status` to `submitting` while you take the payment, then to `error` with an `errorMessage` that says what to do.",
      dont: "Leave `status` at `idle` while you work, so a second press pays twice.",
    },
    {
      do: "Check everything again on the server, and send what it rejects back through `errors`, keyed by field name.",
      dont: "Trust the block's checks. They only catch empty fields, implausible emails and a missing choice.",
    },
  ],
  accessibility: [
    "Each section is a fieldset named by its `title`, and each field is the library's own control, tied to its label, help and error.",
    "A submit with errors moves focus to the first control that is wrong. A choice's price is part of its name, through `choiceLabel`.",
    "The error Alert sits above the submit button and is announced at once. What was typed stays.",
    "The order is a group named by `summaryTitle`, read before the form. Set `headingLevel` to the page's level, since that title sits one below.",
  ],
  content: [
    "Write each section `title` as the thing asked for, such as Delivery or Payment.",
    "Write each error as what to do, such as Enter a valid email address. Pass your own through `messages`.",
    "Format every amount before you pass it. The block never reads one as a number.",
  ],
  related: [
    { slug: "cart", when: "the reader is still choosing what to buy." },
    { slug: "contact", when: "the form sends a message, not an order." },
    { slug: "radio-card-group", when: "a choice between a few options stands on its own." },
  ],
};
