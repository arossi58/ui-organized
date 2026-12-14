import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type ReactElement } from "react";
import {
  Accordion,
  Attachment,
  Breadcrumb,
  Bubble,
  Button,
  Chip,
  DescriptionList,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerTitle,
  EmptyState,
  FloatingPanel,
  FloatingPanelBody,
  FloatingPanelClose,
  FloatingPanelContent,
  FloatingPanelHeader,
  FloatingPanelTitle,
  FloatingPanelTrigger,
  Icon,
  Input,
  Pagination,
  SearchInput,
  SegmentedControl,
  Trace,
  TraceStep,
  useToastManager,
  type AccordionItem,
  type BreadcrumbItem,
  type TraceStepStatus,
} from "@ui-organized/react";
import {
  Banner,
  Cart,
  CategoryFilters,
  ChatPanel,
  Checkout,
  ProductGrid,
  ProductHeader,
  Reviews,
  StatusPage,
  type CartLine as CartBlockLine,
  type CategoryFiltersGroup,
  type CategoryFiltersValue,
  type ChatPanelMessage,
  type CheckoutLine,
  type CheckoutSection,
  type Product as ProductCardData,
  type ProductHeaderImage,
  type ProductHeaderOption,
  type ProductHeaderSelection,
  type Review,
  type ReviewSummary,
} from "@ui-organized/react-blocks";
import { useBuilderStore } from "../../../state/themeState";
import { useExampleFrame } from "../frame";
import { useAppIcon } from "../icons";
import { COMPANY, PRODUCTS, TEAM, customerById, productById, usd, usdCents, type Product, type ProductCategory } from "../data";
import { LIFESTYLE_PHOTOS, PRODUCT_PHOTOS, personPhoto } from "../photos";
import styles from "./StorePage.module.css";

/**
 * shop.mossway.co: the public storefront, drawn edge to edge with its own
 * header. It is one page with four views, and nothing navigates: the shop (a
 * ProductGrid beside its CategoryFilters), one product (a ProductHeader over
 * its Reviews), the checkout (a Checkout) and the order's confirmation (a
 * StatusPage). The cart is a Cart drawer in the header.
 *
 * The blocks hold no catalogue, no cart and no money. Searching, filtering,
 * sorting, paging, the cart's lines and every sum happen here, on local state,
 * and each amount reaches a block as text this page has already formatted.
 */

const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

// ─── Catalogue ────────────────────────────────────────────────────────────────

const PAGE_SIZE = 6;
const FREE_SHIPPING_OVER = 75;
const SHIPPING = 6.95;
const EXPRESS = 14.95;
/** A made-up flat rate, so the checkout has a tax row to show. */
const TAX_RATE = 0.08;
/** The most of one thing an order takes. */
const MAX_PER_LINE = 10;
/** The price slider's ends. The top one clears the dearest product. */
const PRICE_FLOOR = 10;
const PRICE_CAP = Math.ceil(Math.max(...PRODUCTS.map((p) => p.price)) / 10) * 10;

/** Every category, in the order the catalogue first lists them. */
const CATEGORIES: ProductCategory[] = [...new Set(PRODUCTS.map((p) => p.category))];

type SortKey = "featured" | "bestselling" | "rating" | "price-asc" | "price-desc" | "newest";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "bestselling", label: "Best selling" },
  { value: "rating", label: "Top rated" },
  { value: "price-asc", label: "Price, low to high" },
  { value: "price-desc", label: "Price, high to low" },
  { value: "newest", label: "Newest" },
];

const CATEGORY_BLURB: Record<ProductCategory | "all", string> = {
  all: "Smart gardens, grow lights and seed pods, with free shipping on orders over $75.",
  Gardens: "Countertop gardens that light, water and remind you, so all you do is harvest.",
  Lighting: "Full-spectrum light for shelves, cabinets and the darkest corner of the flat.",
  Sensors: "Know when a plant is thirsty before it droops.",
  "Seed pods": "Pre-seeded pods for every Mossway garden. Drop one in and harvest in about four weeks.",
  Accessories: "Planters, refills and mounts for the garden you already have.",
};

const BADGE_VARIANT: Record<NonNullable<Product["badge"]>, "brand" | "error" | "neutral"> = {
  New: "brand",
  Sale: "error",
  Bestseller: "neutral",
};

const DETAILS: Record<string, string> = {
  "pod-2":
    "Grows three pods at once. 31 cm tall, 52 cm with the arm raised. 12 W full-spectrum light, a 1.6 litre tank, Wi-Fi and Bluetooth. Three herb pods included to start.",
  "pod-max":
    "Grows six pods at once. 38 cm tall, 74 cm with the arm raised. 18 W full-spectrum light, a 4 litre tank, Wi-Fi and Bluetooth. Six herb pods included to start.",
  "light-bar":
    "An aluminium bar of full-spectrum LEDs, 24 W at 60 cm and 36 W at 90 cm, dimmable from the app. Mounts under a cabinet or stands on its own legs. 2 m cable.",
  "soil-sensor":
    "Reads moisture, light and temperature every ten minutes and sends them to the app. Runs a year on two AAA batteries. Works in any pot, indoors or out.",
  "herb-pack":
    "Genovese basil, Thai basil, mint, chives, parsley, dill, thyme, coriander and oregano, one pod of each in a pack of nine. First harvest in three to four weeks.",
  "salad-pack":
    "Butterhead, rocket, mizuna, red oakleaf, lamb's lettuce and four more, one pod of each in a pack of nine. Cut and it comes again for about three months.",
  "chili-pack":
    "Padrón, jalapeño, cayenne and Scotch bonnet. Fruit from about twelve weeks. Pod Max recommended for the taller plants.",
  nutrients:
    "Liquid plant food for three months of growing in any Mossway garden. A measured cap, nothing to mix. Vegan and food-safe.",
  planter:
    "Hand-glazed stoneware, 18 cm across. A hidden reservoir waters the roots for up to a week. Every glaze comes out a little different.",
  "wall-kit":
    "A powder-coated steel bracket for Pod 2 or Pod Max. The cable runs inside the arm. Fixings for plaster and brick included.",
};

const SHIPPING_COPY =
  "Free standard shipping on orders over $75, otherwise $6.95. Orders placed before 2pm ship the same day and arrive in 2 to 4 business days in the US, 3 to 6 everywhere else.";
const RETURNS_COPY =
  "Every garden comes with a 60-day home trial. A seed pod that doesn't sprout is replaced free, no photos needed. Anything else can come back unopened within 30 days.";

// ─── Options ──────────────────────────────────────────────────────────────────

/** Product colours are the products' own, so they stay put when the theme changes, as the photos do. */
const FINISHES = [
  { value: "chalk", label: "Chalk", color: "#ece9e1" },
  { value: "moss", label: "Moss", color: "#5d7556" },
  { value: "charcoal", label: "Charcoal", color: "#2e3230" },
];

const packs = (small: number, large: number): ProductHeaderOption => ({
  name: "pack",
  label: "Pack",
  values: [
    { value: String(small), label: `${small} pods` },
    { value: String(large), label: `${large} pods` },
  ],
});

/** What a shopper chooses about a product, by product id. Most have nothing to choose. */
const OPTIONS: Record<string, ProductHeaderOption[]> = {
  "pod-2": [{ name: "finish", label: "Finish", type: "swatch", values: FINISHES }],
  // Charcoal is not made in the larger size yet: shown, and it can't be chosen.
  "pod-max": [
    {
      name: "finish",
      label: "Finish",
      type: "swatch",
      values: FINISHES.map((f) => (f.value === "charcoal" ? { ...f, disabled: true } : f)),
    },
  ],
  "light-bar": [
    {
      name: "length",
      label: "Length",
      values: [
        { value: "60", label: "60 cm" },
        { value: "90", label: "90 cm" },
      ],
    },
  ],
  "herb-pack": [packs(9, 18)],
  "salad-pack": [packs(9, 18)],
  "chili-pack": [packs(6, 12)],
  planter: [
    {
      name: "glaze",
      label: "Glaze",
      type: "swatch",
      values: [
        { value: "oat", label: "Oat", color: "#e4dccb" },
        { value: "sage", label: "Sage", color: "#9aab8e" },
        { value: "ink", label: "Ink", color: "#27323f" },
      ],
    },
  ],
};

/** What a choice adds to the product's price, in dollars. A choice not listed adds nothing. */
const SURCHARGE: Record<string, Record<string, number>> = {
  "light-bar": { "90": 20 },
  "herb-pack": { "18": 20 },
  "salad-pack": { "18": 20 },
  "chili-pack": { "12": 22 },
};

/** Each option's first value that can be chosen: what a card's add button adds. */
function firstSelection(product: Product): ProductHeaderSelection {
  const selection: ProductHeaderSelection = {};
  for (const option of OPTIONS[product.id] ?? []) {
    const value = option.values.find((v) => !v.disabled);
    if (value) selection[option.name] = value.value;
  }
  return selection;
}

function surcharge(product: Product, selection: ProductHeaderSelection): number {
  const steps = SURCHARGE[product.id];
  if (!steps) return 0;
  return Object.values(selection).reduce((sum, value) => sum + (steps[value] ?? 0), 0);
}

/** "Moss" or "18 pods": the chosen values in words, for a cart line. */
function selectionLabel(product: Product, selection: ProductHeaderSelection): string | undefined {
  const labels = (OPTIONS[product.id] ?? []).flatMap((option) => {
    const value = option.values.find((v) => v.value === selection[option.name]);
    return value ? [value.label] : [];
  });
  return labels.length > 0 ? labels.join(", ") : undefined;
}

// ─── Money ────────────────────────────────────────────────────────────────────
// The blocks take every amount as text, so the formatting and the sums are here.

/** Whole dollars on a card, cents once there is a sum beside it. */
const money = (amount: number) => usdCents.format(amount);

function priceText(price: number, compareAt?: number) {
  return compareAt
    ? { amount: usd.format(price), compareAt: usd.format(compareAt), note: `Save ${usd.format(compareAt - price)}` }
    : { amount: usd.format(price) };
}

function stockText(product: Product): string | undefined {
  if (product.stock === 0) return "Out of stock. Back around 14 December.";
  if (product.stock < 50) return `Only ${product.stock} left`;
  return undefined;
}

const maxQuantity = (product: Product) => Math.max(1, Math.min(MAX_PER_LINE, product.stock));

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

// ─── Cart ─────────────────────────────────────────────────────────────────────

/** One line of the cart this page holds: a product, what was chosen about it, and how many. */
interface CartEntry {
  /** The product and its selection, so the same pods in two pack sizes are two lines. */
  id: string;
  productId: string;
  selection: ProductHeaderSelection;
  quantity: number;
}

const entryId = (productId: string, selection: ProductHeaderSelection) =>
  [productId, ...Object.keys(selection).sort().map((name) => selection[name])].join(":");

type Delivery = "standard" | "express";

const DELIVERY_LABEL: Record<Delivery, { label: string; description: string }> = {
  standard: { label: "Standard", description: "2 to 4 business days" },
  express: { label: "Express", description: "Next business day, when ordered by 2pm" },
};

/** Every sum the cart and the checkout show, worked out from the lines. */
function sums(cart: CartEntry[], delivery: Delivery = "standard") {
  let full = 0;
  let subtotal = 0;
  let count = 0;
  for (const entry of cart) {
    const product = productById(entry.productId);
    const extra = surcharge(product, entry.selection);
    full += ((product.compareAt ?? product.price) + extra) * entry.quantity;
    subtotal += (product.price + extra) * entry.quantity;
    count += entry.quantity;
  }
  const standard = subtotal === 0 || subtotal >= FREE_SHIPPING_OVER ? 0 : SHIPPING;
  const shipping = delivery === "express" ? EXPRESS : standard;
  const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
  return { full, savings: full - subtotal, subtotal, standard, shipping, tax, count };
}

/** A cart entry as the Cart and Checkout blocks draw it, every amount formatted. */
function entryLine(entry: CartEntry) {
  const product = productById(entry.productId);
  const extra = surcharge(product, entry.selection);
  const photo = PRODUCT_PHOTOS[product.id]!;
  return {
    id: entry.id,
    title: product.name,
    description: selectionLabel(product, entry.selection),
    // Decorative: the line's title is right beside it.
    image: { src: photo.src, alt: "", width: photo.width, height: photo.height },
    price: {
      amount: money(product.price + extra),
      compareAt: product.compareAt ? money(product.compareAt + extra) : undefined,
    },
    quantity: entry.quantity,
    total: money((product.price + extra) * entry.quantity),
  };
}

// ─── Filters ──────────────────────────────────────────────────────────────────

const RATINGS = [
  { value: "4.8", label: "4.8 and up" },
  { value: "4.5", label: "4.5 and up" },
  { value: "4", label: "4 and up" },
];

const OFFERS: { value: string; label: string; test: (p: Product) => boolean }[] = [
  { value: "in-stock", label: "In stock", test: (p) => p.stock > 0 },
  { value: "sale", label: "On sale", test: (p) => p.compareAt != null },
  { value: "new", label: "New", test: (p) => p.badge === "New" },
];

/** Whether a product passes the search and every filter group. */
function passes(product: Product, filters: CategoryFiltersValue, query: string): boolean {
  const categories = (filters.category ?? []) as string[];
  const rating = (filters.rating as string[] | undefined)?.[0];
  const [low, high] = (filters.price as [number, number] | undefined) ?? [PRICE_FLOOR, PRICE_CAP];
  const offers = (filters.offers ?? []) as string[];
  const q = query.trim().toLowerCase();
  return (
    (categories.length === 0 || categories.includes(product.category)) &&
    (rating == null || product.rating >= Number(rating)) &&
    product.price >= low &&
    product.price <= high &&
    offers.every((offer) => OFFERS.find((o) => o.value === offer)?.test(product) ?? true) &&
    (!q || `${product.name} ${product.category} ${product.blurb}`.toLowerCase().includes(q))
  );
}

/**
 * The filter groups, with a count on every choice. A count is how many
 * products the choice would show with everything else left as it is, so a
 * choice never promises products that aren't there, and one that leads
 * nowhere is disabled unless it is already chosen.
 */
function filterGroups(filters: CategoryFiltersValue, query: string): CategoryFiltersGroup[] {
  const countWith = (group: string, values: string[]) =>
    PRODUCTS.filter((p) => passes(p, { ...filters, [group]: values }, query)).length;
  const chosen = (group: string, value: string) => ((filters[group] ?? []) as string[]).includes(value);
  const option = (group: string, value: string, label: string, count: number) => ({
    value,
    label,
    count,
    disabled: count === 0 && !chosen(group, value),
  });
  return [
    {
      type: "checkbox",
      id: "category",
      label: "Category",
      options: CATEGORIES.map((c) => option("category", c, c, countWith("category", [c]))),
    },
    {
      type: "radio",
      id: "rating",
      label: "Rating",
      options: RATINGS.map((r) => option("rating", r.value, r.label, countWith("rating", [r.value]))),
    },
    {
      type: "range",
      id: "price",
      label: "Price",
      min: PRICE_FLOOR,
      max: PRICE_CAP,
      step: 10,
      // The block's own placeholder, `{value}`, after a dollar sign: not a template literal gone wrong.
      // eslint-disable-next-line no-template-curly-in-string
      valueLabel: "${value}",
    },
    {
      type: "checkbox",
      id: "offers",
      label: "Offers",
      // Offers add up, so each count is with the other ticked offers kept.
      options: OFFERS.map((o) =>
        option(
          "offers",
          o.value,
          o.label,
          countWith("offers", [...new Set([...((filters.offers ?? []) as string[]), o.value])]),
        ),
      ),
    },
  ];
}

// ─── Scrolling ────────────────────────────────────────────────────────────────

function scrollParent(el: HTMLElement): HTMLElement | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === "auto" || overflowY === "scroll") return node;
  }
  return null;
}

/**
 * Brings `el` to the top of the app's scrolling main area, clear of a sticky
 * header. Only ever scrolls up, unless `always`: paging the grid shouldn't
 * pull the page down to it, and a link to the reviews should.
 */
function scrollIntoMain(el: HTMLElement | null, offset = 0, always = false) {
  if (!el) return;
  const scroller = scrollParent(el);
  if (!scroller) return;
  const top = el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - offset;
  if (!always && top >= scroller.scrollTop) return;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  scroller.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
}

// ─── Reviews ──────────────────────────────────────────────────────────────────

/**
 * How a product's ratings are spread, five stars first: a spread that adds up
 * to its review count in `data.ts` and averages to its rating, so the bars
 * agree with the stars above them.
 */
function reviewSummary(product: Product): ReviewSummary {
  const short = 5 - product.rating;
  const lean = short / 0.25;
  const three = 0.03 * lean;
  const two = 0.012 * lean;
  const one = 0.01 * lean;
  const four = Math.max(0, short - (2 * three + 3 * two + 4 * one));
  const counts = [four, three, two, one].map((share) => Math.round(share * product.reviews));
  const five = product.reviews - counts.reduce((sum, n) => sum + n, 0);
  return { average: product.rating, count: product.reviews, distribution: [five, ...counts] };
}

const review = (
  customerId: string,
  rating: number,
  dateTime: string,
  title: string,
  body: string,
  verified = true,
): Review => {
  const customer = customerById(customerId);
  return {
    id: `${customerId}-${dateTime}`,
    author: {
      name: customer.name,
      description: `${customer.city}, ${customer.country}`,
      avatar: personPhoto(customer.id),
    },
    rating,
    title,
    body,
    dateTime,
    date: new Date(`${dateTime}T00:00:00Z`).toLocaleDateString("en-US", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }),
    badge: verified ? "Verified purchase" : undefined,
  };
};

/** The most helpful reviews of each product, by product id. */
const REVIEWS: Record<string, Review[]> = {
  "pod-2": [
    review(
      "c03",
      5,
      "2026-11-21",
      "Basil in a Toronto winter",
      "My kitchen faces a brick wall, and I've cut basil every week since October. The light coming up with the sunrise is the nicest alarm I own.",
    ),
    review(
      "c06",
      5,
      "2026-11-09",
      "It really does run itself",
      "I filled the tank, went away for twelve days and came home to mint taller than the arm. The app's Holiday mode did exactly what it said.",
    ),
    review(
      "c11",
      4,
      "2026-10-30",
      "Lovely, and I want three more pods",
      "Everything sprouted inside a week. Three pods goes quickly once you start cooking with it, so I'd point a keen cook at Pod Max.",
    ),
    review(
      "c09",
      5,
      "2026-10-12",
      "Quieter than my fridge",
      "The first Pod's pump hummed. This one I only notice when it tells me the tank is low, two days ahead, every time.",
    ),
    review(
      "c02",
      3,
      "2026-09-27",
      "Good garden, slow chives",
      "The basil and the mint flew, and the chives took nearly seven weeks. The grow line sent a replacement pod without my asking twice.",
    ),
    review(
      "c10",
      5,
      "2026-09-14",
      "Bought one, then one for my mother",
      "She has never kept a plant alive and is now giving parsley to the neighbours. Setting it up took her about five minutes.",
      false,
    ),
  ],
  "pod-max": [
    review(
      "c05",
      5,
      "2026-11-18",
      "Six pods is the right number",
      "Two basil, two lettuce, a chili and a mint, and we have stopped buying bagged herbs. The taller arm means the chili has room.",
    ),
    review(
      "c12",
      4,
      "2026-10-22",
      "Big, in a good way",
      "Measure your counter first, because it is deeper than it looks in the photos. The four litre tank lasts us nearly three weeks.",
    ),
  ],
  "light-bar": [
    review(
      "c09",
      5,
      "2026-11-02",
      "My bookshelf grows things now",
      "Mounted it under the second shelf in ten minutes. Dimming it from the app at night is the feature I didn't know I wanted.",
    ),
    review(
      "c01",
      4,
      "2026-10-08",
      "Bright and warm to look at",
      "The light is whiter than I feared, with none of the purple glow. I'd like a longer cable, as mine only just reaches the socket.",
    ),
  ],
  "soil-sensor": [
    review(
      "c06",
      5,
      "2026-10-19",
      "Saved a fiddle-leaf fig",
      "It turns out I was watering twice as often as I should. The app now tells me when, and the fig has four new leaves.",
    ),
    review(
      "c04",
      4,
      "2026-09-30",
      "Does what it says",
      "Readings match my old moisture meter. Pairing took two tries, and it has not dropped the connection since.",
    ),
  ],
  "herb-pack": [
    review(
      "c03",
      5,
      "2026-11-12",
      "All nine came up",
      "Every pod sprouted inside eight days, the dill first. The Thai basil is the best thing I have grown in years.",
    ),
    review(
      "c10",
      5,
      "2026-10-27",
      "Our third pack",
      "We reorder every three months and it shows up two days later. The coriander bolts if you forget to cut it, so cut it.",
    ),
  ],
  "salad-pack": [
    review(
      "c12",
      5,
      "2026-11-06",
      "A bowl a week, as promised",
      "The rocket is peppery and the butterhead keeps coming back after every cut. Four weeks from pod to plate.",
    ),
    review(
      "c02",
      4,
      "2026-10-03",
      "Great leaves, thirsty plants",
      "Lettuce drinks more than herbs do, so the tank needs filling sooner. Worth it for salad that was growing ten minutes ago.",
    ),
  ],
  "chili-pack": [
    review(
      "c05",
      5,
      "2026-10-29",
      "Padrón in December",
      "Twelve weeks is a wait, and then there are peppers every few days. The Scotch bonnet is not a joke.",
    ),
    review(
      "c09",
      4,
      "2026-09-18",
      "Get the bigger garden",
      "They outgrew my Pod 2 by week nine, as the page warns. Moved to a Pod Max, they are thriving.",
    ),
  ],
  nutrients: [
    review(
      "c01",
      5,
      "2026-11-15",
      "One capful, done",
      "No measuring and no smell. The bottle lasted us a little over three months across six pods.",
    ),
    review(
      "c06",
      5,
      "2026-10-11",
      "Noticeably greener",
      "I ran out for a fortnight and the basil went pale. Back on it, the leaves came back dark within a week.",
    ),
  ],
  planter: [
    review(
      "c03",
      5,
      "2026-11-04",
      "Prettier than the photo",
      "The glaze pools darker at the rim, and no two of mine match, which I love. The reservoir kept a fern going for nine days.",
    ),
    review(
      "c12",
      4,
      "2026-10-16",
      "Heavy, in a reassuring way",
      "It won't tip over. Filling the reservoir means lifting the inner pot, which takes two hands.",
    ),
  ],
  "wall-kit": [
    review(
      "c04",
      4,
      "2026-10-24",
      "Solid once it's up",
      "The fixings for brick are good ones. Feeding the cable through the arm took patience and a torch.",
    ),
    review(
      "c10",
      5,
      "2026-09-21",
      "My counter is mine again",
      "The Pod now hangs by the window at eye level, with no cable in sight. The template for the holes was spot on.",
    ),
  ],
};

// ─── Support chat ─────────────────────────────────────────────────────────────

const AGENT = TEAM.find((t) => t.id === "carmela") ?? TEAM[0]!;

interface ChatFile {
  id: string;
  name: string;
  size: number;
}

interface ChatStep {
  title: string;
  details: string;
}

interface ChatMessage {
  id: number;
  from: "agent" | "me";
  text: string;
  time: string;
  files?: ChatFile[];
  /** The checks behind a reply, shown above it, and how many have finished. */
  trace?: ChatStep[];
  traceDone?: number;
}

const QUICK_REPLIES: { ask: string; answer: string }[] = [
  {
    ask: "Where's my order?",
    answer: "Happy to check. What's your order number? It's in your confirmation email and starts with #, like #10471.",
  },
  {
    ask: "Which garden is right for me?",
    answer:
      "If you cook most nights, Pod Max keeps up with six pods. For a desk or a windowsill, Pod 2 is plenty. Both take the same seed pods.",
  },
  {
    ask: "Start a return",
    answer: "No problem. Gardens have a 60-day home trial. Send me your order number and I'll email a prepaid label.",
  },
];

const CHAT_SIZE = { width: 360, height: 480 };

const FALLBACK_ANSWER = "Thanks! Give me a minute while I look into that for you.";

/** An order number in a message, with or without its #: five digits. */
const ORDER_NUMBER = /#?\b(\d{5})\b/;

function orderTrace(order: string): ChatStep[] {
  return [
    { title: `Looked up order #${order}`, details: "Pod 2 and a seed pod set, paid by card." },
    { title: "Checked delivery with UPS", details: "On the van since 7:40 AM." },
  ];
}

function traceStatus(index: number, done: number): TraceStepStatus {
  return index < done ? "done" : index === done ? "running" : "pending";
}

const AGENT_FIRST = AGENT.name.split(" ")[0];

function clock(date = new Date()) {
  return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

function SupportChat() {
  const icon = useAppIcon();
  const frame = useExampleFrame();
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 1,
      from: "agent",
      text: `Hi, I'm ${AGENT_FIRST} from the ${COMPANY.name} team. Ask me anything about gardens, pods or an order.`,
      time: clock(),
    },
  ]);
  const [draft, setDraft] = useState("");
  const [files, setFiles] = useState<ChatFile[]>([]);
  const [typing, setTyping] = useState(false);
  // Where the answer is: on its way while the agent types, and arriving while
  // an order lookup shows its steps. Either way Send is Stop.
  const [status, setStatus] = useState<"idle" | "sending" | "streaming">("idle");
  const nextId = useRef(2);
  const timer = useRef<number>();
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const send = (text: string, answer = FALLBACK_ANSWER, attached: ChatFile[] = []) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setMessages((m) => [
      ...m,
      {
        id: nextId.current++,
        from: "me",
        text: trimmed,
        time: clock(),
        files: attached.length ? attached : undefined,
      },
    ]);
    window.clearTimeout(timer.current);
    const order = ORDER_NUMBER.exec(trimmed)?.[1];
    if (order) {
      lookUp(order);
      return;
    }
    setTyping(true);
    setStatus("sending");
    timer.current = window.setTimeout(() => {
      setTyping(false);
      setStatus("idle");
      setMessages((m) => [...m, { id: nextId.current++, from: "agent", text: answer, time: clock() }]);
    }, 1100);
  };

  // An order number: the reply shows the checks behind it, each step open
  // while it runs, then the answer.
  const lookUp = (order: string) => {
    const id = nextId.current++;
    const trace = orderTrace(order);
    setTyping(false);
    setStatus("streaming");
    setMessages((m) => [...m, { id, from: "agent", text: "", time: clock(), trace, traceDone: 0 }]);
    const finish = (done: number) => {
      timer.current = window.setTimeout(() => {
        const text = done === trace.length ? `Order #${order} is out for delivery and arrives today by 8 PM.` : "";
        setMessages((m) => m.map((msg) => (msg.id === id ? { ...msg, traceDone: done, text } : msg)));
        if (done < trace.length) finish(done + 1);
        else setStatus("idle");
      }, 1000);
    };
    finish(1);
  };

  // Stop leaves the steps that finished, and says the agent stopped.
  const stop = () => {
    window.clearTimeout(timer.current);
    setTyping(false);
    setStatus("idle");
    setMessages((m) =>
      m.map((msg) =>
        msg.trace && msg.text === "" && (msg.traceDone ?? 0) < msg.trace.length
          ? { ...msg, text: "Stopped. Ask again whenever you like.", trace: msg.trace.slice(0, msg.traceDone ?? 0) }
          : msg,
      ),
    );
  };

  // ChatPanel sends on Enter, a suggestion, or the button, and clears the draft itself.
  const onSend = (text: string) => {
    const match = QUICK_REPLIES.find((q) => q.ask.toLowerCase() === text.trim().toLowerCase());
    send(text, match?.answer, files);
    setFiles([]);
  };

  // Nothing leaves the page: a picked photo is only named in the chat.
  const attach = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = [...(event.target.files ?? [])];
    event.target.value = "";
    setFiles((fs) => [
      ...fs,
      ...picked.map((file) => ({
        id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        size: file.size,
      })),
    ]);
  };

  // Opens in the frame's bottom corner, over the dock button, wherever the
  // preview happens to be sized. Measured once; the panel can be dragged from there.
  const position = useMemo(() => {
    const width = frame?.clientWidth ?? 1024;
    const height = frame?.clientHeight ?? 720;
    return { x: Math.max(16, width - CHAT_SIZE.width - 24), y: Math.max(16, height - CHAT_SIZE.height - 24) };
  }, [frame]);

  const asked = new Set(messages.filter((m) => m.from === "me").map((m) => m.text));
  const byId = new Map(messages.map((m) => [String(m.id), m]));
  const agent = { name: AGENT.name, avatar: personPhoto(AGENT.id) };

  const panelMessages: ChatPanelMessage[] = [
    { id: "today", role: "system", text: "Today" },
    ...messages.map((m) => ({
      id: String(m.id),
      role: m.from === "me" ? ("user" as const) : ("assistant" as const),
      text: m.text,
      author: m.from === "me" ? undefined : agent,
      date: `${m.from === "me" ? "You" : AGENT_FIRST}, ${m.time}`,
    })),
  ];

  return (
    <div className={styles.chatDock}>
      <FloatingPanel defaultSize={CHAT_SIZE} minSize={{ width: 300, height: 380 }} defaultPosition={position}>
        <FloatingPanelTrigger render={<Button className={styles.chatButton} icon={icon("chat")} />}>
          Chat with us
        </FloatingPanelTrigger>
        <FloatingPanelContent variant="elevated">
          <FloatingPanelHeader>
            <FloatingPanelTitle>Chat with {COMPANY.name}</FloatingPanelTitle>
            <FloatingPanelClose />
          </FloatingPanelHeader>
          <FloatingPanelBody className={styles.chatBody}>
            <ChatPanel
              className={styles.chat}
              layout="single"
              headingLevel={3}
              title={`${AGENT.name}, ${COMPANY.name} support`}
              threadTitle={AGENT.name}
              threadDescription={`${AGENT.role}. Usually replies in 2 minutes.`}
              logLabel="Conversation with {title}"
              messages={panelMessages}
              // A reply with its checks, or with photos, draws them around its bubble.
              messageContent={(pm) => {
                const m = byId.get(pm.id);
                if (!m || (!m.trace && !m.files)) return null;
                return (
                  <>
                    {m.trace && (
                      <Trace aria-label={`How ${AGENT_FIRST} checked`}>
                        {m.trace.map((step, i) => (
                          <TraceStep key={step.title} title={step.title} status={traceStatus(i, m.traceDone ?? 0)}>
                            {step.details}
                          </TraceStep>
                        ))}
                      </Trace>
                    )}
                    {m.text && <Bubble variant={m.from === "me" ? "brand" : "neutral"}>{m.text}</Bubble>}
                    {m.files?.map((f) => (
                      <Attachment key={f.id} variant="chip" name={f.name} size={f.size} />
                    ))}
                  </>
                );
              }}
              typing={typing ? { label: `${AGENT_FIRST} is typing` } : undefined}
              suggestions={QUICK_REPLIES.filter((q) => !asked.has(q.ask)).map((q) => ({ id: q.ask, label: q.ask }))}
              suggestionsLabel="Common questions"
              composer={{ label: "Message", placeholder: "Type a message", submitLabel: "Send message", stopLabel: "Stop" }}
              draft={draft}
              onDraftChange={setDraft}
              onMessageSend={onSend}
              status={status}
              onStop={stop}
              composerTools={
                <div className={styles.chatTools}>
                  <Button
                    intent="ghost"
                    size="sm"
                    icon={icon("paperclip")}
                    aria-label="Attach a photo"
                    onClick={() => fileRef.current?.click()}
                  />
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    multiple
                    hidden
                    aria-label="Attach a photo"
                    onChange={attach}
                  />
                  {files.map((f) => (
                    <Attachment
                      key={f.id}
                      variant="chip"
                      name={f.name}
                      size={f.size}
                      onRemove={() => setFiles((fs) => fs.filter((x) => x.id !== f.id))}
                    />
                  ))}
                </div>
              }
            />
          </FloatingPanelBody>
        </FloatingPanelContent>
      </FloatingPanel>
    </div>
  );
}

// ─── Announcement ─────────────────────────────────────────────────────────────

/** The shopper's next midnight: the sale ends tonight, wherever tonight is. */
function nextMidnight() {
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  return midnight.getTime();
}

/** The sale's bar over the shop: a Banner counting down to midnight, then saying it has ended. */
function Announcement() {
  const [endsAt] = useState(nextMidnight);
  const [ended, setEnded] = useState(false);
  return ended ? (
    <Banner tone="brand" dismissible regionLabel="Winter sale" message="The winter sale has ended. Thanks for shopping with us." />
  ) : (
    <Banner
      tone="brand"
      dismissible
      regionLabel="Winter sale"
      title="Winter sale:"
      message="up to 20% off lighting and chili pods. Ends in"
      countdown={{ to: endsAt, parts: ["hours", "minutes", "seconds"] }}
      onCountdownComplete={() => setEnded(true)}
    />
  );
}


// ─── Back in stock ────────────────────────────────────────────────────────────

/** Asks where to write once a sold out product is back. Nothing is sent. */
function BackInStock({
  product,
  onOpenChange,
  onDone,
}: {
  /** The product asked about. The drawer is open while there is one. */
  product: Product | null;
  onOpenChange: (open: boolean) => void;
  onDone: (product: Product, email: string) => void;
}) {
  const icon = useAppIcon();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const field = useRef<HTMLInputElement>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!product) return;
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Enter an email address, such as you@example.com.");
      field.current?.focus();
      return;
    }
    onDone(product, email.trim());
    setEmail("");
  };

  return (
    <Drawer open={product != null} onOpenChange={onOpenChange}>
      <DrawerContent className={styles.notify} draggable={false}>
        {product && (
          <form className={styles.notifyForm} noValidate onSubmit={submit}>
            <div>
              <DrawerTitle>Email me when it's back</DrawerTitle>
              <DrawerDescription>
                {product.name} is due back around 14 December. We'll write once, the day it lands.
              </DrawerDescription>
            </div>
            <Input
              ref={field}
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              startIcon={icon("mail")}
              required
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError(undefined);
              }}
              error={error}
            />
            <DrawerFooter>
              <DrawerClose render={<Button type="button" intent="secondary" />}>Not now</DrawerClose>
              <Button type="submit">Tell me</Button>
            </DrawerFooter>
          </form>
        )}
      </DrawerContent>
    </Drawer>
  );
}

// ─── Checkout ─────────────────────────────────────────────────────────────────

const COUNTRIES = [
  { value: "US", label: "United States" },
  { value: "CA", label: "Canada" },
  { value: "GB", label: "United Kingdom" },
  { value: "DE", label: "Germany" },
  { value: "FR", label: "France" },
];

/** What the confirmation shows once an order is placed. */
interface PlacedOrder {
  number: string;
  email: string;
  name: string;
  city: string;
  delivery: Delivery;
  total: string;
}

/**
 * Two postcodes are rigged, so both ways a payment can fail can be seen:
 *
 * - `ERROR` fails the whole request: the block's `status` goes to `error` and
 *   `errorMessage` shows in its Alert, over the button.
 * - `00000` is turned down by the pretend server as one field: the message
 *   comes back through `errors`, under the postcode.
 *
 * Anything else places the order.
 */
const FAILING_POSTCODE = "ERROR";
const UNDELIVERABLE_POSTCODE = "00000";

/**
 * Stands in for the payment provider's element. A real store mounts the
 * provider's own iframe here, so a card number never touches the page: this
 * panel says so, and draws no card field.
 */
function PaymentPlaceholder() {
  const icon = useAppIcon();
  return (
    <div className={styles.payment}>
      <span className={styles.paymentIcon} aria-hidden="true">
        <Icon name={icon("lock")} size={20} />
      </span>
      <div>
        <p className={styles.paymentTitle}>Your payment provider's element goes here</p>
        <p className={styles.paymentText}>
          A real store mounts the provider's own card or wallet form in this panel. This demo asks for no card details
          and charges nothing.
        </p>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type View =
  | { name: "shop" }
  | { name: "product"; id: string }
  | { name: "checkout" }
  | { name: "placed"; order: PlacedOrder };

/** How long the pretend requests take: long enough for a pending button to be seen. */
const ADD_DELAY = 700;
const PAY_DELAY = 1400;

export function StorePage() {
  const icon = useAppIcon();
  const toast = useToastManager();
  const go = useBuilderStore((s) => s.setActiveExample);

  const [view, setView] = useState<View>({ name: "shop" });

  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<CategoryFiltersValue>({});
  const [sort, setSort] = useState<SortKey>("featured");
  const [page, setPage] = useState(1);
  /** Cards in a grid, or a row each: ProductGrid's two variants, behind a switch in its toolbar. */
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [saved, setSaved] = useState<Set<string>>(() => new Set(["planter"]));

  const [cart, setCart] = useState<CartEntry[]>(() => {
    const selection = firstSelection(productById("herb-pack"));
    return [{ id: entryId("herb-pack", selection), productId: "herb-pack", selection, quantity: 2 }];
  });
  const [cartOpen, setCartOpen] = useState(false);
  /** What the cart last did, for a screen reader: the Cart block announces it and draws nothing. */
  const [cartStatus, setCartStatus] = useState("");
  /** The card whose add request is running, and whether the product view's is. */
  const [addingId, setAddingId] = useState<string>();
  /** The sold out product a shopper asked to hear about, while the drawer asks where to write. */
  const [notifyFor, setNotifyFor] = useState<Product | null>(null);
  const [adding, setAdding] = useState(false);

  const [selection, setSelection] = useState<ProductHeaderSelection>({});
  const [delivery, setDelivery] = useState<Delivery>("standard");
  const [payStatus, setPayStatus] = useState<"idle" | "submitting" | "error">("idle");
  const [payErrors, setPayErrors] = useState<Record<string, string>>({});

  const headerRef = useRef<HTMLElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const reviewsRef = useRef<HTMLElement>(null);
  const timers = useRef(new Set<number>());

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((id) => window.clearTimeout(id));
  }, []);

  /** A pretend request: runs `done` after `delay`, unless the page has gone. */
  const later = (delay: number, done: () => void) => {
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      done();
    }, delay);
    timers.current.add(id);
  };

  // A new view starts at its top with focus on it, the way a navigation would
  // leave things: the control that was pressed has usually gone with the old view.
  const viewKey = view.name === "product" ? `product:${view.id}` : view.name;
  const firstView = useRef(true);
  useEffect(() => {
    if (firstView.current) {
      firstView.current = false;
      return;
    }
    const el = viewRef.current;
    if (!el) return;
    scrollParent(el)?.scrollTo({ top: 0 });
    el.focus({ preventScroll: true });
  }, [viewKey]);

  // ── Views ──
  const showShop = () => setView({ name: "shop" });

  const openProduct = (id: string) => {
    const product = productById(id);
    setSelection(firstSelection(product));
    setAdding(false);
    setCartOpen(false);
    setView({ name: "product", id: product.id });
  };

  /** A link a block draws, as a button that opens a product: nothing here navigates. */
  const productButton = (id: string): ReactElement => (
    <button type="button" className={styles.blockLink} onClick={() => openProduct(id)} />
  );

  // ── Filtering ──
  const matches = useMemo(() => PRODUCTS.filter((p) => passes(p, filters, query)), [filters, query]);

  const sorted = useMemo(() => {
    const list = [...matches];
    const order = (p: Product) => PRODUCTS.indexOf(p);
    switch (sort) {
      case "bestselling":
        return list.sort((a, b) => b.reviews - a.reviews);
      case "rating":
        return list.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
      case "price-asc":
        return list.sort((a, b) => a.price - b.price);
      case "price-desc":
        return list.sort((a, b) => b.price - a.price);
      case "newest":
        return list.sort((a, b) => Number(b.badge === "New") - Number(a.badge === "New") || order(a) - order(b));
      default:
        return list;
    }
  }, [matches, sort]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const visible = sorted.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const groups = useMemo(() => filterGroups(filters, query), [filters, query]);

  const changeFilters = (next: CategoryFiltersValue) => {
    setFilters(next);
    setPage(1);
  };

  const changeQuery = (next: string) => {
    setQuery(next);
    setPage(1);
    // Searching from a product's page goes back to the list it searches.
    if (view.name === "product") showShop();
  };

  const showOnly = (category: ProductCategory | null) => {
    changeFilters(category ? { category: [category] } : {});
    showShop();
  };

  const clearAll = () => {
    setQuery("");
    changeFilters({});
  };

  const chosenCategories = (filters.category ?? []) as ProductCategory[];
  const onlyCategory = chosenCategories.length === 1 ? chosenCategories[0]! : null;
  const heading = onlyCategory ?? "All products";
  /** The same words in the grid's toolbar and at the foot of the filters' Sheet. */
  const countText = sorted.length === 0 ? "No products" : plural(sorted.length, "product", "products");

  const changePage = (next: number) => {
    setPage(next);
    scrollIntoMain(resultsRef.current, (headerRef.current?.offsetHeight ?? 0) + 16);
  };

  // ── Cart ──
  const totals = sums(cart, delivery);
  const cartTotals = sums(cart);

  const addToCart = (product: Product, chosen: ProductHeaderSelection, quantity: number) => {
    const id = entryId(product.id, chosen);
    const limit = maxQuantity(product);
    setCart((prev) =>
      prev.some((l) => l.id === id)
        ? prev.map((l) => (l.id === id ? { ...l, quantity: Math.min(limit, l.quantity + quantity) } : l))
        : [...prev, { id, productId: product.id, selection: chosen, quantity: Math.min(limit, quantity) }],
    );
    const unit = product.price + surcharge(product, chosen);
    const variant = selectionLabel(product, chosen);
    toast.add({
      title: "Added to your cart",
      description: `${quantity} × ${product.name}${variant ? ` (${variant})` : ""}, ${usd.format(unit * quantity)}`,
      type: "success",
      actionProps: { children: "View cart", onClick: () => setCartOpen(true) },
    });
  };

  /** A card's add button: the product as it comes, one of it, after a short pretend request. */
  const addFromCard = (id: string) => {
    if (addingId) return;
    const product = productById(id);
    setAddingId(id);
    later(ADD_DELAY, () => {
      setAddingId(undefined);
      addToCart(product, firstSelection(product), 1);
    });
  };

  const changeQuantity = (id: string, quantity: number) => {
    const entry = cart.find((l) => l.id === id);
    if (!entry) return;
    setCart((prev) => prev.map((l) => (l.id === id ? { ...l, quantity } : l)));
    setCartStatus(`${productById(entry.productId).name}: quantity ${quantity}`);
  };

  const removeLine = (id: string) => {
    const entry = cart.find((l) => l.id === id);
    if (!entry) return;
    setCart((prev) => prev.filter((l) => l.id !== id));
    setCartStatus(`${productById(entry.productId).name} removed from your cart`);
  };

  const notify = (product: Product) => setNotifyFor(product);

  const notified = (product: Product, email: string) => {
    setNotifyFor(null);
    toast.add({
      title: "We'll email you",
      description: `${email} hears the day ${product.name} is back in stock.`,
      type: "info",
    });
  };

  const toggleSaved = (id: string) => {
    setSaved((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  /** A catalogue product as a ProductGrid card draws it, every amount formatted. */
  const card = (p: Product): ProductCardData => ({
    id: p.id,
    title: p.name,
    description: p.category,
    // Decorative: the product's name is right below it.
    image: { ...PRODUCT_PHOTOS[p.id]!, alt: "" },
    price: priceText(p.price, p.compareAt),
    rating: { value: p.rating, count: p.reviews },
    badges: p.badge ? [{ label: p.badge, variant: BADGE_VARIANT[p.badge] }] : undefined,
    stock: p.stock === 0 ? "Back around 14 December" : stockText(p),
    unavailable: p.stock === 0,
    render: productButton(p.id),
  });

  const saveButton = (product: Product, size: "sm" | "lg") => (
    <Button
      className={styles.save}
      intent="secondary"
      size={size}
      type="button"
      icon={icon("heart")}
      aria-label={`Save ${product.name}`}
      aria-pressed={saved.has(product.id)}
      data-saved={saved.has(product.id) || undefined}
      onClick={() => toggleSaved(product.id)}
    />
  );

  const cartLines: CartBlockLine[] = cart.map((entry) => ({
    ...entryLine(entry),
    // The Cart draws a line's title as a link only from an `href`, and hands
    // `renderLink` nothing else to tell the lines apart, so the product's id
    // rides in the fragment and `renderLink` turns it back into a button.
    href: `#${entry.productId}`,
    maxQuantity: maxQuantity(productById(entry.productId)),
  }));

  const toFree = FREE_SHIPPING_OVER - cartTotals.subtotal;

  const startCheckout = () => {
    setCartOpen(false);
    setPayStatus("idle");
    setPayErrors({});
    setView({ name: "checkout" });
  };

  // ── Checkout ──
  const grandTotal = totals.subtotal + totals.shipping + totals.tax;

  const checkoutSections: CheckoutSection[] = [
    {
      id: "contact",
      title: "Contact",
      description: "Where the receipt and the tracking link go.",
      fields: [{ name: "email", label: "Email", type: "email", required: true, autoComplete: "email" }],
    },
    {
      id: "shipping",
      title: "Shipping address",
      fields: [
        { name: "name", label: "Full name", required: true, autoComplete: "shipping name" },
        { name: "address1", label: "Address", required: true, autoComplete: "shipping address-line1" },
        {
          name: "address2",
          label: "Apartment, suite or floor (optional)",
          autoComplete: "shipping address-line2",
        },
        { name: "city", label: "City", required: true, autoComplete: "shipping address-level2", width: "half" },
        {
          name: "region",
          label: "State or province",
          required: true,
          autoComplete: "shipping address-level1",
          width: "half",
        },
        {
          name: "postcode",
          label: "Postcode",
          required: true,
          autoComplete: "shipping postal-code",
          width: "half",
        },
        {
          name: "country",
          label: "Country",
          type: "select",
          options: COUNTRIES,
          defaultValue: "US",
          required: true,
          autoComplete: "shipping country",
          width: "half",
        },
      ],
    },
    {
      id: "delivery",
      title: "Delivery",
      name: "delivery",
      required: true,
      choices: [
        {
          value: "standard",
          ...DELIVERY_LABEL.standard,
          price: totals.standard === 0 ? "Free" : money(totals.standard),
        },
        { value: "express", ...DELIVERY_LABEL.express, price: money(EXPRESS) },
      ],
    },
    { id: "payment", title: "Payment", content: <PaymentPlaceholder /> },
  ];

  const pay = (values: Record<string, string>) => {
    setPayStatus("submitting");
    setPayErrors({});
    later(PAY_DELAY, () => {
      const postcode = (values.postcode ?? "").toUpperCase();
      if (postcode === FAILING_POSTCODE) {
        setPayStatus("error");
        return;
      }
      if (postcode === UNDELIVERABLE_POSTCODE) {
        setPayStatus("idle");
        setPayErrors({ postcode: "We don't deliver to this postcode yet. Try another address." });
        // The block moves focus to the first field its own checks reject, and
        // leaves an error that comes back through `errors` to the caller. A
        // field's `name` is its control's, so that is how the page finds it.
        viewRef.current?.querySelector<HTMLElement>('[name="postcode"]')?.focus();
        return;
      }
      const order: PlacedOrder = {
        number: "#10483",
        email: values.email ?? "",
        name: values.name ?? "",
        city: values.city ?? "",
        delivery,
        total: money(grandTotal),
      };
      setPayStatus("idle");
      setCart([]);
      setDelivery("standard");
      setView({ name: "placed", order });
    });
  };

  // ── Labels ──
  const home: BreadcrumbItem = {
    label: (
      <button type="button" className={styles.crumb} onClick={() => go("landing")}>
        Home
      </button>
    ),
  };
  const shop: BreadcrumbItem = {
    label: (
      <button
        type="button"
        className={styles.crumb}
        onClick={() => {
          clearAll();
          showShop();
        }}
      >
        Shop
      </button>
    ),
  };

  const product = view.name === "product" ? productById(view.id) : null;

  /** Three things to buy with a product: seed pods for a garden, the gardens' kit for anything else. */
  const pairs = product
    ? PRODUCTS.filter(
        (p) => p.id !== product.id && p.category === (product.category === "Gardens" ? "Seed pods" : "Gardens"),
      )
        .concat(PRODUCTS.filter((p) => p.id === "nutrients" && p.id !== product.id))
        .slice(0, 3)
    : [];

  const shopping = view.name === "shop" || view.name === "product";

  return (
    <div className={styles.store}>
      <Announcement />

      <header ref={headerRef} className={styles.header}>
        <div className={styles.headerInner}>
          <button
            type="button"
            className={styles.wordmark}
            onClick={() => {
              clearAll();
              showShop();
            }}
            aria-label={`${COMPANY.name} shop, all products`}
          >
            <span className={styles.wordmarkMark} aria-hidden="true">
              <Icon name={icon("leaf")} size={16} />
            </span>
            <span className={styles.wordmarkText}>{COMPANY.name}</span>
          </button>

          {view.name === "checkout" ? (
            // A checkout keeps to itself: one way back, and nothing to wander off to.
            <Button className={styles.backToShop} intent="link-neutral" icon={icon("arrowLeft")} onClick={showShop}>
              Back to the shop
            </Button>
          ) : (
            <>
              <nav className={styles.storeNav} aria-label="Shop">
                <button
                  type="button"
                  className={styles.storeNavLink}
                  aria-current={view.name === "shop" && chosenCategories.length === 0 ? "page" : undefined}
                  onClick={() => showOnly(null)}
                >
                  Shop all
                </button>
                {(["Gardens", "Seed pods", "Accessories"] as ProductCategory[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={styles.storeNavLink}
                    aria-current={view.name === "shop" && onlyCategory === c ? "page" : undefined}
                    onClick={() => showOnly(c)}
                  >
                    {c}
                  </button>
                ))}
                <button type="button" className={styles.storeNavLink} onClick={() => go("landing")}>
                  Our story
                </button>
              </nav>

              <SearchInput
                className={styles.search}
                aria-label="Search the shop"
                placeholder="Search gardens, lights and pods"
                size="sm"
                value={query}
                onChange={(e) => changeQuery(e.target.value)}
              />

              <Cart
                variant="drawer"
                className={styles.cartSheet}
                open={cartOpen}
                onOpenChange={setCartOpen}
                trigger={
                  <Button
                    intent="secondary"
                    className={styles.cartButton}
                    icon={icon("cart")}
                    aria-label={`Cart, ${plural(cartTotals.count, "item", "items")}`}
                  >
                    Cart
                    <span className={styles.cartCount} aria-hidden="true">
                      {cartTotals.count}
                    </span>
                  </Button>
                }
                title="Your cart"
                description={
                  cartTotals.count === 0 ? "Nothing in here yet." : plural(cartTotals.count, "item", "items")
                }
                lines={cartLines}
                renderLink={(link) => productButton((link.href ?? "").slice(1))}
                onLineQuantityChange={changeQuantity}
                onLineRemove={removeLine}
                statusLabel={cartStatus}
                note={
                  <p className={styles.cartNote}>
                    <Icon name={icon("truck")} size={16} />
                    {toFree > 0
                      ? `Add ${money(toFree)} more for free standard shipping.`
                      : "Your order ships free."}
                  </p>
                }
                summary={{
                  rows: [
                    { label: "Subtotal", value: money(cartTotals.full) },
                    ...(cartTotals.savings > 0
                      ? [{ label: "Winter sale", value: `-${money(cartTotals.savings)}` }]
                      : []),
                    {
                      label: "Shipping",
                      detail: `${DELIVERY_LABEL.standard.label}, ${DELIVERY_LABEL.standard.description}`,
                      value: cartTotals.shipping === 0 ? "Free" : money(cartTotals.shipping),
                    },
                  ],
                  total: {
                    label: "Total",
                    detail: "Tax is added at checkout",
                    value: money(cartTotals.subtotal + cartTotals.shipping),
                  },
                }}
                checkoutLabel="Check out"
                onCheckout={startCheckout}
                continueLabel="Keep shopping"
                empty={
                  <EmptyState
                    size="sm"
                    icon={icon("bag")}
                    title="Your cart is empty"
                    description="Our herb pods are the easiest place to start."
                    actions={
                      <Button
                        intent="secondary"
                        size="sm"
                        onClick={() => {
                          setCartOpen(false);
                          showOnly("Seed pods");
                        }}
                      >
                        Shop seed pods
                      </Button>
                    }
                  />
                }
              />
            </>
          )}
        </div>
      </header>

      <div ref={viewRef} className={styles.view} tabIndex={-1}>
        {view.name === "shop" && (
          <div className={styles.main}>
            <div className={styles.intro}>
              <Breadcrumb items={[home, shop, { label: heading }]} />
              <h1 className={styles.title}>{heading}</h1>
              <p className={styles.blurb}>{CATEGORY_BLURB[onlyCategory ?? "all"]}</p>
            </div>

            <CategoryFilters
              variant="responsive"
              title="Filters"
              triggerLabel="Filters"
              applyLabel="Show results"
              clearLabel="Clear all"
              groups={groups}
              value={filters}
              onFiltersChange={changeFilters}
              resultsLabel={countText}
            >
              <ProductGrid
                ref={resultsRef}
                aria-label="Products"
                tone="none"
                padding="none"
                width="full"
                variant={layout}
                columns={3}
                aspectRatio="landscape"
                products={visible.map(card)}
                ratingLabel="Rated {value} out of {max}"
                reviewsLabel="{count} reviews"
                addLabel="Add to cart"
                unavailableLabel="Sold out"
                onProductAdd={addFromCard}
                addingId={addingId}
                productActions={(card) => {
                  const p = productById(card.id);
                  return (
                    <>
                      {p.stock === 0 && (
                        <Button
                          intent="secondary"
                          size="sm"
                          icon={icon("mail")}
                          aria-label={`Email me when ${p.name} is back`}
                          onClick={() => notify(p)}
                        />
                      )}
                      {saveButton(p, "sm")}
                    </>
                  );
                }}
                sort={{ label: "Sort by", options: SORT_OPTIONS }}
                sortValue={sort}
                onSortChange={(value) => {
                  setSort(value as SortKey);
                  setPage(1);
                }}
                countLabel={countText}
                toolbar={
                  <>
                    {query.trim() && (
                      <Chip
                        label="Search"
                        operator="contains"
                        value={`“${query.trim()}”`}
                        onRemove={() => changeQuery("")}
                        removeLabel="Remove the search filter"
                      />
                    )}
                    <SegmentedControl
                      aria-label="Show products as"
                      size="sm"
                      items={[
                        { value: "grid", label: "Grid", icon: icon("grid") },
                        { value: "list", label: "List", icon: icon("rows") },
                      ]}
                      value={layout}
                      onValueChange={(value) => setLayout(value === "list" ? "list" : "grid")}
                    />
                  </>
                }
                noProducts={
                  <EmptyState
                    className={styles.empty}
                    icon={icon("search")}
                    title="Nothing matches those filters"
                    description="Try a wider price, another category or a shorter search."
                    actions={
                      <Button intent="secondary" onClick={clearAll}>
                        Clear filters
                      </Button>
                    }
                  />
                }
                footer={
                  pageCount > 1 ? (
                    <div className={styles.pager}>
                      <p className={styles.pageNote}>
                        Page {current} of {pageCount}
                      </p>
                      <Pagination
                        page={current}
                        count={pageCount}
                        onPageChange={changePage}
                        aria-label="Product pages"
                      />
                    </div>
                  ) : undefined
                }
              />
            </CategoryFilters>
          </div>
        )}

        {product && (
          <>
            <div className={cx(styles.main, styles.productIntro)}>
              <Breadcrumb
                items={[
                  home,
                  shop,
                  {
                    label: (
                      <button type="button" className={styles.crumb} onClick={() => showOnly(product.category)}>
                        {product.category}
                      </button>
                    ),
                  },
                  { label: product.name },
                ]}
              />
            </div>

            {/* Keyed, so a new product starts on its first picture with one of it. */}
            <ProductHeader
              key={product.id}
              tone="none"
              padding="sm"
              eyebrow={product.category}
              title={product.name}
              description={product.blurb}
              images={[
                { ...PRODUCT_PHOTOS[product.id]! },
                // Then the product's life on the counter, as a store gallery shows it.
                ...LIFESTYLE_PHOTOS,
              ].map((shot): ProductHeaderImage => ({ src: shot.src, alt: shot.alt, width: shot.width, height: shot.height }))}
              galleryLabel={`${product.name} photos`}
              imageLabel="Show photo {index} of {count}"
              badges={product.badge ? [{ label: product.badge, variant: BADGE_VARIANT[product.badge] }] : undefined}
              rating={{ value: product.rating, count: product.reviews }}
              ratingLabel="Rated {value} out of {max}"
              reviewsLabel="{count} reviews"
              ratingHref="#reviews"
              // The rating's link stays on the page: it brings the reviews up and moves focus to them.
              renderLink={() => (
                <button
                  type="button"
                  className={styles.blockLink}
                  onClick={() => {
                    scrollIntoMain(reviewsRef.current, headerRef.current?.offsetHeight ?? 0, true);
                    reviewsRef.current?.focus({ preventScroll: true });
                  }}
                />
              )}
              price={priceText(
                product.price + surcharge(product, selection),
                product.compareAt ? product.compareAt + surcharge(product, selection) : undefined,
              )}
              stock={stockText(product)}
              options={OPTIONS[product.id]}
              selection={selection}
              onSelectionChange={setSelection}
              quantityLabel="Quantity"
              maxQuantity={maxQuantity(product)}
              addLabel="Add to cart"
              adding={adding}
              onAddToCart={(order) => {
                setAdding(true);
                later(ADD_DELAY, () => {
                  setAdding(false);
                  addToCart(product, order.selection, order.quantity);
                });
              }}
              unavailable={product.stock === 0}
              unavailableLabel="Sold out"
              actions={
                <>
                  {product.stock === 0 && (
                    <Button type="button" intent="secondary" size="lg" icon={icon("mail")} onClick={() => notify(product)}>
                      Email me when it's back
                    </Button>
                  )}
                  {saveButton(product, "lg")}
                </>
              }
              details={
                <>
                  {product.stock > 0 && (
                    <p className={styles.deliveryNote}>
                      <Icon name={icon("truck")} size={16} />
                      Order by 2pm for delivery by Thursday, 3 December.
                    </p>
                  )}
                  <Accordion
                    items={
                      [
                        { value: "details", title: "Details", content: <p className={styles.panelText}>{DETAILS[product.id]}</p> },
                        { value: "shipping", title: "Shipping", content: <p className={styles.panelText}>{SHIPPING_COPY}</p> },
                        { value: "returns", title: "Returns", content: <p className={styles.panelText}>{RETURNS_COPY}</p> },
                      ] satisfies AccordionItem[]
                    }
                    defaultValue={["details"]}
                    multiple={false}
                    size="sm"
                  />
                </>
              }
            />

            <ProductGrid
              tone="none"
              padding="sm"
              title="Pairs well with"
              columns={3}
              aspectRatio="landscape"
              products={pairs.map(card)}
              ratingLabel="Rated {value} out of {max}"
              reviewsLabel="{count} reviews"
              addLabel="Add to cart"
              unavailableLabel="Sold out"
              onProductAdd={addFromCard}
              addingId={addingId}
            />

            <Reviews
              ref={reviewsRef}
              tabIndex={-1}
              className={styles.reviewsSection}
              tone="subtle"
              layout="split"
              align="start"
              eyebrow="Reviews"
              title={`What growers say about ${product.name}`}
              description="Every review is from someone who has had theirs for at least a month."
              summary={reviewSummary(product)}
              summaryLabel={`Based on ${product.reviews.toLocaleString("en-US")} reviews`}
              reviews={REVIEWS[product.id] ?? []}
              action={
                <Button
                  intent="secondary"
                  icon={icon("edit")}
                  onClick={() =>
                    toast.add({
                      title: "Reviews open a month after delivery",
                      description: "We'll email you a link once yours has had time to settle in.",
                      type: "info",
                    })
                  }
                >
                  Write a review
                </Button>
              }
              footer={
                <p className={styles.reviewNote}>
                  Showing the {(REVIEWS[product.id] ?? []).length} most helpful of{" "}
                  {product.reviews.toLocaleString("en-US")}.
                </p>
              }
            />
          </>
        )}

        {view.name === "checkout" && (
          <Checkout
            layout="split"
            tone="none"
            padding="sm"
            title="Checkout"
            description="One page, about a minute. Nothing here is sent anywhere."
            sections={checkoutSections}
            defaultValues={{ delivery: "standard" }}
            onValuesChange={(values) => setDelivery(values.delivery === "express" ? "express" : "standard")}
            errors={payErrors}
            lines={cart.map((entry): CheckoutLine => entryLine(entry))}
            summaryTitle="Your order"
            summary={{
              rows: [
                { label: "Subtotal", value: money(totals.full) },
                ...(totals.savings > 0 ? [{ label: "Winter sale", value: `-${money(totals.savings)}` }] : []),
                {
                  label: "Shipping",
                  detail: `${DELIVERY_LABEL[delivery].label}, ${DELIVERY_LABEL[delivery].description.toLowerCase()}`,
                  value: totals.shipping === 0 ? "Free" : money(totals.shipping),
                },
                { label: "Estimated tax", value: money(totals.tax) },
              ],
              total: { label: "Total", value: money(grandTotal) },
            }}
            submitLabel={`Pay ${money(grandTotal)}`}
            status={payStatus}
            errorMessage="The payment didn't go through, and nothing was charged. Check your details and try again."
            onCheckoutSubmit={pay}
            terms={
              <p className={styles.terms}>
                By paying you agree to {COMPANY.name}'s terms of sale. Every garden comes with a 60-day home trial.
              </p>
            }
          />
        )}

        {view.name === "placed" && (
          <StatusPage
            className={styles.placed}
            status="success"
            title={`Order ${view.order.number} is placed`}
            description={`Thanks for growing with us${view.order.name ? `, ${view.order.name.split(" ")[0]}` : ""}. A confirmation is on its way, and the order ships today.`}
            actions={[
              { label: "Keep shopping", onClick: () => showOnly(null) },
              { label: "Read the first-week guide", onClick: () => go("blog") },
            ]}
            renderLink={() => <button type="button" />}
          >
            <DescriptionList
              className={styles.placedSummary}
              size="sm"
              divided
              items={[
                { term: "Receipt sent to", details: view.order.email },
                { term: "Ships to", details: [view.order.name, view.order.city].filter(Boolean).join(", ") },
                {
                  term: "Delivery",
                  details: `${DELIVERY_LABEL[view.order.delivery].label}, ${DELIVERY_LABEL[view.order.delivery].description.toLowerCase()}`,
                },
                { term: "Paid", details: view.order.total },
              ]}
            />
          </StatusPage>
        )}

        {shopping && (
          <div className={styles.main}>
            <ul className={styles.promises} aria-label="Why shop with us">
              <li>
                <Icon name={icon("truck")} size={20} />
                <span>
                  <strong>Free shipping over $75</strong>
                  Same-day dispatch before 2pm
                </span>
              </li>
              <li>
                <Icon name={icon("refresh")} size={20} />
                <span>
                  <strong>60-day home trial</strong>
                  On every garden we make
                </span>
              </li>
              <li>
                <Icon name={icon("leaf")} size={20} />
                <span>
                  <strong>Sprout guarantee</strong>
                  A pod that doesn't grow is replaced free
                </span>
              </li>
              <li>
                <Icon name={icon("security")} size={20} />
                <span>
                  <strong>Two-year warranty</strong>
                  On gardens, lights and sensors
                </span>
              </li>
            </ul>
          </div>
        )}
      </div>

      <footer className={styles.footer}>
        <p>
          © 2026 {COMPANY.name}. {COMPANY.tagline}
        </p>
        <div className={styles.footerLinks}>
          <Button intent="link-neutral" size="sm" onClick={() => go("docs")}>
            Help centre
          </Button>
          <Button intent="link-neutral" size="sm" onClick={() => go("blog")}>
            Growing guides
          </Button>
          <Button intent="link-neutral" size="sm" onClick={() => go("about")}>
            About {COMPANY.name}
          </Button>
          <Button intent="link-neutral" size="sm" onClick={() => go("contact")}>
            Contact us
          </Button>
        </div>
      </footer>

      <BackInStock
        product={notifyFor}
        onOpenChange={(open) => {
          if (!open) setNotifyFor(null);
        }}
        onDone={notified}
      />

      <SupportChat />
    </div>
  );
}
