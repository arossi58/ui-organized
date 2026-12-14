/**
 * The cases Team is compared in, shared by the SSR spec (`src/cases/Team.tsx`)
 * and the browser scenarios. Playwright loads the scenarios without Vite, so
 * this file imports types and nothing else: no `.svelte` or `.vue` file, and no
 * value from a package.
 *
 * Text is passed as strings and links as blocks-core's `BlockIconLinkData` with
 * an `href`. A router link (React's `render` and `renderLink`) is not in these
 * cases: every framework overrides a link its own way, so the ports' unit tests
 * cover it. Icons are `check` and `info`, the names every framework's stub icon
 * set registers. Avatars have no `avatar` URL, so each draws initials and no
 * capture waits on an image.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is blockMarketing.ts's (its top comment), restated for Team:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    Team has one slot, `invite`: the last cell, styled to match the variant.
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="invite">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots` passes nothing: no React prop, no snippet, no
 *    `<template #invite>`, nothing projected. "Is there an invite?" has to get
 *    the same answer in every framework.
 *  - A member's `role` and `bio` are plain strings here (React widens them to
 *    nodes), so Team has no per-item slot.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 */
import type {
  BlockAlign,
  BlockTeamColumns,
  BlockTeamMemberData,
  BlockTeamVariant,
  BlockTone,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** Slot: `invite`. */
export type TeamCaseProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  "aria-label"?: string;
  members: BlockTeamMemberData[];
  variant?: BlockTeamVariant;
  align?: BlockAlign;
  columns?: BlockTeamColumns;
  tone?: BlockTone;
  slots?: ParitySlots;
};

/** Two icon links (named by their labels) and a text link. */
const ROWAN: BlockTeamMemberData = {
  name: "Rowan Hale",
  role: "Design lead",
  bio: "Draws the system before anyone builds it.",
  links: [
    { label: "Rowan Hale's site", href: "#rowan", icon: "info" },
    { label: "Email Rowan Hale", href: "#email-rowan", icon: "check" },
  ],
};

/** An id, and one text link. */
const IRIS: BlockTeamMemberData = {
  id: "iris",
  name: "Iris Okafor",
  role: "Engineer",
  bio: "Keeps the four libraries in step.",
  links: [{ label: "Writing", href: "#writing" }],
};

/** No bio and no links: on a wall, a picture rather than a link. */
const SAM: BlockTeamMemberData = { name: "Sam Whitby", role: "Founder" };

/** A first link with nowhere to go: on a wall, still a picture. */
const NOOR: BlockTeamMemberData = {
  name: "Noor Haddad",
  role: "Product manager",
  links: [{ label: "Noor Haddad" }, { label: "Email Noor Haddad", href: "#noor", icon: "check" }],
};

export const TEAM_MEMBERS: BlockTeamMemberData[] = [ROWAN, IRIS, SAM, NOOR];

const HEADING = {
  eyebrow: "Team",
  title: "The people behind it",
  description: "A small team, building in the open.",
};

export const TEAM_CASES: BlockCase<TeamCaseProps>[] = [
  { name: "default", props: { ...HEADING, members: TEAM_MEMBERS } },
  {
    name: "variant/cards, invite",
    props: {
      variant: "cards",
      align: "start",
      title: "Meet the team",
      members: TEAM_MEMBERS,
      slots: { invite: "We're hiring" },
    },
  },
  {
    name: "variant/list",
    props: { variant: "list", align: "start", title: "Leadership", members: TEAM_MEMBERS },
  },
  {
    name: "variant/wall, invite",
    props: {
      variant: "wall",
      title: "Everyone",
      members: TEAM_MEMBERS,
      slots: { invite: "Join us" },
    },
  },
  { name: "columns/2", props: { columns: 2, title: "Founders", members: [ROWAN, IRIS] } },
  {
    name: "variant/cards, columns/4",
    props: { variant: "cards", columns: 4, title: "Team", members: TEAM_MEMBERS },
  },
  // No title: no SectionHeader, and the section is named by aria-label.
  { name: "no title", props: { "aria-label": "Team", members: TEAM_MEMBERS } },
  { name: "headingLevel/3", props: { ...HEADING, headingLevel: 3, members: TEAM_MEMBERS } },
  {
    name: "tone/inverse",
    props: { tone: "inverse", variant: "wall", title: "Everyone", members: TEAM_MEMBERS },
  },
];
