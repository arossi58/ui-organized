import type { UsageGuide } from "../types.js";

export const settingsSectionUsage: UsageGuide = {
  slug: "settings-section",
  codeName: "SettingsSection",
  summary:
    "One titled group of settings: a heading and a line about it beside the controls it describes, and a footer that says where a save stands. The controls and their values are yours. A settings page is several of these, one under another.",
  useWhen: [
    "A settings page with more than one subject, where each group needs a title a reader can scan for.",
    "A group that saves by itself, with its own save button and its own word on whether the save worked.",
    "An action that can't be undone and should look like it, set apart from the settings above it.",
  ],
  avoid: [
    {
      text: "A form that is the whole page and is filled in once, such as one that creates something.",
      instead: ["wizard"],
    },
    {
      text: "Values that are only read, with nothing to change.",
      instead: ["description-list"],
    },
    {
      text: "A group of related fields inside a larger form, with one submit for all of it. A plain `fieldset` with a legend is enough.",
    },
    {
      text: "Asking whether to go ahead with the action in a danger section. The section holds the button; the question is a dialog.",
      instead: ["alert-dialog"],
    },
  ],
  guidance: [
    {
      do: "Give each subject its own section with its own save, so a reader changes one thing, saves it and sees that it worked.",
      dont: "Put everything under one title with one save at the foot of a long page, far from the change it saves.",
      example: "groups",
    },
    {
      do: "Keep something that can't be undone in a `danger` section of its own, at the end, with a description that says what is lost.",
      dont: "Set a destructive button beside the save of an ordinary section, one slip away from the press that was meant.",
      example: "danger",
    },
    {
      do: "Move `status` as the values change: `dirty` once something differs, `saving` while the request runs, then `saved` or `error`, each with a line in `statusMessages`.",
      dont: "Leave it at `idle`, which disables the save, or skip `saving`, so nothing says the press was heard.",
    },
    {
      do: 'Set `as="form"` when the controls are text fields, so Enter saves, and pick `layout="stacked"` when the controls need the full width.',
      dont: "Nest the section in a form of your own as well. A form inside a form is not valid, and the inner save submits the outer one.",
    },
  ],
  accessibility: [
    "The section is a region named by its title. Set `headingLevel` to follow the page's own heading: `2`, the default, under a page title.",
    "The status line is a live region that starts empty, so each new line is read when it arrives. A failure is an alert.",
    "While it saves, the button is busy rather than disabled, so it keeps the focus the press gave it.",
    "The controls and their labels are yours. The section's title does not label a control inside it.",
  ],
  content: [
    "There is no default copy. The save, the reset and every status line are props.",
    "Write the description as what the settings change, not how to use the controls.",
    "Keep each status line short: it is read aloud in full every time it changes.",
  ],
  related: [
    {
      slug: "card",
      when: "What the `card` and `danger` variants are drawn in. Use it alone for a panel that is not a group of settings.",
    },
    {
      slug: "page-header",
      when: "The title of the settings page itself, over the sections.",
    },
    {
      slug: "tabs",
      when: "A settings area too long for one page: a tab a subject, with sections inside each.",
    },
  ],
};
