import { useRef, useState, type FormEvent } from "react";
import {
  Button,
  EmptyState,
  Icon,
  Input,
  SectionFooter,
  Tag,
  VideoEmbed,
  useToastManager,
} from "@ui-organized/react";
import {
  Banner,
  CallToAction,
  ComparisonTable,
  CookieConsent,
  FAQ,
  FeatureGrid,
  FeatureTabs,
  Footer,
  HeaderNav,
  Hero,
  Integrations,
  LogoCloud,
  Metrics,
  Pricing,
  SplitSection,
  Testimonials,
  type ComparisonGroup,
  type ConsentCategory,
  type FAQItem,
  type FeatureTabsItem,
  type FooterColumn,
  type HeaderNavItem,
  type IntegrationsFilter,
  type LogoCloudItem,
  type PricingPeriod,
  type PricingTier,
  type TestimonialItem,
} from "@ui-organized/react-blocks";
import { useBuilderStore } from "../../../state/themeState";
import { useAppIcon, type AppIcon } from "../icons";
import { COMPANY, CUSTOMERS, productById, usd } from "../data";
import { LANDING_PHOTOS, personPhoto, type Photo } from "../photos";
import styles from "./LandingPage.module.css";

/**
 * mossway.co: the marketing site, launching Pod Max. It is the site itself,
 * edge to edge under its own header, so every link either moves down the page
 * or opens another of Mossway's pages in the app.
 *
 * Built from the design system's blocks, the way a team would build it: a
 * Banner over a HeaderNav, a Hero, a LogoCloud, a SplitSection, Metrics, a
 * FeatureGrid, FeatureTabs for the tour, Integrations, Pricing and a
 * ComparisonTable, Testimonials, an FAQ, a CallToAction and a Footer, with a
 * CookieConsent banner riding the foot of the page until it is answered. What
 * is left in the CSS module is Mossway's own: its wordmark, the hero art, the
 * tour's app screens.
 */

const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

const POD_MAX = productById("pod-max");
const POD_2 = productById("pod-2");
const HERBS = productById("herb-pack");

const GARDEN_REVIEWS = POD_MAX.reviews + POD_2.reviews;
const GARDEN_RATING = (POD_MAX.rating * POD_MAX.reviews + POD_2.rating * POD_2.reviews) / GARDEN_REVIEWS;

/**
 * The film never loads anything: nothing is fetched until play is pressed, and
 * then the source is an empty inline file, since the preview makes no requests.
 */
const FILM = "data:video/mp4;base64,";

/**
 * Every link the blocks render stays inside the preview: a host button, never
 * an `href`, and the link's own `onClick` moves down the page or to another of
 * the app's pages.
 */
const asButton = () => <button type="button" />;

// ─── Scrolling ────────────────────────────────────────────────────────────────

function scrollParent(el: HTMLElement): HTMLElement | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === "auto" || overflowY === "scroll") return node;
  }
  return null;
}

function scrollIntoMain(el: HTMLElement | null | undefined, offset: number) {
  if (!el) return;
  const scroller = scrollParent(el);
  if (!scroller) return;
  const top = el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - offset;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  scroller.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
}

type SectionId = "top" | "film" | "features" | "tour" | "integrations" | "pricing" | "reviews" | "faq";

// ─── Content ──────────────────────────────────────────────────────────────────

const PRESS: LogoCloudItem[] = [
  { id: "counter", name: "The Counter", look: "serif" },
  { id: "greenhouse", name: "Greenhouse Weekly", look: "bold" },
  { id: "kitchen", name: "Kitchen & Co.", look: "caps" },
  { id: "fernhill", name: "Fernhill Market", look: "light" },
  { id: "grower", name: "Urban Grower", look: "serif" },
  { id: "homefront", name: "Homefront Review", look: "caps" },
  { id: "sprout", name: "The Daily Sprout", look: "bold" },
  { id: "brightside", name: "Brightside Home", look: "light" },
  { id: "tabletop", name: "Tabletop", look: "caps" },
].map(({ id, name, look }) => ({
  id,
  name,
  logo: (
    <span className={styles.pressMark} data-look={look}>
      {name}
    </span>
  ),
}));

const FEATURES: { icon: AppIcon; title: string; body: string }[] = [
  {
    icon: "sun",
    title: "Light that follows the sun",
    body: "Full-spectrum LEDs brighten at your local sunrise and dim at sunset, so plants grow the way they would by a window in June.",
  },
  {
    icon: "droplet",
    title: "Water every two weeks",
    body: "A 4 litre tank and a near-silent pump keep the roots wet. The app warns you two days before it runs dry.",
  },
  {
    icon: "leaf",
    title: "Pods that just grow",
    body: "Every pod comes pre-seeded in a plant-based sponge with its nutrients mixed in. No soil, no mess, no guessing.",
  },
  {
    icon: "wifi",
    title: "Talks to your phone",
    body: "Wi-Fi and Bluetooth, with Apple Home and Google Home support. Check the tank from the shop on your way home.",
  },
  {
    icon: "zap",
    title: "Costs less than a lamp to run",
    body: "18 W with the light on, about 8.6 kWh a month. On an average US bill that is under $1.50.",
  },
  {
    icon: "security",
    title: "Two-year warranty",
    body: "Gardens are covered for two years, and any pod that doesn't sprout is replaced free, no photos needed.",
  },
];

interface Plan {
  id: string;
  name: string;
  fits: string;
  monthly: number;
  yearly: number;
  pods: number;
  popular?: boolean;
  features: string[];
}

const PLANS: Plan[] = [
  {
    id: "sprout",
    name: "Sprout",
    fits: "For one Pod 2",
    monthly: 6,
    yearly: 60,
    pods: 9,
    features: ["9 pods every three months", "Herbs and salad greens", "Swap varieties before every box", "Free shipping"],
  },
  {
    id: "harvest",
    name: "Harvest",
    fits: "For one Pod Max",
    monthly: 12,
    yearly: 120,
    pods: 18,
    popular: true,
    features: [
      "18 pods every three months",
      "All 40 varieties, chili and tomato included",
      "A nutrient refill in every box",
      "Swap varieties before every box",
    ],
  },
  {
    id: "kitchen",
    name: "Kitchen",
    fits: "For two gardens, or a serious cook",
    monthly: 18,
    yearly: 180,
    pods: 27,
    features: [
      "27 pods every three months",
      "Everything in Harvest",
      "New varieties a month early",
      "Priority help from the grow team",
    ],
  },
];

const PERIODS: PricingPeriod[] = [
  { id: "monthly", label: "Monthly" },
  { id: "yearly", label: "Yearly", badge: "2 months free" },
];

/** The plans as the Pricing block shows them: each amount formatted here, per period. */
const TIERS: PricingTier[] = PLANS.map((plan) => ({
  id: plan.id,
  name: plan.name,
  description: plan.fits,
  highlighted: plan.popular,
  badge: plan.popular ? "Most popular" : undefined,
  price: {
    monthly: { amount: usd.format(plan.monthly), unit: "a month", note: "Billed monthly, cancel any time" },
    yearly: {
      amount: usd.format(plan.yearly / 12),
      unit: "a month",
      note: `${usd.format(plan.yearly)} billed once a year`,
    },
  },
  features: plan.features,
  action: { label: `Choose ${plan.name}` },
}));

/** What each plan includes, row by row, for the comparison under the cards. */
const COMPARISON: ComparisonGroup[] = [
  {
    id: "box",
    features: [
      { id: "pods", label: "Pods every three months", values: { sprout: "9", harvest: "18", kitchen: "27" } },
      {
        id: "varieties",
        label: "Varieties",
        values: { sprout: "Herbs and salad greens", harvest: "All 40", kitchen: "All 40" },
      },
      {
        id: "fruiting",
        label: "Chili and tomato",
        description: "Fruiting plants, which need Pod Max's taller arm",
        values: { sprout: false, harvest: true, kitchen: true },
      },
      { id: "refill", label: "A nutrient refill", values: { sprout: false, harvest: true, kitchen: true } },
    ],
  },
  {
    id: "delivery",
    title: "Delivery",
    features: [
      { id: "swap", label: "Swap varieties before every box", values: { sprout: true, harvest: true, kitchen: true } },
      { id: "skip", label: "Skip or pause a box", values: { sprout: true, harvest: true, kitchen: true } },
      { id: "shipping", label: "Free shipping", values: { sprout: true, harvest: true, kitchen: true } },
    ],
  },
  {
    id: "extras",
    title: "Extras",
    features: [
      { id: "early", label: "New varieties a month early", values: { kitchen: true } },
      { id: "help", label: "Priority help from the grow team", values: { kitchen: true } },
    ],
  },
];

const TESTIMONIALS: { customerId: string; quote: string; owns: string; rating: number }[] = [
  {
    customerId: "c03",
    quote:
      "I haven't bought a plastic clamshell of basil since 2023. The Pod sits by the kettle and I cut from it most nights.",
    owns: "Pod 2 owner since 2023",
    rating: 5,
  },
  {
    customerId: "c01",
    quote:
      "Our flat gets almost no sun from October to March. The light schedule kept us in mint and chives right through a Leeds winter.",
    owns: "Pod 2 owner since 2024",
    rating: 5,
  },
  {
    customerId: "c06",
    quote:
      "The app told me the tank was low while I was away for a week. My neighbour topped it up and we came home to a jungle.",
    owns: "Pod Max owner",
    rating: 5,
  },
  {
    customerId: "c09",
    quote: "The chili pods are the real deal. Six Padróns ripened in the same week and I fried the lot in one go.",
    owns: "Pod Max owner",
    rating: 4,
  },
  {
    customerId: "c12",
    quote:
      "I bought it for herbs and ended up growing all our salad leaves. The Harvest plan means I never think about reordering.",
    owns: "Harvest plan member",
    rating: 5,
  },
  {
    customerId: "c05",
    quote: "Honestly the nicest-looking thing on my counter. Guests always ask about it, then they ask for the basil.",
    owns: "Pod Max owner",
    rating: 5,
  },
];

/** Each review under the customer who wrote it: their photo, where they grow, and what they own. */
const REVIEWS: TestimonialItem[] = TESTIMONIALS.map((t) => {
  const customer = CUSTOMERS.find((c) => c.id === t.customerId)!;
  return {
    id: t.customerId,
    quote: t.quote,
    rating: t.rating,
    author: {
      name: customer.name,
      avatar: personPhoto(customer.id),
      description: `${customer.city}, ${customer.country}. ${t.owns}`,
    },
  };
});

/** What a Pod connects to. Capabilities, not logos: each is drawn with one of the app's icons. */
const CONNECTS: IntegrationsFilter = {
  allLabel: "All",
  categories: [
    { id: "home", label: "Smart home" },
    { id: "automation", label: "Automation" },
    { id: "developers", label: "Developers" },
  ],
};

const CONNECTIONS: { name: string; body: string; icon: AppIcon; categories: string[]; docs?: string }[] = [
  {
    name: "Apple Home",
    body: "Add a Pod with the code under its tank, then dim the light or check the water from Control Centre.",
    icon: "home",
    categories: ["home"],
  },
  {
    name: "Google Home",
    body: "See every Pod beside your lamps and speakers, and ask how the basil is doing.",
    icon: "home",
    categories: ["home"],
  },
  {
    name: "Matter",
    body: "Pod 2 and Pod Max are Matter devices over Wi-Fi, so they join whichever hub you already have.",
    icon: "wifi",
    categories: ["home"],
  },
  {
    name: "Voice assistants",
    body: "\"Is the tank low?\" gets a straight answer, and \"goodnight\" dims the light early.",
    icon: "chat",
    categories: ["home", "automation"],
  },
  {
    name: "Sunrise schedules",
    body: "The light follows your local sunrise by default. Shift it later for a bedroom, or earlier for a head start.",
    icon: "sun",
    categories: ["automation"],
  },
  {
    name: "Calendar",
    body: "Harvest days and top-up reminders land in the calendar you already use.",
    icon: "schedule",
    categories: ["automation"],
  },
  {
    name: "Holiday mode",
    body: "Share your trip dates and the Pod slows growth while you're away, then picks back up the day you land.",
    icon: "clock",
    categories: ["automation"],
  },
  {
    name: "Webhooks",
    body: "Hear the moment a tank runs low or a sensor's battery does, on a URL of your own.",
    icon: "zap",
    categories: ["automation", "developers"],
    docs: "Read the webhook guide",
  },
  {
    name: "Mossway API",
    body: "Read soil, light and water for every Pod and Soil Sensor, with a JavaScript SDK to start from.",
    icon: "code",
    categories: ["developers"],
    docs: "Open the docs",
  },
];

const QUESTIONS: FAQItem[] = [
  {
    id: "harvest",
    question: "How long until my first harvest?",
    answer:
      "Most herbs are ready in three to four weeks and salad greens in about four. Chili peppers take around twelve weeks to fruit. The app counts down to each pod's first harvest.",
  },
  {
    id: "experience",
    question: "Do I need any gardening experience?",
    answer:
      "None at all. Pods arrive seeded and fed, the light runs itself, and the app tells you when to top up the tank and when to trim.",
  },
  {
    id: "holiday",
    question: "What happens when I go away?",
    answer:
      "A full tank lasts about two weeks. For longer trips, turn on Holiday mode and the light dims to slow growth, so nothing bolts before you're back.",
  },
  {
    id: "seeds",
    question: "Can I grow my own seeds?",
    answer:
      "Yes. Put your seeds in an empty grow sponge and choose \"My own seeds\" in the app, which sets a general light schedule. Results vary by variety.",
  },
  {
    id: "plan",
    question: "Can I pause or cancel a seed pod plan?",
    answer:
      "Any time, from the app or your account. Changes made before the first of the month apply to your next box.",
  },
  {
    id: "shipping",
    question: "Do you ship outside the US?",
    answer:
      "We ship to the US, Canada, the UK, the EU and Australia. Duties are included at checkout, so there is nothing to pay on delivery.",
  },
];

// ─── Pieces ───────────────────────────────────────────────────────────────────

function Wordmark({ onClick }: { onClick: () => void }) {
  const icon = useAppIcon();
  return (
    <button type="button" className={styles.wordmark} onClick={onClick} aria-label={`${COMPANY.name}, back to the top`}>
      <span className={styles.wordmarkMark} aria-hidden="true">
        <Icon name={icon("leaf")} size={16} />
      </span>
      <span className={styles.wordmarkText}>{COMPANY.name}</span>
    </button>
  );
}

function HeroArt() {
  const icon = useAppIcon();
  return (
    <div className={styles.heroArt} aria-hidden="true">
      <img
        className={styles.scene}
        src={LANDING_PHOTOS.hero.src}
        alt=""
        width={LANDING_PHOTOS.hero.width}
        height={LANDING_PHOTOS.hero.height}
        decoding="async"
      />
      <div className={cx(styles.floatCard, styles.floatTank)}>
        <span className={styles.floatIcon}>
          <Icon name={icon("droplet")} size={16} />
        </span>
        <span>
          <strong>Tank 72%</strong>
          Top up in 9 days
        </span>
      </div>
      <div className={cx(styles.floatCard, styles.floatBasil)}>
        <span className={styles.floatIcon}>
          <Icon name={icon("leaf")} size={16} />
        </span>
        <span>
          <strong>Genovese basil</strong>
          Ready to cut on Thursday
        </span>
      </div>
    </div>
  );
}

/** A tour panel's photo, behind whatever app UI the panel lays over it. */
function TourPhoto({ photo }: { photo: Photo }) {
  return (
    <img
      className={styles.tourPhoto}
      src={photo.src}
      alt=""
      width={photo.width}
      height={photo.height}
      loading="lazy"
      decoding="async"
    />
  );
}

function TourVisual({ step }: { step: "grow" | "monitor" | "harvest" }) {
  const icon = useAppIcon();
  if (step === "monitor") {
    return (
      <div className={cx(styles.tourVisual, styles.tourMonitor)} aria-hidden="true">
        <TourPhoto photo={LANDING_PHOTOS.monitor} />
        <div className={styles.phone}>
          <span className={styles.phoneNotch} />
          <p className={styles.phoneTitle}>Kitchen Pod Max</p>
          <p className={styles.phoneSub}>All six pods are healthy</p>
          {[
            { icon: "droplet" as const, label: "Water", value: "72%", fill: 72 },
            { icon: "sun" as const, label: "Light today", value: "14 h", fill: 88 },
            { icon: "thermometer" as const, label: "Air", value: "22°C", fill: 55 },
          ].map((r) => (
            <div key={r.label} className={styles.reading}>
              <span className={styles.readingIcon}>
                <Icon name={icon(r.icon)} size={16} />
              </span>
              <span>{r.label}</span>
              <span className={styles.readingValue}>{r.value}</span>
              <span className={styles.readingBar} style={{ inlineSize: `${r.fill}%` }} />
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (step === "harvest") {
    return (
      <div className={cx(styles.tourVisual, styles.tourHarvest)} aria-hidden="true">
        <TourPhoto photo={LANDING_PHOTOS.harvest} />
        <span className={styles.readyBadge}>
          <Icon name={icon("check")} size={16} />
          Basil is ready
        </span>
      </div>
    );
  }
  return (
    <div className={styles.tourVisual} aria-hidden="true">
      <TourPhoto photo={LANDING_PHOTOS.grow} />
      <span className={styles.readyBadge}>
        <Icon name={icon("leaf")} size={16} />
        Day 6: first true leaves
      </span>
    </div>
  );
}

/** What the site would set, one switch each. Only the first is needed to shop. */
const COOKIES: ConsentCategory[] = [
  {
    id: "necessary",
    label: "Strictly necessary",
    description: "Your cart, your sign-in and this choice. The shop can't run without them.",
    required: true,
  },
  {
    id: "preferences",
    label: "Preferences",
    description: "Your currency, your units and the garden you last looked at.",
  },
  {
    id: "analytics",
    label: "Analytics",
    description: "Which pages get read and where people give up, counted without names.",
  },
  {
    id: "marketing",
    label: "Marketing",
    description: "Lets us show Mossway ads on other sites to people who have visited.",
  },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export function LandingPage() {
  const icon = useAppIcon();
  const toast = useToastManager();
  const go = useBuilderStore((s) => s.setActiveExample);

  const rootRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const [played, setPlayed] = useState(false);
  // Pricing's period, which the comparison under it follows.
  const [period, setPeriod] = useState("yearly");
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | undefined>();
  // The cookie banner shows until it is answered, and again from the footer's
  // link. The answer lives here and nowhere else: no cookie is ever set.
  const [cookiesOpen, setCookiesOpen] = useState(true);

  const jump = (id: SectionId) => {
    const target = rootRef.current?.querySelector<HTMLElement>(`[data-section="${id}"]`);
    scrollIntoMain(target, id === "top" ? 0 : (headerRef.current?.offsetHeight ?? 0) + 16);
  };

  const choosePlan = (tierId: string, period: string | undefined) => {
    const plan = PLANS.find((p) => p.id === tierId);
    if (!plan) return;
    toast.add({
      title: `${plan.name} plan added`,
      description:
        period === "monthly"
          ? `Billed ${usd.format(plan.monthly)} a month. Your first ${plan.pods} pods ship on Thursday, 3 December.`
          : `Billed ${usd.format(plan.yearly)} a year. Your first ${plan.pods} pods ship on Thursday, 3 December.`,
      type: "success",
    });
  };

  const subscribe = (event: FormEvent) => {
    event.preventDefault();
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setEmailError("Enter an email address, like name@example.com.");
      return;
    }
    setEmailError(undefined);
    setEmail("");
    toast.add({
      title: "You're on the list",
      description: `The December issue lands in ${value} on Thursday, 3 December.`,
      type: "success",
    });
  };

  const navItems: HeaderNavItem[] = [
    {
      label: "Product",
      columns: 2,
      links: [
        {
          label: "Pod Max",
          icon: icon("sparkles"),
          description: "Six pods and a taller arm. New this winter.",
          onClick: () => jump("top"),
        },
        {
          label: "Mossway Pod 2",
          icon: icon("sun"),
          description: `Our three-pod bestseller, ${usd.format(POD_2.price)}.`,
          onClick: () => go("store"),
        },
        {
          label: "Seed pod plans",
          icon: icon("gift"),
          description: "Fresh pods every three months, from $5 a month.",
          onClick: () => jump("pricing"),
        },
        {
          label: "The Mossway app",
          icon: icon("smartphone"),
          description: "Water, light and harvest reminders on your phone.",
          onClick: () => jump("tour"),
        },
        {
          label: "Soil Sensor",
          icon: icon("droplet"),
          description: "Moisture, light and temperature for any pot.",
          onClick: () => go("store"),
        },
        {
          label: "Shop everything",
          icon: icon("store"),
          description: "Gardens, lights, pods and accessories.",
          onClick: () => go("store"),
        },
      ],
    },
    { label: "Pricing", onClick: () => jump("pricing") },
    { label: "About", onClick: () => go("about") },
    { label: "Contact", onClick: () => go("contact") },
    { label: "Blog", onClick: () => go("blog") },
    { label: "Docs", onClick: () => go("docs") },
  ];

  const footerColumns: FooterColumn[] = [
    {
      title: "Shop",
      links: [
        { label: "Pod Max", onClick: () => go("store") },
        { label: "Pod 2", onClick: () => go("store") },
        { label: "Seed pods", onClick: () => go("store") },
        { label: "Pod plans", onClick: () => jump("pricing") },
      ],
    },
    {
      title: "Learn",
      links: [
        { label: "Set up your Pod", onClick: () => go("get-started") },
        { label: "Growing guides", onClick: () => go("blog") },
        { label: "Help centre", onClick: () => go("docs") },
        { label: "FAQ", onClick: () => jump("faq") },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "About", onClick: () => go("about") },
        { label: "Contact", onClick: () => go("contact") },
        { label: "Journal", onClick: () => go("blog") },
        { label: "Brand and press", onClick: () => go("style-guide") },
        { label: "Reviews", onClick: () => jump("reviews") },
        { label: "Cookie settings", onClick: () => setCookiesOpen(true) },
      ],
    },
  ];

  const tour: FeatureTabsItem[] = [
    {
      id: "grow",
      label: "Grow",
      icon: icon("leaf"),
      title: "Drop in a pod and press start",
      description:
        "Each pod holds its seeds, nutrients and a plant-based grow sponge. Fill the tank, click a pod into place, and the light sets a schedule for whatever you planted. Sprouts show in five to ten days, behind a pump quieter than a fridge.",
      action: { label: "See all 40 varieties", onClick: () => go("store") },
      media: <TourVisual step="grow" />,
    },
    {
      id: "monitor",
      label: "Monitor",
      icon: icon("smartphone"),
      title: "Your garden, on your phone",
      description:
        "The Mossway app shows water, light and growth for every pod, and only nudges you when something needs a hand: a low-water alert two days ahead, and Holiday mode to slow growth while you're away.",
      action: { label: "What it connects to", onClick: () => jump("integrations") },
      media: <TourVisual step="monitor" />,
    },
    {
      id: "harvest",
      label: "Harvest",
      icon: icon("check"),
      title: "Cut it, cook it, and it grows back",
      description: `Most herbs are ready in about four weeks. Trim from the top and they keep coming for months, about 40 g of basil a week from six pods, and the app tells you which pod to cut first. Fresh pods are ${usd.format(HERBS.price)} a pack, or less on a plan.`,
      action: { label: "Compare pod plans", onClick: () => jump("pricing") },
      media: <TourVisual step="harvest" />,
    },
  ];

  return (
    <div className={styles.landing} ref={rootRef}>
      <Banner
        tone="subtle"
        dismissible
        icon={icon("tag")}
        title="Winter sale:"
        message="up to 20% off lighting and chili pods, today only."
        action={{ label: "Shop the sale", onClick: () => go("store") }}
        renderLink={asButton}
        regionLabel="Winter sale"
      />

      <HeaderNav
        ref={headerRef}
        sticky
        brand={<Wordmark onClick={() => jump("top")} />}
        items={navItems}
        renderLink={asButton}
        actions={
          <Button size="sm" icon={icon("cart")} onClick={() => go("store")}>
            Shop now
          </Button>
        }
      />

      <Hero
        data-section="top"
        className={styles.hero}
        align="start"
        padding="md"
        badge={
          <Tag variant="brand" appearance="subtle" shape="pill" icon={icon("sparkles")}>
            New: Pod Max
          </Tag>
        }
        title="A kitchen garden that grows itself"
        description="Pod Max grows six herbs or greens at once under a light that follows the sun. Plant a pod, top up the tank every two weeks, and start cutting in about four."
        actions={
          <>
            <Button size="lg" icon={icon("cart")} onClick={() => go("store")}>
              Buy Pod Max, {usd.format(POD_MAX.price)}
            </Button>
            <Button size="lg" intent="secondary" icon={icon("play")} onClick={() => jump("film")}>
              Watch it grow
            </Button>
          </>
        }
        media={<HeroArt />}
      >
        <ul className={styles.proof}>
          <li>
            <Icon name={icon("star")} size={16} />
            {POD_MAX.rating} out of 5 from {POD_MAX.reviews} reviews
          </li>
          <li>
            <Icon name={icon("truck")} size={16} />
            Free shipping, here in 2 to 4 days
          </li>
          <li>
            <Icon name={icon("refresh")} size={16} />
            60-day home trial
          </li>
        </ul>
      </Hero>

      <LogoCloud variant="marquee" align="start" padding="sm" title="As seen in" logos={PRESS} speed={32} />

      <SplitSection
        data-section="film"
        title="See it grow in 60 seconds"
        description="Four weeks of Genovese basil, from seed to first harvest, filmed on one Pod Max in a Leeds kitchen."
        media={
          /* Click-to-load: the poster is a still, and its caption steps aside once the film plays. */
          <div className={styles.film} onClickCapture={() => setPlayed(true)}>
            <VideoEmbed
              className={styles.filmEmbed}
              src={FILM}
              type="video"
              poster={LANDING_PHOTOS.filmPoster.src}
              title="Pod Max, seed to harvest in 60 seconds"
            />
            {!played && (
              <div className={styles.filmCaption} aria-hidden="true">
                <span>Seed to harvest</span>
                <span className={styles.filmLength}>1:00</span>
              </div>
            )}
          </div>
        }
      />

      <Metrics
        data-section="numbers"
        eyebrow="Mossway in numbers"
        title="Growing in kitchens everywhere"
        items={[
          { id: "gardens", label: "Gardens growing", value: "48,200", delta: "+31%", trend: "up", description: "since last spring" },
          { id: "harvests", label: "Cuttings this year", value: "2.1M" },
          {
            id: "first-harvest",
            label: "Days to a first harvest",
            value: "26",
            delta: "-4 days",
            trend: "down",
            sentiment: "positive",
            description: "vs the first Pod",
          },
          { id: "rating", label: "Average rating", value: `${POD_MAX.rating} / 5`, description: `from ${POD_MAX.reviews} reviews` },
        ]}
      />

      <FeatureGrid
        data-section="features"
        tone="subtle"
        title="Everything a garden needs, built in"
        description="No soil, no guesswork and no green thumb required."
        items={FEATURES.map((f) => ({ id: f.title, title: f.title, description: f.body, icon: icon(f.icon) }))}
        footer={
          <SectionFooter
            divided
            actions={
              <Button intent="secondary" icon={icon("arrowRight")} iconPosition="right" onClick={() => go("store")}>
                Compare gardens
              </Button>
            }
          >
            Pod Max ships in two to four days, with six herb pods to get you started.
          </SectionFooter>
        }
      />

      <FeatureTabs
        data-section="tour"
        align="center"
        title="How Pod Max works"
        description="Three steps, and the app keeps track of the timing."
        items={tour}
        renderLink={asButton}
      />

      <Integrations
        data-section="integrations"
        variant="cards"
        align="center"
        eyebrow="Works with"
        title="At home in the home you have"
        description="A Pod joins your smart home in a minute, runs on schedules of its own, and has an API for everything else."
        filter={CONNECTS}
        filterLabel="Kind of connection"
        search={{ placeholder: "Search connections", label: "Search connections" }}
        resultsLabel="{count} connections"
        items={CONNECTIONS.map((c) => ({
          id: c.name,
          name: c.name,
          description: c.body,
          categories: c.categories,
          icon: icon(c.icon),
          action: c.docs ? { label: c.docs, onClick: () => go("docs") } : undefined,
        }))}
        renderLink={asButton}
        noResults={
          <EmptyState
            size="sm"
            icon={icon("search")}
            title="Nothing by that name yet"
            description="Tell us what you'd like a Pod to talk to and we'll add it to the list."
            actions={
              <Button intent="secondary" onClick={() => go("docs")}>
                See what the API can do
              </Button>
            }
          />
        }
      />

      <Pricing
        data-section="pricing"
        tone="subtle"
        title="Seed pods, delivered"
        description="A fresh box every three months, picked from 40 varieties. Skip, swap or cancel from the app."
        periods={PERIODS}
        period={period}
        onPeriodChange={setPeriod}
        tiers={TIERS}
        onTierSelect={choosePlan}
        footer={
          <SectionFooter
            actions={
              <Button intent="link" onClick={() => go("store")}>
                Buy single packs instead
              </Button>
            }
          >
            Prices in US dollars. Shipping is free on every plan.
          </SectionFooter>
        }
      />

      {/* Every plan's contents row by row, priced for the period chosen above. */}
      <ComparisonTable
        data-section="compare"
        title="Compare plans"
        description="Every plan works with Pod 2 and Pod Max, and you can change plans before any box."
        plans={PLANS.map((plan) => ({
          id: plan.id,
          name: plan.name,
          description: `${usd.format(period === "monthly" ? plan.monthly : plan.yearly / 12)} a month`,
          highlighted: plan.popular,
          action: { label: `Choose ${plan.name}`, onClick: () => choosePlan(plan.id, period) },
        }))}
        groups={COMPARISON}
      />

      {/* Two reviews to a slide, side by side where there is room, so the carousel pages through three. */}
      <Testimonials
        data-section="reviews"
        variant="carousel"
        perSlide={2}
        align="start"
        title="Growing in kitchens from Leeds to Melbourne"
        description={`Rated ${GARDEN_RATING.toFixed(1)} out of 5 across ${GARDEN_REVIEWS.toLocaleString("en-US")} reviews of Pod 2 and Pod Max.`}
        label="Customer reviews"
        items={REVIEWS}
      />

      <FAQ
        data-section="faq"
        layout="split"
        tone="subtle"
        title="Questions, answered"
        description="The things people ask before their first harvest. Still wondering about something? The help centre has the rest."
        actions={
          <Button intent="secondary" icon={icon("docs")} onClick={() => go("docs")}>
            Visit the help centre
          </Button>
        }
        items={QUESTIONS}
        accordionVariant="separated"
        multiple={false}
        defaultOpen={["harvest"]}
      />

      <CallToAction
        data-section="newsletter"
        tone="inverse"
        align="start"
        title="Grow notes, once a month"
        description="Seasonal planting guides, new pod varieties and the odd recipe. One email a month, and one click to leave."
        form={
          <form className={styles.signup} onSubmit={subscribe} noValidate>
            <Input
              className={styles.signupInput}
              type="email"
              aria-label="Email address"
              placeholder="you@example.com"
              startIcon={icon("mail")}
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError(undefined);
              }}
              error={emailError}
            />
            <Button type="submit">Subscribe</Button>
          </form>
        }
      />

      <Footer
        tone="subtle"
        brand={<Wordmark onClick={() => jump("top")} />}
        tagline={COMPANY.tagline}
        columns={footerColumns}
        renderLink={asButton}
        legal={`© 2026 ${COMPANY.name}. All rights reserved.`}
        social={<span className={styles.domain}>{COMPANY.domain}</span>}
      />

      {/* Last in the page, and held to the foot of the scrolling area by the dock (see the CSS). */}
      <div className={styles.cookieDock}>
        <CookieConsent
          className={styles.cookies}
          variant="banner"
          open={cookiesOpen}
          onOpenChange={setCookiesOpen}
          title="A few cookies, if that's all right"
          message={
            <>
              We use them to keep your cart, and with your say-so to see which pages help.{" "}
              {/* A button, since no link leaves the preview; the block styles only an `<a>` here. */}
              <button type="button" className={styles.cookieLink} onClick={() => go("docs")}>
                Read the cookie policy
              </button>
            </>
          }
          categories={COOKIES}
          acceptLabel="Accept all"
          rejectLabel="Only necessary"
          customizeLabel="Choose"
          saveLabel="Save my choices"
          preferencesTitle="Choose your cookies"
          regionLabel="Cookie consent"
          onConsentSave={(consent, source) => {
            const allowed = COOKIES.filter((c) => !c.required && consent[c.id]).map((c) => c.label.toLowerCase());
            toast.add({
              title: source === "reject" ? "Only the necessary cookies" : "Cookie choices saved",
              description:
                allowed.length === 0
                  ? "Nothing optional is switched on. Change it any time from the footer."
                  : `Switched on: ${allowed.join(", ")}. Change it any time from the footer.`,
              type: "success",
            });
          }}
        />
      </div>
    </div>
  );
}
