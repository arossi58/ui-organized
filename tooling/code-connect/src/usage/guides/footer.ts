import type { UsageGuide } from "../types.js";

export const footerUsage: UsageGuide = {
  slug: "footer",
  codeName: "Footer",
  summary:
    "The foot of a page: the brand, the site's links and a legal row. `columns` puts links under headings beside the brand once there is room, `simple` puts a few links in one row above the legal row, and `inline` puts everything on one row. A newsletter form and contact links have slots of their own.",
  useWhen: [
    "The foot of every page of a site, with the links readers look for there: help, the company, the legal terms.",
    "A short site with a handful of links, in one row (`simple`).",
    "A site with a few links and a one-line legal note, where the whole footer fits on one row (`inline`).",
  ],
  avoid: [
    {
      text: "Moving between the screens of an app, such as a settings sidebar.",
      instead: ["navigation", "app-shell"],
    },
    {
      text: "A last call to action at the end of a page, above the footer.",
      instead: ["split-section", "section"],
    },
  ],
  guidance: [
    {
      do: "Group links under headings readers would look for, such as Product or Help.",
      dont: "List every link in one long column, so a reader scans all of them to find one.",
      example: "group",
    },
    {
      do: "Use `simple` for a few links, in one row.",
      dont: "Give each of a few links a heading of its own, so the headings outnumber the links.",
      example: "simple",
    },
    {
      do: "Label each icon-only link with where it goes, such as Email us.",
      dont: "Leave an icon-only link unlabelled, so a screen reader announces only link.",
    },
    {
      do: "Keep the newsletter to one email field and a button.",
      dont: "Ask for a name, a company and a role, in a form a reader fills in passing.",
    },
  ],
  accessibility: [
    "It renders a `<footer>`, the page's footer landmark unless it sits inside `main`, an article or a section. Use one per page.",
    "The links are a nav named Footer. Pass `navLabel` when the page already has a nav with that name.",
    "Each column's title is a heading at `headingLevel`, 2 by default, so a screen reader can jump between columns.",
    "Give each icon-only link in `social` an `aria-label` that says where it goes.",
  ],
  content: [
    "Title columns with a word or two: Product, Resources, Company, Help.",
    "Keep the legal line to the year and the owner.",
    "Say in the newsletter field's label what it sends and how often.",
  ],
  related: [
    { slug: "section", when: "content above the footer needs a band of its own." },
    { slug: "navigation-menu", when: "the same links belong in the page's header too." },
    { slug: "input", when: "building the newsletter form in the `newsletter` slot." },
  ],
};
