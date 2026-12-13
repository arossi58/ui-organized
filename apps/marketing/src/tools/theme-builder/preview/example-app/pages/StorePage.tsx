import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  Accordion,
  Attachment,
  AvatarLabel,
  Breadcrumb,
  Bubble,
  Button,
  Card,
  Carousel,
  Checkbox,
  Chip,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Divider,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerTitle,
  DrawerTrigger,
  EmptyState,
  FloatingPanel,
  FloatingPanelBody,
  FloatingPanelClose,
  FloatingPanelContent,
  FloatingPanelHeader,
  FloatingPanelTitle,
  FloatingPanelTrigger,
  Icon,
  Item,
  ItemGroup,
  Marker,
  Message,
  MessageScroller,
  NumberField,
  Pagination,
  PromptInput,
  Range,
  RatingGroup,
  SearchInput,
  Select,
  Tag,
  Trace,
  TraceStep,
  useToastManager,
  type AccordionItem,
  type BreadcrumbItem,
  type CarouselSlide,
  type SelectOption,
  type TagProps,
  type TraceStepStatus,
} from "@ui-organized/react";
import { Banner, Reviews, type Review, type ReviewSummary } from "@ui-organized/react-blocks";
import { useBuilderStore } from "../../../state/themeState";
import { useExampleFrame } from "../frame";
import { useAppIcon } from "../icons";
import { COMPANY, PRODUCTS, TEAM, customerById, productById, usd, usdCents, type Product, type ProductCategory } from "../data";
import { LIFESTYLE_PHOTOS, PRODUCT_PHOTOS, personPhoto, type Photo } from "../photos";
import styles from "./StorePage.module.css";

/**
 * shop.mossway.co: the public storefront, drawn edge to edge with its own
 * header. Search, the filter rail, sorting, paging, the quick view and the cart
 * all run on local state, so everything a shopper tries actually happens.
 */

const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

// ─── Catalogue ────────────────────────────────────────────────────────────────

/** Every category, in the order the catalogue first lists them. */
const CATEGORIES: ProductCategory[] = [...new Set(PRODUCTS.map((p) => p.category))];

const PAGE_SIZE = 6;
const FREE_SHIPPING_OVER = 75;
const SHIPPING = 6.95;
/** The price slider's top stop, which means "any price". */
const PRICE_CAP = Math.ceil(Math.max(...PRODUCTS.map((p) => p.price)) / 10) * 10;

type SortKey = "featured" | "bestselling" | "rating" | "price-asc" | "price-desc" | "newest";

const SORT_OPTIONS: SelectOption[] = [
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

const BADGE_VARIANT: Record<NonNullable<Product["badge"]>, TagProps["variant"]> = {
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
    "A 60 cm aluminium bar with 24 W of full-spectrum LEDs, dimmable from the app. Mounts under a cabinet or stands on its own legs. 2 m cable.",
  "soil-sensor":
    "Reads moisture, light and temperature every ten minutes and sends them to the app. Runs a year on two AAA batteries. Works in any pot, indoors or out.",
  "herb-pack":
    "Nine pods: Genovese basil, Thai basil, mint, chives, parsley, dill, thyme, coriander and oregano. First harvest in three to four weeks.",
  "salad-pack":
    "Nine pods: butterhead, rocket, mizuna, red oakleaf, lamb's lettuce and four more. Cut and it comes again for about three months.",
  "chili-pack":
    "Six pods: Padrón, jalapeño, cayenne and Scotch bonnet. Fruit from about twelve weeks. Pod Max recommended for the taller plants.",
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

// ─── Scrolling ────────────────────────────────────────────────────────────────

function scrollParent(el: HTMLElement): HTMLElement | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === "auto" || overflowY === "scroll") return node;
  }
  return null;
}

/** Brings `el` to the top of the app's scrolling main area, clear of a sticky header. */
function scrollIntoMain(el: HTMLElement | null, offset = 0) {
  if (!el) return;
  const scroller = scrollParent(el);
  if (!scroller) return;
  const top = el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - offset;
  if (top >= scroller.scrollTop) return;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  scroller.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
}

// ─── Photos ───────────────────────────────────────────────────────────────────

/**
 * A product's photo in a fixed 4:3 frame, so a card keeps its shape while the
 * image loads. Decorative unless given a label: on a card the product's name
 * sits right below it.
 */
function ProductPhoto({
  product,
  photo,
  className,
  label,
}: {
  product: Product;
  /** Another photo in the product's frame, for the gallery. Defaults to the product's own. */
  photo?: Photo;
  className?: string;
  /** Alt text, for a gallery slide. */
  label?: string;
}) {
  const shot = photo ?? PRODUCT_PHOTOS[product.id]!;
  return (
    <div className={cx(styles.art, className)}>
      <img
        className={styles.photo}
        src={shot.src}
        alt={label ?? ""}
        width={shot.width}
        height={shot.height}
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}

// ─── Small parts ──────────────────────────────────────────────────────────────

function Price({ product, large = false }: { product: Product; large?: boolean }) {
  return (
    <p className={cx(styles.price, large && styles.priceLarge)}>
      <span className={styles.priceNow}>{usd.format(product.price)}</span>
      {product.compareAt && (
        <>
          <s className={styles.compareAt}>
            <span className={styles.srOnly}>Was </span>
            {usd.format(product.compareAt)}
          </s>
          <span className={styles.saving}>Save {usd.format(product.compareAt - product.price)}</span>
        </>
      )}
    </p>
  );
}

/** A read-only rating. Its label is the sentence a screen reader needs; the stars are for sighted readers. */
function Rating({ product, size = "sm" }: { product: Product; size?: "sm" | "md" }) {
  return (
    <div className={styles.ratingRow}>
      <RatingGroup
        className={styles.rating}
        label={`Rated ${product.rating} out of 5`}
        value={Math.round(product.rating * 2) / 2}
        allowHalf
        readOnly
        size={size}
        variant="warning"
      />
      <span className={styles.ratingValue} aria-hidden="true">
        {product.rating.toFixed(1)}
      </span>
      <span className={styles.reviews}>({product.reviews.toLocaleString("en-US")} reviews)</span>
    </div>
  );
}

function StockNote({ product }: { product: Product }) {
  if (product.stock === 0) return <p className={cx(styles.stock, styles.stockOut)}>Out of stock</p>;
  if (product.stock < 50) return <p className={cx(styles.stock, styles.stockLow)}>Only {product.stock} left</p>;
  return null;
}

// ─── Product card ─────────────────────────────────────────────────────────────

function ProductCard({
  product,
  saved,
  onToggleSaved,
  onQuickView,
  onAdd,
  onNotify,
}: {
  product: Product;
  saved: boolean;
  onToggleSaved: () => void;
  onQuickView: () => void;
  onAdd: () => void;
  onNotify: () => void;
}) {
  const icon = useAppIcon();
  const soldOut = product.stock === 0;

  return (
    <Card padding="none" className={styles.card}>
      <div className={styles.media}>
        <ProductPhoto product={product} />
        {product.badge && (
          <Tag className={styles.badge} size="sm" variant={BADGE_VARIANT[product.badge]}>
            {product.badge}
          </Tag>
        )}
        <Button
          className={styles.save}
          intent="secondary"
          size="sm"
          icon={icon("heart")}
          aria-label={`Save ${product.name}`}
          aria-pressed={saved}
          data-saved={saved || undefined}
          onClick={onToggleSaved}
        />
        <Button className={styles.quickButton} intent="secondary" size="sm" icon={icon("eye")} onClick={onQuickView}>
          Quick view
        </Button>
      </div>

      <div className={styles.cardBody}>
        <p className={styles.cardCategory}>{product.category}</p>
        <h3 className={styles.cardName}>
          <button type="button" className={styles.nameButton} onClick={onQuickView}>
            {product.name}
          </button>
        </h3>
        <Rating product={product} />
        <Price product={product} />
        <StockNote product={product} />
      </div>

      <div className={styles.cardFooter}>
        {soldOut ? (
          <Button intent="secondary" size="sm" icon={icon("mail")} onClick={onNotify}>
            Email me when it's back
          </Button>
        ) : (
          <Button size="sm" icon={icon("cart")} onClick={onAdd}>
            Add to cart
          </Button>
        )}
      </div>
    </Card>
  );
}

// ─── Reviews ──────────────────────────────────────────────────────────────────

/** The store's bestseller, whose reviews the page shows under the products. */
const REVIEWED = productById("pod-2");

/**
 * How Pod 2's ratings are spread, five stars first. They add up to the
 * product's review count in `data.ts` and average to its rating.
 */
const REVIEW_SUMMARY: ReviewSummary = {
  average: REVIEWED.rating,
  count: REVIEWED.reviews,
  distribution: [1081, 141, 36, 14, 12],
};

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

const PRODUCT_REVIEWS: Review[] = [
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
];

// ─── Quick view ───────────────────────────────────────────────────────────────

function QuickView({
  product,
  open,
  onOpenChange,
  onAdd,
  onNotify,
}: {
  product: Product | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (product: Product, quantity: number) => void;
  onNotify: (product: Product) => void;
}) {
  const icon = useAppIcon();
  const [quantity, setQuantity] = useState<number | null>(1);

  // Every product opens at a quantity of one.
  useEffect(() => {
    if (open) setQuantity(1);
  }, [open, product?.id]);

  const slides: CarouselSlide[] = useMemo(
    () =>
      product
        ? [
            {
              id: `${product.id}-product`,
              content: <ProductPhoto product={product} className={styles.slideArt} label={`${product.name}: ${PRODUCT_PHOTOS[product.id]!.alt}`} />,
            },
            // Then the product's life on the counter, as a store gallery shows it.
            ...LIFESTYLE_PHOTOS.map((shot, index) => ({
              id: `${product.id}-life-${index}`,
              content: <ProductPhoto product={product} photo={shot} className={styles.slideArt} label={shot.alt} />,
            })),
          ]
        : [],
    [product],
  );

  const accordion: AccordionItem[] = product
    ? [
        { value: "details", title: "Details", content: <p className={styles.panelText}>{DETAILS[product.id]}</p> },
        { value: "shipping", title: "Shipping", content: <p className={styles.panelText}>{SHIPPING_COPY}</p> },
        { value: "returns", title: "Returns", content: <p className={styles.panelText}>{RETURNS_COPY}</p> },
      ]
    : [];

  const soldOut = product?.stock === 0;
  const max = product ? Math.max(1, Math.min(10, product.stock)) : 10;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg" className={styles.quickView}>
        {product && (
          <div className={styles.quickLayout}>
            <div className={styles.gallery}>
              {/* Keyed, so a new product starts on its first picture. */}
              <Carousel key={product.id} label={`${product.name} photos`} slides={slides} size="sm" loop />
            </div>

            <div className={styles.quickInfo}>
              <div className={styles.quickHead}>
                <div className={styles.quickMeta}>
                  <span className={styles.cardCategory}>{product.category}</span>
                  {product.badge && (
                    <Tag size="sm" variant={BADGE_VARIANT[product.badge]}>
                      {product.badge}
                    </Tag>
                  )}
                </div>
                <DialogTitle className={styles.quickTitle}>{product.name}</DialogTitle>
                <Rating product={product} />
              </div>

              <Price product={product} large />
              <DialogDescription className={styles.quickBlurb}>{product.blurb}</DialogDescription>

              {soldOut ? (
                <div className={styles.quickBuy}>
                  <p className={cx(styles.stock, styles.stockOut)}>Out of stock. Back around 14 December.</p>
                  <Button intent="secondary" icon={icon("mail")} onClick={() => onNotify(product)}>
                    Email me when it's back
                  </Button>
                </div>
              ) : (
                <div className={styles.quickBuy}>
                  <NumberField
                    className={styles.quickQty}
                    label="Quantity"
                    value={quantity}
                    onValueChange={setQuantity}
                    min={1}
                    max={max}
                  />
                  <Button className={styles.quickAdd} icon={icon("cart")} onClick={() => onAdd(product, quantity ?? 1)}>
                    Add to cart, {usd.format(product.price * (quantity ?? 1))}
                  </Button>
                </div>
              )}

              <p className={styles.deliveryNote}>
                <Icon name={icon("truck")} size={16} />
                Order by 2pm for delivery by Thursday, 3 December.
              </p>

              <Accordion items={accordion} defaultValue={["details"]} multiple={false} size="sm" />
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── Cart ─────────────────────────────────────────────────────────────────────

interface CartLine {
  productId: string;
  quantity: number;
}

function CartDrawer({
  open,
  onOpenChange,
  lines,
  onQuantity,
  onRemove,
  onCheckout,
  count,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lines: CartLine[];
  onQuantity: (id: string, quantity: number) => void;
  onRemove: (id: string) => void;
  onCheckout: () => void;
  count: number;
}) {
  const icon = useAppIcon();
  const items = lines.map((line) => ({ ...line, product: PRODUCTS.find((p) => p.id === line.productId)! }));
  const subtotal = items.reduce((sum, l) => sum + l.product.price * l.quantity, 0);
  const savings = items.reduce((sum, l) => sum + ((l.product.compareAt ?? l.product.price) - l.product.price) * l.quantity, 0);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_OVER ? 0 : SHIPPING;
  const toFree = FREE_SHIPPING_OVER - subtotal;

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerTrigger
        render={
          <Button
            intent="secondary"
            className={styles.cartButton}
            icon={icon("cart")}
            aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
          />
        }
      >
        Cart
        <span className={styles.cartCount} aria-hidden="true">
          {count}
        </span>
      </DrawerTrigger>

      <DrawerContent className={styles.cartDrawer} draggable={false}>
        <div className={styles.cartHead}>
          <DrawerTitle>Your cart</DrawerTitle>
          <DrawerDescription>
            {count === 0
              ? "Nothing in here yet."
              : toFree > 0
                ? `${count} ${count === 1 ? "item" : "items"}. Add ${usd.format(Math.ceil(toFree))} more for free shipping.`
                : `${count} ${count === 1 ? "item" : "items"}. Your order ships free.`}
          </DrawerDescription>
        </div>

        {items.length === 0 ? (
          <EmptyState
            size="sm"
            icon={icon("bag")}
            title="Your cart is empty"
            description="Our herb pods are the easiest place to start."
            actions={
              <DrawerClose render={<Button intent="secondary" size="sm" />}>Keep shopping</DrawerClose>
            }
          />
        ) : (
          <>
            <ItemGroup className={styles.cartLines}>
              {items.map(({ product, quantity }) => (
                <Item
                  key={product.id}
                  media={<ProductPhoto product={product} className={styles.thumb} />}
                  title={product.name}
                  description={`${usd.format(product.price)} each`}
                  actions={
                    <div className={styles.lineActions}>
                      <NumberField
                        className={styles.lineQty}
                        label={`Quantity of ${product.name}`}
                        size="sm"
                        value={quantity}
                        min={1}
                        max={Math.max(1, Math.min(10, product.stock))}
                        onValueChange={(value) => {
                          if (value != null && value >= 1) onQuantity(product.id, value);
                        }}
                      />
                      <span className={styles.lineTotal}>{usd.format(product.price * quantity)}</span>
                      <Button
                        intent="ghost"
                        size="sm"
                        icon={icon("trash")}
                        aria-label={`Remove ${product.name}`}
                        onClick={() => onRemove(product.id)}
                      />
                    </div>
                  }
                />
              ))}
            </ItemGroup>

            <Divider />

            <dl className={styles.totals}>
              <div>
                <dt>Subtotal</dt>
                <dd>{usdCents.format(subtotal)}</dd>
              </div>
              {savings > 0 && (
                <div className={styles.totalSaving}>
                  <dt>Winter sale savings</dt>
                  <dd>{usdCents.format(-savings)}</dd>
                </div>
              )}
              <div>
                <dt>Shipping</dt>
                <dd>{shipping === 0 ? "Free" : usdCents.format(shipping)}</dd>
              </div>
              <div className={styles.grandTotal}>
                <dt>Total</dt>
                <dd>{usdCents.format(subtotal + shipping)}</dd>
              </div>
            </dl>
            <p className={styles.taxNote}>Taxes are calculated at checkout.</p>

            <DrawerFooter>
              <DrawerClose render={<Button intent="secondary" />}>Keep shopping</DrawerClose>
              <Button icon={icon("lock")} onClick={onCheckout}>
                Check out
              </Button>
            </DrawerFooter>
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
}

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
    timer.current = window.setTimeout(() => {
      setTyping(false);
      setMessages((m) => [...m, { id: nextId.current++, from: "agent", text: answer, time: clock() }]);
    }, 1100);
  };

  // An order number: the reply shows the checks behind it, each step open
  // while it runs, then the answer.
  const lookUp = (order: string) => {
    const id = nextId.current++;
    const trace = orderTrace(order);
    setTyping(false);
    setMessages((m) => [...m, { id, from: "agent", text: "", time: clock(), trace, traceDone: 0 }]);
    const finish = (done: number) => {
      timer.current = window.setTimeout(() => {
        const text = done === trace.length ? `Order #${order} is out for delivery and arrives today by 8 PM.` : "";
        setMessages((m) => m.map((msg) => (msg.id === id ? { ...msg, traceDone: done, text } : msg)));
        if (done < trace.length) finish(done + 1);
      }, 1000);
    };
    finish(1);
  };

  // PromptInput sends on Enter and clears the draft itself.
  const onSubmit = (text: string) => {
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
            <AvatarLabel
              className={styles.chatAgent}
              name={AGENT.name}
              src={personPhoto(AGENT.id)}
              description={`${AGENT.role}. Usually replies in 2 minutes.`}
              size="sm"
              status="online"
              statusLabel="Online"
            />
            <MessageScroller className={styles.chatLog} label="Conversation">
              <Marker variant="separator">Today</Marker>
              {messages.map((m) => (
                <Message
                  key={m.id}
                  align={m.from === "me" ? "end" : "start"}
                  footer={`${m.from === "me" ? "You" : AGENT_FIRST}, ${m.time}`}
                >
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
                </Message>
              ))}
              {typing && (
                <Marker align="start" pending>
                  {AGENT_FIRST} is typing
                </Marker>
              )}
            </MessageScroller>
            <div className={styles.quickReplies}>
              {QUICK_REPLIES.filter((q) => !asked.has(q.ask)).map((q) => (
                <Button key={q.ask} intent="secondary" size="sm" onClick={() => send(q.ask, q.answer)}>
                  {q.ask}
                </Button>
              ))}
            </div>
            <PromptInput
              className={styles.composer}
              placeholder="Type a message"
              submitLabel="Send message"
              maxRows={4}
              value={draft}
              onValueChange={setDraft}
              onSubmit={onSubmit}
              attachments={
                files.length > 0
                  ? files.map((f) => (
                      <Attachment
                        key={f.id}
                        variant="chip"
                        name={f.name}
                        size={f.size}
                        onRemove={() => setFiles((fs) => fs.filter((x) => x.id !== f.id))}
                      />
                    ))
                  : undefined
              }
              tools={
                <>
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
                </>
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

// ─── Page ─────────────────────────────────────────────────────────────────────

export function StorePage() {
  const icon = useAppIcon();
  const toast = useToastManager();
  const go = useBuilderStore((s) => s.setActiveExample);

  const [query, setQuery] = useState("");
  const [categories, setCategories] = useState<Set<ProductCategory>>(() => new Set());
  const [maxPrice, setMaxPrice] = useState(PRICE_CAP);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>("featured");
  const [page, setPage] = useState(1);
  const [saved, setSaved] = useState<Set<string>>(() => new Set(["planter"]));

  const [cart, setCart] = useState<CartLine[]>([{ productId: "herb-pack", quantity: 2 }]);
  const [cartOpen, setCartOpen] = useState(false);
  const [quick, setQuick] = useState<Product | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // ── Filtering ──
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRODUCTS.filter(
      (p) =>
        (categories.size === 0 || categories.has(p.category)) &&
        p.price <= maxPrice &&
        (!inStockOnly || p.stock > 0) &&
        (!q || `${p.name} ${p.category} ${p.blurb}`.toLowerCase().includes(q)),
    );
  }, [query, categories, maxPrice, inStockOnly]);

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

  /** Category counts honour every other filter, so a box never promises products that aren't there. */
  const categoryCount = (category: ProductCategory) => {
    const q = query.trim().toLowerCase();
    return PRODUCTS.filter(
      (p) =>
        p.category === category &&
        p.price <= maxPrice &&
        (!inStockOnly || p.stock > 0) &&
        (!q || `${p.name} ${p.category} ${p.blurb}`.toLowerCase().includes(q)),
    ).length;
  };

  const refine = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setPage(1);
  };
  const setQueryAndReset = refine(setQuery);
  const setMaxPriceAndReset = refine(setMaxPrice);
  const setInStockAndReset = refine(setInStockOnly);

  const toggleCategory = (category: ProductCategory, on: boolean) => {
    setCategories((prev) => {
      const next = new Set(prev);
      if (on) next.add(category);
      else next.delete(category);
      return next;
    });
    setPage(1);
  };

  const showOnly = (category: ProductCategory | null) => {
    setCategories(new Set(category ? [category] : []));
    setPage(1);
  };

  const clearFilters = () => {
    setQuery("");
    setCategories(new Set());
    setMaxPrice(PRICE_CAP);
    setInStockOnly(false);
    setPage(1);
  };

  const filtersActive = query.trim() !== "" || categories.size > 0 || maxPrice < PRICE_CAP || inStockOnly;

  // ── Cart ──
  const count = cart.reduce((sum, l) => sum + l.quantity, 0);

  const addToCart = (product: Product, quantity: number) => {
    setCart((prev) => {
      const existing = prev.find((l) => l.productId === product.id);
      const limit = Math.min(10, product.stock);
      if (existing) {
        return prev.map((l) =>
          l.productId === product.id ? { ...l, quantity: Math.min(limit, l.quantity + quantity) } : l,
        );
      }
      return [...prev, { productId: product.id, quantity: Math.min(limit, quantity) }];
    });
    toast.add({
      title: "Added to your cart",
      description: `${quantity} × ${product.name}, ${usd.format(product.price * quantity)}`,
      type: "success",
      actionProps: { children: "View cart", onClick: () => setCartOpen(true) },
    });
  };

  const notify = (product: Product) => {
    toast.add({
      title: "We'll email you",
      description: `${product.name} is due back in stock around 14 December.`,
      type: "info",
    });
  };

  const checkout = () => {
    setCart([]);
    setCartOpen(false);
    toast.add({
      title: "Order #10483 placed",
      description: "Thanks for growing with us. A confirmation is on its way, and it ships today.",
      type: "success",
    });
  };

  const openQuick = (product: Product) => {
    setQuick(product);
    setQuickOpen(true);
  };

  const toggleSaved = (product: Product) => {
    setSaved((prev) => {
      const next = new Set(prev);
      if (next.has(product.id)) next.delete(product.id);
      else next.add(product.id);
      return next;
    });
  };

  const changePage = (next: number) => {
    setPage(next);
    scrollIntoMain(resultsRef.current, (headerRef.current?.offsetHeight ?? 0) + 16);
  };

  // ── Labels ──
  const onlyCategory = categories.size === 1 ? [...categories][0]! : null;
  const heading = onlyCategory ?? "All products";

  const crumbs: BreadcrumbItem[] = [
    {
      label: (
        <button type="button" className={styles.crumb} onClick={() => go("landing")}>
          Home
        </button>
      ),
    },
    {
      label: (
        <button type="button" className={styles.crumb} onClick={clearFilters}>
          Shop
        </button>
      ),
    },
    { label: heading },
  ];

  const first = sorted.length === 0 ? 0 : (current - 1) * PAGE_SIZE + 1;
  const last = Math.min(current * PAGE_SIZE, sorted.length);

  return (
    <div className={styles.store}>
      <Announcement />

      <header ref={headerRef} className={styles.header}>
        <div className={styles.headerInner}>
          <button type="button" className={styles.wordmark} onClick={clearFilters} aria-label={`${COMPANY.name} shop, all products`}>
            <span className={styles.wordmarkMark} aria-hidden="true">
              <Icon name={icon("leaf")} size={16} />
            </span>
            <span className={styles.wordmarkText}>{COMPANY.name}</span>
          </button>

          <nav className={styles.storeNav} aria-label="Shop">
            <button type="button" className={styles.storeNavLink} aria-current={categories.size === 0 ? "page" : undefined} onClick={() => showOnly(null)}>
              Shop all
            </button>
            {(["Gardens", "Seed pods", "Accessories"] as ProductCategory[]).map((c) => (
              <button
                key={c}
                type="button"
                className={styles.storeNavLink}
                aria-current={onlyCategory === c ? "page" : undefined}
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
            onChange={(e) => setQueryAndReset(e.target.value)}
          />

          <CartDrawer
            open={cartOpen}
            onOpenChange={setCartOpen}
            lines={cart}
            count={count}
            onQuantity={(id, quantity) => setCart((prev) => prev.map((l) => (l.productId === id ? { ...l, quantity } : l)))}
            onRemove={(id) => setCart((prev) => prev.filter((l) => l.productId !== id))}
            onCheckout={checkout}
          />
        </div>
      </header>

      <div className={styles.main}>
        <div className={styles.intro}>
          <Breadcrumb items={crumbs} />
          <h1 className={styles.title}>{heading}</h1>
          <p className={styles.blurb}>{CATEGORY_BLURB[onlyCategory ?? "all"]}</p>
        </div>

        <div className={styles.layout}>
          <aside className={styles.rail} aria-labelledby="store-filters">
            <div className={styles.railHead}>
              <h2 id="store-filters" className={styles.railTitle}>
                Filters
              </h2>
              {filtersActive && (
                <Button intent="link" size="sm" onClick={clearFilters}>
                  Clear all
                </Button>
              )}
            </div>

            <fieldset className={styles.filterGroup}>
              <legend className={styles.legend}>Category</legend>
              <div className={styles.checkList}>
                {CATEGORIES.map((c) => (
                  <div key={c} className={styles.checkRow}>
                    <Checkbox label={c} checked={categories.has(c)} onCheckedChange={(on) => toggleCategory(c, on)} />
                    <span className={styles.checkCount}>{categoryCount(c)}</span>
                  </div>
                ))}
              </div>
            </fieldset>

            <fieldset className={styles.filterGroup}>
              <legend className={styles.legend}>Price</legend>
              <Range
                label="Max price"
                min={10}
                max={PRICE_CAP}
                step={10}
                value={maxPrice}
                onValueChange={setMaxPriceAndReset}
                formatValue={(v) => (v >= PRICE_CAP ? "Any" : usd.format(v))}
                rangeLabels
                startLabel={usd.format(10)}
                endLabel={`${usd.format(PRICE_CAP)}+`}
                size="sm"
              />
            </fieldset>

            <fieldset className={styles.filterGroup}>
              <legend className={styles.legend}>Availability</legend>
              <Checkbox label="In stock only" checked={inStockOnly} onCheckedChange={setInStockAndReset} />
            </fieldset>
          </aside>

          <section className={styles.results} ref={resultsRef} aria-labelledby="store-results">
            <h2 id="store-results" className={styles.srOnly}>
              Products
            </h2>
            <div className={styles.toolbar}>
              <p className={styles.resultCount} aria-live="polite">
                {sorted.length === 0
                  ? "No products"
                  : `Showing ${first} to ${last} of ${sorted.length} ${sorted.length === 1 ? "product" : "products"}`}
              </p>
              <Select
                className={styles.sort}
                label="Sort by"
                size="sm"
                options={SORT_OPTIONS}
                value={sort}
                onValueChange={(value: string) => {
                  setSort(value as SortKey);
                  setPage(1);
                }}
              />
            </div>

            {filtersActive && (
              <div className={styles.chips} aria-label="Active filters" role="group">
                {query.trim() && (
                  <Chip
                    label="Search"
                    operator="contains"
                    value={`“${query.trim()}”`}
                    onRemove={() => setQueryAndReset("")}
                    removeLabel="Remove the search filter"
                  />
                )}
                {[...categories].map((c) => (
                  <Chip
                    key={c}
                    label="Category"
                    operator="is"
                    value={c}
                    onRemove={() => toggleCategory(c, false)}
                    removeLabel={`Remove the ${c} filter`}
                  />
                ))}
                {maxPrice < PRICE_CAP && (
                  <Chip
                    label="Price"
                    operator="is under"
                    value={usd.format(maxPrice)}
                    onRemove={() => setMaxPriceAndReset(PRICE_CAP)}
                    removeLabel="Remove the price filter"
                  />
                )}
                {inStockOnly && (
                  <Chip
                    label="Availability"
                    operator="is"
                    value="In stock"
                    onRemove={() => setInStockAndReset(false)}
                    removeLabel="Remove the in-stock filter"
                  />
                )}
                <Button intent="link" size="sm" onClick={clearFilters}>
                  Clear all
                </Button>
              </div>
            )}

            {visible.length === 0 ? (
              <EmptyState
                className={styles.empty}
                icon={icon("search")}
                title="Nothing matches those filters"
                description="Try a higher price, another category or a shorter search."
                actions={
                  <Button intent="secondary" onClick={clearFilters}>
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <div className={styles.grid}>
                {visible.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    saved={saved.has(p.id)}
                    onToggleSaved={() => toggleSaved(p)}
                    onQuickView={() => openQuick(p)}
                    onAdd={() => addToCart(p, 1)}
                    onNotify={() => notify(p)}
                  />
                ))}
              </div>
            )}

            {sorted.length > 0 && (
              <div className={styles.pager}>
                <p className={styles.pageNote}>
                  Page {current} of {pageCount}
                </p>
                <Pagination page={current} count={pageCount} onPageChange={changePage} aria-label="Product pages" />
              </div>
            )}
          </section>
        </div>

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

      {/* What buyers say about the bestseller, with a way to see it for yourself. */}
      <Reviews
        tone="subtle"
        layout="split"
        align="start"
        eyebrow="Reviews"
        title={`What growers say about ${REVIEWED.name}`}
        description="Every review is from someone who has grown on one for at least a month."
        summary={REVIEW_SUMMARY}
        summaryLabel={`Based on ${REVIEWED.reviews.toLocaleString("en-US")} reviews`}
        reviews={PRODUCT_REVIEWS}
        action={
          <div className={styles.reviewActions}>
            <Button icon={icon("eye")} onClick={() => openQuick(REVIEWED)}>
              Look at {REVIEWED.name}
            </Button>
            <Button
              intent="secondary"
              icon={icon("edit")}
              onClick={() =>
                toast.add({
                  title: "Reviews open a month after delivery",
                  description: "We'll email you a link once your garden has had time to grow.",
                  type: "info",
                })
              }
            >
              Write a review
            </Button>
          </div>
        }
        footer={
          <p className={styles.reviewNote}>
            Showing the {PRODUCT_REVIEWS.length} most helpful of {REVIEWED.reviews.toLocaleString("en-US")}.
          </p>
        }
      />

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

      <QuickView
        product={quick}
        open={quickOpen}
        onOpenChange={setQuickOpen}
        onAdd={(product, quantity) => {
          addToCart(product, quantity);
          setQuickOpen(false);
        }}
        onNotify={(product) => {
          notify(product);
          setQuickOpen(false);
        }}
      />

      <SupportChat />
    </div>
  );
}
