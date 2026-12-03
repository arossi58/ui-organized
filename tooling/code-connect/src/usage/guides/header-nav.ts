import type { UsageGuide } from "../types.js";

export const headerNavUsage: UsageGuide = {
  slug: "header-nav",
  codeName: "HeaderNav",
  summary:
    "The bar across the top of a site's pages: the brand, the site's links and an action or two. Where the bar is wide enough the links are a NavigationMenu, each group a panel of links; where it isn't, the links and the actions fold behind a menu button into a Sheet.",
  useWhen: [
    "The top of every page of a site, with the pages a reader moves between.",
    "A long landing page, where `sticky` keeps the links in reach as the page scrolls.",
  ],
  avoid: [
    {
      text: "The top bar of an app, with search, a user menu and a sidebar toggle.",
      instead: ["app-shell"],
    },
    {
      text: "Switching between views of the same content on one page.",
      instead: ["tabs"],
    },
  ],
  guidance: [
    {
      do: "Group related pages under a trigger, such as Product, and keep the rest as links.",
      dont: "Put every page straight in the bar, so the sheet becomes one long list.",
      example: "group",
    },
    {
      do: "Keep the actions to one or two, such as Sign in and one primary button.",
      dont: "Add an action for every kind of visitor, so the sheet's foot splits four ways.",
      example: "actions",
    },
    {
      do: "Name each link after the page it opens, in a word or two.",
      dont: "Write links as phrases, so the bar folds early and the sheet's rows wrap.",
    },
    {
      do: "Make the brand a link home, with the site's name as its text.",
      dont: "Use a logo image with no text alternative, so the link is announced as just link.",
    },
  ],
  accessibility: [
    "It renders a `<header>`, the page's banner landmark unless it sits inside `main`, an article or a section. Use one per page.",
    "The links are a nav named Main, in the bar or in the sheet, never both. Pass `navLabel` when the page already has a nav with that name.",
    "The menu button is named Open navigation and the sheet titled Menu; `menuLabel` and `sheetTitle` translate them. Escape closes the sheet and returns focus to the button.",
    'A link with `current` is marked `aria-current="page"`, in the bar and in the sheet.',
  ],
  content: [
    "Name a group by what it holds: Product, Resources, Company.",
    "Give a link in a panel a one-line description of what the page is for.",
    "Label the primary action with what it starts, such as Get started.",
  ],
  related: [
    { slug: "navigation-menu", when: "the links are all you need, without a brand or a sheet." },
    { slug: "footer", when: "the same links belong at the foot of the page too." },
    { slug: "app-shell", when: "the bar belongs to an app rather than a site." },
  ],
};
