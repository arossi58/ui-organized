import { useRef, useState, type FormEvent } from "react";
import {
  Accordion,
  AvatarLabel,
  Button,
  Card,
  Carousel,
  Divider,
  FeaturedIcon,
  Icon,
  Input,
  Marquee,
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  SectionFooter,
  SectionHeader,
  SegmentedControl,
  Tabs,
  Tag,
  VideoEmbed,
  useToastManager,
  type AccordionItem,
  type CarouselSlide,
  type MarqueeItem,
  type TabItem,
} from "@ui-organized/react";
import { useBuilderStore, type ExampleId } from "../../../state/themeState";
import { useAppIcon, type AppIcon } from "../icons";
import { COMPANY, CUSTOMERS, productById, usd } from "../data";
import { LANDING_PHOTOS, personPhoto, type Photo } from "../photos";
import styles from "./LandingPage.module.css";

/**
 * mossway.co: the marketing site, launching Pod Max. It is the site itself,
 * edge to edge under its own header, so every link either moves down the page
 * or opens another of Mossway's pages in the app.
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

type SectionId = "top" | "film" | "features" | "tour" | "pricing" | "reviews" | "faq";

// ─── Content ──────────────────────────────────────────────────────────────────

const PRESS: MarqueeItem[] = [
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
  content: (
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

const TESTIMONIALS: { customerId: string; quote: string; owns: string }[] = [
  {
    customerId: "c03",
    quote:
      "I haven't bought a plastic clamshell of basil since 2023. The Pod sits by the kettle and I cut from it most nights.",
    owns: "Pod 2 owner since 2023",
  },
  {
    customerId: "c01",
    quote:
      "Our flat gets almost no sun from October to March. The light schedule kept us in mint and chives right through a Leeds winter.",
    owns: "Pod 2 owner since 2024",
  },
  {
    customerId: "c06",
    quote:
      "The app told me the tank was low while I was away for a week. My neighbour topped it up and we came home to a jungle.",
    owns: "Pod Max owner",
  },
  {
    customerId: "c09",
    quote: "The chili pods are the real deal. Six Padróns ripened in the same week and I fried the lot in one go.",
    owns: "Pod Max owner",
  },
  {
    customerId: "c12",
    quote:
      "I bought it for herbs and ended up growing all our salad leaves. The Harvest plan means I never think about reordering.",
    owns: "Harvest plan member",
  },
  {
    customerId: "c05",
    quote: "Honestly the nicest-looking thing on my counter. Guests always ask about it, then they ask for the basil.",
    owns: "Pod Max owner",
  },
];

const FAQ: AccordionItem[] = [
  {
    value: "harvest",
    title: "How long until my first harvest?",
    content:
      "Most herbs are ready in three to four weeks and salad greens in about four. Chili peppers take around twelve weeks to fruit. The app counts down to each pod's first harvest.",
  },
  {
    value: "experience",
    title: "Do I need any gardening experience?",
    content:
      "None at all. Pods arrive seeded and fed, the light runs itself, and the app tells you when to top up the tank and when to trim.",
  },
  {
    value: "holiday",
    title: "What happens when I go away?",
    content:
      "A full tank lasts about two weeks. For longer trips, turn on Holiday mode and the light dims to slow growth, so nothing bolts before you're back.",
  },
  {
    value: "seeds",
    title: "Can I grow my own seeds?",
    content:
      "Yes. Put your seeds in an empty grow sponge and choose \"My own seeds\" in the app, which sets a general light schedule. Results vary by variety.",
  },
  {
    value: "plan",
    title: "Can I pause or cancel a seed pod plan?",
    content:
      "Any time, from the app or your account. Changes made before the first of the month apply to your next box.",
  },
  {
    value: "shipping",
    title: "Do you ship outside the US?",
    content:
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

/**
 * A nav link that stays inside the preview: a host button, never an `href`, so
 * the menu can project its own props and ref straight onto it.
 */
const navButton = (onClick: () => void) => <button type="button" onClick={onClick} />;

function SiteHeader({ onJump, go }: { onJump: (id: SectionId) => void; go: (id: ExampleId) => void }) {
  const icon = useAppIcon();
  return (
    <>
      <Wordmark onClick={() => onJump("top")} />

      <NavigationMenu aria-label="Main" className={styles.nav}>
        <NavigationMenuItem value="product" label="Product" columns={2}>
          <NavigationMenuLink
            icon={icon("sparkles")}
            description="Six pods and a taller arm. New this winter."
            render={navButton(() => onJump("top"))}
          >
            Pod Max
          </NavigationMenuLink>
          <NavigationMenuLink
            icon={icon("sun")}
            description={`Our three-pod bestseller, ${usd.format(POD_2.price)}.`}
            render={navButton(() => go("store"))}
          >
            Mossway Pod 2
          </NavigationMenuLink>
          <NavigationMenuLink
            icon={icon("gift")}
            description="Fresh pods every three months, from $5 a month."
            render={navButton(() => onJump("pricing"))}
          >
            Seed pod plans
          </NavigationMenuLink>
          <NavigationMenuLink
            icon={icon("smartphone")}
            description="Water, light and harvest reminders on your phone."
            render={navButton(() => onJump("tour"))}
          >
            The Mossway app
          </NavigationMenuLink>
          <NavigationMenuLink
            icon={icon("droplet")}
            description="Moisture, light and temperature for any pot."
            render={navButton(() => go("store"))}
          >
            Soil Sensor
          </NavigationMenuLink>
          <NavigationMenuLink
            icon={icon("store")}
            description="Gardens, lights, pods and accessories."
            render={navButton(() => go("store"))}
          >
            Shop everything
          </NavigationMenuLink>
        </NavigationMenuItem>
        <NavigationMenuItem value="pricing">
          <NavigationMenuLink render={navButton(() => onJump("pricing"))}>Pricing</NavigationMenuLink>
        </NavigationMenuItem>
        <NavigationMenuItem value="blog">
          <NavigationMenuLink render={navButton(() => go("blog"))}>Blog</NavigationMenuLink>
        </NavigationMenuItem>
        <NavigationMenuItem value="docs">
          <NavigationMenuLink render={navButton(() => go("docs"))}>Docs</NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenu>

      <Button className={styles.headerCta} size="sm" icon={icon("cart")} onClick={() => go("store")}>
        Shop now
      </Button>
    </>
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

function TourPanel({
  step,
  title,
  body,
  points,
}: {
  step: "grow" | "monitor" | "harvest";
  title: string;
  body: string;
  points: string[];
}) {
  const icon = useAppIcon();
  return (
    <div className={styles.tourPanel}>
      <div className={styles.tourText}>
        <h3 className={styles.tourTitle}>{title}</h3>
        <p className={styles.tourBody}>{body}</p>
        <ul className={styles.checks}>
          {points.map((p) => (
            <li key={p}>
              <Icon name={icon("check")} size={16} />
              {p}
            </li>
          ))}
        </ul>
      </div>
      <TourVisual step={step} />
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function LandingPage() {
  const icon = useAppIcon();
  const toast = useToastManager();
  const go = useBuilderStore((s) => s.setActiveExample);

  const rootRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const [billing, setBilling] = useState<"monthly" | "yearly">("yearly");
  const [played, setPlayed] = useState(false);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | undefined>();

  const jump = (id: SectionId) => {
    const target = rootRef.current?.querySelector<HTMLElement>(`[data-section="${id}"]`);
    scrollIntoMain(target, id === "top" ? 0 : (headerRef.current?.offsetHeight ?? 0) + 16);
  };

  const choosePlan = (plan: Plan) => {
    toast.add({
      title: `${plan.name} plan added`,
      description:
        billing === "yearly"
          ? `Billed ${usd.format(plan.yearly)} a year. Your first ${plan.pods} pods ship on Thursday, 3 December.`
          : `Billed ${usd.format(plan.monthly)} a month. Your first ${plan.pods} pods ship on Thursday, 3 December.`,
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

  const tourTabs: TabItem[] = [
    {
      value: "grow",
      label: "Grow",
      content: (
        <TourPanel
          step="grow"
          title="Drop in a pod and press start"
          body="Each pod holds its seeds, nutrients and a plant-based grow sponge. Fill the tank, click a pod into place, and the light sets a schedule for whatever you planted."
          points={["Sprouts in five to ten days", "Light follows your local sunrise and sunset", "A pump quieter than a fridge"]}
        />
      ),
    },
    {
      value: "monitor",
      label: "Monitor",
      content: (
        <TourPanel
          step="monitor"
          title="Your garden, on your phone"
          body="The Mossway app shows water, light and growth for every pod, and only nudges you when something needs a hand."
          points={["Low-water alert two days ahead", "Holiday mode slows growth while you're away", "Works with Apple Home and Google Home"]}
        />
      ),
    },
    {
      value: "harvest",
      label: "Harvest",
      content: (
        <TourPanel
          step="harvest"
          title="Cut it, cook it, and it grows back"
          body="Most herbs are ready in about four weeks. Trim from the top and they keep coming for months, and the app tells you which pod to cut first."
          points={[
            "About 40 g of basil a week from six pods",
            "A reminder when each pod is ready",
            `Fresh pods from ${usd.format(HERBS.price)} a pack, or on a plan`,
          ]}
        />
      ),
    },
  ];

  // Two reviews to a slide, side by side, so the carousel pages through three.
  const reviewSlides: CarouselSlide[] = [0, 2, 4].map((start) => ({
    id: `reviews-${start}`,
    content: (
      <div className={styles.quotePair}>
        {TESTIMONIALS.slice(start, start + 2).map((t) => {
          const customer = CUSTOMERS.find((c) => c.id === t.customerId)!;
          return (
            <figure key={t.customerId} className={styles.quote}>
              <span className={styles.quoteMark} aria-hidden="true">
                <Icon name={icon("quote")} size={20} />
              </span>
              <blockquote className={styles.quoteText}>
                <p>{t.quote}</p>
              </blockquote>
              <figcaption>
                <AvatarLabel
                  name={customer.name}
                  src={personPhoto(customer.id)}
                  description={`${customer.city}, ${customer.country}. ${t.owns}`}
                  size="md"
                />
              </figcaption>
            </figure>
          );
        })}
      </div>
    ),
  }));

  return (
    <div className={styles.landing} ref={rootRef}>
      <header ref={headerRef} className={styles.header}>
        <div className={styles.headerInner}>
          <SiteHeader onJump={jump} go={go} />
        </div>
      </header>

      {/* ── Hero ── */}
      <section className={styles.hero} data-section="top" aria-labelledby="landing-hero">
        <div className={styles.heroInner}>
          <div className={styles.heroText}>
            <Tag variant="brand" appearance="subtle" shape="pill" icon={icon("sparkles")}>
              New: Pod Max
            </Tag>
            <h1 id="landing-hero" className={styles.heroTitle}>
              A kitchen garden that grows itself
            </h1>
            <p className={styles.heroSub}>
              Pod Max grows six herbs or greens at once under a light that follows the sun. Plant a pod, top up the
              tank every two weeks, and start cutting in about four.
            </p>
            <div className={styles.heroActions}>
              <Button size="lg" icon={icon("cart")} onClick={() => go("store")}>
                Buy Pod Max, {usd.format(POD_MAX.price)}
              </Button>
              <Button size="lg" intent="secondary" icon={icon("play")} onClick={() => jump("film")}>
                Watch it grow
              </Button>
            </div>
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
          </div>
          <HeroArt />
        </div>
      </section>

      {/* ── Press ── */}
      <section className={styles.press} aria-labelledby="landing-press">
        <h2 id="landing-press" className={styles.pressLabel}>
          As seen in
        </h2>
        <Marquee className={styles.marquee} items={PRESS} speed={32} spacing="var(--spacing-space-12)" pauseOnInteraction />
      </section>

      {/* ── Film ── */}
      <section className={styles.section} data-section="film">
        <div className={styles.sectionInner}>
          <SectionHeader
            className={styles.sectionHeader}
            align="center"
            title="See it grow in 60 seconds"
            description="Four weeks of Genovese basil, from seed to first harvest, filmed on one Pod Max in a Leeds kitchen."
          />
          {/* Click-to-load: the poster is a still, and its caption steps aside once the film plays. */}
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
        </div>
      </section>

      {/* ── Features ── */}
      <section className={cx(styles.section, styles.sectionMuted)} data-section="features">
        <div className={styles.sectionInner}>
          <SectionHeader
            className={styles.sectionHeader}
            title="Everything a garden needs, built in"
            description="No soil, no guesswork and no green thumb required."
          />
          <ul className={styles.features}>
            {FEATURES.map((f) => (
              <li key={f.title} className={styles.feature}>
                <FeaturedIcon icon={icon(f.icon)} size="lg" shape="square" />
                <h3 className={styles.featureTitle}>{f.title}</h3>
                <p className={styles.featureBody}>{f.body}</p>
              </li>
            ))}
          </ul>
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
        </div>
      </section>

      {/* ── Tour ── */}
      <section className={styles.section} data-section="tour">
        <div className={styles.sectionInner}>
          <SectionHeader
            className={styles.sectionHeader}
            align="center"
            title="How Pod Max works"
            description="Three steps, and the app keeps track of the timing."
          />
          <Tabs className={styles.tabs} tabs={tourTabs} variant="bordered" />
        </div>
      </section>

      {/* ── Pricing ── */}
      <section className={cx(styles.section, styles.sectionMuted)} data-section="pricing">
        <div className={styles.sectionInner}>
          <SectionHeader
            className={styles.sectionHeader}
            align="center"
            title="Seed pods, delivered"
            description="A fresh box every three months, picked from 40 varieties. Skip, swap or cancel from the app."
          />
          <div className={styles.billing}>
            <SegmentedControl
              aria-label="Billing period"
              items={[
                { value: "monthly", label: "Monthly" },
                { value: "yearly", label: "Yearly" },
              ]}
              value={billing}
              onValueChange={(v) => setBilling(v as "monthly" | "yearly")}
            />
            <Tag variant="success" appearance="subtle" shape="pill">
              Yearly: 2 months free
            </Tag>
          </div>
          <div className={styles.plans}>
            {PLANS.map((plan) => {
              const perMonth = billing === "yearly" ? plan.yearly / 12 : plan.monthly;
              return (
                <Card
                  key={plan.id}
                  padding="lg"
                  variant={plan.popular ? "elevated" : "default"}
                  className={cx(styles.plan, plan.popular && styles.planPopular)}
                >
                  <div className={styles.planHead}>
                    <h3 className={styles.planName}>{plan.name}</h3>
                    {plan.popular && (
                      <Tag variant="brand" size="sm" shape="pill">
                        Most popular
                      </Tag>
                    )}
                  </div>
                  <p className={styles.planFits}>{plan.fits}</p>
                  <p className={styles.planPrice}>
                    <span className={styles.planAmount}>{usd.format(perMonth)}</span>
                    <span className={styles.planPer}>a month</span>
                  </p>
                  <p className={styles.planBilling}>
                    {billing === "yearly"
                      ? `${usd.format(plan.yearly)} billed once a year`
                      : "Billed monthly, cancel any time"}
                  </p>
                  <Button intent={plan.popular ? "primary" : "secondary"} onClick={() => choosePlan(plan)}>
                    Choose {plan.name}
                  </Button>
                  <Divider />
                  <ul className={styles.checks}>
                    {plan.features.map((f) => (
                      <li key={f}>
                        <Icon name={icon("check")} size={16} />
                        {f}
                      </li>
                    ))}
                  </ul>
                </Card>
              );
            })}
          </div>
          <SectionFooter
            actions={
              <Button intent="link" onClick={() => go("store")}>
                Buy single packs instead
              </Button>
            }
          >
            Prices in US dollars. Shipping is free on every plan.
          </SectionFooter>
        </div>
      </section>

      {/* ── Reviews ── */}
      <section className={styles.section} data-section="reviews">
        <div className={styles.sectionInner}>
          <SectionHeader
            className={styles.sectionHeader}
            title="Growing in kitchens from Leeds to Melbourne"
            description={`Rated ${GARDEN_RATING.toFixed(1)} out of 5 across ${GARDEN_REVIEWS.toLocaleString("en-US")} reviews of Pod 2 and Pod Max.`}
          />
          <Carousel label="Customer reviews" slides={reviewSlides} spacing="var(--spacing-space-06)" />
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className={cx(styles.section, styles.sectionMuted)} data-section="faq">
        <div className={cx(styles.sectionInner, styles.faq)}>
          <div className={styles.faqIntro}>
            <SectionHeader
              className={styles.sectionHeader}
              title="Questions, answered"
              description="The things people ask before their first harvest."
            />
            <SectionFooter
              actions={
                <Button intent="secondary" icon={icon("docs")} onClick={() => go("docs")}>
                  Visit the help centre
                </Button>
              }
            >
              Still wondering about something?
            </SectionFooter>
          </div>
          <Accordion className={styles.faqList} items={FAQ} variant="separated" multiple={false} defaultValue={["harvest"]} />
        </div>
      </section>

      {/* ── Newsletter ── */}
      <section className={styles.section} aria-labelledby="landing-newsletter">
        <div className={styles.sectionInner}>
          <div className={styles.newsletter}>
            <div className={styles.newsletterText}>
              <h2 id="landing-newsletter" className={styles.newsletterTitle}>
                Grow notes, once a month
              </h2>
              <p className={styles.newsletterBody}>
                Seasonal planting guides, new pod varieties and the odd recipe. One email a month, and one click to
                leave.
              </p>
            </div>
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
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerBrand}>
            <Wordmark onClick={() => jump("top")} />
            <p>{COMPANY.tagline}</p>
          </div>
          <nav className={styles.footerNav} aria-label="Footer">
            <div>
              <h2 className={styles.footerHeading}>Shop</h2>
              <ul>
                <li>
                  <Button intent="link-neutral" size="sm" onClick={() => go("store")}>
                    Pod Max
                  </Button>
                </li>
                <li>
                  <Button intent="link-neutral" size="sm" onClick={() => go("store")}>
                    Pod 2
                  </Button>
                </li>
                <li>
                  <Button intent="link-neutral" size="sm" onClick={() => go("store")}>
                    Seed pods
                  </Button>
                </li>
                <li>
                  <Button intent="link-neutral" size="sm" onClick={() => jump("pricing")}>
                    Pod plans
                  </Button>
                </li>
              </ul>
            </div>
            <div>
              <h2 className={styles.footerHeading}>Learn</h2>
              <ul>
                <li>
                  <Button intent="link-neutral" size="sm" onClick={() => go("blog")}>
                    Growing guides
                  </Button>
                </li>
                <li>
                  <Button intent="link-neutral" size="sm" onClick={() => go("docs")}>
                    Help centre
                  </Button>
                </li>
                <li>
                  <Button intent="link-neutral" size="sm" onClick={() => jump("faq")}>
                    FAQ
                  </Button>
                </li>
              </ul>
            </div>
            <div>
              <h2 className={styles.footerHeading}>Company</h2>
              <ul>
                <li>
                  <Button intent="link-neutral" size="sm" onClick={() => go("blog")}>
                    Journal
                  </Button>
                </li>
                <li>
                  <Button intent="link-neutral" size="sm" onClick={() => go("style-guide")}>
                    Brand and press
                  </Button>
                </li>
                <li>
                  <Button intent="link-neutral" size="sm" onClick={() => jump("reviews")}>
                    Reviews
                  </Button>
                </li>
              </ul>
            </div>
          </nav>
        </div>
        <div className={styles.footerBottom}>
          <p>© 2026 {COMPANY.name}. All rights reserved.</p>
          <p>{COMPANY.domain}</p>
        </div>
      </footer>
    </div>
  );
}
