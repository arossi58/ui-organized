import { Button } from "@ui-organized/react";
import { HeaderNav, type HeaderNavItem } from "@ui-organized/react-blocks";
import { UIOrganizedBrand } from "../../../../../storybook/src/brand";
import type { UsageExampleSet } from "./types";

// The card is narrower than the bar's fold, so each pair shows the open sheet,
// where the difference is.
const staged = { layout: "fullscreen" as const, containOverlays: true };

const brand = <UIOrganizedBrand size={28} />;

const link = (label: string) => ({ label, href: "#" });

const grouped: HeaderNavItem[] = [
  { label: "Product", links: [link("Reports"), link("Alerts"), link("Exports")] },
  { label: "Resources", links: [link("Guides"), link("Events")] },
  link("Pricing"),
  link("About"),
];

// Fewer items, so the sheet's foot, where the actions are, fits in the card.
const short: HeaderNavItem[] = [grouped[0]!, link("Pricing")];

export const headerNavExamples: UsageExampleSet = {
  group: {
    ...staged,
    Do: () => <HeaderNav brand={brand} items={grouped} defaultOpen />,
    // Every page a row of its own.
    Dont: () => (
      <HeaderNav
        brand={brand}
        items={grouped.flatMap((item) => ("links" in item ? item.links : [item]))}
        defaultOpen
      />
    ),
  },

  actions: {
    ...staged,
    Do: () => (
      <HeaderNav
        brand={brand}
        items={short}
        actions={
          <>
            <Button intent="ghost" href="#">
              Sign in
            </Button>
            <Button href="#">Get started</Button>
          </>
        }
        defaultOpen
      />
    ),
    // One action per kind of visitor.
    Dont: () => (
      <HeaderNav
        brand={brand}
        items={short}
        actions={
          <>
            <Button intent="ghost" href="#">
              Sign in
            </Button>
            <Button intent="secondary" href="#">
              Book a demo
            </Button>
            <Button intent="secondary" href="#">
              Contact sales
            </Button>
            <Button href="#">Get started</Button>
          </>
        }
        defaultOpen
      />
    ),
  },
};
