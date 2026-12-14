import { Component } from "@angular/core";
import { UioButton } from "@ui-organized/angular";
import {
  UioAwards,
  UioBanner,
  UioBlogPosts,
  UioCallToAction,
  UioCallToActionActions,
  UioCareers,
  UioChangelog,
  UioCollectionHeader,
  UioComparisonTable,
  UioContact,
  UioContactDialog,
  UioContactDialogTrigger,
  UioContainer,
  UioCookieConsent,
  UioCookieConsentMessage,
  UioDetailHeader,
  UioDetailHeaderActions,
  UioEvents,
  UioFAQ,
  UioFeatureGrid,
  UioFeatureTabs,
  UioFeatureTabsItemMedia,
  UioFooter,
  UioFooterBrand,
  UioGallery,
  UioGrid,
  UioHeaderNav,
  UioHeaderNavActions,
  UioHeaderNavBrand,
  UioHero,
  UioHeroActions,
  UioIntegrations,
  UioLinkPage,
  UioLinkPageFooter,
  UioLocations,
  UioLocationsMap,
  UioLogoCloud,
  UioLogoCloudItemLogo,
  UioMetrics,
  UioPageLoader,
  UioPortfolio,
  UioPricing,
  UioProse,
  UioReviews,
  UioSection,
  UioSplitSection,
  UioSplitSectionMedia,
  UioStatusPage,
  UioTeam,
  UioTestimonials,
  UioTimeline,
  UioWizard,
  UioWizardStepContent,
  type AwardItem,
  type BannerCountdown,
  type BlockCategoryData,
  type BlockLink,
  type BlogPost,
  type CareersJob,
  type ChangelogRelease,
  type ComparisonGroup,
  type ComparisonPlan,
  type ConsentCategory,
  type ContactField,
  type ContactMethod,
  type ContactTopics,
  type DetailHeaderBreadcrumb,
  type DetailHeaderByline,
  type DetailHeaderMetaItem,
  type EventItem,
  type FAQItem,
  type FeatureItem,
  type FeatureTabsItem,
  type FooterColumn,
  type GalleryImage,
  type HeaderNavItem,
  type IntegrationItem,
  type IntegrationsFilter,
  type LinkPageItem,
  type LinkPageSocial,
  type Location,
  type LogoCloudItem,
  type MetricItem,
  type PortfolioFilter,
  type PortfolioItem,
  type PricingPeriod,
  type PricingTier,
  type Review,
  type ReviewSummary,
  type StatusPageAction,
  type TeamMember,
  type TestimonialItem,
  type TimelineItem,
  type WizardStep,
} from "@ui-organized/angular-blocks";

/**
 * The blocks as a consumer writes them: a Banner over a HeaderNav, a Hero, an
 * inverse Section holding a heading and a Grid, a bare Container between
 * sections, then a SplitSection, a FeatureGrid, FeatureTabs, Metrics, a
 * LogoCloud, Integrations, a Gallery, Pricing, Testimonials, Awards, a Team,
 * a Timeline, a ComparisonTable, an FAQ, Reviews, Locations, a Wizard, a
 * Contact form with a ContactDialog's trigger, a StatusPage, a CallToAction,
 * Prose, then the content pages' blocks (a CollectionHeader, BlogPosts, a
 * DetailHeader, a Portfolio, Careers, Events, a Changelog, a LinkPage and a
 * PageLoader), a Footer and a CookieConsent banner. The smoke gate renders the
 * production build and checks the classes,
 * `data-tone` and the styles.
 *
 * No icons or trends: the app registers no icon set, and the gate wants a
 * quiet console. The blocks' own checks, stars and menu button are glyphs,
 * which need none.
 */
@Component({
  selector: "app-root",
  standalone: true,
  imports: [
    UioButton,
    UioBanner,
    UioFeatureTabs,
    UioFeatureTabsItemMedia,
    UioIntegrations,
    UioGallery,
    UioAwards,
    UioTeam,
    UioTimeline,
    UioHeaderNav,
    UioHeaderNavBrand,
    UioHeaderNavActions,
    UioLogoCloud,
    UioLogoCloudItemLogo,
    UioPricing,
    UioTestimonials,
    UioComparisonTable,
    UioFAQ,
    UioSection,
    UioContainer,
    UioGrid,
    UioHero,
    UioHeroActions,
    UioSplitSection,
    UioSplitSectionMedia,
    UioFeatureGrid,
    UioMetrics,
    UioCallToAction,
    UioCallToActionActions,
    UioProse,
    UioFooter,
    UioFooterBrand,
    UioContact,
    UioContactDialog,
    UioContactDialogTrigger,
    UioLocations,
    UioLocationsMap,
    UioWizard,
    UioWizardStepContent,
    UioCookieConsent,
    UioCookieConsentMessage,
    UioStatusPage,
    UioReviews,
    UioCollectionHeader,
    UioDetailHeader,
    UioDetailHeaderActions,
    UioBlogPosts,
    UioPortfolio,
    UioCareers,
    UioEvents,
    UioChangelog,
    UioLinkPage,
    UioLinkPageFooter,
    UioPageLoader,
  ],
  template: `
    <div
      uioBanner
      tone="brand"
      title="New:"
      message="Seven more blocks."
      [action]="bannerAction"
      [dismissible]="true"
      [countdown]="countdown"
    ></div>
    <header uioHeaderNav [items]="navItems">
      <a uioHeaderNavBrand href="/">UI Organized</a>
      <ng-template uioHeaderNavActions><a uioButton href="/start">Get started</a></ng-template>
    </header>
    <section uioHero title="Ship the page" description="Seven blocks, one stylesheet.">
      <div uioHeroActions><a uioButton href="/start">Get started</a></div>
    </section>
    <section uioSection tone="inverse">
      <h2>Blocks smoke</h2>
      <div uioGrid>
        <div>First cell</div>
        <div>Second cell</div>
        <div>Third cell</div>
      </div>
    </section>
    <div uioContainer>
      <p>Content in a bare container.</p>
    </div>
    <section
      uioSplitSection
      eyebrow="Analytics"
      title="See every order as it happens"
      description="Orders, refunds and payouts update live."
      mediaPosition="start"
    >
      <div uioSplitSectionMedia>Product screenshot</div>
    </section>
    <section
      uioFeatureGrid
      title="Built for the whole team"
      variant="cards"
      [columns]="2"
      [items]="features"
    ></section>
    <section uioFeatureTabs title="One place for the team" [items]="featureTabs">
      <ng-template uioFeatureTabsItemMedia let-item
        ><span>{{ item.media }}</span></ng-template
      >
    </section>
    <section uioMetrics title="By the numbers" variant="cards" [items]="metrics"></section>
    <section uioLogoCloud title="Trusted by teams" [logos]="logos">
      <ng-template uioLogoCloudItemLogo let-item
        ><span>{{ item.name }}</span></ng-template
      >
    </section>
    <section
      uioIntegrations
      title="Works with your tools"
      variant="cards"
      [items]="integrations"
      [filter]="integrationsFilter"
      [search]="{}"
    ></section>
    <section uioGallery title="In the wild" [images]="images" [lightbox]="true"></section>
    <section uioPricing title="Pricing" [periods]="periods" [tiers]="tiers"></section>
    <section uioTestimonials title="What teams say" [items]="testimonials"></section>
    <section uioAwards title="Recognition" [items]="awards"></section>
    <section uioTeam title="The team" variant="cards" [members]="team"></section>
    <section uioTimeline title="The road so far" [items]="timeline" [reveal]="true"></section>
    <section uioComparisonTable title="Compare plans" [plans]="plans" [groups]="groups"></section>
    <section uioFAQ title="Questions" [items]="questions" [defaultOpen]="['free']"></section>
    <section
      uioReviews
      title="What customers say"
      summaryLabel="Based on 128 reviews"
      [summary]="reviewSummary"
      [reviews]="reviews"
    ></section>
    <section uioLocations title="Where to find us" [locations]="locations" [selectable]="true">
      <div uioLocationsMap>A map of both places</div>
    </section>
    <section
      uioWizard
      title="Set up your account"
      backLabel="Back"
      nextLabel="Continue"
      completeLabel="Finish"
      [steps]="wizardSteps"
    >
      <ng-template uioWizardStepContent let-step
        ><p>{{ step.title }} fields</p></ng-template
      >
    </section>
    <section
      uioContact
      title="Talk to the team"
      submitLabel="Send message"
      honeypot="website"
      [fields]="contactFields"
      [topics]="contactTopics"
      [methods]="contactMethods"
    ></section>
    <div uioContainer width="md">
      <button uioButton type="button" intent="secondary" [uioContactDialogTrigger]="contactDialog">
        Contact sales
      </button>
      <uio-contact-dialog
        #contactDialog="uioContactDialog"
        title="Contact sales"
        submitLabel="Send"
        [fields]="contactFields"
      />
    </div>
    <section
      uioStatusPage
      status="success"
      title="You are all set"
      description="We sent a receipt to your inbox."
      [headingLevel]="2"
      [actions]="statusActions"
    ></section>
    <section uioCallToAction title="Start today" variant="card" align="start">
      <div uioCallToActionActions><button uioButton type="button">Create an account</button></div>
    </section>
    <div uioContainer width="md">
      <div uioProse>
        <h2>About the blocks</h2>
        <p>Long-form copy, styled by the <a href="/docs">prose rules</a>.</p>
      </div>
    </div>
    <section
      uioCollectionHeader
      eyebrow="Blog"
      title="Notes from the team"
      description="What we shipped, and why."
      [headingLevel]="2"
      [categories]="postCategories"
      allLabel="All posts"
      [search]="{ label: 'Search posts' }"
    ></section>
    <section uioBlogPosts title="Latest posts" variant="featured" [posts]="posts"></section>
    <section
      uioDetailHeader
      title="Laying out a page from blocks"
      description="One stylesheet, sixteen sections."
      [headingLevel]="2"
      [breadcrumbs]="crumbs"
      [tags]="['Guides']"
      [byline]="byline"
      [meta]="facts"
    >
      <div uioDetailHeaderActions><a uioButton href="/blog/share">Share</a></div>
    </section>
    <section uioPortfolio title="Selected work" [items]="projects" [filter]="workFilter"></section>
    <section
      uioCareers
      title="Open roles"
      [jobs]="jobs"
      [departments]="departments"
      allLabel="All teams"
    ></section>
    <section uioEvents title="Upcoming events" [events]="events"></section>
    <section uioChangelog title="Changelog" [releases]="releases"></section>
    <div
      uioLinkPage
      name="UI Organized"
      description="Everything in one place."
      [fill]="false"
      [headingLevel]="2"
      [links]="pageLinks"
      [socials]="socials"
    >
      <span uioLinkPageFooter>Made with the blocks.</span>
    </div>
    <div uioPageLoader label="Loading the feed" [showLabel]="true"></div>
    <footer
      uioFooter
      legal="© 2026 UI Organized"
      [columns]="footerColumns"
      [legalLinks]="legalLinks"
    >
      <a uioFooterBrand href="/">UI Organized</a>
    </footer>
    <div
      uioCookieConsent
      title="Cookies"
      acceptLabel="Accept all"
      rejectLabel="Reject all"
      customizeLabel="Customize"
      saveLabel="Save choices"
      preferencesTitle="Cookie preferences"
      [categories]="consentCategories"
    >
      <span uioCookieConsentMessage>We use cookies to keep the site working.</span>
    </div>
  `,
})
export class App {
  protected readonly bannerAction: BlockLink = { label: "See them", href: "/blocks" };

  /** Far enough off that the build's output doesn't depend on when it runs. */
  protected readonly countdown: BannerCountdown = {
    to: "2999-01-01T00:00:00Z",
    parts: ["days", "hours"],
  };

  protected readonly featureTabs: FeatureTabsItem[] = [
    {
      id: "reports",
      label: "Reports",
      title: "Numbers you can act on",
      description: "Totals by day, week or month.",
      action: { label: "See a report", href: "/reports" },
      media: "Reports chart",
    },
    { id: "tasks", label: "Tasks", description: "One list for everyone.", media: "Task list" },
  ];

  protected readonly integrations: IntegrationItem[] = [
    {
      name: "Email",
      description: "A summary on your schedule.",
      categories: ["messages"],
      action: { label: "Set up email", href: "/email" },
    },
    { name: "Calendar", description: "Due dates where you plan.", categories: ["planning"] },
  ];

  protected readonly integrationsFilter: IntegrationsFilter = {
    allLabel: "All",
    categories: [
      { id: "messages", label: "Messages" },
      { id: "planning", label: "Planning" },
    ],
  };

  protected readonly images: GalleryImage[] = ["f2d7c6", "cfe1ee", "d5e8d4"].map((fill, index) => ({
    src: `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 3'%3E%3Crect width='4' height='3' fill='%23${fill}'/%3E%3C/svg%3E`,
    alt: `Sample ${index + 1}`,
    caption: `Caption ${index + 1}`,
    width: 400,
    height: 300,
  }));

  protected readonly awards: AwardItem[] = [
    { title: "Best developer tool", issuer: "Product Awards", year: "2025", href: "/awards" },
    { title: "Design of the year", issuer: "Interface Prize", year: "2024" },
  ];

  protected readonly team: TeamMember[] = [
    {
      name: "Rowan Hale",
      role: "Design lead",
      bio: "Draws the system before anyone builds it.",
      links: [{ label: "Rowan's site", href: "/rowan" }],
    },
    { name: "Iris Okafor", role: "Engineer" },
  ];

  protected readonly timeline: TimelineItem[] = [
    {
      date: "March 2022",
      dateTime: "2022-03",
      title: "First release",
      description: "Twelve components.",
    },
    { date: "Today", title: "Blocks" },
  ];

  protected readonly features: FeatureItem[] = [
    {
      title: "Live totals",
      description: "Orders and payouts update as they happen.",
      action: { label: "How totals work", href: "/how" },
    },
    { title: "Alerts", description: "A message when a payout fails." },
  ];

  protected readonly metrics: MetricItem[] = [
    { label: "Teams", value: "12,400", description: "since last year" },
    { label: "Uptime", value: "99.98%" },
    { label: "Reply time", value: "4 min" },
  ];

  protected readonly footerColumns: FooterColumn[] = [
    {
      title: "Product",
      links: [
        { label: "Features", href: "/features" },
        { label: "Pricing", href: "/pricing", current: true },
      ],
    },
    { title: "Company", links: [{ label: "About", href: "/about" }] },
  ];

  protected readonly legalLinks: BlockLink[] = [{ label: "Privacy", href: "/privacy" }];

  protected readonly navItems: HeaderNavItem[] = [
    {
      label: "Product",
      links: [
        { label: "Reports", href: "/reports", description: "Charts of every metric." },
        { label: "Alerts", href: "/alerts" },
      ],
    },
    { label: "Pricing", href: "/pricing", current: true },
  ];

  protected readonly logos: LogoCloudItem[] = ["Ottermill", "Tidewell", "Larkspur"].map((name) => ({
    name,
  }));

  protected readonly periods: PricingPeriod[] = [
    { id: "month", label: "Monthly" },
    { id: "year", label: "Yearly", badge: "Save 20%" },
  ];

  protected readonly tiers: PricingTier[] = [
    {
      id: "starter",
      name: "Starter",
      price: { amount: "$0" },
      features: ["One shop"],
      action: { label: "Start free", href: "/start" },
    },
    {
      id: "growth",
      name: "Growth",
      highlighted: true,
      price: {
        month: { amount: "$24", unit: "/ month" },
        year: { amount: "$19", unit: "/ month" },
      },
      features: ["Five shops", "Hourly exports"],
      action: { label: "Choose Growth", href: "/growth" },
    },
  ];

  protected readonly testimonials: TestimonialItem[] = [
    { quote: "Nobody rebuilt a button.", author: { name: "Rowan Hale" }, rating: 5 },
    { quote: "Our handoffs got quieter.", author: { name: "Iris Okafor" }, rating: 4 },
  ];

  protected readonly plans: ComparisonPlan[] = [
    { id: "starter", name: "Starter" },
    { id: "team", name: "Team", highlighted: true },
  ];

  protected readonly groups: ComparisonGroup[] = [
    {
      id: "basics",
      features: [
        { id: "projects", label: "Projects", values: { starter: "3", team: "Unlimited" } },
        { id: "sso", label: "Single sign-on", values: { starter: false, team: true } },
      ],
    },
  ];

  protected readonly questions: FAQItem[] = [
    { id: "free", question: "Is there a free plan?", answer: "Yes, with no time limit." },
    { id: "cancel", question: "How do I cancel?", answer: "From Settings, then Billing." },
  ];

  protected readonly reviewSummary: ReviewSummary = {
    average: 4.6,
    count: 128,
    distribution: [86, 28, 9, 3, 2],
  };

  protected readonly reviews: Review[] = [
    {
      id: "rowan",
      author: { name: "Rowan Hale", description: "Design lead" },
      rating: 5,
      title: "Fits our theme without a fight",
      body: "We changed the tokens once and every component followed.",
      date: "4 March 2026",
      dateTime: "2026-03-04",
      badge: "Verified",
    },
    { id: "iris", author: { name: "Iris Okafor" }, rating: 4.5, body: "Set up in an afternoon." },
  ];

  protected readonly locations: Location[] = [
    {
      id: "harbour",
      name: "Harbour studio",
      address: ["12 Quay Street", "Northport NP1 4AB"],
      details: [
        { label: "Hours", value: "Mon to Fri, 9:00 to 18:00" },
        { label: "Phone", value: "+1 555 010 0142", href: "tel:+15550100142" },
      ],
      action: { label: "Get directions", href: "/directions/harbour" },
    },
    { id: "old-town", name: "Old Town office", address: ["48 Lantern Lane"] },
  ];

  protected readonly wizardSteps: WizardStep[] = [
    { id: "account", title: "Account" },
    { id: "profile", title: "Profile", description: "Tell us who you are.", optional: true },
    { id: "review", title: "Review" },
  ];

  protected readonly contactFields: ContactField[] = [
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
    { name: "message", label: "Message", type: "textarea", required: true },
  ];

  protected readonly contactTopics: ContactTopics = {
    label: "What is this about?",
    options: [
      { value: "sales", label: "Sales" },
      { value: "support", label: "Support" },
    ],
  };

  protected readonly contactMethods: ContactMethod[] = [
    {
      id: "email",
      title: "Email",
      description: "We reply within one working day.",
      action: { label: "hello@example.com", href: "mailto:hello@example.com" },
    },
    { id: "post", title: "Post", description: "12 Quay Street, Northport" },
  ];

  protected readonly statusActions: StatusPageAction[] = [
    { label: "Go to the dashboard", href: "/app" },
    { label: "Read the docs", href: "/docs", intent: "link" },
  ];

  protected readonly postCategories: BlockCategoryData[] = [
    { id: "releases", label: "Releases" },
    { id: "guides", label: "Guides" },
  ];

  protected readonly posts: BlogPost[] = [
    {
      id: "march",
      title: "What shipped in March",
      href: "/blog/march",
      excerpt: "Charts in every library, and a quieter table.",
      tags: ["Releases"],
      author: { name: "Ines Duarte", description: "Design engineer" },
      date: "3 March 2026",
      dateTime: "2026-03-03",
      detail: "6 min read",
    },
    { id: "planning", title: "Planning in the open", href: "/blog/planning", date: "1 March 2026" },
  ];

  protected readonly crumbs: DetailHeaderBreadcrumb[] = [
    { label: "Home", href: "/" },
    { label: "Blog", href: "/blog" },
    { label: "Laying out a page" },
  ];

  protected readonly byline: DetailHeaderByline = {
    author: { name: "Ines Duarte", description: "Design engineer" },
    date: "3 March 2026",
    dateTime: "2026-03-03",
    detail: "6 min read",
  };

  protected readonly facts: DetailHeaderMetaItem[] = [
    { label: "Series", value: "Building pages", href: "/blog/series/pages" },
    { label: "Updated", value: "March 2026" },
  ];

  protected readonly workFilter: PortfolioFilter = {
    allLabel: "All work",
    categories: [
      { id: "brand", label: "Brand" },
      { id: "web", label: "Web" },
    ],
  };

  protected readonly projects: PortfolioItem[] = [
    {
      id: "ottermill",
      title: "Ottermill",
      href: "/work/ottermill",
      description: "A booking flow, rebuilt.",
      image: { src: "/ottermill.png", alt: "", width: 800, height: 600 },
      categories: ["web"],
      tags: ["2026"],
    },
    {
      id: "kiln",
      title: "Kiln",
      image: { src: "/kiln.png", alt: "", width: 800, height: 600 },
      categories: ["brand"],
    },
  ];

  protected readonly departments: BlockCategoryData[] = [
    { id: "design", label: "Design" },
    { id: "engineering", label: "Engineering" },
  ];

  protected readonly jobs: CareersJob[] = [
    {
      id: "designer",
      title: "Product designer",
      href: "/careers/designer",
      department: "design",
      location: "Lisbon",
      type: "Full-time",
      tags: ["New"],
    },
    { id: "frontend", title: "Frontend engineer", department: "engineering", location: "Remote" },
  ];

  protected readonly events: EventItem[] = [
    {
      id: "systems",
      title: "Systems day",
      href: "/events/systems",
      day: "14",
      month: "Mar",
      date: "14 March 2026, 18:00",
      dateTime: "2026-03-14T18:00",
      location: "Lisbon studio",
      action: { label: "Register", href: "/events/systems/register" },
    },
    { id: "hours", title: "Office hours", day: "2", month: "Apr", date: "2 April 2026" },
  ];

  protected readonly releases: ChangelogRelease[] = [
    {
      version: "6.4.0",
      date: "12 December 2026",
      dateTime: "2026-12-12",
      title: "Every chart",
      badge: "Latest",
      changes: [
        { type: "added", text: "Radar chart", href: "/changes/136" },
        { type: "fixed", text: "Legend spacing" },
      ],
    },
    { version: "6.3.0", summary: "Theme modes." },
  ];

  protected readonly pageLinks: LinkPageItem[] = [
    {
      id: "docs",
      label: "Read the docs",
      href: "/docs",
      description: "Start here",
      featured: true,
    },
    { id: "blog", label: "Blog", href: "/blog" },
  ];

  protected readonly socials: LinkPageSocial[] = [
    { label: "Email", href: "mailto:hello@example.com" },
  ];

  protected readonly consentCategories: ConsentCategory[] = [
    { id: "necessary", label: "Necessary", required: true },
    { id: "analytics", label: "Analytics", description: "Count visits, with no names attached." },
  ];
}
