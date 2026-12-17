/**
 * The cases LinkPage is compared in, shared by the SSR spec (`src/cases`) and
 * the browser scenarios. Playwright loads the scenarios without Vite, so this
 * file imports types and nothing else: no `.svelte` or `.vue` file, and no
 * value from a package. `propsOf` comes from `blockMarketing.ts`, a sibling.
 *
 * Text is passed as strings: `description` is a text prop in the ports. Links
 * are blocks-core's `BlockLinkPageItemData` and `BlockLinkPageSocialData` with
 * an `href`; a router link is not in these cases (see `blockMarketing.ts`).
 * Icons are `check` and `info`, the names every framework's stub icon set
 * registers. No case has an `avatar` URL, so the avatar draws initials and no
 * capture waits on an image. `as` stands for React's `render`.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is `blockMarketing.ts`'s, word for word: a case's
 * `props.slots` maps slot name to text; a slot present renders as exactly
 * `<div class="parity-slot" data-slot="<name>">text</div>`; a slot absent
 * passes nothing at all; `slots` is the fixture's to read, never a prop the
 * block is given. LinkPage has one slot, `footer`, and no per-item slot.
 */
import type {
  BlockLinkPageItemData,
  BlockLinkPageSocialData,
  BlockTone,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** Slot: `footer`. */
export type LinkPageCaseProps = {
  name: string;
  description?: string;
  links: BlockLinkPageItemData[];
  socials?: BlockLinkPageSocialData[];
  tone?: BlockTone;
  fill?: boolean;
  headingLevel?: HeadingLevel;
  linksLabel?: string;
  socialsLabel?: string;
  as?: string;
  slots?: ParitySlots;
};

/** A featured link, one with an icon and a description, one with its own id, and a plain one. */
const LINKS: BlockLinkPageItemData[] = [
  { label: "Read the docs", href: "#docs", featured: true },
  {
    label: "Theme Builder",
    href: "#builder",
    description: "Pick a colour, export a theme",
    icon: "check",
  },
  { id: "new", label: "What's new", href: "#changelog", icon: "info" },
  { label: "Source", href: "#source", description: "Every line of it" },
];

/** Two icons, named by their labels, and a text link. */
const SOCIALS: BlockLinkPageSocialData[] = [
  { label: "Email", href: "#email", icon: "check" },
  { label: "Community", href: "#community", icon: "info" },
  { label: "Newsletter", href: "#newsletter" },
];

const NAME = "Vinny Rossi";

export const LINK_PAGE_CASES: BlockCase<LinkPageCaseProps>[] = [
  { name: "default", props: { name: NAME, links: LINKS } },
  {
    name: "everything",
    props: {
      name: NAME,
      description: "Draws the system before anyone builds it.",
      links: LINKS,
      socials: SOCIALS,
      slots: { footer: "Made by hand" },
    },
  },
  { name: "description", props: { name: NAME, description: "Design lead.", links: LINKS } },
  { name: "socials", props: { name: NAME, links: LINKS, socials: SOCIALS } },
  // No links: no nav. No socials: no list.
  { name: "no links", props: { name: NAME, links: [], socials: [] } },
  { name: "no links, socials", props: { name: NAME, links: [], socials: SOCIALS } },
  { name: "footer", props: { name: NAME, links: LINKS, slots: { footer: "Made by hand" } } },
  { name: "fill off", props: { name: NAME, fill: false, links: LINKS } },
  { name: "heading level 2", props: { name: NAME, headingLevel: 2, links: LINKS } },
  {
    name: "labels",
    props: {
      name: NAME,
      linksLabel: "Pages",
      socialsLabel: "Elsewhere",
      links: LINKS,
      socials: SOCIALS,
    },
  },
  // A single word gives the avatar one initial.
  { name: "one-word name", props: { name: "Vinny", links: LINKS } },
  { name: "tone/subtle", props: { name: NAME, tone: "subtle", links: LINKS } },
  // `data-tone="inverse"` on the root.
  { name: "tone/inverse", props: { name: NAME, tone: "inverse", links: LINKS, socials: SOCIALS } },
  { name: "tone/none", props: { name: NAME, tone: "none", links: LINKS } },
  { name: "as/main", props: { name: NAME, as: "main", links: LINKS } },
];
