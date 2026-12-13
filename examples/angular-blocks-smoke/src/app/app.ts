import { Component } from "@angular/core";
import { UioButton } from "@ui-organized/angular";
import {
  UioCallToAction,
  UioCallToActionActions,
  UioContainer,
  UioFeatureGrid,
  UioFooter,
  UioFooterBrand,
  UioGrid,
  UioHero,
  UioHeroActions,
  UioMetrics,
  UioProse,
  UioSection,
  UioSplitSection,
  UioSplitSectionMedia,
  type BlockLink,
  type FeatureItem,
  type FooterColumn,
  type MetricItem,
} from "@ui-organized/angular-blocks";

/**
 * The blocks as a consumer writes them: a Hero, an inverse Section holding a
 * heading and a Grid, a bare Container between sections, then a SplitSection,
 * a FeatureGrid, Metrics, a CallToAction, Prose and a Footer. The smoke gate
 * renders the production build and checks the classes, `data-tone` and the
 * styles.
 *
 * No icons or trends: the app registers no icon set, and the gate wants a
 * quiet console.
 */
@Component({
  selector: "app-root",
  standalone: true,
  imports: [
    UioButton,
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
}
