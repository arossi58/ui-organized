import { cva, type VariantProps } from "class-variance-authority";

/**
 * The top of a page: an optional breadcrumb trail, the title and a line of
 * description, the page's actions, and an optional row of tabs. `md` suits an
 * app page; `lg` a docs or landing page.
 *
 * The root is a plain block, not `<header>`: a `<header>` outside `<main>` is a
 * banner landmark, and the app's own header is already the one banner.
 */
export const pageHeaderStyles = cva("page-header", {
  variants: {
    size: {
      md: "page-header--md",
      lg: "page-header--lg",
    },
    divided: {
      true: "page-header--divided",
    },
    tabs: {
      true: "page-header--tabs",
    },
  },
  defaultVariants: {
    size: "md",
  },
});

export type PageHeaderVariants = VariantProps<typeof pageHeaderStyles>;
export type PageHeaderSize = "md" | "lg";

/**
 * A section's title row, one level down from PageHeader: an optional eyebrow,
 * the title, a line of description and the section's actions. `size: "lg"` and
 * `align: "center"` are for marketing sections, which reuse it.
 */
export const sectionHeaderStyles = cva("section-header", {
  variants: {
    size: {
      sm: "section-header--sm",
      md: "section-header--md",
      lg: "section-header--lg",
    },
    align: {
      start: "",
      center: "section-header--center",
    },
    divided: {
      true: "section-header--divided",
    },
  },
  defaultVariants: {
    size: "md",
    align: "start",
  },
});

export type SectionHeaderVariants = VariantProps<typeof sectionHeaderStyles>;
export type SectionHeaderSize = "sm" | "md" | "lg";

/** The row that closes a section: a status line ("Showing 1 to 10") and its actions. */
export const sectionFooterStyles = cva("section-footer", {
  variants: {
    divided: {
      true: "section-footer--divided",
    },
  },
});

export type SectionFooterVariants = VariantProps<typeof sectionFooterStyles>;

/** The type class each part takes, per size. */
export const PAGE_HEADER_TEXT_CLASS: Record<
  PageHeaderSize,
  { title: string; description: string }
> = {
  md: { title: "text-strong-heading-medium", description: "text-default-body-medium" },
  lg: { title: "text-strong-heading-large", description: "text-default-body-large" },
};

export const SECTION_HEADER_TEXT_CLASS: Record<
  SectionHeaderSize,
  { eyebrow: string; title: string; description: string }
> = {
  sm: {
    eyebrow: "text-strong-body-small",
    title: "text-strong-body-large",
    description: "text-default-body-medium",
  },
  md: {
    eyebrow: "text-strong-body-medium",
    title: "text-strong-heading-small",
    description: "text-default-body-medium",
  },
  lg: {
    eyebrow: "text-strong-body-large",
    title: "text-strong-display-medium",
    description: "text-default-body-large",
  },
};

const SECTION_HEADER_PARTS = ["eyebrow", "title", "description"] as const;
const SECTION_HEADER_TYPE_PROPERTIES = [
  "font-family",
  "font-size",
  "font-weight",
  "line-height",
  "color",
] as const;

/** A SectionHeader type hook: `--section-header-{part}-{property}`. */
export type SectionHeaderHook =
  `--section-header-${(typeof SECTION_HEADER_PARTS)[number]}-${(typeof SECTION_HEADER_TYPE_PROPERTIES)[number]}`;

/**
 * Custom properties a page can set to restyle every SectionHeader's eyebrow,
 * title and description, such as a site's own display face for titles. The
 * stylesheet reads them and never declares them, so they inherit from wherever
 * they are set (`:root`, a page wrapper or one header), and unset each part
 * keeps its text class's value at every size. They are not theme tokens: the
 * token contract lists them under `hooks`.
 */
export const SECTION_HEADER_HOOKS: readonly SectionHeaderHook[] = SECTION_HEADER_PARTS.flatMap(
  (part) =>
    SECTION_HEADER_TYPE_PROPERTIES.map(
      (property) => `--section-header-${part}-${property}` as SectionHeaderHook,
    ),
);

/** The type class of a SectionFooter's status line. */
export const SECTION_FOOTER_TEXT_CLASS = "text-default-body-medium";
