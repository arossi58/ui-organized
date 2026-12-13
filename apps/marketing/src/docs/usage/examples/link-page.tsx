import { LinkPage, type LinkPageItem } from "@ui-organized/react-blocks";
import { BRAND_NAME } from "../../../../../storybook/src/brand";
import type { UsageExampleSet } from "./types";

// A card is not a window, so every example turns `fill` off, and the docs page
// already has its own h1, so each example's name is an h3.

const links: LinkPageItem[] = [
  { label: "Read the docs", href: "#docs" },
  { label: "Theme Builder", href: "#builder" },
  { label: "What's new", href: "#changelog" },
];

const oneFeatured = links.map((link, index) => ({ ...link, featured: index === 0 }));
const allFeatured = links.map((link) => ({ ...link, featured: true }));

const vague: LinkPageItem[] = [
  { id: "docs", label: "Click here", href: "#docs", featured: true },
  { id: "builder", label: "Link", href: "#builder" },
  { id: "changelog", label: "More", href: "#changelog" },
];

export const linkPageExamples: UsageExampleSet = {
  "one-featured": {
    layout: "fullscreen",
    Do: () => <LinkPage fill={false} headingLevel={3} name={BRAND_NAME} links={oneFeatured} />,
    // Three primary buttons: nothing says which one to press.
    Dont: () => <LinkPage fill={false} headingLevel={3} name={BRAND_NAME} links={allFeatured} />,
  },

  labels: {
    layout: "fullscreen",
    Do: () => <LinkPage fill={false} headingLevel={3} name={BRAND_NAME} links={oneFeatured} />,
    // Each label could be any link on any page.
    Dont: () => <LinkPage fill={false} headingLevel={3} name={BRAND_NAME} links={vague} />,
  },
};
