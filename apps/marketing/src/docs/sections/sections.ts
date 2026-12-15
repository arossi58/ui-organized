/**
 * The docs sections as cards: one per heading in the sidebar, each with a
 * Blueprint motif from the Branding file's Motifs sheet and a tone.
 *
 * The motifs are the SVGs Figma exports for the "card grid" frame, kept as-is
 * so a re-export is a drop-in replacement. They are inlined rather than shown
 * through `<img>`, because an image can't see the page's custom properties and
 * so could never follow light/dark or the visitor's brand. The colours Figma
 * bakes in are mapped onto theme roles in `section-cards.module.css`.
 */
import { FIXED_LINKS, FOUNDATION_CATEGORIES } from "../components/DocsNav";
import { getDocsCategories, kebab, type DocsComponent } from "../registry";
import appBlocks from "./motifs/app-blocks.svg?raw";
import blocks from "./motifs/blocks.svg?raw";
import chart from "./motifs/chart.svg?raw";
import chat from "./motifs/chat.svg?raw";
import chevron from "./motifs/chevron.svg?raw";
import core from "./motifs/core.svg?raw";
import disclosure from "./motifs/disclosure.svg?raw";
import feedback from "./motifs/feedback.svg?raw";
import forms from "./motifs/forms.svg?raw";
import layout from "./motifs/layout.svg?raw";
import table from "./motifs/table.svg?raw";
import tiers from "./motifs/tiers.svg?raw";
import tree from "./motifs/tree.svg?raw";
import colour from "./motifs/colour.svg?raw";
import frameworks from "./motifs/frameworks.svg?raw";
import gates from "./motifs/gates.svg?raw";
import getStarted from "./motifs/get-started.svg?raw";
import icon from "./motifs/icon.svg?raw";
import rightToLeft from "./motifs/right-to-left.svg?raw";
import stack from "./motifs/stack.svg?raw";
import theme from "./motifs/theme.svg?raw";
import type from "./motifs/type.svg?raw";
import useWithAi from "./motifs/use-with-ai.svg?raw";

/**
 * A card's colour scheme. Each is built from theme tokens, so all of them
 * follow light/dark and the brand picker.
 *
 * - `ink`: the inverse of the page (dark on a light page, light on a dark one).
 * - `brand`: the brand's primary fill.
 * - `brand-soft`: a lighter mix of the brand fill, with dark text.
 * - `sand`: a surface tinted with the brand.
 * - `surface`: a plain raised surface.
 */
export type SectionTone = "ink" | "brand" | "brand-soft" | "sand" | "surface";

export interface DocsSectionLink {
  to: string;
  name: string;
  description?: string;
  /** The component, when the page is one: its Inspect story is the card's preview. */
  component?: DocsComponent;
  /** A motif to show in place of a live preview; wins over the story when set. */
  motif?: string;
}

export interface DocsSectionInfo {
  /** URL segment under `/docs/components/`. */
  slug: string;
  /** The sidebar heading this card stands for. */
  name: string;
  /** One sentence, shown as the section page's lede. */
  lede: string;
  tone: SectionTone;
  /** Inline SVG markup for the card's motif. */
  motif: string;
  /** What the section page lists, in sidebar order. */
  links: DocsSectionLink[];
}

interface SectionDesign {
  lede: string;
  tone: SectionTone;
  motif: string;
}

/** Tone and motif per section, as the Figma card grid pairs them. */
export const DESIGN: Record<string, SectionDesign> = {
  Foundations: {
    lede: "Setup, theming, color, type and the other parts every component sits on.",
    tone: "ink",
    motif: core,
  },
  Forms: { lede: "Inputs, pickers and controls for collecting what people enter.", tone: "brand", motif: forms },
  Actions: { lede: "Buttons and the other controls that make something happen.", tone: "ink", motif: chevron },
  Navigation: { lede: "Ways to move between pages and through a page.", tone: "sand", motif: tree },
  Overlay: { lede: "Dialogs, menus and popovers that open above the page.", tone: "surface", motif: tiers },
  Disclosure: { lede: "Content that opens and closes in place.", tone: "brand-soft", motif: disclosure },
  Feedback: { lede: "Toasts, alerts and progress that say what happened.", tone: "brand", motif: feedback },
  "Data Display": { lede: "Tables, lists and badges for showing data.", tone: "ink", motif: table },
  Chat: { lede: "The parts of a chat or assistant interface.", tone: "surface", motif: chat },
  Charts: { lede: "Every chart type, on shared axes and the same palette.", tone: "sand", motif: chart },
  Layout: { lede: "Shells, cards and dividers that hold a page together.", tone: "surface", motif: layout },
  Blocks: { lede: "Ready-made page sections for marketing sites.", tone: "brand-soft", motif: blocks },
  "App Blocks": { lede: "Ready-made screens and panels for apps.", tone: "ink", motif: appBlocks },
};

const FALLBACK: SectionDesign = { lede: "", tone: "surface", motif: layout };

/** One line for each fixed Foundations page, which has no story to read it from. */
const FIXED_DESCRIPTIONS: Record<string, string> = {
  "/docs": "What UI Organized is and how the docs are laid out.",
  "/docs/get-started": "Install a library, add the stylesheets and render a component.",
  "/docs/use-with-ai": "Give your coding agent the real components and tokens.",
  "/docs/theming": "Generate a theme, or override tokens by hand.",
  "/docs/foundations/color": "The palette and the semantic roles components use.",
  "/docs/foundations/typography": "The type scale, with matched line heights.",
  "/docs/foundations/right-to-left": "How components mirror for right-to-left languages.",
  "/docs/foundations/changelog": "What changed in each release.",
  "/docs/foundations/quality": "The quality gates every change runs through.",
};

/**
 * A motif for each fixed Foundations page, from the Branding file's Motifs
 * sheet (613:14507). Get started, Use with AI and Right-to-left were drawn for
 * these cards; the rest are the sheet's own.
 */
const FIXED_MOTIFS: Record<string, string> = {
  "/docs": frameworks,
  "/docs/get-started": getStarted,
  "/docs/use-with-ai": useWithAi,
  "/docs/theming": theme,
  "/docs/foundations/color": colour,
  "/docs/foundations/typography": type,
  "/docs/foundations/right-to-left": rightToLeft,
  "/docs/foundations/changelog": stack,
  "/docs/foundations/quality": gates,
};

/** Motifs for the foundation-category components, keyed the same way. */
const FOUNDATION_MOTIFS: Record<string, string> = {
  "/docs/icon": icon,
};

/** A story description as plain text: no Markdown links or code ticks. */
function plain(text: string | undefined): string | undefined {
  return text
    ?.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*?([^*]+)\*\*?/g, "$1");
}

function componentLink(component: DocsComponent): DocsSectionLink {
  return {
    to: `/docs/${component.slug}`,
    name: component.name,
    description: plain(component.description),
    component,
  };
}

/**
 * Every sidebar section that has something in it, in sidebar order. Foundations
 * comes first and lists the fixed pages plus the foundation-category stories,
 * exactly as the rail does. A section the registry has no components for (App
 * Blocks, until its stories land) is left out rather than linking to an empty
 * page.
 */
export function getDocsSections(): DocsSectionInfo[] {
  const categories = getDocsCategories();
  const foundationLinks: DocsSectionLink[] = [
    ...FIXED_LINKS.map((link) => ({
      to: link.to,
      name: link.label,
      description: FIXED_DESCRIPTIONS[link.to],
      motif: FIXED_MOTIFS[link.to],
    })),
    ...categories
      .filter((category) => FOUNDATION_CATEGORIES.has(category.name))
      .flatMap((category) => category.components.map(componentLink))
      // Foundation stories (Icon) are a glyph or two, too small to read as a
      // preview; they get a motif like the fixed pages around them.
      .map((link) => ({ ...link, motif: FOUNDATION_MOTIFS[link.to] })),
  ];

  const section = (name: string, links: DocsSectionLink[]): DocsSectionInfo => ({
    slug: kebab(name),
    name,
    links,
    ...(DESIGN[name] ?? FALLBACK),
  });

  return [
    section("Foundations", foundationLinks),
    ...categories
      .filter((category) => !FOUNDATION_CATEGORIES.has(category.name))
      .map((category) => section(category.name, category.components.map(componentLink))),
  ].filter((entry) => entry.links.length > 0);
}

export function getDocsSection(slug: string | undefined): DocsSectionInfo | undefined {
  return slug ? getDocsSections().find((entry) => entry.slug === slug) : undefined;
}

/** Where a sidebar section's card goes. */
export function sectionPath(slug: string): string {
  return `/docs/components/${slug}`;
}
