import type { UsageGuide } from "../types.js";

export const callToActionUsage: UsageGuide = {
  slug: "call-to-action",
  codeName: "CallToAction",
  summary:
    "A band that asks the reader to do one thing: a heading, and the actions or the form that do it. Centred, or aligned to the start with the actions beside the heading on a wide page, and set on the section or in a panel of its own.",
  useWhen: [
    "The end of a page, asking for the one step the page has been leading up to.",
    "A sign-up for news or updates, as an email field and a button.",
    "A band between sections that hands the reader on, such as to a call with the team.",
  ],
  avoid: [
    {
      text: "The top of a page, where the title is the page's own.",
      instead: ["hero"],
    },
    {
      text: "A heading and its content beside a picture, where the content is the point rather than the action.",
      instead: ["split-section"],
    },
    {
      text: "A message about the reader's account or a task in an app.",
      instead: ["alert"],
    },
  ],
  guidance: [
    {
      do: "Offer one primary action, and at most one secondary beside it.",
      dont: "Line up four buttons of equal weight, so the reader has to choose before they act.",
      example: "one",
    },
    {
      do: "Name the title and the button after what happens, such as Start for free.",
      dont: "Label the button Click here, which says nothing when read on its own.",
      example: "verb",
    },
    {
      do: "Ask for an email address alone in a sign-up form.",
      dont: "Ask for a name, a company and a role in a form a reader fills in passing.",
    },
    {
      do: "Close a page with one call to action, or follow the section that earns it.",
      dont: "Repeat the same band between every section, so readers learn to skip it.",
    },
  ],
  accessibility: [
    "The title names the section, so it is a region landmark a screen reader can jump to. Pass `aria-label` to name it some other way.",
    "The heading comes before the actions in the document at every alignment, so a reader hears what is asked before the button that does it.",
    "Give the form's email field a label: a visible one, or `aria-label` when the title already says what the form is for.",
    "Use a link for an action that goes to another page, and a button for one that acts here, such as the form's submit.",
  ],
  content: [
    "Title it with what the reader gets, in a few words.",
    "Label each button with a verb and what it acts on, such as Book a call.",
  ],
  related: [
    { slug: "hero", when: "the action opens the page rather than closing it." },
    { slug: "footer", when: "the sign-up belongs at the foot of every page." },
    { slug: "input", when: "building the email field in `form`." },
  ],
};
