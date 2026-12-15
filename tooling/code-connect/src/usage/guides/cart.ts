import type { UsageGuide } from "../types.js";

export const cartUsage: UsageGuide = {
  slug: "cart",
  codeName: "Cart",
  summary:
    "The list of what a reader has chosen to buy, each line with a quantity to change and a way to remove it, over the sums and the button that moves on to payment. It is a section of a page, or the same content in a drawer.",
  useWhen: [
    "A page where a reader reviews what they chose, changes how many of each, and moves on to pay.",
    "A drawer that opens from a button in the header, with `variant` set to `drawer`, so a reader can check their choices without leaving the page.",
    "A list you already hold in your own state, where every change is yours to apply and price.",
  ],
  avoid: [
    {
      text: "A list of things to buy that a reader has not chosen yet, with a price and a button on each.",
      instead: ["pricing"],
    },
    {
      text: "The order beside the form that pays for it. It is read there, not edited.",
      instead: ["checkout"],
    },
    {
      text: "Rows of records to sort, filter or page through.",
      instead: ["data-table"],
    },
  ],
  guidance: [
    {
      do: "Pass `empty` something to do next, such as a button back to the catalogue.",
      dont: "Leave an empty list as a bare sentence, so the reader's only way on is the browser's back button.",
      example: "empty",
    },
    {
      do: "Give `summary` every row that leads to its `total`, and say in a row's `detail` what is still to come.",
      dont: "Stop at a subtotal with no word on delivery or tax, so the real amount is a surprise later.",
      example: "summary",
    },
    {
      do: "Give a line a `total` whenever its quantity can be more than one.",
      dont: "Show only the price of one beside a quantity of three, and leave the reader to multiply.",
      example: "total",
    },
    {
      do: "Apply each `onLineQuantityChange` and `onLineRemove` to your own list, and pass the new prices back as text.",
      dont: "Expect the block to do the sums. It never reads a price as a number.",
    },
    {
      do: "Set `statusLabel` after each change, such as the name of the line and that it was removed.",
      dont: "Change the list in silence, so a screen reader user can't tell that the press did anything.",
    },
  ],
  accessibility: [
    "Each quantity field and remove button is named by its line, through `quantityLabel` and `removeLabel`. Set `titleText` on a line whose title is not plain text.",
    "After a removal focus moves to the next line's remove button, or to the first control in `empty` when none are left.",
    "A reduced price is read in words, through `compareAtLabel` and `priceLabel`, since a struck price is only visual.",
    "The drawer is a dialog named by `title`. It returns focus to its `trigger` on close, and renders nothing until it is open.",
  ],
  content: [
    "Write `checkoutLabel` as what the button does next, and put any amount in it yourself.",
    "Keep a line's `description` to what tells it from its neighbours, such as a size or a finish.",
    "Format every amount before you pass it, in the reader's currency and locale.",
  ],
  related: [
    { slug: "checkout", when: "the reader is ready to give an address and pay." },
    { slug: "sheet", when: "a drawer holds something other than this list." },
    { slug: "empty-state", when: "filling the `empty` slot." },
    { slug: "number-field", when: "a quantity stands on its own in a form." },
  ],
};
