import type { UsageGuide } from "../types.js";

export const profileHeaderUsage: UsageGuide = {
  slug: "profile-header",
  codeName: "ProfileHeader",
  summary:
    "The top of a person's or a team's page: an avatar, their name as the page's heading, a handle, a short bio, a few facts and figures, the page's actions and its tabs. A cover picture is optional.",
  useWhen: [
    "A page is about one person, team or organisation, and should open by saying who.",
    "The reader can act on the profile, such as following it or sending a message.",
    "The profile's page has sections of its own, and their tabs belong under the name.",
  ],
  avoid: [
    {
      text: "A page about a thing rather than a who, such as a list or a report.",
      instead: ["page-header"],
    },
    {
      text: "Several people introduced together.",
      instead: ["team"],
    },
    {
      text: "A person named inside other content, such as a row or a comment.",
      instead: ["avatar"],
    },
  ],
  guidance: [
    {
      do: "Give the profile one main action, with a quieter one beside it at most.",
      dont: "Line up several buttons of the same weight, so none of them reads as the main one.",
      example: "one-action",
    },
    {
      do: "Show two or three figures the reader would ask about, each with a one-word label.",
      dont: "Fill the row with every count you hold, until it wraps and none stands out.",
      example: "few-figures",
    },
    {
      do: "Use a cover only when the picture says something about the profile.",
      dont: "Add a stock picture to fill the space, where a plain header would load faster and read the same.",
    },
    {
      do: "Leave the tone at `default` inside a padded page, so the header lines up with the content under it.",
      dont: "Paint a `subtle` or `inverse` band inside a page column, where its inset shifts the name off the page's edge.",
    },
  ],
  accessibility: [
    "The name is an `h1` by default, since a profile's name is usually its page's title. Lower `headingLevel` when the page already has one.",
    "The avatar is decoration, because the name sits beside it. Give `nameText` when the name is more than plain text, so the initials still come out right.",
    "The figures are a description list in a group named by `statsLabel`, and a figure that links is named for both its value and its label.",
    "A cover is cropped to its band and treated as decoration unless your image carries its own alternative text.",
  ],
  content: [
    "Keep the bio to a sentence or two: the page under the header has room for the rest.",
    "Label each figure with a noun, such as Followers, and format the number yourself.",
  ],
  related: [
    { slug: "page-header", when: "the page's subject is not a person or a team." },
    { slug: "avatar", when: "only the picture and a name are needed, inside something else." },
    { slug: "tabs", when: "you need the tabs themselves: the header only gives them a place." },
  ],
};
