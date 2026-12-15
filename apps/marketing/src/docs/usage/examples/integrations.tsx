import { EmptyState } from "@ui-organized/react";
import { Integrations, type IntegrationItem } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.

const items: IntegrationItem[] = [
  {
    name: "Email",
    description: "A summary on the schedule you choose.",
    categories: ["messages"],
    icon: "mail",
  },
  {
    name: "Calendar",
    description: "Due dates beside your meetings.",
    categories: ["messages"],
    icon: "calendar",
  },
  {
    name: "Exports",
    description: "A file every morning.",
    categories: ["files"],
    icon: "download",
  },
];

const filter = {
  allLabel: "All",
  categories: [
    { id: "messages", label: "Messages" },
    { id: "files", label: "Files" },
  ],
};

/** Made-up names, so the point is how little a name alone says. */
const named: IntegrationItem[] = [
  { name: "Ottermill", description: "Sends each report to a shared inbox.", icon: "mail" },
  { name: "Quillworks", description: "Puts due dates on your calendar.", icon: "calendar" },
];

export const integrationsExamples: UsageExampleSet = {
  controls: {
    layout: "fullscreen",
    Do: () => <Integrations padding="sm" headingLevel={3} title="Integrations" items={items} />,
    // Two controls over three tiles: there is nothing to narrow.
    Dont: () => (
      <Integrations
        padding="sm"
        headingLevel={3}
        title="Integrations"
        items={items}
        filter={filter}
        search={{ placeholder: "Search" }}
        noResults="No matches"
      />
    ),
  },

  empty: {
    layout: "fullscreen",
    Do: () => (
      <Integrations
        padding="sm"
        headingLevel={3}
        title="Integrations"
        items={items}
        search={{ placeholder: "Search" }}
        defaultQuery="spreadsheet"
        noResults={
          <EmptyState
            size="sm"
            headingLevel={4}
            icon="search"
            title="No integrations match"
            description="Try another word, or ask us for it."
          />
        }
      />
    ),
    // Nothing where the list was: the reader can't tell a miss from a fault.
    Dont: () => (
      <Integrations
        padding="sm"
        headingLevel={3}
        title="Integrations"
        items={items}
        search={{ placeholder: "Search" }}
        defaultQuery="spreadsheet"
        noResults={null}
      />
    ),
  },

  cards: {
    layout: "fullscreen",
    Do: () => (
      <Integrations
        padding="sm"
        headingLevel={3}
        title="Integrations"
        variant="cards"
        items={named}
      />
    ),
    // Names alone: the reader has to open each one to learn what it does.
    Dont: () => <Integrations padding="sm" headingLevel={3} title="Integrations" items={named} />,
  },
};
