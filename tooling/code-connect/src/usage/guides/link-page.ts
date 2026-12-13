import type { UsageGuide } from "../types.js";

export const linkPageUsage: UsageGuide = {
  slug: "link-page",
  codeName: "LinkPage",
  summary:
    "A whole small page for one person or one product: an avatar, a name, a line about them, a stack of full-width links and a row of icons for their profiles elsewhere. The page a single shared address points to.",
  useWhen: [
    "The one address someone shares in a profile, which fans out to everything else of theirs.",
    "A landing page for a campaign or an event with a few places to send people and nothing to read.",
    "A page mostly opened on a phone, where each link should be a target the width of the screen.",
  ],
  avoid: [
    {
      text: "A band of links inside a longer page, which is a section, not a page.",
      instead: ["call-to-action", "footer"],
    },
    {
      text: "A site's main navigation.",
      instead: ["header-nav"],
    },
    {
      text: "Introducing several people, each with their own links.",
      instead: ["team"],
    },
  ],
  guidance: [
    {
      do: "Feature one link, the one most visitors came for.",
      dont: "Feature every link, so none of them stands out from the rest.",
      example: "one-featured",
    },
    {
      do: "Label each link with where it goes, in a few words.",
      dont: "Label links Click here or Link, so the reader has to guess what is behind each.",
      example: "labels",
    },
    {
      do: "Keep the stack short enough to see on one phone screen, five or six links at most.",
      dont: "List everything, so the link that matters is a scroll away.",
    },
    {
      do: "Put profiles on other sites in the row of icons under the stack.",
      dont: "Give each profile a full-width button, pushing your own links down the page.",
    },
    {
      do: "Render it as the page's main element, on a page with nothing else.",
      dont: "Set it between other sections with fill left on, where it takes a whole window's height.",
    },
  ],
  accessibility: [
    "The name is the page's first heading. Render the block as the main element so the page has its main landmark.",
    "The links are a list in a navigation landmark named Links (`linksLabel`), so a screen reader hears how many there are.",
    "A profile drawn as an icon is named by its label, and the profiles are a list named Social profiles (`socialsLabel`).",
    "The avatar is hidden from assistive technology, since the name beside it says the same, and a link's description is read after its label.",
  ],
  content: [
    "Write the line under the name as what you do, not a greeting.",
    "Start a link's label with its subject, such as Theme Builder, so the stack scans down its first words.",
    "Keep a link's description to one short line. It is for what the label can't say, not a second label.",
  ],
  related: [
    { slug: "team", when: "there are several people to introduce." },
    { slug: "call-to-action", when: "the links are one step in a longer page." },
    { slug: "avatar-label", when: "a name and a face sit inside another layout." },
  ],
};
