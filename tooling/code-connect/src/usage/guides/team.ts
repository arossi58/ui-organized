import type { UsageGuide } from "../types.js";

export const teamUsage: UsageGuide = {
  slug: "team",
  codeName: "Team",
  summary:
    "The people behind a product, each with a face, a name and a role. Set as a grid of faces, cards with a bio and links, a row a person, or a wall of avatars named in tooltips.",
  useWhen: [
    "Introducing the people who build or run a product, on a page about who they are.",
    "A short list of leaders, each with a line about what they do.",
    "Showing how many people there are, as a wall of faces with an invite to join them.",
  ],
  avoid: [
    {
      text: "What customers say about the product, with the person who said it.",
      instead: ["testimonials"],
    },
    {
      text: "One person beside their name inside a page, such as the author of a comment.",
      instead: ["avatar-label"],
    },
    {
      text: "A few faces in a tight cluster, standing for who is in a space.",
      instead: ["avatar-group"],
    },
  ],
  guidance: [
    {
      do: "Give every person the same parts: a face, a name and a role, and a bio for all or none.",
      dont: "Write a bio for some people and not others, so the cards run to different lengths.",
      example: "same",
    },
    {
      do: "Write the role as the job, such as Design lead.",
      dont: "Write a tagline in place of a role, so the reader can't tell who does what.",
      example: "role",
    },
    {
      do: "Keep the wall for a team too large for cards, where the faces are the point.",
      dont: "Set four people on a wall, so their names hide in tooltips with room to spare.",
    },
    {
      do: "Name each icon link for where it goes and whose it is, such as Email Vinny Rossi.",
      dont: "Name every icon link Email, so a screen reader hears the same word down the page.",
    },
  ],
  accessibility: [
    "The title names the section, so it is a region a screen reader can jump to. Without a title, pass `aria-label`.",
    "Each avatar is hidden beside the name it repeats. On a wall, where there is no name, the avatar is named for the person.",
    "A wall avatar that links somewhere opens its tooltip on focus. One with no link is a named picture that takes no focus, so its tooltip shows on hover.",
    "An icon link shows the icon alone and is named by its `label`, so write the label as the link's full name.",
  ],
  content: [
    "Write names the way each person writes their own.",
    "Keep a bio to one sentence about what the person does.",
  ],
  related: [
    { slug: "avatar", when: "one face stands alone, outside a section." },
    { slug: "testimonials", when: "the people are customers and their words are the point." },
  ],
};
