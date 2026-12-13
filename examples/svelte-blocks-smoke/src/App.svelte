<script lang="ts">
  import { Button, IconProvider, type IconSet } from "@ui-organized/svelte";
  import {
    Awards,
    Banner,
    CallToAction,
    ComparisonTable,
    Contact,
    ContactDialog,
    Container,
    CookieConsent,
    FAQ,
    FeatureGrid,
    FeatureTabs,
    Footer,
    Gallery,
    Grid,
    HeaderNav,
    Hero,
    Integrations,
    Locations,
    LogoCloud,
    Metrics,
    Pricing,
    Prose,
    Reviews,
    Section,
    SplitSection,
    StatusPage,
    Team,
    Testimonials,
    Timeline,
    Wizard,
  } from "@ui-organized/svelte-blocks";
  import Spark from "./Spark.svelte";

  const CELLS = ["Plan", "Build", "Ship"];

  // The interactive blocks draw the components' own glyphs (Pricing's checks,
  // Testimonials' stars, ComparisonTable's marks, HeaderNav's menu button,
  // Banner's dismiss, Integrations' search, Gallery's arrows, Contact's select,
  // StatusPage's not-found mark)
  // from an icon set. This app installs no icon library, so it passes a set of
  // its own, the provider's documented route, with Spark standing in for each.
  // A glyph a set leaves out renders nothing, silently.
  const ICONS: IconSet = {
    library: "lucide",
    outline: {
      check: Spark,
      minus: Spark,
      star: Spark,
      menu: Spark,
      close: Spark,
      search: Spark,
      "chevron-down": Spark,
      "chevron-left": Spark,
      "chevron-right": Spark,
    },
    svgProps: (size) => ({ size }),
  };
</script>

<IconProvider icons={ICONS}>
  <HeaderNav
    items={[
      { label: "Product", links: [{ label: "Reports", href: "/reports" }] },
      { label: "Pricing", href: "/pricing", current: true },
    ]}
  >
    {#snippet brand()}<a href="/">Blocks</a>{/snippet}
    {#snippet actions()}<Button href="/signup">Sign up</Button>{/snippet}
  </HeaderNav>
  <main>
    <Hero title="Ship the page" description="Sections that follow your theme.">
      {#snippet actions()}<Button>Get started</Button>{/snippet}
      {#snippet media()}<img src="/screen.png" alt="The product" width="1600" height="900" />{/snippet}
    </Hero>
    <LogoCloud
      variant="marquee"
      align="start"
      title="Used by"
      logos={["Ottermill", "Quillworks", "Tidewell"].map((name) => ({ name }))}
    >
      {#snippet itemLogo()}<svg viewBox="0 0 96 32" width="96" height="32"></svg>{/snippet}
    </LogoCloud>
    <FeatureGrid
      variant="cards"
      title="Why it helps"
      items={[
        {
          title: "Fast",
          description: "Ships today.",
          icon: Spark,
          action: { label: "How", href: "/how" },
        },
        { title: "Themed", description: "Follows your tokens.", media: "/themes.png" },
      ]}
    >
      {#snippet itemMedia(item)}<img src={String(item.media)} alt="" width="640" height="360" />{/snippet}
    </FeatureGrid>
    <!-- No `trend`: its arrow is a glyph from an icon set, and this app registers none. -->
    <Metrics
      variant="cards"
      title="By the numbers"
      items={[
        { label: "Teams", value: "12,400", delta: "+18%", description: "this year" },
        { label: "Uptime", value: "99.98%" },
        { label: "Countries", value: "140" },
      ]}
    />
    <Section tone="inverse" aria-labelledby="smoke-title">
      <h2 id="smoke-title">Blocks smoke</h2>
      <Grid>
        {#each CELLS as cell (cell)}
          <div>{cell}</div>
        {/each}
      </Grid>
    </Section>
    <SplitSection mediaPosition="start" title="See every order">
      {#snippet actions()}<Button>Start</Button>{/snippet}
      {#snippet media()}<img src="/screen.png" alt="The orders screen" width="1200" height="900" />{/snippet}
    </SplitSection>
    <Pricing
      title="Plans"
      periods={[
        { id: "month", label: "Monthly" },
        { id: "year", label: "Yearly", badge: "Save 20%" },
      ]}
      tiers={[
        {
          id: "free",
          name: "Free",
          price: { amount: "$0" },
          features: ["One project"],
          action: { label: "Start free", href: "/signup" },
        },
        {
          id: "pro",
          name: "Pro",
          highlighted: true,
          price: { month: { amount: "$10" }, year: { amount: "$8" } },
          features: ["Ten projects", "Exports"],
          action: { label: "Choose Pro", href: "/signup?plan=pro" },
        },
      ]}
    />
    <CallToAction variant="card" align="start" title="Start today">
      {#snippet actions()}<Button>Create an account</Button>{/snippet}
    </CallToAction>
    <FAQ
      layout="split"
      title="Questions"
      defaultOpen={["trial"]}
      items={[
        { id: "trial", question: "Is there a trial?", answer: "Thirty days." },
        { id: "cancel", question: "Can I cancel?", answer: "At any time." },
      ]}
    />
    <Testimonials
      variant="carousel"
      perSlide={2}
      title="What teams say"
      label="Customer reviews"
      items={[
        {
          quote: "We shipped a month early.",
          author: { name: "Rowan Hale", description: "Design lead, Ottermill" },
          rating: 5,
        },
        {
          quote: "Our handoffs got quieter.",
          author: { name: "Iris Okafor", description: "Engineer, Tidewell" },
          rating: 4,
        },
        {
          quote: "Dark mode took an afternoon.",
          author: { name: "Sam Whitby", description: "Founder, Larkspur" },
          rating: 5,
        },
      ]}
    />
    <ComparisonTable
      title="Compare plans"
      plans={[
        { id: "free", name: "Free" },
        {
          id: "pro",
          name: "Pro",
          highlighted: true,
          action: { label: "Choose Pro", href: "/signup?plan=pro" },
        },
      ]}
      groups={[
        {
          id: "all",
          features: [
            { id: "projects", label: "Projects", values: { free: "1", pro: "10" } },
            { id: "exports", label: "Exports", values: { free: false, pro: true } },
          ],
        },
      ]}
    />
    <Section width="sm">
      <Prose size="lg" as="article">
        <h2>Release notes</h2>
        <p>Lead with what changed. <a href="/guide">The upgrade guide</a> has the rest.</p>
        <ul>
          <li>What changed</li>
          <li>Who it affects</li>
        </ul>
      </Prose>
    </Section>
    <Container>
      <p>A bare Container between sections.</p>
    </Container>
    <FeatureTabs
      title="How it works"
      defaultValue="build"
      items={[
        { id: "plan", label: "Plan", description: "Sketch the page.", media: "/plan.png" },
        {
          id: "build",
          label: "Build",
          icon: Spark,
          title: "Build it from blocks",
          description: "Each one follows your theme.",
          media: "/build.png",
          action: { label: "Read the guide", href: "/guide" },
        },
      ]}
    >
      {#snippet itemMedia(item)}<img src={String(item.media)} alt="" width="960" height="720" />{/snippet}
    </FeatureTabs>
    <Team
      variant="cards"
      title="The team"
      members={[
        {
          name: "Rowan Hale",
          role: "Design lead",
          bio: "Draws the blocks.",
          links: [{ label: "Rowan on GitHub", href: "https://github.com/rowan", icon: Spark }],
        },
        { name: "Iris Okafor", role: "Engineer" },
      ]}
    >
      {#snippet invite()}<Button href="/careers">Join us</Button>{/snippet}
    </Team>
    <Timeline
      title="Our story"
      reveal
      items={[
        { date: "2024", dateTime: "2024", title: "Founded", description: "Two people, one page." },
        { date: "2025", title: "Themes", icon: Spark, media: "/themes.png" },
        { date: "Today", title: "Blocks" },
      ]}
    >
      {#snippet itemMedia(item)}<img src={String(item.media)} alt="" width="640" height="360" />{/snippet}
    </Timeline>
    <Gallery
      title="In the wild"
      lightbox
      images={[
        { src: "/one.jpg", alt: "A pricing page", caption: "Pricing", width: 1600, height: 1200 },
        { src: "/two.jpg", alt: "A launch page", width: 1600, height: 1200 },
      ]}
    />
    <Awards
      title="Recognised"
      items={[
        { title: "Best in class", issuer: "Design Weekly", year: "2025", href: "/awards", logo: 1 },
        { title: "Editor's pick", issuer: "The Stack" },
      ]}
    >
      {#snippet itemLogo()}<svg viewBox="0 0 48 48" width="48" height="48"></svg>{/snippet}
    </Awards>
    <Integrations
      title="Works with your tools"
      filter={{
        allLabel: "All",
        categories: [
          { id: "chat", label: "Chat" },
          { id: "code", label: "Code" },
        ],
      }}
      search={{ label: "Search integrations", placeholder: "Search" }}
      items={[
        {
          name: "Pingboard",
          description: "Updates where you talk.",
          categories: ["chat"],
          icon: Spark,
          action: { label: "Connect", href: "/integrations/pingboard" },
        },
        { name: "Forge", description: "Deploys from a branch.", categories: ["code"] },
      ]}
    >
      {#snippet noResults()}<p>Nothing matches.</p>{/snippet}
    </Integrations>
    <Contact
      layout="split"
      title="Talk to us"
      description="We answer within a day."
      fields={[
        { name: "name", label: "Name", required: true, width: "half" },
        { name: "email", label: "Email", type: "email", required: true, width: "half" },
        { name: "message", label: "Message", type: "textarea", required: true },
      ]}
      topics={{
        label: "Topic",
        options: [
          { value: "sales", label: "Sales" },
          { value: "support", label: "Support" },
        ],
      }}
      methods={[
        {
          title: "Email",
          description: "For anything that can wait a day.",
          action: { label: "hello@example.com", href: "mailto:hello@example.com" },
        },
      ]}
      submitLabel="Send"
      onContactSubmit={() => {}}
    >
      {#snippet note()}<p>We never share your address.</p>{/snippet}
    </Contact>
    <ContactDialog
      title="Book a demo"
      fields={[{ name: "email", label: "Email", type: "email", required: true }]}
      submitLabel="Book"
      onContactSubmit={() => {}}
    >
      {#snippet trigger(attrs)}<Button {...attrs()}>Book a demo</Button>{/snippet}
    </ContactDialog>
    <Locations
      title="Where we are"
      selectable
      defaultSelected="harbour"
      locations={[
        {
          id: "harbour",
          name: "Harbour studio",
          address: ["12 Quay Street", "Portside"],
          details: [{ label: "Phone", value: "555 0100", href: "tel:5550100" }],
          action: { label: "Directions", href: "/directions/harbour" },
        },
        { id: "old-town", name: "Old Town office", address: ["4 Mill Lane"] },
      ]}
    >
      {#snippet map()}<div>A map of both places</div>{/snippet}
    </Locations>
    <Wizard
      title="Set up your workspace"
      label="Setup steps"
      steps={[
        { id: "name", title: "Name it", description: "What should we call it?" },
        { id: "team", title: "Invite the team", optional: true },
        { id: "done", title: "Finish" },
      ]}
      backLabel="Back"
      nextLabel="Next"
      completeLabel="Finish"
      onWizardComplete={() => {}}
    >
      {#snippet stepContent(step)}<p>Step: {step.title}</p>{/snippet}
    </Wizard>
    <Reviews
      title="Rated by customers"
      summary={{ average: 4.5, count: 3 }}
      reviews={[
        {
          id: "one",
          rating: 5,
          title: "Quiet handoffs",
          body: "The blocks follow our theme.",
          author: { name: "Rowan Hale" },
          date: "March 2026",
          badge: "Verified",
        },
        { id: "two", rating: 4, body: "Shipped a month early.", author: { name: "Iris Okafor" } },
        { id: "three", rating: 5, body: "Dark mode in an afternoon.", author: { name: "Sam Whitby" } },
      ]}
    />
    <StatusPage
      status="not-found"
      title="This page has moved"
      description="The link you followed is out of date."
      actions={[
        { label: "Go home", href: "/" },
        { label: "Contact support", href: "/support", intent: "secondary" },
      ]}
    />
    <Banner
      variant="card"
      tone="brand"
      title="Launch week"
      message="Blocks for four frameworks."
      action={{ label: "See what's new", href: "/changelog" }}
      countdown={{ to: "2030-01-01T00:00:00Z" }}
      dismissible
    />
  </main>
  <Footer
    tagline="Sections for marketing pages."
    columns={[
      { title: "Product", links: [{ label: "Pricing", href: "/pricing", current: true }] },
      { title: "Company", links: [{ label: "About", href: "/about" }] },
    ]}
    legal="© 2026"
    legalLinks={[{ label: "Privacy", href: "/privacy" }]}
  >
    {#snippet brand()}<strong>Blocks</strong>{/snippet}
  </Footer>
  <CookieConsent
    title="Cookies"
    acceptLabel="Accept all"
    rejectLabel="Reject all"
    customizeLabel="Choose"
    saveLabel="Save choices"
    preferencesTitle="Cookie choices"
    categories={[
      { id: "necessary", label: "Necessary", description: "Keeps you signed in.", required: true },
      { id: "analytics", label: "Analytics", description: "Counts visits." },
    ]}
    onConsentChange={() => {}}
  >
    {#snippet message()}We use cookies to keep the site working. <a href="/privacy">Privacy</a>{/snippet}
  </CookieConsent>
</IconProvider>
