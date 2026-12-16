<script setup lang="ts">
import { Button, Tag } from "@ui-organized/vue";
import {
  ActivityFeed,
  ChatPanel,
  CommentThread,
  EventCalendar,
  KanbanBoard,
  OnboardingChecklist,
  TodoList,
  type ActivityFeedGroup,
  type ChatPanelConversation,
  type ChatPanelMessage,
  type CommentThreadComment,
  type EventCalendarEvent,
  type EventCalendarRange,
  type KanbanBoardColumn,
  type OnboardingChecklistTask,
  type TodoListItem,
  AuthForm,
  BillingOverview,
  DashboardPanel,
  ProfileHeader,
  ResourcePage,
  ServiceStatus,
  SettingsSection,
  Awards,
  Banner,
  BlogPosts,
  CallToAction,
  Careers,
  Cart,
  CategoryFilters,
  Changelog,
  Checkout,
  CollectionHeader,
  ComparisonTable,
  Contact,
  ContactDialog,
  Container,
  CookieConsent,
  DetailHeader,
  Events,
  FAQ,
  FeatureGrid,
  FeatureTabs,
  Footer,
  Gallery,
  Grid,
  HeaderNav,
  Hero,
  Integrations,
  LinkPage,
  Locations,
  LogoCloud,
  Metrics,
  PageLoader,
  Portfolio,
  Pricing,
  ProductGrid,
  ProductHeader,
  Prose,
  Reviews,
  Section,
  SplitSection,
  StatusPage,
  Team,
  Testimonials,
  Timeline,
  Wizard,
  type AwardItem,
  type BlogPost,
  type CareersJob,
  type ChangelogRelease,
  type EventItem,
  type PortfolioItem,
  type ComparisonGroup,
  type ComparisonPlan,
  type ConsentCategory,
  type ContactField,
  type ContactMethod,
  type FAQItem,
  type FeatureItem,
  type FeatureTabsItem,
  type FooterColumn,
  type GalleryImage,
  type HeaderNavItem,
  type IntegrationItem,
  type IntegrationsFilter,
  type Location,
  type LogoCloudItem,
  type MetricItem,
  type PricingPeriod,
  type PricingTier,
  type Review,
  type ReviewSummary,
  type TeamMember,
  type TestimonialItem,
  type TimelineItem,
  type WizardStep,
  type CartLine,
  type CategoryFiltersGroup,
  type CheckoutSection,
  type ServiceStatusService,
  type ProductGridProduct,
  type ProductHeaderOption,
} from "@ui-organized/vue-blocks";

// Wave 6: the app blocks. EventCalendar formats nothing itself: the app does,
// here without a library.
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July"];
const dayParts = (date: string) => date.split("-").map(Number) as [number, number, number];
const weekday = (date: string) => {
  const [year, month, day] = dayParts(date);
  return WEEKDAYS[new Date(year, month - 1, day).getDay()]!;
};
const formatDay = (date: string) => {
  const [, month, day] = dayParts(date);
  return `${weekday(date)} ${day} ${MONTHS[month - 1]}`;
};
const formatTitle = (range: EventCalendarRange) => {
  const [year, month] = dayParts(range.date);
  return `${MONTHS[month - 1]} ${year}`;
};
const formatWeekday = (date: string, style: string) =>
  style === "short" ? weekday(date).slice(0, 3) : weekday(date);
const formatTime = (time: string) => time;
const noop = () => {};
const FEED: ActivityFeedGroup[] = [
  {
    title: "Today",
    items: [
      {
        id: "a1",
        actor: { name: "Vinny Rossi" },
        text: "Vinny Rossi closed order 1042",
        date: "2 hours ago",
        dateTime: "2026-03-02T10:00",
        href: "/orders/1042",
        unread: true,
      },
      {
        id: "a2",
        actor: { name: "Vinny Rossi" },
        text: "Vinny Rossi commented on order 1041",
        detail: "Can we ship it on Friday?",
        date: "3 hours ago",
        unread: true,
      },
    ],
  },
  {
    title: "Yesterday",
    items: [
      { id: "a3", actor: { name: "Tony Soprano" }, text: "Tony Soprano joined", date: "1 March" },
    ],
  },
];
const COMMENTS: CommentThreadComment[] = [
  {
    id: "c1",
    author: { name: "Vinny Rossi" },
    body: "Looks good.\nShip it on Friday.",
    date: "2 hours ago",
    replies: [
      {
        id: "c2",
        author: { name: "Vinny Rossi" },
        body: "Agreed.",
        date: "1 hour ago",
        deletable: true,
      },
    ],
  },
];
const CONVERSATIONS: ChatPanelConversation[] = [
  {
    id: "t1",
    title: "Order 1042",
    preview: "Where is my parcel?",
    date: "10:02",
    unread: 2,
    person: { name: "Vinny Rossi" },
  },
  { id: "t2", title: "Refund", preview: "Thanks!", date: "Yesterday" },
];
const MESSAGES: ChatPanelMessage[] = [
  { id: "m1", role: "user", text: "Where is my parcel?", date: "10:02" },
  {
    id: "m2",
    role: "assistant",
    text: "It ships today.",
    author: { name: "Vinny Rossi" },
    date: "10:03",
  },
];
const BOARD: KanbanBoardColumn[] = [
  {
    id: "todo",
    title: "To do",
    cards: [
      {
        id: "k1",
        title: "Write the docs",
        tags: [{ label: "Docs" }],
        assignees: [{ name: "Vinny Rossi" }],
      },
      { id: "k2", title: "Fix the build" },
    ],
  },
  {
    id: "doing",
    title: "Doing",
    limit: 1,
    cards: [
      { id: "k3", title: "Ship the board", meta: "Due Friday" },
      { id: "k4", title: "Review the copy" },
    ],
  },
  { id: "done", title: "Done", cards: [] },
];
const TASKS: TodoListItem[] = [
  { id: "t1", label: "Invite the team", completed: true },
  { id: "t2", label: "Set up billing", description: "Due Friday" },
  { id: "t3", label: "Write the brief" },
];
const CALENDAR_EVENTS: EventCalendarEvent[] = [
  { id: "e1", title: "Standup", start: "2026-03-02T09:00", end: "2026-03-02T09:30" },
  { id: "e2", title: "Offsite", start: "2026-03-04", end: "2026-03-05", allDay: true },
];
const ONBOARDING: OnboardingChecklistTask[] = [
  { id: "o1", title: "Create a project", completed: true },
  {
    id: "o2",
    title: "Invite teammates",
    description: "Work on it together.",
    actionLabel: "Invite people",
    href: "/invite",
  },
  { id: "o3", title: "Connect billing", description: "Add a card.", actionLabel: "Add billing" },
];

// Wave 4: the commerce blocks. Every amount is text; the blocks do no sums.
const SHOP_PIXEL = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
const PRODUCTS: ProductGridProduct[] = [
  {
    id: "mug",
    title: "Stoneware mug",
    href: "#mug",
    description: "Holds 350 ml.",
    image: { src: SHOP_PIXEL, alt: "", width: 600, height: 600 },
    price: { amount: "$24.00", compareAt: "$30.00" },
    rating: { value: 4.5, count: 128 },
    badges: [{ label: "Sale", variant: "success" }],
    actions: "Save",
  },
  { id: "plate", title: "Plate", price: { amount: "$12.00" }, stock: "In stock" },
  { id: "bowl", title: "Bowl", price: { amount: "$9.00" }, unavailable: true },
];
const SORT = {
  label: "Sort by",
  options: [
    { value: "featured", label: "Featured" },
    { value: "price", label: "Price, low to high" },
  ],
};
const OPTIONS: ProductHeaderOption[] = [
  {
    name: "size",
    label: "Size",
    values: [
      { value: "s", label: "Small" },
      { value: "l", label: "Large" },
    ],
  },
  {
    name: "glaze",
    label: "Glaze",
    type: "swatch",
    values: [
      { value: "white", label: "White", color: "#f4f1ea" },
      { value: "blue", label: "Blue", color: "#27406b" },
    ],
  },
  {
    name: "saucer",
    label: "Saucer",
    type: "select",
    values: [
      { value: "none", label: "No saucer" },
      { value: "match", label: "Matching saucer" },
    ],
  },
];
const FILTERS: CategoryFiltersGroup[] = [
  {
    id: "colour",
    label: "Colour",
    type: "checkbox",
    options: [
      { value: "white", label: "White", count: 12 },
      { value: "blue", label: "Blue", count: 4 },
    ],
  },
  {
    id: "size",
    label: "Size",
    type: "radio",
    options: [
      { value: "s", label: "Small" },
      { value: "l", label: "Large" },
    ],
  },
  { id: "price", label: "Price", type: "range", min: 0, max: 100, step: 5 },
];
const CART_LINES: CartLine[] = [
  {
    id: "mug",
    title: "Stoneware mug",
    href: "#mug",
    description: "Blue, large",
    image: { src: SHOP_PIXEL, alt: "", width: 160, height: 160 },
    price: { amount: "$24.00" },
    quantity: 2,
    total: "$48.00",
  },
  { id: "plate", title: "Plate", price: { amount: "$12.00" }, quantity: 1 },
];
const ORDER = {
  rows: [
    { label: "Subtotal", value: "$60.00" },
    { label: "Shipping", value: "Free" },
  ],
  total: { label: "Total", value: "$60.00" },
};
const CHECKOUT_SECTIONS: CheckoutSection[] = [
  {
    id: "contact",
    title: "Contact",
    fields: [
      { name: "email", label: "Email", type: "email", required: true, autoComplete: "email" },
      {
        name: "country",
        label: "Country",
        type: "select",
        options: [
          { value: "pt", label: "Portugal" },
          { value: "es", label: "Spain" },
        ],
      },
    ],
  },
  {
    id: "delivery",
    title: "Delivery",
    name: "delivery",
    required: true,
    choices: [
      { value: "standard", label: "Standard", description: "3 to 5 days", price: "Free" },
      { value: "express", label: "Express", price: "$9.00" },
    ],
  },
  { id: "payment", title: "Payment", content: "The payment provider's element goes here." },
];

// Wave 3: the content blocks.
const TOPICS_FILTER = [
  { id: "guides", label: "Guides" },
  { id: "releases", label: "Releases" },
];

const POSTS: BlogPost[] = [
  {
    title: "Laying out against the container",
    href: "#container",
    excerpt: "Why every block steps at its own width.",
    tags: ["Guides"],
    author: { name: "Vinny Rossi", description: "Design engineer" },
    date: "3 March 2026",
    dateTime: "2026-03-03",
    detail: "6 min read",
  },
  { title: "Charts in every library", href: "#charts", tags: ["Releases"], date: "12 May 2026" },
  { title: "A year of tokens", excerpt: "What changed, and what held." },
];

const PIXEL = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
const WORK: PortfolioItem[] = [
  {
    title: "Ottermill",
    href: "#ottermill",
    description: "Brand and site",
    image: { src: PIXEL, alt: "", width: 800, height: 600 },
    categories: ["guides"],
    tags: ["2026"],
  },
  {
    title: "Quillworks",
    image: { src: PIXEL, alt: "", width: 800, height: 600 },
    categories: ["releases"],
  },
];

const DEPARTMENTS = [
  { id: "design", label: "Design" },
  { id: "engineering", label: "Engineering" },
];
const JOBS: CareersJob[] = [
  {
    title: "Product designer",
    href: "#designer",
    department: "design",
    location: "Lisbon",
    type: "Full-time",
    tags: ["New"],
  },
  { title: "Platform engineer", department: "engineering", type: "Contract" },
];

const EVENTS: EventItem[] = [
  {
    title: "Systems day",
    href: "#systems",
    day: "14",
    month: "Mar",
    date: "14 March 2027, 18:00",
    dateTime: "2027-03-14T18:00",
    location: "Lisbon studio",
    tags: ["Workshop"],
    action: { label: "Register", href: "#register" },
  },
  { title: "Office hours", day: "2", month: "Apr", date: "2 April 2027", location: "Online" },
];

const RELEASES: ChangelogRelease[] = [
  {
    version: "6.4.0",
    date: "12 May 2026",
    dateTime: "2026-05-12",
    badge: "Latest",
    title: "Charts in every library",
    content: "Migration notes.",
    changes: [
      { type: "added", text: "Line and bar charts." },
      { type: "fixed", text: "Menus close on Escape.", href: "#pull-409" },
    ],
  },
  { version: "6.3.0", date: "9 December 2025", changes: [{ text: "Housekeeping." }] },
];

const BIO_LINKS = [
  { label: "Read the docs", href: "#docs", featured: true },
  { label: "Theme Builder", href: "#builder", description: "Pick a colour, export a theme" },
];

const CELLS = ["Tokens", "Components", "Themes"];

// No icons or trend arrows of the app's own: the smoke gate fails on any
// console warning, so every icon drawn is a component's glyph from the set
// main.ts registers.
const FEATURES: FeatureItem[] = [
  {
    title: "Tokens",
    description: "Colour, type and space as variables.",
    action: { label: "Read the guide", href: "#tokens" },
  },
  { title: "Components", description: "Four libraries, one stylesheet.", media: "components" },
  { title: "Themes", description: "A brand in a few minutes." },
];

const METRICS: MetricItem[] = [
  { label: "Components", value: "120", delta: "+12", description: "since 6.0" },
  { label: "Frameworks", value: "4" },
  { label: "Themes", value: "37" },
];

const NAV: HeaderNavItem[] = [
  { label: "Product", links: [{ label: "Reports", href: "#reports" }] },
  { label: "Pricing", href: "#pricing", current: true },
];

const LOGOS: LogoCloudItem[] = ["Ottermill", "Quillworks", "Tidewell"].map((name) => ({ name }));

const PERIODS: PricingPeriod[] = [
  { id: "month", label: "Monthly" },
  { id: "year", label: "Yearly", badge: "Save 20%" },
];

const TIERS: PricingTier[] = [
  {
    id: "free",
    name: "Free",
    price: { amount: "$0" },
    features: ["One project"],
    action: { label: "Start free", href: "#signup" },
  },
  {
    id: "pro",
    name: "Pro",
    highlighted: true,
    price: { month: { amount: "$10" }, year: { amount: "$8" } },
    features: ["Ten projects", "Exports"],
    action: { label: "Choose Pro", href: "#signup-pro" },
  },
];

const QUESTIONS: FAQItem[] = [
  { id: "trial", question: "Is there a trial?", answer: "Thirty days." },
  { id: "cancel", question: "Can I cancel?", answer: "At any time." },
];

const QUOTES: TestimonialItem[] = [
  {
    quote: "We shipped a month early.",
    author: { name: "Vinny Rossi", description: "Design lead, Ottermill" },
    rating: 5,
  },
  {
    quote: "Our handoffs got quieter.",
    author: { name: "Silvio Dante", description: "Engineer, Tidewell" },
    rating: 4,
  },
  {
    quote: "Dark mode took an afternoon.",
    author: { name: "Tony Soprano", description: "Founder, Larkspur" },
    rating: 5,
  },
];

const PLANS: ComparisonPlan[] = [
  { id: "free", name: "Free" },
  {
    id: "pro",
    name: "Pro",
    highlighted: true,
    action: { label: "Choose Pro", href: "#signup-pro" },
  },
];

const GROUPS: ComparisonGroup[] = [
  {
    id: "all",
    features: [
      { id: "projects", label: "Projects", values: { free: "1", pro: "10" } },
      { id: "exports", label: "Exports", values: { free: false, pro: true } },
    ],
  },
];

const COLUMNS: FooterColumn[] = [
  {
    title: "Product",
    links: [
      { label: "Blocks", href: "#blocks", current: true },
      { label: "Pricing", href: "#pricing" },
    ],
  },
  { title: "Company", links: [{ label: "About", href: "#about" }] },
];

const TABS: FeatureTabsItem[] = [
  {
    id: "reports",
    label: "Reports",
    title: "Numbers you can act on",
    description: "Totals by day, week or month.",
    action: { label: "See a report", href: "#reports" },
    media: "reports",
  },
  { id: "tasks", label: "Tasks", title: "One list", description: "Assign, date and close." },
];

const MEMBERS: TeamMember[] = [
  {
    name: "Vinny Rossi",
    role: "Design lead",
    bio: "Draws the system.",
    links: [{ label: "Vinny Rossi's site", href: "#vinny" }],
  },
  { name: "Silvio Dante", role: "Engineer" },
  { name: "Tony Soprano", role: "Founder" },
];

const HISTORY: TimelineItem[] = [
  {
    date: "March 2022",
    dateTime: "2022-03",
    title: "First release",
    description: "Twelve components.",
  },
  { date: "June 2024", dateTime: "2024-06", title: "Four frameworks", media: "frameworks" },
];

// Inline pictures, so the smoke build fetches nothing.
const PICTURE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 3'%3E%3C/svg%3E";
const PICTURES: GalleryImage[] = [
  {
    id: "dawn",
    src: PICTURE,
    alt: "Hills at dawn",
    caption: "First light",
    width: 400,
    height: 300,
  },
  { id: "noon", src: PICTURE, alt: "Ridges at midday", width: 400, height: 300 },
  { id: "dusk", src: PICTURE, alt: "Hills at dusk", caption: "Dusk", width: 400, height: 300 },
];

const AWARDS: AwardItem[] = [
  { title: "Best developer tool", issuer: "Product Awards", year: "2025", href: "#tool" },
  { title: "Design of the year", issuer: "Interface Prize", year: "2024", logo: "medal" },
];

const INTEGRATIONS: IntegrationItem[] = [
  {
    name: "Email",
    description: "A summary on a schedule.",
    categories: ["messages"],
    action: { label: "Set up email", href: "#email" },
  },
  { name: "Calendar", description: "Due dates.", categories: ["messages"], logo: "calendar" },
  { name: "Exports", description: "A file every morning.", categories: ["files"] },
];

const KINDS: IntegrationsFilter = {
  allLabel: "All",
  categories: [
    { id: "messages", label: "Messages" },
    { id: "files", label: "Files" },
  ],
};

const FIELDS: ContactField[] = [
  { name: "name", label: "Name", required: true, width: "half", autoComplete: "name" },
  { name: "email", label: "Email", type: "email", required: true, width: "half" },
  {
    name: "size",
    label: "Team size",
    type: "select",
    placeholder: "Choose a size",
    options: [
      { value: "small", label: "1 to 20" },
      { value: "large", label: "More than 20" },
    ],
  },
  { name: "message", label: "Message", type: "textarea" },
];

const METHODS: ContactMethod[] = [
  {
    title: "Email",
    description: "We answer within a day.",
    action: { label: "hello@example.com", href: "mailto:hello@example.com" },
  },
  { title: "Post", description: "12 Quay Street, Lisbon" },
];

const TOPICS = {
  label: "What is this about?",
  options: [
    { value: "sales", label: "Sales" },
    { value: "support", label: "Support" },
  ],
};

const PLACES: Location[] = [
  {
    id: "lisbon",
    name: "Lisbon",
    address: ["12 Quay Street", "1100-001 Lisbon"],
    details: [
      { label: "Hours", value: "9 to 5, weekdays" },
      { label: "Phone", value: "+351 555 0100", href: "tel:+3515550100" },
    ],
    action: { label: "Get directions", href: "#lisbon" },
  },
  { id: "leeds", name: "Leeds", address: ["4 Mill Lane", "Leeds LS1 1AA"] },
];

const STEPS: WizardStep[] = [
  { id: "account", title: "Account", description: "Who you are." },
  { id: "team", title: "Team", optional: true },
  { id: "review", title: "Review" },
];

const COOKIES: ConsentCategory[] = [
  { id: "necessary", label: "Necessary", description: "The site needs these.", required: true },
  { id: "analytics", label: "Analytics", description: "How the site is used." },
];

const STATE_LABELS = {
  operational: "Operational",
  degraded: "Degraded",
  "partial-outage": "Partial outage",
  "major-outage": "Major outage",
  maintenance: "Maintenance",
};

const SERVICES: ServiceStatusService[] = [
  {
    id: "api",
    name: "API",
    state: "degraded",
    uptime: "99.9%",
    ticks: [
      { state: "operational", label: "1 March: no incidents" },
      { state: "degraded", label: "2 March: 14 minutes degraded" },
    ],
  },
  { id: "web", name: "Website", state: "operational" },
];

const SUMMARY: ReviewSummary = { average: 4.6, count: 128, distribution: [90, 25, 8, 3, 2] };

const REVIEWS: Review[] = [
  {
    id: "vinny",
    author: { name: "Vinny Rossi", description: "Design lead" },
    rating: 5,
    title: "Does what it says",
    body: "Set up in an afternoon.",
    date: "3 March 2026",
    dateTime: "2026-03-03",
    badge: "Verified",
  },
  { id: "silvio", author: { name: "Silvio Dante" }, rating: 4, body: "Quiet handoffs." },
];
</script>

<template>
  <Banner
    tone="brand"
    title="New:"
    message="Blocks now ship in every library."
    dismissible
    :countdown="{ to: '2999-01-01T00:00:00Z' }"
    :action="{ label: 'See what\'s new', href: '#new' }"
  />
  <HeaderNav :items="NAV">
    <template #brand><a href="#top">Blocks</a></template>
    <template #actions><Button href="#signup">Sign up</Button></template>
  </HeaderNav>
  <main>
    <Section tone="inverse">
      <h2>Ship the page</h2>
      <Grid>
        <div v-for="cell in CELLS" :key="cell">{{ cell }}</div>
      </Grid>
    </Section>
    <Container>
      <p>Sections that follow your theme.</p>
    </Container>
    <Hero title="Ship the page" description="Blocks built from the components you already use.">
      <template #badge><Tag>New</Tag></template>
      <template #actions><Button href="#start">Get started</Button></template>
    </Hero>
    <SplitSection
      title="Every section of a marketing page"
      description="Laid out against their container."
    >
      <template #media><div class="smoke-media">Screenshot</div></template>
      <template #actions><Button intent="secondary">Browse</Button></template>
    </SplitSection>
    <FeatureGrid title="What you get" variant="cards" :items="FEATURES">
      <template #item-media="{ item }"
        ><div class="smoke-media">{{ item.media }}</div></template
      >
    </FeatureGrid>
    <LogoCloud variant="marquee" align="start" title="Used by" :logos="LOGOS">
      <template #item-logo
        ><svg viewBox="0 0 96 32" width="96" height="32" aria-hidden="true"
      /></template>
    </LogoCloud>
    <FeatureTabs title="How it works" :items="TABS">
      <template #item-media="{ item }"
        ><div class="smoke-media">{{ item.media }}</div></template
      >
    </FeatureTabs>
    <Integrations
      title="Works with your tools"
      variant="cards"
      :items="INTEGRATIONS"
      :filter="KINDS"
      :search="{ placeholder: 'Search integrations' }"
    >
      <template #item-logo
        ><svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"
      /></template>
      <template #no-results><p>Nothing matches.</p></template>
    </Integrations>
    <Metrics title="By the numbers" :items="METRICS" />
    <Pricing title="Plans" :periods="PERIODS" :tiers="TIERS" />
    <CallToAction title="Start building today" variant="card">
      <template #actions><Button>Start for free</Button></template>
    </CallToAction>
    <FAQ layout="split" title="Questions" :default-open="['trial']" :items="QUESTIONS" />
    <Testimonials
      variant="carousel"
      :per-slide="2"
      title="What teams say"
      label="Customer reviews"
      :items="QUOTES"
    />
    <ComparisonTable title="Compare plans" :plans="PLANS" :groups="GROUPS" />
    <Team title="The team" variant="wall" :members="MEMBERS">
      <template #invite><Button href="#jobs" intent="secondary">Join us</Button></template>
    </Team>
    <Team variant="cards" aria-label="The team, in full" :members="MEMBERS" />
    <Timeline title="How we got here" reveal :items="HISTORY">
      <template #item-media="{ item }"
        ><div class="smoke-media">{{ item.media }}</div></template
      >
    </Timeline>
    <Gallery title="A year in pictures" variant="carousel" lightbox :images="PICTURES" />
    <Awards title="Recognition" :items="AWARDS">
      <template #item-logo
        ><svg viewBox="0 0 96 32" width="96" height="32" aria-hidden="true"
      /></template>
    </Awards>
    <Reviews title="What people say" layout="split" :summary="SUMMARY" :reviews="REVIEWS">
      <template #action><Button intent="secondary">Write a review</Button></template>
    </Reviews>
    <Locations title="Find us" selectable default-selected="lisbon" :locations="PLACES">
      <template #map><div class="smoke-media">Map</div></template>
    </Locations>
    <Wizard
      title="Create your account"
      :steps="STEPS"
      back-label="Back"
      next-label="Continue"
      complete-label="Create account"
    >
      <template #step-content="{ step }"
        ><p>{{ step.title }}</p></template
      >
    </Wizard>
    <Contact
      title="Talk to us"
      description="Tell us what you are building."
      :fields="FIELDS"
      :topics="TOPICS"
      :methods="METHODS"
      submit-label="Send message"
      honeypot="website"
    >
      <template #note>We only use your details to reply.</template>
    </Contact>
    <ContactDialog title="Contact sales" :fields="FIELDS" submit-label="Send">
      <template #trigger><Button intent="secondary">Contact sales</Button></template>
    </ContactDialog>
    <StatusPage
      status="maintenance"
      :heading-level="2"
      code="503"
      title="Back shortly"
      description="We are upgrading the workspace."
      :actions="[
        { label: 'Status', href: '#status' },
        { label: 'Contact support', href: '#support' },
      ]"
    />
    <CollectionHeader
      title="Notes from the team"
      :heading-level="2"
      :categories="TOPICS_FILTER"
      all-label="All posts"
      :search="{ placeholder: 'Search posts' }"
    >
      <template #featured><div class="smoke-media">Featured post</div></template>
    </CollectionHeader>
    <BlogPosts variant="featured" aria-label="Posts" :posts="POSTS">
      <template #footer><Button intent="secondary">Load more</Button></template>
    </BlogPosts>
    <DetailHeader
      layout="split"
      title="Systems day"
      :heading-level="2"
      :breadcrumbs="[{ label: 'Events', href: '#events' }, { label: 'Systems day' }]"
      :tags="['Workshop']"
      :byline="{ author: { name: 'Vinny Rossi' }, date: '14 March 2027', dateTime: '2027-03-14' }"
      :meta="[
        { label: 'Where', value: 'Lisbon studio' },
        { label: 'Tickets', value: 'Register', href: '#register' },
      ]"
      :countdown="{ to: '2999-01-01T00:00:00Z', parts: ['days', 'hours'] }"
    >
      <template #actions><Button>Register</Button></template>
      <template #media><div class="smoke-media">Cover</div></template>
    </DetailHeader>
    <Portfolio
      title="Selected work"
      variant="masonry"
      :items="WORK"
      :filter="{ categories: TOPICS_FILTER, allLabel: 'All work' }"
    >
      <template #no-results><p>Nothing here yet.</p></template>
    </Portfolio>
    <Careers title="Open roles" :jobs="JOBS" :departments="DEPARTMENTS" all-label="All">
      <template #no-jobs><p>No openings right now.</p></template>
    </Careers>
    <Careers
      aria-label="Open roles, by a select"
      filter="select"
      :jobs="JOBS"
      :departments="DEPARTMENTS"
      all-label="All"
    >
      <template #no-jobs><p>No openings right now.</p></template>
    </Careers>
    <Events title="Coming up" variant="cards" :events="EVENTS" />
    <Changelog title="Changelog" :releases="RELEASES">
      <template #release-content="{ release }"
        ><p>{{ release.content }}</p></template
      >
    </Changelog>
    <LinkPage
      name="Vinny Rossi"
      description="Design lead."
      :fill="false"
      :heading-level="2"
      :links="BIO_LINKS"
      :socials="[{ label: 'Newsletter', href: '#newsletter' }]"
    >
      <template #footer>Made by hand</template>
    </LinkPage>
    <PageLoader variant="bar" label="Loading posts"><p>Posts</p></PageLoader>
    <PageLoader :delay="300" show-label />
    <ProductHeader
      title="Stoneware mug"
      description="Thrown by hand, glazed twice."
      :heading-level="2"
      :images="[
        { src: SHOP_PIXEL, alt: 'The mug from the front', width: 800, height: 800 },
        { src: SHOP_PIXEL, alt: 'The mug from above', width: 800, height: 800 },
      ]"
      :price="{ amount: '$24.00', compareAt: '$30.00' }"
      :rating="{ value: 4.5, count: 128 }"
      rating-href="#reviews"
      :badges="[{ label: 'Sale', variant: 'success' }]"
      stock="In stock"
      :options="OPTIONS"
      quantity-label="Quantity"
      add-label="Add to cart"
    >
      <template #details><p>Free returns for 30 days.</p></template>
    </ProductHeader>
    <CategoryFilters
      :groups="FILTERS"
      title="Filters"
      trigger-label="Filters"
      apply-label="Show results"
      clear-label="Clear all"
      :default-value="{ colour: ['white'] }"
      results-label="3 products"
    >
      <ProductGrid
        title="Tableware"
        :products="PRODUCTS"
        :columns="2"
        add-label="Add to cart"
        unavailable-label="Sold out"
        count-label="3 products"
        :sort="SORT"
        default-sort-value="featured"
      >
        <template #product-actions="{ product }"
          ><Button intent="ghost" size="sm">{{ product.actions }}</Button></template
        >
      </ProductGrid>
    </CategoryFilters>
    <Cart
      variant="page"
      title="Your cart"
      :lines="CART_LINES"
      :summary="ORDER"
      checkout-label="Checkout"
      checkout-href="#checkout"
      continue-label="Keep shopping"
    >
      <template #empty><p>Your cart is empty.</p></template>
    </Cart>
    <Cart title="Your cart" :lines="CART_LINES" :summary="ORDER" checkout-label="Checkout">
      <template #trigger><Button intent="secondary">Open the cart</Button></template>
      <template #empty><p>Your cart is empty.</p></template>
    </Cart>
    <Checkout
      title="Checkout"
      :heading-level="2"
      :sections="CHECKOUT_SECTIONS"
      :lines="CART_LINES"
      :summary="ORDER"
      summary-title="Your order"
      submit-label="Pay $60.00"
    >
      <template #section-content="{ section }"
        ><p>{{ section.content }}</p></template
      >
      <template #terms><p>By paying you accept the terms.</p></template>
    </Checkout>
    <AuthForm
      mode="sign-in"
      :heading-level="2"
      title="Sign in"
      :labels="{ email: 'Email', password: 'Password' }"
      submit-label="Sign in"
      :remember="{ label: 'Remember me' }"
      :field-link="{ label: 'Forgot password?', href: '/forgot' }"
    />
    <SettingsSection
      title="Profile"
      description="How you appear."
      save-label="Save"
      status="dirty"
      :status-messages="{ dirty: 'Unsaved changes' }"
    >
      <p>Controls</p>
    </SettingsSection>
    <BillingOverview
      title="Billing"
      :plan="{ name: 'Team', price: '£24', period: 'per month', features: ['10 seats'] }"
      :usage="[{ label: 'Seats', value: 10, max: 10, valueLabel: '10 of 10 seats' }]"
      :payment-method="{ label: 'Visa ending 4242', detail: 'Expires 08/27' }"
      payment-title="Payment method"
      :upcoming="{ title: 'Next invoice', total: { label: 'Total', value: '£24' } }"
    />
    <ProfileHeader
      :heading-level="2"
      :profile="{ name: 'Vinny Rossi', handle: '@vinny', badge: 'Admin' }"
      :stats="[{ label: 'Orders', value: '128', href: '/orders' }]"
    />
    <ResourcePage
      :heading-level="2"
      title="Orders"
      :views="[
        { id: 'all', label: 'All', count: 12 },
        { id: 'unpaid', label: 'Unpaid', count: 2 },
      ]"
      :search="{ placeholder: 'Search orders' }"
      :selected-count="2"
      clear-selection-label="Clear selection"
    >
      <template #bulk-actions><button type="button">Archive</button></template>
      <template #table>
        <table>
          <tbody>
            <tr>
              <td>Order 1</td>
            </tr>
          </tbody>
        </table>
      </template>
    </ResourcePage>
    <DashboardPanel
      title="Revenue"
      :stats="[{ label: 'This week', value: '£4,200', change: '+12%', trend: 'up' }]"
      :range="{
        label: 'Range',
        options: [
          { value: '7d', label: '7 days' },
          { value: '30d', label: '30 days' },
        ],
      }"
      state="loading"
    >
      <p>Chart</p>
    </DashboardPanel>
    <ServiceStatus
      title="Status"
      :overall="{ state: 'degraded', title: 'Some systems are degraded' }"
      :state-labels="STATE_LABELS"
      :services="SERVICES"
    />
    <ActivityFeed
      title="Activity"
      :unread-count="2"
      mark-all-read-label="Mark all as read"
      :groups="FEED"
    />
    <CommentThread
      title="Comments"
      count-label="2 comments"
      :comments="COMMENTS"
      :composer="{
        label: 'Add a comment',
        placeholder: 'Write a comment',
        submitLabel: 'Post comment',
      }"
      reply-label="Reply"
      delete-label="Delete"
      :max-length="500"
    />
    <ChatPanel
      title="Support"
      list-title="Inbox"
      back-label="Back to inbox"
      :conversations="CONVERSATIONS"
      :messages="MESSAGES"
      :composer="{ label: 'Message', placeholder: 'Write a reply', submitLabel: 'Send message' }"
      :suggestions="[{ id: 's1', label: 'Thanks!' }]"
    />
    <KanbanBoard title="Roadmap" drag-label="Or drag the card to another column" :columns="BOARD">
      <template #empty-column>Nothing here yet</template>
    </KanbanBoard>
    <TodoList
      title="Tasks"
      :items="TASKS"
      :add="{ label: 'New task', placeholder: 'Add a task', submitLabel: 'Add' }"
      :filter-labels="{ all: 'All', active: 'Active', completed: 'Done' }"
      remaining-label="Tasks left: {count}"
      clear-completed-label="Clear completed"
      @item-remove="noop"
    />
    <EventCalendar
      title="Schedule"
      default-date="2026-03-02"
      today="2026-03-02"
      :events="CALENDAR_EVENTS"
      :view-labels="{ month: 'Month', week: 'Week', day: 'Day', agenda: 'Agenda' }"
      previous-label="Previous"
      next-label="Next"
      today-label="Today"
      all-day-label="All day"
      :format-title="formatTitle"
      :format-weekday="formatWeekday"
      :format-day="formatDay"
      :format-time="formatTime"
      @event-activate="noop"
    />
    <OnboardingChecklist
      title="Get started"
      progress-label="{completed} of {total} done"
      dismiss-label="Dismiss"
      :tasks="ONBOARDING"
    />
    <Section width="sm">
      <Prose>
        <h2>Release notes</h2>
        <p>Every block, <a href="#notes">in every framework</a>.</p>
      </Prose>
    </Section>
    <Footer tagline="A design system for four frameworks." :columns="COLUMNS" legal="© 2026">
      <template #brand>UI Organized</template>
    </Footer>
  </main>
  <CookieConsent
    title="Cookies"
    :categories="COOKIES"
    accept-label="Accept all"
    reject-label="Reject all"
    customize-label="Customize"
    save-label="Save choices"
    preferences-title="Cookie preferences"
  >
    <template #message>We use cookies to keep the site working.</template>
  </CookieConsent>
</template>
