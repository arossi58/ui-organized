/**
 * The docs-site slug of every component that has a page.
 *
 * Duplicated from the docs registry deliberately. The registry computes its
 * slugs at runtime from globbed story titles, and a `Record<ComponentSlug, …>`
 * needs them at compile time — that is what turns "you added a component and
 * forgot its guide" into a type error, and what makes a mistyped
 * cross-reference (`instead: ["progres"]`) fail while you are authoring rather
 * than as a dead link in production.
 *
 * `usage.test.ts` in the marketing app asserts this list is exactly
 * `docsComponents.map((c) => c.slug)`, so the duplication cannot drift silently.
 */
export const COMPONENT_SLUGS = [
  "accordion",
  "activity-feed",
  "alert",
  "alert-dialog",
  "angle-slider",
  "app-shell",
  "area-chart",
  "attachment",
  "auth-form",
  "avatar",
  "avatar-group",
  "avatar-label",
  "awards",
  "banner",
  "bar-chart",
  "billing-overview",
  "blog-posts",
  "breadcrumb",
  "button",
  "calendar",
  "call-to-action",
  "candlestick-chart",
  "card",
  "careers",
  "cart",
  "carousel",
  "category-filters",
  "changelog",
  "chat-panel",
  "checkbox",
  "checkout",
  "checkbox-card-group",
  "chip",
  "clipboard",
  "code-block",
  "collapsible",
  "collection-header",
  "color-picker",
  "combobox",
  "command-menu",
  "comment-thread",
  "comparison-table",
  "composed-chart",
  "contact",
  "context-menu",
  "cookie-consent",
  "dashboard-panel",
  "data-table",
  "date-input",
  "date-range-input",
  "date-time-input",
  "description-list",
  "detail-header",
  "dialog",
  "distribution-chart",
  "divider",
  "donut-chart",
  "dot-chart",
  "drawer",
  "editable",
  "empty-state",
  "event-calendar",
  "events",
  "faq",
  "feature-grid",
  "feature-tabs",
  "featured-icon",
  "field-error",
  "file-upload",
  "floating-panel",
  "footer",
  "funnel-chart",
  "gallery",
  "gauge-chart",
  "gantt-chart",
  "header-nav",
  "heatmap-chart",
  "hero",
  "histogram-chart",
  "hover-card",
  "icon",
  "image-cropper",
  "input",
  "integrations",
  "item",
  "kanban-board",
  "kbd",
  "line-chart",
  "link-page",
  "listbox",
  "locations",
  "logo-cloud",
  "map-chart",
  "marimekko-chart",
  "marker",
  "marquee",
  "menu",
  "menubar",
  "message",
  "message-scroller",
  "meter",
  "metrics",
  "navigation",
  "navigation-menu",
  "network-chart",
  "number-field",
  "onboarding-checklist",
  "page-header",
  "page-loader",
  "pagination",
  "password-input",
  "pin-input",
  "popover",
  "portfolio",
  "pricing",
  "product-card",
  "product-grid",
  "product-header",
  "profile-header",
  "progress",
  "prompt-input",
  "prose",
  "qr-code",
  "radar-chart",
  "radial-chart",
  "radio-card-group",
  "radio-group",
  "range",
  "rating-group",
  "resource-page",
  "reviews",
  "sankey-chart",
  "scatter-chart",
  "scroll-area",
  "search-input",
  "section",
  "segmented-control",
  "service-status",
  "select",
  "settings-section",
  "sheet",
  "signature-pad",
  "skeleton",
  "sparkline",
  "spinner",
  "split-section",
  "splitter",
  "stat",
  "status-page",
  "steps",
  "sunburst-chart",
  "switch",
  "tabs",
  "tag",
  "tag-group",
  "tags-input",
  "team",
  "testimonials",
  "text-area",
  "timeline",
  "timer",
  "toast",
  "todo-list",
  "toggle",
  "toolbar",
  "tooltip",
  "tour",
  "trace",
  "tree-chart",
  "tree-view",
  "treemap-chart",
  "video-embed",
  "waffle-chart",
  "waterfall-chart",
  "wizard",
] as const;

export type ComponentSlug = (typeof COMPONENT_SLUGS)[number];

/**
 * Components with a docs page but no usage guide yet.
 *
 * Empty today: all 68 components have a guide. A component that ships ahead of
 * its guide goes here, because each guide is hand-authored prose about when to
 * reach for a component and when not to, and there is no generating it.
 *
 * Listing them here rather than loosening `USAGE_GUIDES` to a `Partial` keeps the
 * guarantee this file exists for: `USAGE_GUIDES` is typed as every slug *except*
 * these, so adding component 69 without a guide is still a compile error. The
 * only way into this list is deliberately, in a diff someone reviews.
 *
 * `hasUsageGuide` gates the Usage tab, so a component here simply does not show
 * one. Nothing renders broken; it is just missing.
 */
export const PENDING_USAGE_SLUGS = [] as const satisfies readonly ComponentSlug[];

export type PendingUsageSlug = (typeof PENDING_USAGE_SLUGS)[number];

/** Every slug that must have a guide — the total the `Record` below is keyed on. */
export type WrittenUsageSlug = Exclude<ComponentSlug, PendingUsageSlug>;

/**
 * `date-range-input` → `DateRangeInput`.
 *
 * The fallback display name for a cross-reference whose target has no guide
 * yet. Every slug in the system is the kebab of its exported symbol, so this
 * reverses cleanly; the docs site prefers the registry's real name, and only
 * falls back to this when a component is referenced before its page exists.
 */
export function pascalFromSlug(slug: string): string {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}
