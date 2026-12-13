import type { UsageGuide } from "../types.js";

export const resourcePageUsage: UsageGuide = {
  slug: "resource-page",
  codeName: "ResourcePage",
  summary:
    "The frame of a page that lists records of one kind inside an app: a heading with the main action, saved views as tabs, a toolbar with a search, your own table, a bar for bulk actions, and panels for editing and deleting one record.",
  useWhen: [
    "A screen in an app whose job is one list of records, such as members, projects or requests.",
    "A list that people narrow by a saved view or a search, and act on a row at a time or several at once.",
    "Editing or deleting a record without leaving the list.",
    "Several list pages that should share one arrangement, so each differs only in its table.",
  ],
  avoid: [
    {
      text: "A public page that lists articles, roles or events for visitors.",
      instead: ["collection-header"],
    },
    {
      text: "A page that is not a list, where a heading and its actions are all the frame it needs.",
      instead: ["page-header"],
    },
    {
      text: "The rows themselves. The block draws no table and reads nothing from yours.",
      instead: ["data-table"],
    },
    {
      text: "Switching between different content in place, where each tab has a panel of its own.",
      instead: ["tabs"],
    },
  ],
  guidance: [
    {
      do: "Keep one primary action beside the title, and put what narrows the list in the toolbar.",
      dont: "Line up several buttons of the same weight beside the title, so none reads as the main one.",
      example: "one-action",
    },
    {
      do: "Give every state its own slot: a skeleton while rows load, an empty state with the way to add the first, a message with a retry when loading fails.",
      dont: "Show an empty table with its headers and nothing under them, and leave the reader to guess why.",
      example: "empty-state",
    },
    {
      do: "Hold the view, the search text, the selection and the open panel in the page, and narrow your own rows from them.",
      dont: "Show views or a search that change nothing in the table under them.",
    },
    {
      do: "Open the edit panel from a row, keep it open until the save has worked, then close it by setting `panel` to `none`.",
      dont: "Close the sheet the moment Save is pressed, and lose what was typed when the save fails.",
    },
    {
      do: "Say in the delete dialog what will be lost and whether it can be undone, and name the action on its button.",
      dont: "Ask only whether the reader is sure, with a button that says OK.",
    },
  ],
  accessibility: [
    "The title is the page's `h1` by default, and the views are a group named by `viewsLabel` that the arrow keys move through.",
    "The table sits in a region named by `tableLabel`, the title's text by default, and marked busy while `state` is `loading`.",
    "The selection's count is a polite live region, so a screen reader hears it change, with the bulk actions and the clear button outside it.",
    "Both panels trap focus while open and return it to the button that opened them, and only its buttons and Escape close the delete dialog.",
  ],
  content: [
    "Name the page for what it lists, in the plural, such as Members.",
    "Name each view for the rows it holds, such as Active, and the clear button for what it does, such as Clear selection.",
    "Word the delete button as the action, such as Delete project, and the other as what stays, such as Keep project.",
    "The block adds no padding and no width limit by default, since an app's shell already has both, so set `padding` and `width` when it stands alone.",
  ],
  related: [
    { slug: "page-header", when: "a page needs a heading and actions but is not a list." },
    { slug: "data-table", when: "you need the table that goes inside this frame." },
    { slug: "sheet", when: "a panel slides in for something other than editing a record." },
    { slug: "alert-dialog", when: "a destructive action needs confirming outside a list page." },
  ],
};
