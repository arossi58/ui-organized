/**
 * Shared size config for dynamic-sizing controls (buttons, toggles, inputs,
 * selects, date fields, etc.) — the single source of truth for how content
 * scales with a control's size variant.
 *
 *   size   height   icon   font
 *   sm     28px     14px   body-medium (14px)
 *   md     32px     16px   body-large  (16px)
 *   lg     40px     18px   body-large  (16px)
 *
 * The icon follows the label, not the box: about the label's size, half the
 * control's height or a little under. At the heights shadcn/ui shares with us
 * (28 and 32px) these are its icon sizes; lg holds a 16px label where shadcn's
 * is 14px, so it takes 18px to keep the same icon-to-label proportion. Growing
 * it with the box instead (16, 20, 24px) left lg's icon half again as tall
 * as its label.
 *
 * Control HEIGHT is separate (`--control-height-{sm,md,lg}`, derived from the
 * body-large line height + padding); this only governs the icon edge length and
 * the text style applied to each size. Spinner's sm/md/lg are the same edges,
 * so a loading control's spinner fills the icon's slot exactly.
 */
export type ControlSize = "sm" | "md" | "lg";

/** Icon edge length (px) per control size. */
export const CONTROL_ICON_SIZE: Record<ControlSize, number> = {
  sm: 14,
  md: 16,
  lg: 18,
};

/** Typography utility class per control size (small steps down to body-medium). */
export const CONTROL_TEXT_CLASS: Record<ControlSize, string> = {
  sm: "text-default-body-medium",
  md: "text-default-body-large",
  lg: "text-default-body-large",
};
