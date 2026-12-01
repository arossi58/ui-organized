/**
 * The example app's shared world: Mossway, a small company that makes smart
 * indoor gardens. The hardware is sold in its Store, launched on its Landing
 * page, written about on its Blog and documented in its Docs; the Workspace
 * pages are the team running it. Pages draw on these so the same customer,
 * product and order turn up wherever they would in a real business.
 *
 * Page-only data (tickets, events, posts) lives beside its page.
 */

export const COMPANY = {
  name: "Mossway",
  domain: "mossway.co",
  tagline: "Fresh herbs on your counter, all year.",
};

// ─── Team ─────────────────────────────────────────────────────────────────────

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  email: string;
  status: "online" | "away" | "busy" | "offline";
}

export const TEAM: TeamMember[] = [
  { id: "riley", name: "Riley Park", role: "Founder", email: "riley@mossway.co", status: "online" },
  { id: "jordan", name: "Jordan Okafor", role: "Support lead", email: "jordan@mossway.co", status: "online" },
  { id: "priya", name: "Priya Raman", role: "Operations", email: "priya@mossway.co", status: "away" },
  { id: "mateo", name: "Mateo Alvarez", role: "Marketing", email: "mateo@mossway.co", status: "busy" },
  { id: "hana", name: "Hana Kobayashi", role: "Firmware engineer", email: "hana@mossway.co", status: "online" },
  { id: "sam", name: "Sam Whitfield", role: "Product designer", email: "sam@mossway.co", status: "offline" },
];

/** The signed-in person. */
export const ME = TEAM[0]!;

// ─── Customers ────────────────────────────────────────────────────────────────

export interface Customer {
  id: string;
  name: string;
  email: string;
  city: string;
  country: string;
  orders: number;
  since: string;
}

export const CUSTOMERS: Customer[] = [
  { id: "c01", name: "Amara Nwosu", email: "amara.nwosu@example.com", city: "Leeds", country: "UK", orders: 4, since: "2024-03-02" },
  { id: "c02", name: "Lucas Moreau", email: "lucas.m@example.com", city: "Lyon", country: "France", orders: 2, since: "2025-01-19" },
  { id: "c03", name: "Grace Liu", email: "grace.liu@example.com", city: "Toronto", country: "Canada", orders: 7, since: "2023-11-08" },
  { id: "c04", name: "Daniel Fischer", email: "d.fischer@example.com", city: "Munich", country: "Germany", orders: 1, since: "2026-10-27" },
  { id: "c05", name: "Sofia Rossi", email: "sofia.rossi@example.com", city: "Bologna", country: "Italy", orders: 3, since: "2025-06-14" },
  { id: "c06", name: "Ethan Brooks", email: "ethan.b@example.com", city: "Portland", country: "US", orders: 5, since: "2024-08-30" },
  { id: "c07", name: "Maya Patel", email: "maya.patel@example.com", city: "Austin", country: "US", orders: 2, since: "2026-02-11" },
  { id: "c08", name: "Oliver Hansen", email: "oliver.h@example.com", city: "Aarhus", country: "Denmark", orders: 1, since: "2026-11-03" },
  { id: "c09", name: "Chloe Martin", email: "chloe.martin@example.com", city: "Melbourne", country: "Australia", orders: 6, since: "2023-09-21" },
  { id: "c10", name: "Noah Kim", email: "noah.kim@example.com", city: "Seattle", country: "US", orders: 3, since: "2025-04-05" },
  { id: "c11", name: "Isabel Ortega", email: "isabel.o@example.com", city: "Valencia", country: "Spain", orders: 2, since: "2025-12-01" },
  { id: "c12", name: "Felix Wagner", email: "felix.w@example.com", city: "Vienna", country: "Austria", orders: 4, since: "2024-05-17" },
];

// ─── Products ─────────────────────────────────────────────────────────────────

export type ProductCategory = "Gardens" | "Lighting" | "Sensors" | "Seed pods" | "Accessories";

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  price: number;
  /** Price before a sale, when on sale. */
  compareAt?: number;
  rating: number;
  reviews: number;
  stock: number;
  badge?: "New" | "Sale" | "Bestseller";
  /** A hue for the placeholder art: photography has no place in a theme preview. */
  hue: number;
  blurb: string;
}

export const PRODUCTS: Product[] = [
  { id: "pod-2", name: "Mossway Pod 2", category: "Gardens", price: 189, rating: 4.8, reviews: 1284, stock: 142, badge: "Bestseller", hue: 142, blurb: "A three-pod smart garden with a light that follows the sun." },
  { id: "pod-max", name: "Pod Max", category: "Gardens", price: 329, rating: 4.7, reviews: 412, stock: 38, badge: "New", hue: 160, blurb: "Six pods and a taller arm, for a kitchen that cooks every night." },
  { id: "light-bar", name: "Grow Light Bar", category: "Lighting", price: 79, compareAt: 99, rating: 4.6, reviews: 356, stock: 210, badge: "Sale", hue: 48, blurb: "Full-spectrum light for any shelf, dimmable from the app." },
  { id: "soil-sensor", name: "Soil Sensor", category: "Sensors", price: 39, rating: 4.4, reviews: 198, stock: 0, hue: 28, blurb: "Moisture, light and temperature, read every ten minutes." },
  { id: "herb-pack", name: "Herb Seed Pods", category: "Seed pods", price: 24, rating: 4.9, reviews: 2210, stock: 860, badge: "Bestseller", hue: 110, blurb: "Basil, mint, chives and six more, pre-seeded and ready." },
  { id: "salad-pack", name: "Salad Greens Pods", category: "Seed pods", price: 24, rating: 4.7, reviews: 940, stock: 512, hue: 96, blurb: "Butterhead, rocket and mizuna for a bowl a week." },
  { id: "chili-pack", name: "Chili Pepper Pods", category: "Seed pods", price: 28, compareAt: 32, rating: 4.5, reviews: 301, stock: 77, badge: "Sale", hue: 8, blurb: "Four varieties, from mild Padrón to fierce Scotch bonnet." },
  { id: "nutrients", name: "Nutrient Refill", category: "Accessories", price: 16, rating: 4.8, reviews: 1630, stock: 1200, hue: 196, blurb: "A three-month supply, measured for every Mossway garden." },
  { id: "planter", name: "Ceramic Planter", category: "Accessories", price: 58, rating: 4.6, reviews: 144, stock: 64, badge: "New", hue: 24, blurb: "Self-watering, glazed by hand, with a reservoir for a week away." },
  { id: "wall-kit", name: "Wall Mount Kit", category: "Accessories", price: 34, rating: 4.3, reviews: 88, stock: 151, hue: 220, blurb: "Hangs any Pod on a wall, cable hidden in the bracket." },
];

export function productById(id: string): Product {
  return PRODUCTS.find((p) => p.id === id) ?? PRODUCTS[0]!;
}

// ─── Orders ───────────────────────────────────────────────────────────────────

export type OrderStatus = "Paid" | "Pending" | "Refunded" | "Failed";
export type FulfilmentStatus = "Unfulfilled" | "Packed" | "Shipped" | "Delivered" | "Returned";
export type SalesChannel = "Online store" | "Retail" | "Marketplace" | "Wholesale";

export interface OrderLine {
  productId: string;
  quantity: number;
}

export interface Order {
  id: string;
  /** ISO date. */
  date: string;
  customerId: string;
  lines: OrderLine[];
  total: number;
  payment: OrderStatus;
  fulfilment: FulfilmentStatus;
  channel: SalesChannel;
}

/**
 * Twenty-four orders from the last fortnight, generated from a fixed seed so
 * every render (and every screenshot) shows the same table.
 */
export const ORDERS: Order[] = (() => {
  let seed = 7;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const pick = <T,>(items: readonly T[]) => items[Math.floor(next() * items.length)]!;
  const channels: SalesChannel[] = ["Online store", "Online store", "Online store", "Retail", "Marketplace", "Wholesale"];
  const fulfilments: FulfilmentStatus[] = ["Unfulfilled", "Packed", "Shipped", "Shipped", "Delivered", "Delivered", "Delivered", "Returned"];

  return Array.from({ length: 24 }, (_, i) => {
    const day = 30 - Math.floor(i * 0.6);
    const lines: OrderLine[] = [{ productId: pick(PRODUCTS).id, quantity: 1 + Math.floor(next() * 2) }];
    if (next() > 0.5) {
      const extra = { productId: pick(PRODUCTS.filter((p) => p.category === "Seed pods")).id, quantity: 1 + Math.floor(next() * 3) };
      // The same pods twice is one line with a bigger quantity.
      if (extra.productId === lines[0]!.productId) lines[0]!.quantity += extra.quantity;
      else lines.push(extra);
    }
    const total = lines.reduce((sum, l) => sum + productById(l.productId).price * l.quantity, 0);
    let fulfilment = pick(fulfilments);
    let payment: OrderStatus =
      fulfilment === "Returned" ? "Refunded" : fulfilment === "Unfulfilled" && next() > 0.6 ? "Pending" : "Paid";
    // One declined card, which holds its order back. Set after the draws above
    // so every other order keeps its values.
    if (i === 9) {
      fulfilment = "Unfulfilled";
      payment = "Failed";
    }
    return {
      id: `#${10482 - i}`,
      date: `2026-11-${String(day).padStart(2, "0")}`,
      customerId: CUSTOMERS[i % CUSTOMERS.length]!.id,
      lines,
      total,
      payment,
      fulfilment,
      channel: pick(channels),
    };
  });
})();

export function customerById(id: string): Customer {
  return CUSTOMERS.find((c) => c.id === id) ?? CUSTOMERS[0]!;
}

// ─── Formatting ───────────────────────────────────────────────────────────────

export const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
export const usdCents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** `2026-11-28` → `Nov 28`. Parsed as a calendar date, never shifted by the reader's time zone. */
export function shortDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!)).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}
