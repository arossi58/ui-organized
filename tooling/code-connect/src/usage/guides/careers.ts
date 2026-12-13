import type { UsageGuide } from "../types.js";

export const careersUsage: UsageGuide = {
  slug: "careers",
  codeName: "Careers",
  summary:
    "A heading over the roles a team is hiring for, grouped by department, each a row with its title, place and contract. Tabs or a Select narrow the list to one department.",
  useWhen: [
    "Listing open roles so a reader can find theirs and open its posting.",
    "A set of openings large enough that readers want to see one department at a time.",
  ],
  avoid: [
    {
      text: "Introducing the people who already work there.",
      instead: ["team"],
    },
    {
      text: "A single opening, which needs a page of its own rather than a list of one.",
      instead: ["call-to-action"],
    },
    {
      text: "Rows a reader sorts, pages or compares column by column.",
      instead: ["data-table"],
    },
  ],
  guidance: [
    {
      do: 'Use `filter="select"` once the departments no longer fit in one row of tabs.',
      dont: "Give a long list of departments to the tabs, so most of them sit out of sight until the reader scrolls sideways.",
      example: "filter",
    },
    {
      do: "Pass a `noJobs` that says when to look again or where to write.",
      dont: "Leave the space blank when nothing is open, so the reader wonders whether the page broke.",
      example: "empty",
    },
    {
      do: "Give every job its location and its type, so a reader can rule a role in or out from the list.",
      dont: "List titles alone, so readers open each posting to learn where the work is done.",
      example: "facts",
    },
    {
      do: "List only the departments that are hiring, in the order readers look for them.",
      dont: "Keep a tab for every department in the company, so most tabs open onto nothing.",
    },
  ],
  accessibility: [
    "With tabs, the openings are the chosen tab's panel. With a Select, the control is named by `filterLabel`, Department by default.",
    "After the filter changes a polite live region reads `resultsLabel` with the count, such as Results: 3.",
    "Each department is a heading one level below the section's, its count read as `openingsLabel`, and each job title is a heading one level below that.",
    "A job with an `href` is one link named by its title, and a click anywhere on its row follows it.",
  ],
  content: [
    "Write each title as the posting does, without the department or the location in it.",
    "Keep a job's description to one sentence on what the role does.",
    "Pass `otherLabel` when a job's department may be missing from `departments`. Those jobs go in a last group under it.",
  ],
  related: [
    { slug: "team", when: "showing who works there, beside the roles that are open." },
    { slug: "tabs", when: "switching between views of your own, outside a block." },
    { slug: "empty-state", when: "filling `noJobs` with a title, a line and an action." },
  ],
};
