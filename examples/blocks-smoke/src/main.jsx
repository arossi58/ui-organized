import { createRoot } from "react-dom/client";
import { Button, SectionHeader } from "@ui-organized/react";
import {
  Awards,
  Banner,
  BlogPosts,
  CallToAction,
  Careers,
  Changelog,
  CollectionHeader,
  ComparisonTable,
  Contact,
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
  Prose,
  Reviews,
  Section,
  SplitSection,
  StatusPage,
  Team,
  Testimonials,
  Timeline,
  Wizard,
  Cart,
  CategoryFilters,
  Checkout,
  ProductCard,
  ProductGrid,
  ProductHeader,
  AuthForm,
  BillingOverview,
  DashboardPanel,
  ProfileHeader,
  ResourcePage,
  ServiceStatus,
  SettingsSection,
  ActivityFeed,
  ChatPanel,
  CommentThread,
  EventCalendar,
  KanbanBoard,
  OnboardingChecklist,
  TodoList,
} from "@ui-organized/react-blocks";
// The documented import order: tokens, the component library's styles, then
// the blocks'. The third resolves through @ui-organized/react-blocks' `exports`
// map to a file that physically lives in @ui-organized/blocks-core's dist.
import "@ui-organized/tokens/variables.css";
import "@ui-organized/react/styles";
import "@ui-organized/react-blocks/styles";
// An icon set, as every app registers one: Pricing draws its checks with it.
import { registerIcons } from "@ui-organized/react/icons/lucide";

// The data below names its icons "star", so the app registers that name, as
// every app does since 6.0.0: an unregistered name renders nothing, and says so
// in a production build too, which this gate fails on (#226). Drawn here rather
// than imported from lucide-react, which this app doesn't depend on.
registerIcons({
  star: ({ size, ...props }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      {...props}
    >
      <path d="m12 2 3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z" />
    </svg>
  ),
});

const FEATURES = ["Tokens", "Components", "Themes"];

// EventCalendar formats nothing itself: the app does, here without a library.
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July"];
const dayParts = (date) => date.split("-").map(Number);
const weekday = (date) => {
  const [year, month, day] = dayParts(date);
  return WEEKDAYS[new Date(year, month - 1, day).getDay()];
};
const formatDay = (date) => {
  const [, month, day] = dayParts(date);
  return `${weekday(date)} ${day} ${MONTHS[month - 1]}`;
};

createRoot(document.getElementById("root")).render(
  <>
    <HeaderNav
      brand={<a href="/">Blocks</a>}
      items={[
        { label: "Product", links: [{ label: "Reports", href: "/reports" }] },
        { label: "Pricing", href: "/pricing", current: true },
      ]}
      actions={<Button href="/signup">Sign up</Button>}
    />
    <main>
      <Hero
        title="Ship the page"
        description="Sections that follow your theme."
        actions={<Button>Get started</Button>}
        media={<img src="/screen.png" alt="The product" width={1600} height={900} />}
      />
      <LogoCloud
        variant="marquee"
        align="start"
        title="Used by"
        logos={["Ottermill", "Quillworks", "Tidewell"].map((name) => ({
          name,
          logo: <svg viewBox="0 0 96 32" width={96} height={32} />,
        }))}
      />
      <FeatureGrid
        variant="cards"
        title="Why it helps"
        items={[
          { title: "Fast", description: "Ships today.", action: { label: "How", href: "/how" } },
          { title: "Themed", description: "Follows your tokens." },
        ]}
      />
      <Metrics
        variant="cards"
        title="By the numbers"
        items={[
          { label: "Teams", value: "12,400", delta: "+18%", trend: "up", description: "this year" },
          { label: "Uptime", value: "99.98%" },
          { label: "Countries", value: "140" },
        ]}
      />
      <Section aria-labelledby="features">
        <SectionHeader
          size="lg"
          eyebrow="Features"
          title={<span id="features">Everything in one place</span>}
        />
        <Grid columns={3} render={<ul />}>
          {FEATURES.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </Grid>
      </Section>
      <Section tone="inverse" padding="lg" aria-labelledby="cta">
        <SectionHeader
          title={<span id="cta">Start today</span>}
          actions={<Button>Get started</Button>}
        />
      </Section>
      <SplitSection
        mediaPosition="start"
        title="See every order"
        actions={<Button>Start</Button>}
        media={<img src="/screen.png" alt="The orders screen" width={1200} height={900} />}
      />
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
      <CallToAction
        variant="card"
        align="start"
        title="Start today"
        actions={<Button>Create an account</Button>}
      />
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
      <Banner
        variant="card"
        title="Winter sale"
        message="Every plan is a third off this week."
        action={{ label: "See plans", href: "/pricing" }}
        dismissible
      />
      <FeatureTabs
        title="One system"
        items={[
          {
            id: "tokens",
            label: "Tokens",
            title: "Every value has a name",
            description: "Change one and the whole theme follows.",
            media: <img src="data:," alt="" />,
          },
          { id: "themes", label: "Themes", title: "Dark mode included" },
        ]}
      />
      <Integrations
        title="Works with your tools"
        filter={{
          allLabel: "All",
          categories: [
            { id: "design", label: "Design" },
            { id: "code", label: "Code" },
          ],
        }}
        search={{ placeholder: "Search integrations" }}
        noResults="Nothing matches."
        items={[
          { id: "figma", name: "Figma", categories: ["design"], icon: "star" },
          {
            id: "github",
            name: "GitHub",
            categories: ["code"],
            icon: "star",
            action: { label: "Connect", href: "/integrations/github" },
          },
        ]}
      />
      <Team
        title="The team"
        members={[
          { id: "vinny", name: "Vinny Rossi", role: "Design" },
          { id: "silvio", name: "Silvio Dante", role: "Engineering" },
        ]}
      />
      <Timeline
        title="How we got here"
        items={[
          { id: "a", date: "2024", dateTime: "2024", title: "First release" },
          { id: "b", date: "2026", dateTime: "2026", title: "Four frameworks", icon: "star" },
        ]}
      />
      <Gallery
        title="In the wild"
        lightbox
        images={[
          { src: "data:,", alt: "A dashboard", width: 800, height: 600, caption: "Dashboard" },
          { src: "data:,", alt: "A storefront", width: 800, height: 600 },
        ]}
      />
      <Awards
        title="Recognition"
        items={[
          { id: "a", title: "Best design system", issuer: "Pixel Awards", year: "2026" },
          { id: "b", title: "Top library", issuer: "DevWeekly", year: "2025", href: "/press" },
        ]}
      />
      <Contact
        title="Talk to us"
        topics={{
          label: "What is this about?",
          options: [
            { value: "sales", label: "Sales" },
            { value: "support", label: "Support" },
          ],
        }}
        fields={[
          { name: "name", label: "Name", required: true, autoComplete: "name" },
          { name: "email", label: "Email", type: "email", required: true },
          { name: "message", label: "Message", type: "textarea", required: true },
        ]}
        methods={[
          {
            title: "Email",
            icon: "star",
            action: { label: "hello@example.com", href: "mailto:hello@example.com" },
          },
        ]}
        submitLabel="Send message"
        honeypot="company"
      />
      <Locations
        title="Where we are"
        selectable
        defaultSelected="lisbon"
        map={<img src="data:," alt="A map of our studios" />}
        locations={[
          {
            id: "lisbon",
            name: "Lisbon",
            address: ["Rua das Flores 12", "1200-195 Lisboa"],
            details: [{ label: "Phone", value: "+351 21 000 0000", href: "tel:+351210000000" }],
          },
          { id: "oslo", name: "Oslo", address: ["Storgata 4", "0155 Oslo"] },
        ]}
      />
      <Wizard
        title="Get set up"
        backLabel="Back"
        nextLabel="Continue"
        completeLabel="Finish"
        steps={[
          { id: "account", title: "Account", content: <p>Your details.</p> },
          { id: "team", title: "Team", optional: true, content: <p>Invite people.</p> },
          { id: "done", title: "Review", content: <p>Check it over.</p> },
        ]}
      />
      <Reviews
        title="What customers say"
        summary={{ average: 4.5, count: 4, distribution: [3, 1, 0, 0, 0] }}
        summaryLabel="Based on 4 reviews"
        reviews={[
          {
            id: "a",
            author: { name: "Vinny Rossi" },
            rating: 5,
            title: "Just works",
            body: "Set up in an afternoon.",
            date: "3 March 2026",
            dateTime: "2026-03-03",
            badge: "Verified",
          },
          { id: "b", author: { name: "Silvio Dante" }, rating: 4, body: "Solid and quick." },
        ]}
      />
      <StatusPage
        status="success"
        headingLevel={2}
        code="200"
        title="You are all set"
        description="We sent a receipt to your inbox."
        actions={[
          { label: "Go to dashboard", href: "/app" },
          { label: "Read the guide", href: "/guide" },
        ]}
      />
      <CookieConsent
        message={
          <>
            We use cookies to run the site. <a href="/cookies">Read the policy</a>.
          </>
        }
        categories={[
          { id: "necessary", label: "Necessary", required: true },
          { id: "analytics", label: "Analytics", description: "How the site is used." },
        ]}
        acceptLabel="Accept all"
        rejectLabel="Reject all"
        customizeLabel="Customize"
        saveLabel="Save choices"
        preferencesTitle="Cookie preferences"
      />
      <CollectionHeader
        headingLevel={2}
        title="Journal"
        categories={[
          { id: "guides", label: "Guides" },
          { id: "news", label: "News" },
        ]}
        allLabel="All"
        search={{ placeholder: "Search posts" }}
      />
      <BlogPosts
        title="Latest posts"
        variant="featured"
        posts={[
          {
            title: "Growing basil indoors",
            href: "/blog/basil",
            excerpt: "Light, water and patience.",
            image: { src: "data:,", alt: "", width: 8, height: 6 },
            tags: ["Guides"],
            author: { name: "Vinny Rossi" },
            date: "3 March 2026",
            dateTime: "2026-03-03",
            detail: "6 min read",
          },
          { title: "What is new this spring", href: "/blog/spring" },
        ]}
      />
      <DetailHeader
        headingLevel={2}
        title="Growing basil indoors"
        breadcrumbs={[{ label: "Journal", href: "/blog" }, { label: "Growing basil indoors" }]}
        tags={["Guides"]}
        byline={{ author: { name: "Vinny Rossi" }, date: "3 March 2026", dateTime: "2026-03-03" }}
        meta={[{ label: "Level", value: "Beginner" }]}
      />
      <Portfolio
        title="Selected work"
        filter={{ categories: [{ id: "web", label: "Web" }], allLabel: "All" }}
        noResults="Nothing here yet."
        items={[
          {
            title: "Ottermill",
            href: "/work/ottermill",
            image: { src: "data:,", alt: "", width: 8, height: 6 },
            categories: ["web"],
          },
          { title: "Fernway", image: { src: "data:,", alt: "", width: 8, height: 6 } },
        ]}
      />
      <Careers
        title="Open roles"
        departments={[
          { id: "eng", label: "Engineering" },
          { id: "design", label: "Design" },
        ]}
        allLabel="All"
        noJobs="No openings right now."
        jobs={[
          {
            title: "Frontend engineer",
            href: "/jobs/fe",
            department: "eng",
            location: "Remote",
            type: "Full-time",
          },
          { title: "Product designer", href: "/jobs/pd", department: "design" },
        ]}
      />
      <Events
        title="Coming up"
        events={[
          {
            title: "Spring workshop",
            href: "/events/spring",
            day: "14",
            month: "Mar",
            date: "14 March 2026, 18:00",
            dateTime: "2026-03-14T18:00",
            location: "Online",
            action: { label: "Register", href: "/events/spring/register" },
          },
        ]}
      />
      <Changelog
        title="Changelog"
        releases={[
          {
            version: "6.4.0",
            date: "1 March 2026",
            dateTime: "2026-03-01",
            badge: "Latest",
            title: "Blocks",
            changes: [
              { type: "fixed", text: "A fix." },
              { type: "added", text: "A feature.", href: "/pr/1" },
            ],
          },
          { version: "6.3.0", changes: [{ text: "Housekeeping." }] },
        ]}
      />
      <LinkPage
        fill={false}
        headingLevel={2}
        name="Vinny Rossi"
        description="Grower and writer."
        links={[
          { label: "Newsletter", href: "/newsletter", featured: true },
          { label: "Shop", href: "/shop", description: "Pods and seeds" },
        ]}
        socials={[{ label: "Mastodon", href: "/social", icon: "star" }]}
      />
      <PageLoader label="Loading posts">
        <p>Posts</p>
      </PageLoader>
      <ProductCard
        layout="row"
        product={{
          id: "pod",
          title: "Pod One",
          href: "/pod",
          price: { amount: "£120", compareAt: "£150" },
          rating: { value: 4.5, count: 12 },
          badges: [{ label: "Sale" }],
        }}
        addLabel="Add to cart"
      />
      <ProductGrid
        title="Shop"
        countLabel="Products: 2"
        addLabel="Add to cart"
        sort={{ label: "Sort", options: [{ value: "new", label: "Newest" }] }}
        products={[
          { id: "a", title: "Pod One", href: "/a", price: { amount: "£120" } },
          { id: "b", title: "Seed kit", href: "/b", price: { amount: "£12" }, unavailable: true },
        ]}
        unavailableLabel="Sold out"
      />
      <ProductHeader
        headingLevel={2}
        title="Pod One"
        price={{ amount: "£120", compareAt: "£150", note: "Free delivery" }}
        rating={{ value: 4.5, count: 12 }}
        options={[
          {
            name: "size",
            label: "Size",
            values: [
              { value: "s", label: "Small" },
              { value: "l", label: "Large" },
            ],
          },
        ]}
        quantityLabel="Quantity"
        addLabel="Add to cart"
      />
      <CategoryFilters
        variant="inline"
        title="Filters"
        clearLabel="Clear all"
        defaultValue={{ kind: ["pods"] }}
        groups={[
          {
            type: "checkbox",
            id: "kind",
            label: "Kind",
            options: [
              { value: "pods", label: "Pods", count: 4 },
              { value: "seeds", label: "Seeds" },
            ],
          },
          { type: "range", id: "price", label: "Price", min: 0, max: 200 },
        ]}
      />
      <Cart
        variant="page"
        title="Your cart"
        checkoutLabel="Check out"
        checkoutHref="/checkout"
        empty={<p>Nothing here yet.</p>}
        lines={[
          { id: "a", title: "Pod One", price: { amount: "£120" }, quantity: 2, total: "£240" },
        ]}
        summary={{
          rows: [{ label: "Subtotal", value: "£240" }],
          total: { label: "Total", value: "£240" },
        }}
      />
      <Checkout
        headingLevel={2}
        title="Checkout"
        summaryTitle="Order summary"
        submitLabel="Pay now"
        summary={{ total: { label: "Total", value: "£240" } }}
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
            choices: [{ value: "std", label: "Standard", price: "£5" }],
          },
          { id: "payment", title: "Payment", content: <p>Payment element</p> },
        ]}
      />
      <AuthForm
        mode="sign-in"
        headingLevel={2}
        title="Sign in"
        labels={{ email: "Email", password: "Password" }}
        submitLabel="Sign in"
        remember={{ label: "Remember me" }}
        fieldLink={{ label: "Forgot password?", href: "/forgot" }}
      />
      <SettingsSection
        title="Profile"
        description="How you appear."
        saveLabel="Save"
        status="dirty"
        statusMessages={{ dirty: "Unsaved changes" }}
      >
        <p>Controls</p>
      </SettingsSection>
      <BillingOverview
        title="Billing"
        plan={{ name: "Team", price: "£24", period: "per month", features: ["10 seats"] }}
        usage={[{ label: "Seats", value: 10, max: 10, valueLabel: "10 of 10 seats" }]}
        paymentMethod={{ label: "Visa ending 4242", detail: "Expires 08/27" }}
        paymentTitle="Payment method"
        upcoming={{ title: "Next invoice", total: { label: "Total", value: "£24" } }}
      />
      <ProfileHeader
        headingLevel={2}
        profile={{ name: "Vinny Rossi", handle: "@vinny", badge: "Admin" }}
        stats={[{ label: "Orders", value: "128", href: "/orders" }]}
      />
      <ResourcePage
        headingLevel={2}
        title="Orders"
        views={[
          { id: "all", label: "All", count: 12 },
          { id: "unpaid", label: "Unpaid", count: 2 },
        ]}
        search={{ placeholder: "Search orders" }}
        selectedCount={2}
        bulkActions={<button type="button">Archive</button>}
        clearSelectionLabel="Clear selection"
        table={
          <table>
            <tbody>
              <tr>
                <td>Order 1</td>
              </tr>
            </tbody>
          </table>
        }
      />
      <DashboardPanel
        title="Revenue"
        stats={[{ label: "This week", value: "£4,200", change: "+12%", trend: "up" }]}
        range={{
          label: "Range",
          options: [
            { value: "7d", label: "7 days" },
            { value: "30d", label: "30 days" },
          ],
        }}
        state="loading"
      >
        <p>Chart</p>
      </DashboardPanel>
      <ServiceStatus
        title="Status"
        overall={{ state: "degraded", title: "Some systems are degraded" }}
        stateLabels={{
          operational: "Operational",
          degraded: "Degraded",
          "partial-outage": "Partial outage",
          "major-outage": "Major outage",
          maintenance: "Maintenance",
        }}
        services={[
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
        ]}
      />
      <ActivityFeed
        title="Activity"
        unreadCount={2}
        markAllReadLabel="Mark all as read"
        groups={[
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
              {
                id: "a3",
                actor: { name: "Tony Soprano" },
                text: "Tony Soprano joined",
                date: "1 March",
              },
            ],
          },
        ]}
      />
      <CommentThread
        title="Comments"
        countLabel="2 comments"
        comments={[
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
        ]}
        composer={{
          label: "Add a comment",
          placeholder: "Write a comment",
          submitLabel: "Post comment",
        }}
        replyLabel="Reply"
        deleteLabel="Delete"
        maxLength={500}
      />
      <ChatPanel
        title="Support"
        listTitle="Inbox"
        backLabel="Back to inbox"
        conversations={[
          {
            id: "t1",
            title: "Order 1042",
            preview: "Where is my parcel?",
            date: "10:02",
            unread: 2,
            person: { name: "Vinny Rossi" },
          },
          { id: "t2", title: "Refund", preview: "Thanks!", date: "Yesterday" },
        ]}
        messages={[
          { id: "m1", role: "user", text: "Where is my parcel?", date: "10:02" },
          {
            id: "m2",
            role: "assistant",
            text: "It ships today.",
            author: { name: "Vinny Rossi" },
            date: "10:03",
          },
        ]}
        composer={{ label: "Message", placeholder: "Write a reply", submitLabel: "Send message" }}
        suggestions={[{ id: "s1", label: "Thanks!" }]}
      />
      <KanbanBoard
        title="Roadmap"
        dragLabel="Or drag the card to another column"
        emptyColumn="Nothing here yet"
        columns={[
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
        ]}
      />
      <TodoList
        title="Tasks"
        items={[
          { id: "t1", label: "Invite the team", completed: true },
          { id: "t2", label: "Set up billing", description: "Due Friday" },
          { id: "t3", label: "Write the brief" },
        ]}
        add={{ label: "New task", placeholder: "Add a task", submitLabel: "Add" }}
        onItemRemove={() => {}}
        filterLabels={{ all: "All", active: "Active", completed: "Done" }}
        remainingLabel="Tasks left: {count}"
        clearCompletedLabel="Clear completed"
      />
      <EventCalendar
        title="Schedule"
        defaultDate="2026-03-02"
        today="2026-03-02"
        events={[
          { id: "e1", title: "Standup", start: "2026-03-02T09:00", end: "2026-03-02T09:30" },
          { id: "e2", title: "Offsite", start: "2026-03-04", end: "2026-03-05", allDay: true },
        ]}
        onEventActivate={() => {}}
        viewLabels={{ month: "Month", week: "Week", day: "Day", agenda: "Agenda" }}
        previousLabel="Previous"
        nextLabel="Next"
        todayLabel="Today"
        allDayLabel="All day"
        formatTitle={(range) => {
          const [year, month] = dayParts(range.date);
          return `${MONTHS[month - 1]} ${year}`;
        }}
        formatWeekday={(date, style) =>
          style === "short" ? weekday(date).slice(0, 3) : weekday(date)
        }
        formatDay={formatDay}
        formatTime={(time) => time}
      />
      <OnboardingChecklist
        title="Get started"
        progressLabel="{completed} of {total} done"
        dismissLabel="Dismiss"
        tasks={[
          { id: "o1", title: "Create a project", completed: true },
          {
            id: "o2",
            title: "Invite teammates",
            description: "Work on it together.",
            actionLabel: "Invite people",
            href: "/invite",
          },
          {
            id: "o3",
            title: "Connect billing",
            description: "Add a card.",
            actionLabel: "Add billing",
          },
        ]}
      />
      <Section width="sm">
        <Prose size="lg" render={<article />}>
          <h2>Release notes</h2>
          <p>
            Lead with what changed. <a href="/guide">The upgrade guide</a> has the rest.
          </p>
          <ul>
            <li>What changed</li>
            <li>Who it affects</li>
          </ul>
        </Prose>
      </Section>
      <Container width="sm" render={<aside />}>
        Aside
      </Container>
    </main>
    <Footer
      brand={<strong>Blocks</strong>}
      tagline="Sections for marketing pages."
      columns={[
        { title: "Product", links: [{ label: "Pricing", href: "/pricing" }] },
        { title: "Company", links: [{ label: "About", href: "/about" }] },
      ]}
      legal="© 2026"
      legalLinks={[{ label: "Privacy", href: "/privacy" }]}
    />
  </>,
);
