import type { UsageGuide } from "../types.js";

export const serviceStatusUsage: UsageGuide = {
  slug: "service-status",
  codeName: "ServiceStatus",
  summary:
    "The body of a public status page: a banner that says how everything is doing, each service with its state and its recent history as a row of ticks, then incidents with their updates and any planned maintenance.",
  useWhen: [
    "A page people visit to see whether a product is working right now.",
    "Showing several services side by side, each with its own state and history.",
    "Telling the story of an incident as it unfolds, one dated update at a time.",
    "Announcing planned maintenance ahead of time.",
  ],
  avoid: [
    {
      text: "A whole page for one outcome, such as a page that was not found or a site that is down on purpose.",
      instead: ["status-page"],
    },
    {
      text: "A warning about an incident at the top of the product itself.",
      instead: ["banner", "alert"],
    },
    {
      text: "The history of a product's releases.",
      instead: ["changelog"],
    },
    {
      text: "A company's story or a roadmap, told in dated steps.",
      instead: ["timeline"],
    },
  ],
  guidance: [
    {
      do: "Open with the banner, and word its title as the answer to the question the reader came with.",
      dont: "Leave the reader to scan every service to work out whether anything is wrong.",
      example: "overall",
    },
    {
      do: "Give every tick a label with its day and what happened, and name the no data state.",
      dont: "Rely on a tick's colour to say what happened that day.",
      example: "ticks",
    },
    {
      do: "Set the banner's state to the worst of the services' states, which `worstServiceState` works out.",
      dont: "Show a green banner over a service that is marked as down.",
    },
    {
      do: "Post an incident's updates newest first, each with its stage and its time, and keep them once it is resolved.",
      dont: "Edit one message in place, so nobody can tell what changed or when.",
    },
    {
      do: "Say there were no incidents, in your own words, when the list is empty.",
      dont: "Leave a heading with nothing under it.",
    },
  ],
  accessibility: [
    "A state is never colour alone: each service says its state in words beside an icon, and the legend puts a word beside every tick colour.",
    "Each tick is a button named by its label, with a tooltip that says the same on hover and on focus.",
    "A row of ticks is one stop in the tab order, starting at the newest, and the arrow keys, Home and End move between the ticks it shows.",
    "Dates are `time` elements, and nothing is announced as the page changes, so wrap what updates in a live region of your own.",
  ],
  content: [
    "`stateLabels` are yours to write: keep each to a word or two, such as Operational, and use the same words everywhere.",
    "Write a tick's label as the day and what happened, such as 3 March: slow for 14 minutes.",
    "Give an incident's update a stage, such as Investigating or Resolved, and one plain sentence.",
    "A narrow row shows only its newest ticks, thirty at phone widths and sixty at tablet widths, so keep the newest days the ones that matter.",
  ],
  related: [
    { slug: "status-page", when: "the whole page reports one outcome." },
    { slug: "timeline", when: "dated entries tell a story that is not an incident." },
    { slug: "alert", when: "one message needs attention inside a page that otherwise works." },
  ],
};
