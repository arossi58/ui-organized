<script lang="ts">
  import { Button, IconProvider, type IconSet } from "@ui-organized/svelte";
  import {
    ActivityFeed,
    AuthForm,
    Awards,
    Banner,
    BillingOverview,
    BlogPosts,
    CallToAction,
    Careers,
    Cart,
    CategoryFilters,
    Changelog,
    ChatPanel,
    Checkout,
    CollectionHeader,
    CommentThread,
    ComparisonTable,
    Contact,
    ContactDialog,
    Container,
    CookieConsent,
    DashboardPanel,
    DetailHeader,
    EventCalendar,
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
    KanbanBoard,
    LinkPage,
    Locations,
    LogoCloud,
    Metrics,
    OnboardingChecklist,
    PageLoader,
    Portfolio,
    Pricing,
    ProductCard,
    ProductGrid,
    ProductHeader,
    ProfileHeader,
    Prose,
    ResourcePage,
    Reviews,
    Section,
    ServiceStatus,
    SettingsSection,
    SplitSection,
    StatusPage,
    Team,
    Testimonials,
    Timeline,
    TodoList,
    Wizard,
  } from "@ui-organized/svelte-blocks";
  import Spark from "./Spark.svelte";

  const CELLS = ["Plan", "Build", "Ship"];

  // Wave 6's app blocks. An EventCalendar's page formats every date; this one
  // writes ISO dates as they are, which is all a smoke build needs.
  const ISO = {
    formatTitle: (range: { start: string; end: string }) => `${range.start} to ${range.end}`,
    formatDay: (date: string) => date,
    formatWeekday: (date: string) => date,
    formatTime: (time: string) => time,
  };
  const VINNY = { name: "Vinny Rossi" };
  let todos = $state([
    { id: "milk", label: "Buy milk" },
    { id: "dog", label: "Walk the dog", completed: true },
  ]);

  const PRODUCTS = [
    {
      id: "meadow",
      title: "Meadow print",
      href: "/prints/meadow",
      description: "A3, unframed",
      image: { src: "/meadow.png", alt: "", width: 800, height: 800 },
      price: { amount: "$24.00", compareAt: "$30.00" },
      rating: { value: 4.5, count: 12 },
      badges: [{ label: "Sale" }],
    },
    { id: "coast", title: "Coast print", price: { amount: "$68.00" }, unavailable: true },
  ];
  const LINES = [
    {
      id: "meadow",
      title: "Meadow print",
      href: "/prints/meadow",
      price: { amount: "$24.00" },
      quantity: 2,
      total: "$48.00",
    },
    { id: "coast", title: "Coast print", price: { amount: "$68.00" }, quantity: 1 },
  ];
  const SUMMARY = {
    rows: [{ label: "Subtotal", value: "$116.00" }],
    total: { label: "Total", value: "$116.00" },
  };

  // The interactive blocks draw the components' own glyphs (Pricing's checks,
  // Testimonials' stars, ComparisonTable's marks, HeaderNav's menu button,
  // Banner's dismiss, Integrations' search, Gallery's arrows, Contact's select,
  // StatusPage's not-found mark, CollectionHeader's search, Careers' select,
  // Changelog's change links, the commerce blocks' steppers, chips and remove
  // buttons)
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
      "arrow-up": Spark,
      plus: Spark,
      trash: Spark,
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
          name: "Vinny Rossi",
          role: "Design lead",
          bio: "Draws the blocks.",
          links: [{ label: "Vinny on GitHub", href: "https://github.com/vinny", icon: Spark }],
        },
        { name: "Silvio Dante", role: "Engineer" },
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
          author: { name: "Vinny Rossi" },
          date: "March 2026",
          badge: "Verified",
        },
        { id: "two", rating: 4, body: "Shipped a month early.", author: { name: "Silvio Dante" } },
        { id: "three", rating: 5, body: "Dark mode in an afternoon.", author: { name: "Tony Soprano" } },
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
    <CollectionHeader
      title="Notes from the team"
      headingLevel={2}
      categories={[
        { id: "guides", label: "Guides" },
        { id: "news", label: "News" },
      ]}
      allLabel="All"
      search={{ placeholder: "Search posts" }}
      onCategoryChange={() => {}}
      onQueryChange={() => {}}
    >
      {#snippet featured()}<p>The post we would read first.</p>{/snippet}
    </CollectionHeader>
    <BlogPosts
      variant="featured"
      title="Latest posts"
      posts={[
        {
          title: "Laying out a page",
          href: "/blog/layout",
          excerpt: "Why every block steps the same way.",
          image: { src: "/layout.png", alt: "", width: 800, height: 450 },
          tags: ["Guide"],
          author: { name: "Vinny Rossi" },
          date: "3 March 2026",
          dateTime: "2026-03-03",
          detail: "6 min read",
        },
        { title: "Release notes", href: "/blog/releases", date: "1 March 2026" },
      ]}
    />
    <DetailHeader
      layout="split"
      headingLevel={2}
      title="Laying out a page"
      description="Why every block steps the same way."
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Journal", href: "/blog" },
        { label: "Laying out a page", href: "/blog/layout" },
      ]}
      tags={["Guide"]}
      byline={{ author: { name: "Vinny Rossi" }, date: "3 March 2026", dateTime: "2026-03-03" }}
      meta={[
        { label: "Client", value: "Ottermill", href: "/work/ottermill" },
        { label: "Year", value: "2026" },
      ]}
      countdown={{ to: "2030-01-01T00:00:00Z" }}
    >
      {#snippet actions()}<Button>Register</Button>{/snippet}
      {#snippet media()}<img src="/cover.png" alt="" width="1600" height="900" />{/snippet}
    </DetailHeader>
    <Portfolio
      title="Selected work"
      filter={{
        allLabel: "All work",
        categories: [
          { id: "brand", label: "Brand" },
          { id: "product", label: "Product" },
        ],
      }}
      items={[
        {
          title: "Ottermill",
          href: "/work/ottermill",
          description: "A new identity.",
          image: { src: "/ottermill.png", alt: "", width: 800, height: 600 },
          categories: ["brand"],
          tags: ["2026"],
        },
        {
          title: "Quillworks",
          image: { src: "/quillworks.png", alt: "", width: 800, height: 600 },
          categories: ["product"],
        },
      ]}
    >
      {#snippet noResults()}<p>Nothing in this category yet.</p>{/snippet}
    </Portfolio>
    <Careers
      title="Open roles"
      filter="select"
      allLabel="All departments"
      departments={[
        { id: "design", label: "Design" },
        { id: "engineering", label: "Engineering" },
      ]}
      jobs={[
        {
          title: "Product designer",
          href: "/careers/designer",
          department: "design",
          location: "Lisbon",
          type: "Full-time",
          tags: ["New"],
        },
        { title: "Frontend engineer", href: "/careers/frontend", department: "engineering" },
      ]}
    >
      {#snippet noJobs()}<p>No openings right now.</p>{/snippet}
    </Careers>
    <Events
      variant="cards"
      title="Coming up"
      events={[
        {
          title: "Office hours",
          href: "/events/office-hours",
          day: "14",
          month: "Mar",
          date: "14 March 2026, 18:00",
          dateTime: "2026-03-14T18:00",
          location: "Online",
          action: { label: "Register", href: "/events/office-hours/register" },
        },
        { title: "Meetup", day: "2", month: "Apr", date: "2 April 2026" },
      ]}
    />
    <Changelog
      title="Changelog"
      releases={[
        {
          version: "6.4.0",
          date: "3 March 2026",
          dateTime: "2026-03-03",
          badge: "Latest",
          changes: [
            { type: "added", text: "Radar chart.", href: "/pull/136" },
            { type: "fixed", text: "Tabs keep their indicator." },
          ],
        },
        { version: "6.3.0", date: "9 February 2026" },
      ]}
    />
    <LinkPage
      fill={false}
      headingLevel={2}
      name="Vinny Rossi"
      description="Design lead"
      links={[
        { label: "Read the docs", href: "/docs", featured: true },
        { label: "Theme Builder", href: "/builder", description: "Pick a colour", icon: Spark },
      ]}
      socials={[
        { label: "Email", href: "mailto:hello@example.com", icon: Spark },
        { label: "Newsletter", href: "/newsletter" },
      ]}
    />
    <PageLoader label="Loading the dashboard" showLabel>
      <p>The dashboard.</p>
    </PageLoader>
    <Banner
      variant="card"
      tone="brand"
      title="Launch week"
      message="Blocks for four frameworks."
      action={{ label: "See what's new", href: "/changelog" }}
      countdown={{ to: "2030-01-01T00:00:00Z" }}
      dismissible
    />
    <ProductCard product={PRODUCTS[0]!} headingLevel={2} addLabel="Add to cart" />
    <ProductGrid
      title="Prints"
      products={PRODUCTS}
      addLabel="Add to cart"
      unavailableLabel="Sold out"
      countLabel="2 products"
      sort={{
        label: "Sort by",
        options: [
          { value: "new", label: "Newest" },
          { value: "price", label: "Price" },
        ],
      }}
      defaultSortValue="new"
    />
    <ProductHeader
      headingLevel={2}
      title="Meadow print"
      description="A meadow at dusk, printed on cotton paper."
      price={{ amount: "$24.00", compareAt: "$30.00" }}
      rating={{ value: 4.5, count: 12 }}
      ratingHref="#reviews"
      images={[
        { src: "/meadow-1.png", alt: "The print, framed", width: 1200, height: 1200 },
        { src: "/meadow-2.png", alt: "The print, close up", width: 1200, height: 1200 },
      ]}
      options={[
        {
          name: "size",
          label: "Size",
          values: [
            { value: "a3", label: "A3" },
            { value: "a2", label: "A2" },
          ],
        },
        {
          name: "paper",
          label: "Paper",
          type: "swatch",
          values: [
            { value: "white", label: "White", color: "#ffffff" },
            { value: "cream", label: "Cream", color: "#f3e9d2" },
          ],
        },
        {
          name: "frame",
          label: "Frame",
          type: "select",
          values: [
            { value: "none", label: "No frame" },
            { value: "oak", label: "Oak" },
          ],
        },
      ]}
      quantityLabel="Quantity"
      addLabel="Add to cart"
    />
    <CategoryFilters
      title="Filters"
      triggerLabel="Filters"
      applyLabel="Show results"
      clearLabel="Clear all"
      resultsLabel="2 products"
      defaultValue={{ subject: ["meadow"] }}
      groups={[
        {
          id: "subject",
          label: "Subject",
          type: "checkbox",
          options: [
            { value: "meadow", label: "Meadow", count: 1 },
            { value: "coast", label: "Coast", count: 1 },
          ],
        },
        {
          id: "rating",
          label: "Rating",
          type: "radio",
          options: [{ value: "4", label: "4 stars and up" }],
        },
        { id: "price", label: "Price", type: "range", min: 0, max: 100, step: 5 },
      ]}
    >
      <p>The products.</p>
    </CategoryFilters>
    <Cart
      variant="page"
      title="Your cart"
      lines={LINES}
      summary={SUMMARY}
      checkoutLabel="Checkout"
      checkoutHref="/checkout"
      continueLabel="Keep shopping"
    >
      {#snippet empty()}<p>Your cart is empty.</p>{/snippet}
    </Cart>
    <Cart title="Your cart" lines={LINES} summary={SUMMARY} checkoutLabel="Checkout">
      {#snippet trigger(props)}<Button intent="secondary" {...props()}>Open cart</Button>{/snippet}
    </Cart>
    <Checkout
      headingLevel={2}
      title="Checkout"
      summaryTitle="Order summary"
      submitLabel="Pay now"
      lines={LINES}
      summary={SUMMARY}
      sections={[
        {
          id: "contact",
          title: "Contact",
          fields: [{ name: "email", label: "Email", type: "email", required: true }],
        },
        {
          id: "delivery",
          title: "Delivery",
          name: "delivery",
          required: true,
          choices: [
            { value: "standard", label: "Standard", price: "Free" },
            { value: "express", label: "Express", price: "$9.00" },
          ],
        },
        { id: "payment", title: "Payment", content: true },
      ]}
      onCheckoutSubmit={() => {}}
    >
      {#snippet sectionContent()}<p>Your payment provider's element goes here.</p>{/snippet}
    </Checkout>
    <AuthForm
      mode="sign-in"
      title="Sign in"
      labels={{ email: "Email", password: "Password" }}
      submitLabel="Sign in"
      remember={{ label: "Keep me signed in" }}
      fieldLink={{ label: "Forgot password?", href: "/forgot" }}
      footerLink={{ text: "New here?", link: { label: "Create an account", href: "/sign-up" } }}
      onAuthSubmit={() => {}}
    />
    <AuthForm
      mode="verify"
      title="Check your email"
      labels={{ code: "Code" }}
      submitLabel="Verify"
      resend={{ label: "Send a new code" }}
      onResend={() => {}}
    />
    <SettingsSection
      title="Profile"
      description="How others see you."
      variant="card"
      saveLabel="Save"
      resetLabel="Reset"
      status="dirty"
      statusMessages={{ dirty: "Unsaved changes", saved: "Saved" }}
      form
      onSettingsSave={() => {}}
    >
      <p>The page's own fields.</p>
    </SettingsSection>
    <BillingOverview
      title="Billing"
      plan={{
        name: "Team",
        price: "$48",
        period: "per month",
        badge: "Active",
        badgeTone: "success",
      }}
      usage={[{ label: "Seats", value: 8, max: 10, valueLabel: "8 of 10 seats" }]}
      usageTitle="Usage"
      paymentTitle="Payment method"
      paymentMethod={{ label: "Visa ending 4242", detail: "Expires 08/27" }}
      upcoming={{
        title: "Next invoice",
        rows: [{ label: "Team plan", value: "$48.00" }],
        total: { label: "Due 1 May", value: "$48.00" },
      }}
    />
    <ProfileHeader
      profile={{
        name: "Vinny Rossi",
        handle: "@vinny",
        badge: "Admin",
        details: [{ label: "Lisbon" }, { label: "vinny.example", href: "/vinny" }],
      }}
      stats={[
        { label: "Projects", value: "24" },
        { label: "Followers", value: "1,284" },
      ]}
    />
    <ResourcePage
      title="Invoices"
      views={[
        { id: "all", label: "All", count: 12 },
        { id: "unpaid", label: "Unpaid", count: 3 },
      ]}
      search={{ label: "Search invoices" }}
      selectedCount={0}
      clearSelectionLabel="Clear"
      edit={{ title: "Edit invoice", submitLabel: "Save", cancelLabel: "Cancel" }}
      remove={{
        title: "Delete invoice?",
        description: "It can't be undone.",
        confirmLabel: "Delete",
        cancelLabel: "Keep it",
      }}
      onEditSubmit={() => {}}
      onRemoveConfirm={() => {}}
    >
      {#snippet table()}<p>The page's own table.</p>{/snippet}
      {#snippet editContent()}<p>The page's own form.</p>{/snippet}
    </ResourcePage>
    <DashboardPanel
      title="Revenue"
      range={{
        label: "Period",
        options: [
          { value: "7d", label: "7 days" },
          { value: "30d", label: "30 days" },
        ],
      }}
      stats={[
        { label: "Revenue", value: "$12k", change: "+8%", trend: "up", sentiment: "positive" },
      ]}
    >
      <p>The page's own chart.</p>
    </DashboardPanel>
    <ServiceStatus
      title="System status"
      overall={{ state: "operational", title: "All systems operational" }}
      stateLabels={{
        operational: "Operational",
        maintenance: "Maintenance",
        degraded: "Degraded",
        "partial-outage": "Partial outage",
        "major-outage": "Major outage",
      }}
      services={[
        {
          id: "api",
          name: "API",
          state: "operational",
          ticks: [
            { state: "operational", label: "1 May: operational" },
            { state: "degraded", label: "2 May: degraded" },
          ],
        },
      ]}
    />
    <ActivityFeed
      title="Activity"
      items={[
        { id: "a", actor: VINNY, text: "Vinny merged #12", date: "2h ago", unread: true },
        // A component, as everywhere else here: a name needs registering, and
        // this app registers none, so "check" drew nothing (#226).
        { id: "b", icon: Spark, tone: "success", text: "Deploy finished", date: "3h ago" },
      ]}
    />
    <CommentThread
      title="Comments"
      comments={[{ id: "one", author: VINNY, body: "Looks good.", date: "2h ago" }]}
      composer={{ label: "Comment", submitLabel: "Post" }}
      currentUser={VINNY}
    />
    <ChatPanel
      title="Messages"
      conversations={[{ id: "vinny", title: "Vinny", preview: "See you", unread: 1 }]}
      defaultConversationId="vinny"
      messages={[
        { id: "m1", role: "user", text: "Hi" },
        { id: "m2", role: "assistant", text: "Hello" },
      ]}
      composer={{ label: "Message", submitLabel: "Send" }}
    />
    <KanbanBoard
      title="Board"
      columns={[
        { id: "todo", title: "To do", cards: [{ id: "spec", title: "Write spec" }] },
        { id: "done", title: "Done", cards: [] },
      ]}
      onCardMove={() => {}}
    />
    <TodoList
      title="Tasks"
      items={todos}
      filterLabels={{ all: "All", active: "Active", completed: "Done" }}
      onItemCheckedChange={(id, completed) =>
        (todos = todos.map((todo) => (todo.id === id ? { ...todo, completed } : todo)))}
    />
    <EventCalendar
      title="Calendar"
      events={[{ id: "launch", title: "Launch", start: "2026-12-01", end: "2026-12-01", allDay: true }]}
      defaultDate="2026-12-01"
      previousLabel="Previous"
      nextLabel="Next"
      viewLabels={{ month: "Month", week: "Week", day: "Day", agenda: "Agenda" }}
      {...ISO}
    />
    <OnboardingChecklist
      title="Get started"
      progressLabel={"{completed} of {total} done"}
      tasks={[
        { id: "photo", title: "Add a photo", completed: true },
        { id: "invite", title: "Invite your team", description: "Faster.", actionLabel: "Invite" },
      ]}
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
