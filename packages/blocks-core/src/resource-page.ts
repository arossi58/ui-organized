/**
 * ResourcePage: its class recipes, its default screen-reader words, and the
 * little logic every adapter shares: which view is chosen and the tab that
 * stands for it, what the table region shows, and which panel is open.
 *
 * The markup each adapter renders is written out at the top of
 * `styles/resource-page.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockResourcePageState, BlockResourcePanel, BlockResourceViewData } from "./app.js";
import {
  blockCanFocus,
  blockFirstFocusable,
  blockFocusableBeside,
  type BlockFocusElement,
} from "./focus.js";
import { blockCountLabel } from "./shared.js";

/** A ResourcePage's root, on top of the section classes: what its table region shows. */
export const blockResourcePageStyles = cva("block-resource-page", {
  variants: {
    state: {
      ready: "block-resource-page--ready",
      loading: "block-resource-page--loading",
      empty: "block-resource-page--empty",
      error: "block-resource-page--error",
    } satisfies Record<BlockResourcePageState, string>,
  },
  defaultVariants: { state: "ready" },
});

export type BlockResourcePageVariants = VariantProps<typeof blockResourcePageStyles>;

/**
 * The bar over the table that holds the selection's count, its actions and
 * its clear button. `active` (a count over 0) draws the bar; without it the
 * element is only its empty live region, and takes no room.
 */
export const blockResourceBulkStyles = cva("block-resource-page__bulk", {
  variants: {
    active: {
      true: "block-resource-page__bulk--active",
      false: "",
    },
  },
  defaultVariants: { active: false },
});

export type BlockResourceBulkVariants = VariantProps<typeof blockResourceBulkStyles>;

/**
 * The block's screen-reader words, unless its `*Label` props say otherwise.
 * `{count}` in `selected` is the number of selected records.
 */
export const RESOURCE_PAGE_LABELS = {
  /** The views' group. */
  views: "Views",
  /** The search box, when `search.label` names none. */
  search: "Search",
  /** The selection's count, shown in the bulk bar and announced. */
  selected: "Selected: {count}",
} as const;

/** The selection's count in words: every `{count}` in `template` replaced. */
export function resourceSelectedLabel(template: string, count: number): string {
  return blockCountLabel(template, count);
}

/** Whether the bulk bar shows: only for a whole count over 0. */
export function resourceBulkActive(selectedCount: number | null | undefined): boolean {
  return typeof selectedCount === "number" && Number.isFinite(selectedCount) && selectedCount > 0;
}

/**
 * The view that is chosen: `id` when a view has it, or the first view's.
 * `null` without views.
 */
export function resolveResourceView(
  views: readonly Pick<BlockResourceViewData, "id">[] | undefined,
  id: string | null | undefined,
): string | null {
  if (!views?.length) return null;
  return views.some((view) => view.id === id) ? (id as string) : views[0]!.id;
}

/**
 * The Tabs value that stands for a view: its position, as a string. A view's
 * id is the caller's and may hold anything; a tab's value ends up in element
 * ids, so the position goes there instead.
 */
export function resourceViewTabValue(
  views: readonly Pick<BlockResourceViewData, "id">[],
  id: string | null,
): string {
  const index = views.findIndex((view) => view.id === id);
  return String(index < 0 ? 0 : index);
}

/** The view a Tabs value stands for, or `null` for a value no view has. */
export function resourceViewTabId(
  views: readonly Pick<BlockResourceViewData, "id">[],
  value: string | number,
): string | null {
  return views[Number(value)]?.id ?? null;
}

/**
 * What the table region draws: the slot for `state` when the block was given
 * one, or the table. A state without its slot leaves the table in place (it
 * may show its own skeleton or empty row), and `loading` still marks the
 * region busy.
 */
export function resourcePageBody(
  state: BlockResourcePageState | undefined,
  has: { loading?: boolean; empty?: boolean; error?: boolean },
): "table" | "loading" | "empty" | "error" {
  if (state === "loading" && has.loading) return "loading";
  if (state === "empty" && has.empty) return "empty";
  if (state === "error" && has.error) return "error";
  return "table";
}

/**
 * The table region's accessible name: `tableLabel`, or the title's text
 * (`titleText`, or the title itself when it is a string).
 */
export function resourceTableLabel(
  tableLabel: string | null | undefined,
  titleText: string | null | undefined,
  title: unknown,
): string | undefined {
  return tableLabel ?? titleText ?? (typeof title === "string" ? title : undefined);
}

/**
 * The panel that is open: `panel`, when the block was given what that panel
 * shows. `edit` without an `edit`, or `delete` without a `remove`, is `none`.
 */
export function resolveResourcePanel(
  panel: BlockResourcePanel | null | undefined,
  has: { edit?: boolean; remove?: boolean },
): BlockResourcePanel {
  if (panel === "edit" && has.edit) return "edit";
  if (panel === "delete" && has.remove) return "delete";
  return "none";
}

/**
 * Where focus goes when what had it in a ResourcePage goes away: the bulk
 * bar's buttons once nothing is selected (its clear button, or the page's
 * own action after which it empties the selection), or the row button that
 * opened the delete dialog once the page has deleted its row.
 *
 * The page's table, at the element a Tab into it lands on. The table is the
 * page's own, so this reads what it draws. A grid (`role="grid"`, as the
 * library DataTable is when its cells take the keyboard) is one tab stop,
 * kept by a roving `tabindex="0"` on the cell its arrows start from, with
 * every control inside it at `-1`; that cell is the one. Anything else, the
 * first element Tab reaches in it, which for the DataTable that doesn't take
 * the keyboard is its scrolling region (`tabindex="0"`) and for a plain table
 * its first link or button. With nothing to reach in the table (an empty
 * state, say), the first thing in the region around it, else the nearest
 * thing beside the region.
 *
 * `page` is the ResourcePage's root, or any element its region is inside.
 */
export function resourceFocusFallback(
  page: BlockFocusElement | null | undefined,
): BlockFocusElement | null {
  const region = page?.querySelectorAll(".block-resource-page__region")[0] as
    | BlockFocusElement
    | undefined;
  if (region == null) return null;
  const table = region.querySelectorAll(".block-resource-page__table")[0] as
    | BlockFocusElement
    | undefined;
  if (table != null) {
    const cells = Array.from(
      table.querySelectorAll('[role="grid"] [tabindex="0"]'),
    ) as BlockFocusElement[];
    const target = cells.find(blockCanFocus) ?? blockFirstFocusable(table);
    if (target != null) return target;
  }
  return blockFirstFocusable(region) ?? blockFocusableBeside(region);
}
