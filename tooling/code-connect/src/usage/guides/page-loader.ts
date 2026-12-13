import type { UsageGuide } from "../types.js";

export const pageLoaderUsage: UsageGuide = {
  slug: "page-loader",
  codeName: "PageLoader",
  summary:
    "What a page, or one region of it, shows while it loads: a spinner in the middle of its area or a bar along its top edge. It can stand alone, cover the window, or lie over the content it is loading, and it can wait a moment before showing so a fast load shows nothing.",
  useWhen: [
    "A route is loading and there is nothing of the next page to show yet.",
    "One region of a page is fetching again, and what it showed before should stay in place, dimmed.",
    "A load that is usually fast but sometimes slow, where a delay keeps the indicator from flashing.",
  ],
  avoid: [
    {
      text: "Content whose shape is known before it arrives, such as a list of cards.",
      instead: ["skeleton"],
    },
    {
      text: "Work whose progress can be measured, such as an upload.",
      instead: ["progress"],
    },
    {
      text: "A button or a field waiting on its own action.",
      instead: ["spinner", "button"],
    },
  ],
  guidance: [
    {
      do: "Wrap only the region that is loading, and leave the rest of the page in use.",
      dont: "Wrap the whole view for one region's load, so the heading and the controls dim too.",
      example: "region",
    },
    {
      do: "Name what is loading in a word or two, such as Loading posts.",
      dont: "Put a sentence under the spinner, or an apology for the wait.",
      example: "label",
    },
    {
      do: "Set a delay of a few hundred milliseconds where loads are usually quick.",
      dont: "Show the indicator at once for a load that takes a blink, so the page flickers.",
    },
    {
      do: "Use the bar when the last page stays on screen while the next one loads.",
      dont: "Put a spinner in the middle of content the reader is still looking at.",
    },
    {
      do: "Keep fill for a load of the whole page.",
      dont: "Cover the window for something the reader could work around.",
    },
  ],
  accessibility: [
    "The indicator is a status named by `label`, so a screen reader says it once when it appears. Shown under the spinner, the label is the status's own text.",
    "While the indicator shows, wrapped content is marked busy and inert: it takes no focus and no clicks, and is hidden from assistive technology until the load ends.",
    "When the load ends the content stays mounted in the same place, so anything typed in it is kept.",
    "The spinner slows and the bar holds still for readers who prefer less motion, and a load that ends inside the delay announces nothing.",
  ],
  content: [
    "The label defaults to Loading. Name the thing when you can: Loading results, Loading your account.",
    "Leave the label hidden for a load of a second or less. Show it when the wait is long enough to wonder what is happening.",
  ],
  related: [
    { slug: "skeleton", when: "the layout of what is coming is already known." },
    { slug: "spinner", when: "a small indicator sits inside another component." },
    { slug: "progress", when: "how far along the work is can be shown." },
  ],
};
