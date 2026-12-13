import type { UsageGuide } from "../types.js";

export const contactUsage: UsageGuide = {
  slug: "contact",
  codeName: "Contact",
  summary:
    "A contact form that holds its own values and checks them before it hands them over, set beside, under or over the other ways to get in touch. `ContactDialog` puts the same form behind a button.",
  useWhen: [
    "A page whose job is to let a reader write to you, with an address or a number for those who would rather not use a form.",
    "A short message form that needs checking, a sending state and a clear result, without wiring each of those by hand.",
    "A form a reader opens from a button on another page, with `ContactDialog`, so they keep their place.",
  ],
  avoid: [
    {
      text: "One link to an address or a booking page, with nothing to fill in.",
      instead: ["call-to-action"],
    },
    {
      text: "A form whose fields depend on each other, or that saves as the reader goes. This one checks only for filled fields and plausible emails.",
      instead: ["input"],
    },
    {
      text: "Answers to the questions readers ask most, which save them writing at all.",
      instead: ["faq"],
    },
  ],
  guidance: [
    {
      do: "Ask only for what you need to write back: who they are, where to reply, and the message.",
      dont: "Add a field for everything you might one day want to know, so the form reads as a chore.",
      example: "fields",
    },
    {
      do: "Give each method a line that says when a reply comes, or when the line is open.",
      dont: "List bare addresses and numbers, so a reader can't tell which one is quick.",
      example: "methods",
    },
    {
      do: "Set `successTitle` and `successMessage`, and say in them what happens next.",
      dont: "Clear the form without a word, so the reader can't tell whether the message went.",
      example: "result",
    },
    {
      do: "Set `status` to `submitting` while you send, then to `success` or `error`.",
      dont: "Leave `status` at `idle` while you send, so a second press sends the message twice.",
    },
    {
      do: "Treat a submission whose `trapped` is true, or whose `elapsedMs` is a few hundred, as a script: accept it and drop it on the server.",
      dont: "Show a script an error, which only tells it what to change.",
    },
  ],
  accessibility: [
    "Each field is the library's own control, tied to its label, help and error. A submit with errors moves focus to the first field that is wrong.",
    "On `success` focus moves to the success Alert. The error Alert is announced at once, and what was typed stays.",
    "The topics are a radio group named by `topics.label`. The honeypot field is out of the tab order and hidden from assistive technology.",
    "`ContactDialog` is named by its `title` and returns focus to its trigger on close. Set `headingLevel` to the section title's level, since method titles sit one below.",
  ],
  content: [
    "Write `submitLabel` as what the button does, such as Send message.",
    "Write each error as what to do, such as Enter a valid email address. Pass your own through `messages` to match your product's voice.",
    "Keep a field's `description` for something the label can't say, such as why you ask.",
  ],
  related: [
    { slug: "input", when: "building a form of your own, field by field." },
    { slug: "dialog", when: "a dialog holds something other than this form." },
    { slug: "alert", when: "reporting a result outside a form." },
  ],
};
