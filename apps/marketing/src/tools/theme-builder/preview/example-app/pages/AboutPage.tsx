import { AvatarLabel, Button, Icon, useToastManager } from "@ui-organized/react";
import {
  Awards,
  CallToAction,
  Footer,
  Gallery,
  Grid,
  HeaderNav,
  Metrics,
  Section,
  SplitSection,
  Team,
  Timeline,
  type AwardItem,
  type FooterColumn,
  type GalleryImage,
  type HeaderNavItem,
  type TeamMember as TeamBlockMember,
  type TimelineItem,
} from "@ui-organized/react-blocks";
import { useBuilderStore } from "../../../state/themeState";
import { useAppIcon, type AppIcon } from "../icons";
import { COMPANY, ME, TEAM } from "../data";
import {
  BLOG_PHOTOS,
  LANDING_PHOTOS,
  LIFESTYLE_PHOTOS,
  PRODUCT_PHOTOS,
  personPhoto,
  type Photo,
} from "../photos";
import styles from "./AboutPage.module.css";

/**
 * mossway.co/about: who makes the Pod, and how it got here. The marketing
 * site's second page, under the same header and footer as the landing page,
 * so every link opens another of Mossway's pages in the app.
 *
 * Built from blocks: a SplitSection for the opening, Metrics, the Team, a
 * Timeline, a Gallery with its lightbox, Awards and a CallToAction, with one
 * plain Section and Grid for the founder's note, which no block covers. The
 * photos are the app's own (`photos.ts`) and the award badges are drawn here,
 * so the page fetches nothing.
 */

/** Every link the blocks render stays inside the preview: a host button, never an `href`. */
const asButton = () => <button type="button" />;

// ─── Content ──────────────────────────────────────────────────────────────────

/** A sentence on each teammate in `data.ts`, by id. */
const BIOS: Record<string, string> = {
  vinny:
    "Built the first Pod from a desk lamp and a fish-tank pump. Still tests every new pod variety on his own counter.",
  carmela:
    "Answers the grow line, and has talked more people through a leggy basil than anyone alive.",
  adriana:
    "Gets every box out of the door before 2pm, and knows which courier is running late before they do.",
  christopher:
    "Writes the journal and films the time-lapses. Four weeks of basil, sixty seconds of film.",
  meadow:
    "Taught the light to follow the sun. Her firmware is why a Pod in Aarhus and one in Austin both get June.",
  silvio:
    "Drew the Pod, the app and the pod packaging, and argues for the smaller of any two things.",
};

const STORY: {
  date: string;
  dateTime: string;
  title: string;
  description: string;
  icon: AppIcon;
}[] = [
  {
    date: "Winter 2020",
    dateTime: "2020-12",
    title: "One dead basil plant",
    description:
      "Vinny's third supermarket basil gives up on a north-facing windowsill. He wires a desk lamp to a timer and a fish-tank pump to a bucket, and the fourth one lives.",
    icon: "leaf",
  },
  {
    date: "Spring 2021",
    dateTime: "2021-04",
    title: "The first Pod ships",
    description:
      "Three hundred gardens, built by hand and posted to the people who backed the idea. Two hundred and ninety one of them are still growing.",
    icon: "truck",
  },
  {
    date: "Summer 2022",
    dateTime: "2022-06",
    title: "Seed pods on a plan",
    description:
      "Owners kept asking when to reorder, so we stopped making them ask. A fresh box every three months, with twelve varieties to pick from.",
    icon: "gift",
  },
  {
    date: "Autumn 2023",
    dateTime: "2023-09",
    title: "Pod 2 and the light that follows the sun",
    description:
      "A quieter pump, a bigger tank and a light that brightens at your sunrise. First harvests come four days sooner than on the first Pod.",
    icon: "sun",
  },
  {
    date: "Spring 2025",
    dateTime: "2025-03",
    title: "Soil Sensor and an open API",
    description:
      "The sensor takes the Pod's readings to any pot in the house, and the API lets anyone build on them. Forty varieties in the catalogue.",
    icon: "code",
  },
  {
    date: "Winter 2026",
    dateTime: "2026-11",
    title: "Pod Max",
    description:
      "Six pods and a taller arm, for chili, tomato and kitchens that cook every night. The garden we wanted from the start.",
    icon: "sparkles",
  },
];

const picture = (photo: Photo, caption: string): GalleryImage => ({
  src: photo.src,
  alt: photo.alt,
  width: photo.width,
  height: photo.height,
  caption,
});

/** The app's own photos, at their own shapes, which the masonry keeps. */
const PHOTOS: GalleryImage[] = [
  picture(
    LIFESTYLE_PHOTOS[1]!,
    "The kitchen where it started. The ledge gets two hours of sun in December.",
  ),
  picture(
    BLOG_PHOTOS.windowsill,
    "The test shelf: every new variety grows here for a season first.",
  ),
  picture(LIFESTYLE_PHOTOS[0]!, "Day six of a Genovese basil, the first true leaves."),
  picture(
    PRODUCT_PHOTOS["wall-kit"]!,
    "The wall of the workshop, which doubles as the pod archive.",
  ),
  picture(BLOG_PHOTOS.thriving, "Week five. This one fed the whole team's lunch."),
  picture(LANDING_PHOTOS.harvest, "Friday harvest, before it became pasta."),
  picture(LIFESTYLE_PHOTOS[2]!, "Mint from above, a week after its first cut."),
  picture(BLOG_PHOTOS.cover, "The basil from the film, on the day it wrapped."),
  picture(PRODUCT_PHOTOS["chili-pack"]!, "The first Padróns off a Pod Max prototype."),
];

/** Drawn badges for made-up prizes: no real award's mark, and nothing to fetch. They take the block's ink. */
const STAR =
  "M32 17 35.2 25.6 44.4 26 37.2 31.7 39.6 40.5 32 35.5 24.4 40.5 26.8 31.7 19.6 26 28.8 25.6z";

const BADGES = {
  medal: (
    <>
      <path d="m22 40-6 20 9-4 5 7 2-19zm20 0 6 20-9-4-5 7-2-19z" />
      <path
        fillRule="evenodd"
        d="M32 6a20 20 0 1 1 0 40 20 20 0 0 1 0-40zm0 5a15 15 0 1 0 0 30 15 15 0 0 0 0-30z"
      />
      <path d={STAR} transform="translate(0 -4)" />
    </>
  ),
  shield: (
    <path fillRule="evenodd" d={`M32 4 56 12v18c0 15-10 26-24 30C18 56 8 45 8 30V12z${STAR}`} />
  ),
  trophy: (
    <path d="M18 6h28v6h10v6c0 9-6 15-13 16-2 6-6 9-8 10v10h9v6H20v-6h9V44c-2-1-6-4-8-10-7-1-13-7-13-16v-6h10zm-4 12c0 5 3 8 6 9-1-3-2-6-2-9zm32 0c0 3-1 6-2 9 3-1 6-4 6-9z" />
  ),
  ribbon: (
    <>
      <path d="m20 38-4 22 16-8 16 8-4-22z" />
      <path fillRule="evenodd" d={`M32 6a20 20 0 1 1 0 40 20 20 0 0 1 0-40z${STAR}`} />
    </>
  ),
  leaf: (
    <path
      fillRule="evenodd"
      d="M32 4a28 28 0 1 1 0 56 28 28 0 0 1 0-56zm12 14c-14 0-24 8-24 20 0 2 0 4 1 6 4-9 10-14 17-17-6 5-11 11-14 20l4 1c1-3 2-5 3-7 9 1 15-7 13-23z"
    />
  ),
} as const;

function badge(shape: keyof typeof BADGES) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={64}
      height={64}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {BADGES[shape]}
    </svg>
  );
}

const AWARDS: AwardItem[] = [
  { title: "Best kitchen gadget", issuer: "Homefront Review", year: "2026", logo: badge("trophy") },
  { title: "Editor's choice", issuer: "Greenhouse Weekly", year: "2025", logo: badge("medal") },
  { title: "Product design award", issuer: "Tabletop", year: "2024", logo: badge("ribbon") },
  {
    title: "Plastic-free packaging",
    issuer: "The Daily Sprout",
    year: "2024",
    logo: badge("leaf"),
  },
  {
    title: "Most trusted small brand",
    issuer: "Urban Grower",
    year: "2023",
    logo: badge("shield"),
  },
];

// ─── Pieces ───────────────────────────────────────────────────────────────────

function Wordmark({ onClick }: { onClick: () => void }) {
  const icon = useAppIcon();
  return (
    <button
      type="button"
      className={styles.wordmark}
      onClick={onClick}
      aria-label={`${COMPANY.name}, home`}
    >
      <span className={styles.wordmarkMark} aria-hidden="true">
        <Icon name={icon("leaf")} size={16} />
      </span>
      <span className={styles.wordmarkText}>{COMPANY.name}</span>
    </button>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function AboutPage() {
  const icon = useAppIcon();
  const go = useBuilderStore((s) => s.setActiveExample);
  const toast = useToastManager();

  const navItems: HeaderNavItem[] = [
    { label: "Product", onClick: () => go("landing") },
    { label: "Shop", onClick: () => go("store") },
    { label: "About", current: true },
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
      ],
    },
    {
      title: "Learn",
      links: [
        { label: "Growing guides", onClick: () => go("blog") },
        { label: "Help centre", onClick: () => go("docs") },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "About", current: true },
        { label: "Contact", onClick: () => go("contact") },
        { label: "Journal", onClick: () => go("blog") },
        { label: "Brand and press", onClick: () => go("style-guide") },
      ],
    },
  ];

  const members: TeamBlockMember[] = TEAM.map((m) => ({
    id: m.id,
    name: m.name,
    role: m.role,
    bio: BIOS[m.id],
    avatar: personPhoto(m.id),
    // The address is copied in a real site; here the toast says where it would go.
    links: [
      {
        label: `Email ${m.name}`,
        icon: icon("mail"),
        onClick: () =>
          toast.add({ title: "Address copied", description: m.email, type: "success" }),
      },
    ],
  }));

  const story: TimelineItem[] = STORY.map((s) => ({ ...s, id: s.dateTime, icon: icon(s.icon) }));

  return (
    <div className={styles.about}>
      <HeaderNav
        sticky
        brand={<Wordmark onClick={() => go("landing")} />}
        items={navItems}
        renderLink={asButton}
        actions={
          <Button size="sm" icon={icon("cart")} onClick={() => go("store")}>
            Shop now
          </Button>
        }
      />

      <SplitSection
        headingLevel={1}
        eyebrow="About Mossway"
        title="Six people who think everyone should have fresh basil"
        description="Mossway makes smart indoor gardens for kitchens that don't get much sun, which is most of them. We design the hardware, write the firmware and seed every pod ourselves, and we answer our own support line."
        actions={
          <>
            <Button icon={icon("store")} onClick={() => go("store")}>
              See what we make
            </Button>
            <Button intent="secondary" icon={icon("blog")} onClick={() => go("blog")}>
              Read the journal
            </Button>
          </>
        }
        media={
          <img
            className={styles.introPhoto}
            src={BLOG_PHOTOS.windowsill.src}
            alt={BLOG_PHOTOS.windowsill.alt}
            width={BLOG_PHOTOS.windowsill.width}
            height={BLOG_PHOTOS.windowsill.height}
            decoding="async"
          />
        }
      />

      <Metrics
        tone="subtle"
        eyebrow="Six years in"
        title="Small team, a lot of basil"
        items={[
          { id: "founded", label: "Growing since", value: "2020" },
          { id: "team", label: "People on the team", value: String(TEAM.length) },
          {
            id: "gardens",
            label: "Gardens growing",
            value: "48,200",
            delta: "+31%",
            trend: "up",
            description: "since last spring",
          },
          {
            id: "varieties",
            label: "Varieties in the catalogue",
            value: "40",
            description: "each grown here first",
          },
        ]}
      />

      {/* The founder's note: a plain Section, its line and its letter side by side in a Grid of two. */}
      <Section aria-labelledby="about-note">
        <Grid columns={2} gap="lg" className={styles.note}>
          <h2 id="about-note" className={styles.noteLine}>
            A garden should ask less of you than a houseplant does.
          </h2>
          <div className={styles.noteLetter}>
            <p>
              I started Mossway because I kept killing basil. Not from neglect: I watered it, turned
              it, talked to it. It died anyway, because a kitchen in December has about a tenth of
              the light a herb wants.
            </p>
            <p>
              So the Pod does the two things a windowsill can't. It makes its own daylight, and it
              keeps the roots wet without drowning them. Everything else we've built since is there
              to get out of your way.
            </p>
            <AvatarLabel
              name={ME.name}
              src={personPhoto(ME.id)}
              description={`${ME.role}, ${COMPANY.name}`}
              size="md"
            />
          </div>
        </Grid>
      </Section>

      <Team
        tone="subtle"
        variant="cards"
        columns={3}
        eyebrow="The team"
        title="The people behind the Pod"
        description="Everyone here grows on a Pod at home, and everyone takes a turn on the grow line."
        members={members}
        renderLink={asButton}
      />

      <Timeline
        alternate
        reveal
        align="center"
        eyebrow="Our story"
        title="From a desk lamp to Pod Max"
        description="Six winters, three gardens and one stubborn windowsill."
        items={story}
      />

      <Gallery
        tone="subtle"
        variant="masonry"
        columns={4}
        lightbox
        lightboxLabel="Photos from the workshop"
        eyebrow="From the workshop"
        title="What a week here looks like"
        description="Mostly plants. Open any photo to see it large."
        images={PHOTOS}
      />

      <Awards eyebrow="Recognition" title="Kind words, with trophies" items={AWARDS} />

      <CallToAction
        tone="inverse"
        title="Grow something this week"
        description="Pod Max ships in two to four days with six herb pods, and comes with a 60-day home trial."
        actions={
          <>
            <Button size="lg" icon={icon("cart")} onClick={() => go("store")}>
              Shop gardens
            </Button>
            <Button size="lg" intent="secondary" onClick={() => go("landing")}>
              Meet Pod Max
            </Button>
          </>
        }
      />

      <Footer
        tone="subtle"
        brand={<Wordmark onClick={() => go("landing")} />}
        tagline={COMPANY.tagline}
        columns={footerColumns}
        renderLink={asButton}
        legal={`© 2026 ${COMPANY.name}. All rights reserved.`}
        social={<span className={styles.domain}>{COMPANY.domain}</span>}
      />
    </div>
  );
}
