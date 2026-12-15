import type { UsageGuide } from "../types.js";

export const locationsUsage: UsageGuide = {
  slug: "locations",
  codeName: "Locations",
  summary:
    "The places a business can be found, each a card with its name, address, details and a link. Set beside or under a map you supply, or as a grid of places with no map at all.",
  useWhen: [
    "Listing the offices, shops or studios a visitor can go to, each with its address and hours.",
    "Showing where the places are on your own map, with the list beside it.",
    "Letting a reader pick a place from the list to see it on the map.",
  ],
  avoid: [
    {
      text: "A record's fields on a page of their own, with no place to visit.",
      instead: ["description-list"],
    },
    {
      text: "Regions coloured by a number, such as sales by country.",
      instead: ["map-chart"],
    },
    {
      text: "The people at each place, rather than the places.",
      instead: ["team"],
    },
  ],
  guidance: [
    {
      do: "Give each place the same parts in the same order: its name, its address, then its hours.",
      dont: "Give one place its hours and another only a phone number, so the reader can't compare them.",
      example: "same",
    },
    {
      do: "Write the address one line to a string, as it would be written on an envelope.",
      dont: "Run the whole address into one line, so it wraps wherever the card happens to end.",
      example: "address",
    },
    {
      do: "Give each place a way to act on it, such as a link to directions or a number to call.",
      dont: "Leave a place with nothing but its name, so the reader has to search for it elsewhere.",
    },
    {
      do: "Move your map to the selected place when the list is selectable, from the id the block hands back.",
      dont: "Turn on selecting with no map to move, so the buttons do nothing a reader can see.",
    },
  ],
  accessibility: [
    "The title names the section, so it is a region a screen reader can jump to. Without a title, pass `aria-label`.",
    "The places are a list, each named by a heading one level below the title, with its address in an `address` element.",
    "The map's frame is a group named by `mapLabel`. Give an image in it an `alt`, and an embed a `title`.",
    "When the list is selectable, each name is a toggle button that reports whether its place is the one shown. The block does not move focus to the map.",
  ],
  content: [
    "Name a place the way people who go there do, such as Harbour studio.",
    "Write hours in full, with the days, so they read the same in every card.",
    "Make a phone number or an email address a link, with `href`, so it can be tapped.",
  ],
  related: [
    { slug: "description-list", when: "the details stand alone, outside a list of places." },
    { slug: "card", when: "one place is all there is, inside a page of other content." },
  ],
};
