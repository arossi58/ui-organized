import { Component } from "@angular/core";
import { UioButton } from "@ui-organized/angular";
import {
  UioCallToAction,
  UioCallToActionActions,
  UioComparisonTable,
  UioContainer,
  UioFAQ,
  UioFeatureGrid,
  UioFooter,
  UioFooterBrand,
  UioGrid,
  UioHeaderNav,
  UioHeaderNavActions,
  UioHeaderNavBrand,
  UioHero,
  UioHeroActions,
  UioLogoCloud,
  UioLogoCloudItemLogo,
  UioMetrics,
  UioPricing,
  UioProse,
  UioSection,
  UioSplitSection,
  UioSplitSectionMedia,
  UioTestimonials,
  type BlockLink,
  type ComparisonGroup,
  type ComparisonPlan,
  type FAQItem,
  type FeatureItem,
  type FooterColumn,
  type HeaderNavItem,
  type LogoCloudItem,
  type MetricItem,
  type PricingPeriod,
  type PricingTier,
  type TestimonialItem,
} from "@ui-organized/angular-blocks";

/**
 * The blocks as a consumer writes them: a HeaderNav, a Hero, an inverse
 * Section holding a heading and a Grid, a bare Container between sections,
 * then a SplitSection, a FeatureGrid, Metrics, a LogoCloud, Pricing,
 * Testimonials, a ComparisonTable, an FAQ, a CallToAction, Prose and a
 * Footer. The smoke gate renders the production build and checks the classes,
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
  ],
  template: `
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
    <section uioMetrics title="By the numbers" variant="cards" [items]="metrics"></section>
    <section uioLogoCloud title="Trusted by teams" [logos]="logos">
      <ng-template uioLogoCloudItemLogo let-item
        ><span>{{ item.name }}</span></ng-template
      >
    </section>
    <section uioPricing title="Pricing" [periods]="periods" [tiers]="tiers"></section>
    <section uioTestimonials title="What teams say" [items]="testimonials"></section>
    <section uioComparisonTable title="Compare plans" [plans]="plans" [groups]="groups"></section>
    <section uioFAQ title="Questions" [items]="questions" [defaultOpen]="['free']"></section>
    <section uioCallToAction title="Start today" variant="card" align="start">
      <div uioCallToActionActions><button uioButton type="button">Create an account</button></div>
    </section>
    <div uioContainer width="md">
      <div uioProse>
        <h2>About the blocks</h2>
        <p>Long-form copy, styled by the <a href="/docs">prose rules</a>.</p>
      </div>
    </div>
    <footer
      uioFooter
      legal="© 2026 UI Organized"
      [columns]="footerColumns"
      [legalLinks]="legalLinks"
    >
      <a uioFooterBrand href="/">UI Organized</a>
    </footer>
  `,
})
export class App {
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
}
