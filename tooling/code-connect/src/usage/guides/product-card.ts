import type { UsageGuide } from "../types.js";

export const productCardUsage: UsageGuide = {
  slug: "product-card",
  codeName: "ProductCard",
  summary:
    "One product as a card: its picture, badges, title, rating, price and a line about stock, with an add button and room for another action. The card is one link to the product, and every price in it is text you format.",
  useWhen: [
    "One product placed on its own, such as a recommendation beside an article.",
    "A hand-built row of products, where a ProductGrid's toolbar and heading are more than the page needs.",
    'A product in a row, with `layout="row"`, where the picture is a thumbnail beside its facts.',
  ],
  avoid: [
    {
      text: "A list of products under a heading, with a count or a sort.",
      instead: ["product-grid"],
    },
    {
      text: "A plan with a price and a list of what it includes.",
      instead: ["pricing"],
    },
    {
      text: "A post or a project, with a byline or tags and no price.",
      instead: ["blog-posts", "portfolio"],
    },
    {
      text: "A bordered container for content that is not a product.",
      instead: ["card"],
    },
  ],
  guidance: [
    {
      do: "Give a product one or two badges that say what is special about it.",
      dont: "Stack five badges on the picture, so they cover what they describe.",
      example: "badges",
    },
    {
      do: "Pass the earlier price as `compareAt`, so it is struck through and read as the price it was.",
      dont: "Write both prices and the saving into `amount`, so nothing tells them apart.",
      example: "price",
    },
    {
      do: "Pass `unavailableLabel` with `addLabel` whenever a product can be out of stock.",
      dont: "Leave a disabled button that still says to add the product, with no reason given.",
    },
    {
      do: "Keep `actions` to one or two small buttons, each named for the product it acts on.",
      dont: "Fill the row with buttons until the add button is one choice among many.",
    },
  ],
  accessibility: [
    "The card is an article and its title a heading. With an `href` the title is one link stretched over the card, and the buttons sit above it.",
    "The stars are a picture. The rating and the number of reviews are read once, in words, from `ratingLabel` and `reviewsLabel`.",
    "Beside a `compareAt`, each amount is read with its words, from `priceLabel` and `compareAtLabel`, not only struck through.",
    "The add button is described by the product's title. Name any button you put in `actions` for its product too.",
  ],
  content: [
    "Format every price yourself, with its currency. The card shows the text it is given.",
    "Keep the stock line to a few words that help a decision, such as how many are left or when more arrive.",
  ],
  related: [
    { slug: "product-grid", when: "there is a list of products. It draws this card for each." },
    { slug: "rating-group", when: "a reader sets a rating rather than reads one." },
  ],
};
