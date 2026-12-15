import type { ComponentType } from "react";
import { Component, Figma, Github, Palette, Plug } from "lucide-react";
import { TOOLS } from "../../../lib/tools";
import { LINKS } from "../../../lib/links";

type LucideIcon = ComponentType<Record<string, unknown>>;

interface PillarLinkBase {
  icon: LucideIcon;
  title: string;
  /** Status chip for a tool that is not live yet. */
  badge?: string;
  /** Spans the whole row rather than one of its two columns. */
  wide?: boolean;
}

/**
 * A link card: a page on this site (`to`, which the path type enforces), or a
 * destination elsewhere (`href`), which opens in a new tab.
 */
export type PillarLink = PillarLinkBase & ({ to: `/${string}` } | { href: string });

export interface Pillar {
  id: "design" | "tools" | "code";
  heading: string;
  lead: string;
  /** Basename of the card's animation under public/card-animations/. */
  art: string;
  /** One card per library, each opening Get started with that library chosen. */
  frameworks?: boolean;
  /** The pillar's destinations, as cards (under the library cards, if any). */
  links: PillarLink[];
}

/** The live tools, read from the registry. Planned ones stay in the /tools gallery. */
const TOOL_LINKS: PillarLink[] = TOOLS.filter((tool) => tool.status !== "planned" && !tool.hidden).map((tool) => ({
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
    links: [
      { icon: Figma, title: "Get the Figma library", href: LINKS.figmaLibrary },
      { icon: Palette, title: "Build a theme", to: "/tools/theme-builder" },
    ],
  },
  {
    id: "tools",
    heading: "Tools that do the tedious work.",
    lead: "A growing ecosystem of tools for on the web and in Figma.",
    art: "plugins-tools",
    links: [
      ...TOOL_LINKS,
      { icon: Plug, title: "Figma Plugins", href: LINKS.figmaProfile, wide: true },
    ],
  },
  {
    id: "code",
    heading: "Components you can install",
    lead: "Accessible components for React, Svelte, Vue, and Angular, themed by the design tokens. Install from npm and what you ship matches what's in Figma.",
    art: "code",
    frameworks: true,
    links: [
      { icon: Component, title: "Browse components", to: "/docs" },
      { icon: Github, title: "View on GitHub", href: LINKS.github },
    ],
  },
];
