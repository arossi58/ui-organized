import type { UsageGuide } from "../types.js";

export const productHeaderUsage: UsageGuide = {
  slug: "product-header",
  codeName: "ProductHeader",
  summary:
    "The top of one product's page: its pictures in a gallery, and beside them its name, rating, price, options, quantity and the button that adds it to an order.",
  useWhen: [
    "The page is about one product a reader can choose options for and buy.",
    "A reader needs to see the product from several sides before choosing.",
  ],
  avoid: [
    {
      text: "The top of a page that is read rather than bought, such as a post or a case study.",
      instead: ["detail-header"],
    },
    {
      text: "Plans a reader compares side by side.",
      instead: ["pricing"],
    },
    {
      text: "Pictures alone, with nothing to choose or add.",
      instead: ["gallery"],
    },
  ],
  guidance: [
    {
      do: "Pass a reduced price as `price.amount` with the old one in `compareAt`, so the two are read as Now and Was.",
      dont: "Write the old price into the stock line or the description, where it is one more number with nothing to say which is which.",
      example: "price",
    },
    {
      do: "Mark a sold out product `unavailable` and say so in `unavailableLabel`, so the button reads as off.",
      dont: "Leave the add button working beside a line that says there are none left.",
      example: "unavailable",
    },
    {
      do: "Show a few values as buttons or swatches, so every choice is seen without opening anything.",
      dont: "Put three sizes in a `select`, which hides the choices and costs two more clicks.",
      example: "options",
    },
    {
      do: "Pass the price and the stock line for the current selection when they change with it.",
      dont: "Show one price for every size when the sizes cost different amounts.",
    },
    {
      do: "Disable a value that can't be bought in this combination, so it stays where the reader expects it.",
      dont: "Remove a value that is out of stock, so the list changes shape between visits.",
    },
  ],
  accessibility: [
    "The section is named by its title, an h1 by default. The buy box is a form, so Enter in the quantity field adds the product.",
    "The gallery is a carousel named by `galleryLabel`, and each thumbnail is a button named by `imageLabel` that carries `aria-current` when shown.",
    "The stars and a struck through price are pictures: the rating and both prices are read once, in words, from the `*Label` props.",
    "Button and swatch options are radio groups named by the option's label, and each swatch is named by its own label, never by colour alone.",
  ],
  content: [
    "Give every picture alt text that says what this picture shows that the others do not.",
    "Format every amount yourself, with its currency: the block shows the text it is given.",
    "The block announces nothing itself, so say what was added in a live region of your own.",
  ],
  related: [
    { slug: "carousel", when: "showing pictures in a row outside a product's page." },
    { slug: "number-field", when: "a quantity field in a form of your own." },
    { slug: "reviews", when: "the reviews a product's rating links to." },
  ],
};
