import type { UsageGuide } from "../types.js";

export const wizardUsage: UsageGuide = {
  slug: "wizard",
  codeName: "Wizard",
  summary:
    "A form split into steps, under an indicator of where the reader is. It shows one step's fields at a time, checks them before moving on, and carries the buttons to go back, go on and finish.",
  useWhen: [
    "A form too long for one screen divides into parts that are answered in order.",
    "Later questions depend on earlier answers, so each part has to be right before the next.",
    "Setting something up for the first time, where the reader wants to see how much is left.",
  ],
  avoid: [
    {
      text: "A form that fits on one screen, where steps only add presses and hide what is coming.",
    },
    {
      text: "A step indicator on its own, over panels or pages you lay out yourself.",
      instead: ["steps"],
    },
    {
      text: "Views the reader moves between freely, with nothing to send at the end.",
      instead: ["tabs"],
    },
  ],
  guidance: [
    {
      do: "Name each step for what the reader gives in it, such as Your account.",
      dont: "Number the steps in their titles, such as Step 1, which the indicator already does.",
      example: "titles",
    },
    {
      do: "Say what the last button does in `completeLabel`, such as Create workspace.",
      dont: "Leave the last step's button saying Continue, so the reader can't tell which press commits.",
      example: "complete",
    },
    {
      do: "Keep each step's answers in your own state, and show `validateStep`'s reason beside the field that failed.",
      dont: "Return false from `validateStep` and show nothing, so the button looks broken.",
    },
    {
      do: "Mark a step the reader may skip as `optional`, and let it pass empty.",
      dont: "Make every step look required, then accept an empty one without saying so.",
    },
    {
      do: "Keep to a handful of steps, with a few related fields in each.",
      dont: "Give every field a step of its own, so a short form takes ten presses.",
    },
  ],
  accessibility: [
    "After each step change focus moves to the new step's title, and a polite live region reads `stepLabel` and the title, such as Step 2 of 4: Your workspace.",
    "The indicator's steps are tabs named by their titles, even below 45rem where only numbers show, and a linear wizard marks the steps ahead unavailable.",
    "The fields are one form, so Enter in a field is the forward button. `validateStep` decides whether it moves; moving focus to a field that failed is yours.",
    "Each step's title is a heading one level below the section's. Set `headingLevel` to the section title's level.",
  ],
  content: [
    "Write step titles as short noun phrases, and give each its own: the indicator tells its steps apart by them.",
    "Use the same word for going forward on every step but the last.",
    "Use each step's description for what the answers are for, not for instructions on pressing the button.",
  ],
  related: [
    { slug: "steps", when: "you need the indicator alone, or panels of your own." },
    {
      slug: "accordion",
      when: "the parts of a form can all stay on one page and be opened in any order.",
    },
  ],
};
