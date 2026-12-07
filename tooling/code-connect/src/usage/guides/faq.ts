import type { UsageGuide } from "../types.js";

export const faqUsage: UsageGuide = {
  slug: "faq",
  codeName: "FAQ",
  summary:
    "A heading over a list of questions, each opening on its answer. Centred over the questions at a reading width, or beside them with an action, such as a link to the help centre, once the page is wide.",
  useWhen: [
    "Answering the questions readers ask before they sign up, buy or start.",
    "Gathering a product's common questions near the foot of a page, with a way to ask the rest.",
  ],
  avoid: [
    {
      text: "A collapsible list inside an app, such as settings or filters.",
      instead: ["accordion"],
    },
    {
      text: "Something every reader needs before they act, such as a price or a limit, which a closed answer hides.",
      instead: ["pricing", "split-section"],
    },
  ],
  guidance: [
    {
      do: "Write each question in the words a reader would use to ask it.",
      dont: "Title the questions with topics, such as Billing, that leave the reader guessing what is answered.",
      example: "ask",
    },
    {
      do: "Answer in a sentence or two, and link to the full guide for the rest.",
      dont: "Paste a whole help article into an answer, so the list turns into a page to scroll.",
      example: "short",
    },
    {
      do: "Put the questions most readers ask first.",
      dont: "Sort the questions alphabetically, so the one everyone asks ends up last.",
    },
    {
      do: "Say where to ask a question that isn't listed, in `footer` or `actions`.",
      dont: "End the list with nothing, so a reader whose question is missing has nowhere to go.",
    },
  ],
  accessibility: [
    "The title names the section, so it is a region landmark a screen reader can jump to. Pass `aria-label` to name it some other way.",
    "Each question is a level 3 heading holding its button, so a screen reader can move through the questions by heading. Keep the title at level 2 above them.",
    "Each question's button says whether its answer is open. Enter or Space opens it, and the arrow keys move between questions.",
    "A closed answer is hidden, so the browser's find in page skips it. Put anything every reader needs on the page itself.",
  ],
  content: [
    "Write each question in the reader's words, ending with a question mark.",
    "Start each answer with the answer, such as Yes, No or a number, then the detail.",
  ],
  related: [
    { slug: "accordion", when: "the questions sit inside an app rather than in a page section." },
    { slug: "call-to-action", when: "the band after the questions asks the reader to act." },
  ],
};
