/**
 * Made-up products for the ProductCard and ProductGrid stories. Every price is
 * text, as the blocks take it, and every picture is drawn, so nothing is
 * fetched. A picture is decorative here: the title beside it names the product.
 */
import type { Product } from "@ui-organized/react-blocks";
import { drawnPicture, type SceneName } from "./galleryImages";

const picture = (scene: SceneName) => ({
  src: drawnPicture(scene, 1200, 1200),
  alt: "",
  width: 1200,
  height: 1200,
});

export const PRODUCTS: Product[] = [
  {
    id: "desk-lamp",
    title: "Arc desk lamp",
    href: "#desk-lamp",
    description: "Lighting",
    image: picture("dawn"),
    price: { amount: "$84.00", compareAt: "$105.00" },
    rating: { value: 4.6, count: 128 },
    badges: [{ label: "Sale", variant: "error" }],
  },
  {
    id: "notebook",
    title: "Dot grid notebook",
    href: "#notebook",
    description: "Paper",
    image: picture("meadow"),
    price: { amount: "$16.00" },
    rating: { value: 4.9, count: 412 },
    badges: [{ label: "New", variant: "brand" }],
  },
  {
    id: "carafe",
    title: "Glass carafe",
    href: "#carafe",
    description: "Kitchen",
    image: picture("coast"),
    price: { amount: "$38.00" },
    rating: { value: 4.2, count: 57 },
    stock: "Only 3 left",
  },
  {
    id: "throw",
    title: "Wool throw",
    href: "#throw",
    description: "Textiles",
    image: picture("dusk"),
    price: { amount: "$120.00" },
    rating: { value: 4.8, count: 203 },
    stock: "Back in May",
    unavailable: true,
  },
  {
    id: "planter",
    title: "Stoneware planter",
    href: "#planter",
    description: "Garden",
    image: picture("dunes"),
    price: { amount: "$42.00", note: "each" },
    rating: { value: 4.4, count: 89 },
  },
  {
    id: "candle",
    title: "Cedar candle",
    href: "#candle",
    description: "Home",
    image: picture("night"),
    price: { amount: "$28.00", compareAt: "$35.00" },
    rating: { value: 3.9, count: 31 },
    badges: [{ label: "Sale", variant: "error" }, { label: "Last few" }],
  },
];

export const SORT = {
  label: "Sort by",
  options: [
    { value: "featured", label: "Featured" },
    { value: "price-asc", label: "Price, low to high" },
    { value: "price-desc", label: "Price, high to low" },
    { value: "rating", label: "Top rated" },
  ],
};
