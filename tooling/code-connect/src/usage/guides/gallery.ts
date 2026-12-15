import type { UsageGuide } from "../types.js";

export const galleryUsage: UsageGuide = {
  slug: "gallery",
  codeName: "Gallery",
  summary:
    "A set of pictures under a heading, each with an optional caption. Set in a grid of one shape, in columns at their own shapes, or one at a time, with a lightbox that opens each one large.",
  useWhen: [
    "A set of pictures that tell a story together, such as a place, a day or the making of something.",
    "Pictures of different shapes that should be seen whole, in columns with `masonry`.",
    "Letting a reader look closely at each picture, with `lightbox`.",
  ],
  avoid: [
    {
      text: "One picture beside the text it illustrates.",
      instead: ["split-section"],
    },
    {
      text: "Pictures that each lead to a page of their own, with a title and a link.",
      instead: ["feature-grid"],
    },
    {
      text: "A row of logos.",
      instead: ["logo-cloud"],
    },
    {
      text: "A video, which needs its own player.",
      instead: ["video-embed"],
    },
  ],
  guidance: [
    {
      do: "Pick the crop that suits most of the pictures, such as `portrait` for tall ones.",
      dont: "Crop tall pictures to the default `landscape`, cutting off their tops and bottoms.",
      example: "crop",
    },
    {
      do: "Keep each caption to a few words under its picture.",
      dont: "Write a paragraph under each picture, so the grid turns into a wall of text.",
      example: "caption",
    },
    {
      do: "Show six to twelve pictures, and give the rest a page of their own.",
      dont: "Load forty pictures into one section, so the page is mostly scrolling.",
    },
    {
      do: "Keep the carousel to a few pictures that each deserve the full width.",
      dont: "Put twenty pictures in a carousel, where most of them are never reached.",
    },
  ],
  accessibility: [
    "The pictures are a list, so a screen reader hears how many there are. Each needs `alt` text that says what it shows, or an empty `alt` if decorative.",
    "With `lightbox`, each picture is a button named by its alt and marked as opening a dialog, so every picture needs alt text.",
    "The lightbox is a dialog named by `lightboxLabel`. The arrow keys move between pictures, and closing it focuses the button of the picture it closed on.",
    "The title names the section, or `aria-label` without one. A carousel is a region named by `label`, and only its showing slide's button takes Tab.",
  ],
  content: [
    "Write the alt for what the picture shows. A screen reader reads the caption too, so don't repeat it.",
    "Keep a caption to a line: what or where, not the story behind it.",
  ],
  related: [
    { slug: "carousel", when: "the slides hold something other than pictures." },
    { slug: "split-section", when: "one picture sits beside the text it illustrates." },
  ],
};
