import { Footer, type FooterColumn } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each column's title is an h3.

const link = (label: string) => ({ label, href: "#" });

const grouped: FooterColumn[] = [
  { title: "Product", links: [link("Features"), link("Pricing"), link("Changelog")] },
  { title: "Help", links: [link("Guides"), link("Contact"), link("Status")] },
];

export const footerExamples: UsageExampleSet = {
  group: {
    layout: "fullscreen",
    Do: () => <Footer padding="sm" headingLevel={3} columns={grouped} />,
    // One heading over everything: nothing to scan by.
    Dont: () => (
      <Footer
        padding="sm"
        headingLevel={3}
        columns={[{ title: "Links", links: grouped.flatMap((column) => column.links) }]}
      />
    ),
  },

  simple: {
    layout: "fullscreen",
    Do: () => (
      <Footer
        padding="sm"
        links={[link("Guides"), link("Pricing"), link("Contact")]}
        legal="© 2026"
      />
    ),
    // A heading for every link.
    Dont: () => (
      <Footer
        padding="sm"
        headingLevel={3}
        columns={[
          { title: "Learn", links: [link("Guides")] },
          { title: "Buy", links: [link("Pricing")] },
          { title: "Talk", links: [link("Contact")] },
        ]}
        legal="© 2026"
      />
    ),
  },
};
