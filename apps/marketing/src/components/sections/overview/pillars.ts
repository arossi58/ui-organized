import type { ComponentType } from "react";
import { Boxes, Component, Github, Palette, RefreshCw } from "lucide-react";
import { TOOLS } from "../../../lib/tools";
import { LINKS } from "../../../lib/links";

type LucideIcon = ComponentType<Record<string, unknown>>;

/** A point a pillar makes, set as plain text because it has no page here to open. */
export interface PillarFeature {
  icon: LucideIcon;
  title: string;
  desc: string;
}

/**
 * An info card. Only for a page on this site, which the path type enforces: a
 * destination elsewhere is a button, and a point with no destination is a
 * feature.
 */
export interface PillarLink {
  icon: LucideIcon;
  title: string;
  desc: string;
  to: `/${string}`;
  /** Status chip for a tool that is not live yet. */
  badge?: string;
}

export interface PillarCta {
  label: string;
  href: string;
  external?: boolean;
  primary?: boolean;
}

export interface Pillar {
  id: "design" | "tools" | "code";
  /** The pillar's name, set small above its heading. */
  eyebrow: string;
  heading: string;
  lead: string;
  /** Basename of the card's animation under public/card-animations/. */
  art: string;
  features: PillarFeature[];
  links: PillarLink[];
  /** One card per library, each opening Get started with that library chosen. */
  frameworks?: boolean;
  ctas: PillarCta[];
}

/** The live tools, read from the registry. Planned ones stay in the /tools gallery. */
const TOOL_LINKS: PillarLink[] = TOOLS.filter((tool) => tool.status !== "planned").map((tool) => ({
  icon: tool.icon,
  title: tool.name,
  desc: tool.tagline,
  to: `/tools/${tool.id}`,
  badge: tool.status === "soon" ? "Soon" : undefined,
}));

export const PILLARS: Pillar[] = [
  {
    id: "design",
    eyebrow: "Design",
    heading: "A Figma library that keeps growing",
    lead: "A fully built design system in Figma, free and highly configurable.",
    art: "design",
    features: [
      {
        icon: Component,
        title: "Component library",
        desc: "Buttons, inputs, cards, and navigation built with variants and auto-layout to mirror the React components.",
      },
      {
        icon: Palette,
        title: "Token variables",
        desc: "Color, typography, spacing, and radius as Figma variables, with light and dark modes wired up.",
      },
      {
        icon: RefreshCw,
        title: "Synced with code",
        desc: "The Figma plugin imports and exports your theme to keep design and code in sync.",
      },
    ],
    links: [],
    ctas: [
      { label: "Get the Figma library", href: LINKS.figmaLibrary, external: true, primary: true },
      { label: "Build a theme", href: "/tools/theme-builder" },
    ],
  },
  {
    id: "tools",
    eyebrow: "Tools",
    heading: "Tools that do the tedious work.",
    lead: "A growing ecosystem of tools for on the web and in Figma.",
    art: "plugins-tools",
    features: [],
    links: TOOL_LINKS,
    ctas: [
      { label: "Open the tools", href: "/tools", primary: true },
      { label: "Figma Plugins", href: LINKS.figmaProfile, external: true },
    ],
  },
  {
    id: "code",
    eyebrow: "Code",
    heading: "Components you can install",
    lead: "Accessible components for React, Svelte, Vue, and Angular, themed by the design tokens. Install from npm and what you ship matches what's in Figma.",
    art: "code",
    features: [
      {
        icon: Boxes,
        title: "Tokens & utilities",
        desc: "@ui-organized/tokens and utils generate CSS variables and typed values from one config.",
      },
      {
        icon: Github,
        title: "Open source",
        desc: "Apache-2.0 on GitHub. Browse the source, file an issue, or open a PR.",
      },
    ],
    links: [],
    frameworks: true,
    ctas: [
      { label: "Browse components", href: "/docs", primary: true },
      { label: "View on GitHub", href: LINKS.github, external: true },
    ],
  },
];
