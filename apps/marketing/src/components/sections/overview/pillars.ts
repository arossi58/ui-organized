import type { ComponentType } from "react";
import { Boxes, Component, Github, Palette, RefreshCw } from "lucide-react";
import { TOOLS } from "../../../lib/tools";
import { LINKS } from "../../../lib/links";

type LucideIcon = ComponentType<Record<string, unknown>>;

/** A point a pillar makes, set as plain text because it has no page here to open. */
export interface PillarFeature {
  icon: LucideIcon;
  title: string;
}

/**
 * An info card. Only for a page on this site, which the path type enforces: a
 * destination elsewhere is a button, and a point with no destination is a
 * feature.
 */
export interface PillarLink {
  icon: LucideIcon;
  title: string;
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
  to: `/tools/${tool.id}`,
  badge: tool.status === "soon" ? "Soon" : undefined,
}));

export const PILLARS: Pillar[] = [
  {
    id: "design",
    heading: "A Figma library that keeps growing",
    lead: "A fully built design system in Figma, free and highly configurable.",
    art: "design",
    features: [
      { icon: Component, title: "Component library" },
      { icon: Palette, title: "Token variables" },
      { icon: RefreshCw, title: "Synced with code" },
    ],
    links: [],
    ctas: [
      { label: "Get the Figma library", href: LINKS.figmaLibrary, external: true, primary: true },
      { label: "Build a theme", href: "/tools/theme-builder" },
    ],
  },
  {
    id: "tools",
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
    heading: "Components you can install",
    lead: "Accessible components for React, Svelte, Vue, and Angular, themed by the design tokens. Install from npm and what you ship matches what's in Figma.",
    art: "code",
    features: [
      { icon: Boxes, title: "Tokens & utilities" },
      { icon: Github, title: "Open source" },
    ],
    links: [],
    frameworks: true,
    ctas: [
      { label: "Browse components", href: "/docs", primary: true },
      { label: "View on GitHub", href: LINKS.github, external: true },
    ],
  },
];
