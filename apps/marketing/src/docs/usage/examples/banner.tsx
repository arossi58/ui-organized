import { Banner } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// Each example is a strip across the top of the card, as it would sit above a
// page's header. Not dismissible here: a dismissed example would leave the card
// empty.

export const bannerExamples: UsageExampleSet = {
  "one-sentence": {
    layout: "fullscreen",
    Do: () => (
      <Banner
        title="New:"
        message="Charts now ship in every library."
        action={{ label: "See what's new", href: "#whats-new" }}
      />
    ),
    // A paragraph and three links in a strip meant to be read at a glance.
    Dont: () => (
      <Banner
        title="New:"
        message={
          <>
            Charts now ship in every library, with a palette for each brand, a size for the text,
            and keyboard support. Read <a href="#notes">the notes</a>,{" "}
            <a href="#guide">the guide</a> or <a href="#faq">the questions</a>.
          </>
        }
      />
    ),
  },

  "one-at-a-time": {
    layout: "fullscreen",
    Do: () => <Banner tone="brand" message="Charts now ship in every library." />,
    // Three strips push the page halfway down the screen.
    Dont: () => (
      <>
        <Banner tone="brand" aria-label="Release" message="Charts now ship in every library." />
        <Banner tone="subtle" aria-label="Event" message="Office hours are on Thursday." />
        <Banner tone="inverse" aria-label="Notice" message="The docs moved to a new address." />
      </>
    ),
  },
};
