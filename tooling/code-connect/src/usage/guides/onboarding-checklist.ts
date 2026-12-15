import type { UsageGuide } from "../types.js";

export const onboardingChecklistUsage: UsageGuide = {
  slug: "onboarding-checklist",
  codeName: "OnboardingChecklist",
  summary:
    "The steps to get started with a product, in a card with a progress bar. The first unfinished step shows its action; the rest show their titles. It folds away and can be dismissed.",
  useWhen: [
    "New people need a few steps done before the product is useful to them.",
    "The steps can be done in any order, but one is the best next step.",
    "People should be able to put the list away and come back to it.",
  ],
  avoid: [
    {
      text: "Steps that must be done in order inside one task, such as a form in parts.",
      instead: ["wizard", "steps"],
    },
    {
      text: "A list people keep adding to and ticking off as part of their work.",
      instead: ["todo-list"],
    },
    {
      text: "A single number that shows how far along something is.",
      instead: ["progress"],
    },
  ],
  guidance: [
    {
      do: "Keep it to three to six steps, each one an action people can take now.",
      dont: "List every feature as a step, so the bar barely moves and the list never ends.",
      example: "few-steps",
    },
    {
      do: "Start each title with a verb, and give each step an action that does it.",
      dont: "Title steps with feature names and leave people to find where to go.",
      example: "verb-titles",
    },
    {
      do: "Mark a step done when people have actually done it, from your own data.",
      dont: "Tick steps off when the action is pressed, before anything happened.",
    },
    {
      do: "Let people dismiss it, and stop rendering it once they do.",
      dont: "Keep it on every page after the steps are done, taking room from the work.",
    },
  ],
  accessibility: [
    "The checklist is a section named by its title, and the header that folds it is a button inside the heading.",
    "Each step says whether it is done in words as well as with a check. Translate them with `completedLabel` and `incompleteLabel`.",
    "A step people tick by hand is a real checkbox named by its title.",
    "The progress line is visible text, and the bar reports its value as a percentage.",
  ],
  content: [
    "Write `progressLabel` as a short count, such as 2 of 5 done.",
    "Keep action labels to two or three words that say what happens, such as Invite people.",
  ],
  related: [
    { slug: "wizard", when: "the steps must be done in order, one screen at a time." },
    { slug: "progress", when: "you need the bar alone." },
    { slug: "collapsible", when: "you need a section that folds, without the steps." },
  ],
};
