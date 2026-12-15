/**
 * DashboardPanel: one card of a dashboard, with a header, a range control and
 * a body that is loading, empty, failed or ready.
 *
 * The recipe for the block's root and its pure logic, shared by every adapter.
 * The markup each adapter renders is written out at the top of
 * `styles/dashboard-panel.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockDashboardPanelState, BlockPanelStatData, BlockRangeOptionData } from "./app.js";

/** The control a DashboardPanel's range is chosen with. */
export type BlockDashboardRangeControl = "segmented" | "select";

/** The padding around a DashboardPanel's body. */
export type BlockDashboardPanelPadding = "md" | "none";

/**
 * A DashboardPanel's root: what its body shows, and whether the body is
 * padded (`none` for a table that runs to the card's edges).
 *
 * Not a section band, so it carries no section classes.
 */
export const blockDashboardPanelStyles = cva("block-dashboard-panel", {
  variants: {
    state: {
      ready: "block-dashboard-panel--ready",
      loading: "block-dashboard-panel--loading",
      empty: "block-dashboard-panel--empty",
      error: "block-dashboard-panel--error",
    } satisfies Record<BlockDashboardPanelState, string>,
    padding: {
      md: "block-dashboard-panel--padding-md",
      none: "block-dashboard-panel--padding-none",
    } satisfies Record<BlockDashboardPanelPadding, string>,
  },
  defaultVariants: { state: "ready", padding: "md" },
});

export type BlockDashboardPanelVariants = VariantProps<typeof blockDashboardPanelStyles>;

/** The height of the skeleton a loading DashboardPanel draws when it is given none of its own. */
export const DASHBOARD_PANEL_SKELETON_HEIGHT = "15rem";

/** The hidden word read before a stat's change, for each way it can move. */
export const DASHBOARD_PANEL_CHANGE_LABELS: Readonly<
  Record<NonNullable<BlockPanelStatData["trend"]>, string>
> = {
  up: "Up",
  down: "Down",
  flat: "No change",
};

/** The word for one trend: the block's own `changeLabels` entry, or the default. */
export function dashboardPanelChangeLabel(
  trend: NonNullable<BlockPanelStatData["trend"]>,
  labels?: Partial<Record<NonNullable<BlockPanelStatData["trend"]>, string>>,
): string {
  return labels?.[trend] ?? DASHBOARD_PANEL_CHANGE_LABELS[trend];
}

/** A stat's key in a list: its label, which a panel never repeats. */
export function dashboardPanelStatKey(stat: Pick<BlockPanelStatData, "label">): string {
  return stat.label;
}

/**
 * The range a DashboardPanel shows as chosen: the value it holds when that is
 * one of its options, or the first option's. `undefined` without options.
 */
export function dashboardPanelRange(
  options: readonly BlockRangeOptionData[],
  value: string | null | undefined,
): string | undefined {
  if (value != null && options.some((option) => option.value === value)) return value;
  return options[0]?.value;
}

/**
 * Which of a DashboardPanel's body slots is drawn: the caller's content when
 * `ready`, and the slot named for the state otherwise.
 */
export function dashboardPanelBody(
  state: BlockDashboardPanelState | undefined,
): "children" | "loading" | "empty" | "error" {
  return state == null || state === "ready" ? "children" : state;
}
