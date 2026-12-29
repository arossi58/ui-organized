import { CONTRAST_PAIRS, contrastRatio } from "@ui-organized/utils";

/** A semantic color the advanced settings list, by its CSS name and a plain one. */
export interface ColorRole {
  token: string;
  label: string;
}

export interface ColorRoleGroup {
  id: string;
  label: string;
  roles: readonly ColorRole[];
}

const STATUSES = [
  ["success", "Success"],
  ["info", "Info"],
  ["info-secondary", "Info secondary"],
  ["caution", "Caution"],
  ["warning", "Warning"],
  ["error", "Error"],
] as const;

/**
 * The colors a theme can pick by hand. Not every semantic color: the primary
 * button's come from the brand and its shade, the chart palette is chosen as a
 * set, and the translucent overlays are an alpha over whatever is under them.
 */
export const COLOR_ROLE_GROUPS: readonly ColorRoleGroup[] = [
  {
    id: "surface",
    label: "Surfaces",
    roles: [
      { token: "--color-surface-base", label: "Page" },
      { token: "--color-surface-primary", label: "Card" },
      { token: "--color-surface-secondary", label: "Muted fill" },
    ],
  },
  {
    id: "border",
    label: "Borders",
    roles: [
      { token: "--color-border-primary", label: "Border" },
      { token: "--color-border-secondary", label: "Subtle border" },
      { token: "--color-border-data-entry", label: "Field border" },
      { token: "--color-interactive-focus", label: "Focus ring" },
    ],
  },
  {
    id: "content",
    label: "Text",
    roles: [
      { token: "--color-content-primary", label: "Text" },
      { token: "--color-content-secondary", label: "Secondary text" },
      { token: "--color-content-tertiary", label: "Tertiary text" },
      { token: "--color-content-placeholder", label: "Placeholder" },
      { token: "--color-interactive-tertiary-default", label: "Link and outline button" },
    ],
  },
  {
    id: "status",
    label: "Status",
    roles: STATUSES.flatMap(([id, label]) => [
      { token: `--color-status-${id}`, label },
      { token: `--color-status-${id}-bg`, label: `${label} fill` },
      { token: `--color-status-${id}-content`, label: `${label} text` },
    ]),
  },
];

const LABELS = new Map<string, string>([
  ...COLOR_ROLE_GROUPS.flatMap((g) => g.roles.map((r) => [r.token, r.label] as const)),
  // The rest of what a contrast problem can name.
  ["--color-content-light", "Light text"],
  ["--color-status-error-message", "Error message"],
  ["--color-interactive-destructive-default-ghost", "Destructive text"],
  ["--color-interactive-contents", "Button label"],
  ["--color-interactive-primary-default", "Primary button"],
  ["--color-interactive-primary-hover", "Hovered primary button"],
  ["--color-interactive-primary-active", "Pressed primary button"],
  ["--color-interactive-tertiary-hover", "Hovered outline button"],
  ["--color-interactive-tertiary-active", "Pressed outline button"],
  ["--color-chart-1", "First chart color"],
  ["--color-chart-brand-1", "First brand chart color"],
  ["--color-chart-other", "Other in charts"],
]);

/** A token's plain name, or the token itself when the settings don't list it. */
export const roleLabel = (token: string): string => LABELS.get(token) ?? token.replace(/^--/, "");

export interface ContrastProblem {
  fg: string;
  bg: string;
  ratio: number;
  min: number;
}

/** Status text on its own fill has no floor in the pairs table, but it is still text. */
const STATUS_TEXT_MIN = 4.5;

/** The pairs `token` is part of that fall short, in `colors` as resolved. */
export function contrastProblems(token: string, colors: Record<string, string>): ContrastProblem[] {
  const opaque = (name: string) => /^#[0-9a-f]{6}$/i.test(colors[name] ?? "");
  return CONTRAST_PAIRS.flatMap((pair) => {
    const min = pair.standard ?? (/^--color-status-.+-content$/.test(pair.fg) ? STATUS_TEXT_MIN : null);
    if (min === null) return [];
    const bgs = pair.fg === token ? pair.bgs : pair.bgs.filter((bg) => bg === token);
    return bgs.flatMap((bg) => {
      if (!opaque(pair.fg) || !opaque(bg)) return [];
      const ratio = contrastRatio(colors[pair.fg]!, colors[bg]!);
      return ratio < min ? [{ fg: pair.fg, bg, ratio, min }] : [];
    });
  });
}
