import type { UsageGuide } from "../types.js";

export const proseUsage: UsageGuide = {
  slug: "prose",
  codeName: "Prose",
  summary:
    "Type for rich text, such as an article's body from Markdown or a CMS: headings, paragraphs, lists, quotes, code, rules, tables and figures, spaced to read as one piece. It sits inside a section rather than being one.",
  useWhen: [
    "Setting long text written somewhere else, such as an article, a changelog entry or a policy, from Markdown or a CMS.",
    "Text with its own headings and lists inside a section of a page.",
  ],
  avoid: [
    {
      text: "A heading and a line or two over other content.",
      instead: ["section"],
    },
    {
      text: "Code a reader will copy, with a title, line numbers or highlighting.",
      instead: ["code-block"],
    },
    {
      text: "Questions a reader scans for the one they have.",
      instead: ["faq"],
    },
  ],
  guidance: [
    {
      do: "Put steps a reader follows in order in a numbered list.",
      dont: "Run the steps together in a paragraph, so the reader loses their place between them.",
      example: "lists",
    },
    {
      do: "Write link text that says where the link goes.",
      dont: "Link words such as here or read more, which say nothing read on their own.",
      example: "links",
    },
    {
      do: "Set long text in a narrow column, such as a Section of width sm, so each line holds about 70 characters.",
      dont: "Let text run across a wide section, so the eye loses its place between lines.",
    },
    {
      do: "Start the headings at h2 under the page's title, and go down one level at a time.",
      dont: "Pick a heading level for its size, so the outline a screen reader lists makes no sense.",
    },
  ],
  accessibility: [
    "Prose adds no roles of its own: its headings, lists and tables are the outline a screen reader moves through, so keep them in order.",
    "Links are underlined as well as coloured, so they never stand out by colour alone.",
    "Give every image alt text that says what it shows, and empty alt text only when it is decoration.",
    "A long line of code scrolls inside its block. For code a reader will scroll or copy, use CodeBlock, which a keyboard can reach.",
  ],
  content: [
    "Write headings a reader can scan the page by, each saying what its part is about.",
    "Keep paragraphs to a few sentences, and use `lg` for an article the page is about, `md` for text beside other content.",
  ],
  related: [
    { slug: "section", when: "the text needs a band of its own, and a narrow column to sit in." },
    { slug: "code-block", when: "the code needs a title, a copy button or highlighting." },
  ],
};
