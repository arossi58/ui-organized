import { Prose } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's heading is an h3.

export const proseExamples: UsageExampleSet = {
  lists: {
    layout: "padded",
    Do: () => (
      <Prose>
        <h3>Changing the default view</h3>
        <ol>
          <li>Open Settings.</li>
          <li>Choose Default view.</li>
          <li>Pick List or Board.</li>
        </ol>
      </Prose>
    ),
    // The same steps run together, so a reader halfway through has to find their place again.
    Dont: () => (
      <Prose>
        <h3>Changing the default view</h3>
        <p>
          First open Settings, then choose Default view, and after that pick List or Board from the
          options it shows.
        </p>
      </Prose>
    ),
  },

  links: {
    layout: "padded",
    Do: () => (
      <Prose>
        <p>
          Every view keeps your filters, as <a href="#views">the guide to views</a> explains.
        </p>
      </Prose>
    ),
    Dont: () => (
      <Prose>
        <p>
          Every view keeps your filters. To learn more, <a href="#views">click here</a>.
        </p>
      </Prose>
    ),
  },
};
