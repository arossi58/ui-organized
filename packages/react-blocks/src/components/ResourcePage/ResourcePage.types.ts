import type { ReactElement, ReactNode } from "react";
import type {
  BlockResourcePageState,
  BlockResourcePanel,
  BlockResourceViewData,
} from "@ui-organized/blocks-core";
import type { BlockHeadingProps, BlockSectionProps } from "../../types.js";

/** Which panel is open over the list. */
export type ResourcePagePanel = BlockResourcePanel;

/** What the table region shows: the table, or a slot in its place. */
export type ResourcePageState = BlockResourcePageState;

/** A saved view of the list, drawn as a tab. */
export type ResourcePageView = BlockResourceViewData;

/** The search box. */
export interface ResourcePageSearch {
  /** The box's accessible name. It isn't shown. Defaults to "Search". */
  label?: string;
  /** The box's placeholder, such as "Search orders". */
  placeholder?: string;
}

/** The edit panel: a Sheet whose body is the caller's own form. */
export interface ResourcePageEdit {
  /** The sheet's title, such as "Edit order". */
  title: string;
  /** A line under the title. */
  description?: string;
  /** The sheet's body: the caller's fields. The block draws none. */
  content: ReactNode;
  /** The primary button's text, such as "Save changes". */
  submitLabel: string;
  /** The secondary button's text, such as "Cancel". It closes the sheet. */
  cancelLabel: string;
  /**
   * Runs when the primary button is pressed. The sheet stays open, since a
   * save can fail: close it by setting `panel` to `none`.
   */
  onSubmit: () => void;
  /** Shows the primary button as busy and stops a second press. */
  submitting?: boolean;
}

/** The delete panel: an AlertDialog with a destructive action. */
export interface ResourcePageRemove {
  /** The question, such as "Delete this order?". */
  title: string;
  /** What deleting does, and whether it can be undone. */
  description: ReactNode;
  /** The destructive button's text, such as "Delete order". */
  confirmLabel: string;
  /** The other button's text, such as "Keep order". It closes the dialog. */
  cancelLabel: string;
  /**
   * Runs when the destructive button is pressed, and then the block asks to
   * close the dialog (`onPanelChange("none")`). A page that deletes on a
   * server holds `panel` at `delete` and sets `confirming` until it is done.
   */
  onConfirm: () => void;
  /** Shows the destructive button as busy and stops a second press. */
  confirming?: boolean;
}

interface ResourcePageBaseProps
  extends Omit<BlockSectionProps, "padding" | "width">, Omit<BlockHeadingProps, "title"> {
  /**
   * Vertical padding. Defaults to `none`: an app's shell already pads the
   * page this block sits in.
   */
  padding?: BlockSectionProps["padding"];
  /** The widest the content gets. Defaults to `full`, for the same reason. */
  width?: BlockSectionProps["width"];
  /** The page's name, as a heading at `headingLevel`. */
  title: ReactNode;
  /**
   * The title as plain text, when `title` is not a string. It names the
   * table's region unless `tableLabel` does.
   */
  titleText?: string;
  /** The primary action beside the title, such as a "New order" button. */
  actions?: ReactNode;
  /** The title's heading level. Defaults to 1: this block is usually the page. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Saved views of the list, each a tab under the heading. The page narrows its own table. */
  views?: ResourcePageView[];
  /** The chosen view's id, controlled. */
  view?: string;
  /** The view chosen at first. Defaults to the first one. */
  defaultView?: string;
  /** Runs with a view's id whenever another is chosen. */
  onViewChange?: (view: string) => void;
  /** The views' accessible name. Defaults to "Views". */
  viewsLabel?: string;
  /** Shows a search box at the toolbar's start. The page narrows its own table by the text. */
  search?: ResourcePageSearch;
  /** The search text, controlled. */
  query?: string;
  /** The search text at first. Defaults to empty. */
  defaultQuery?: string;
  /** Runs with the search text whenever it changes. */
  onQueryChange?: (query: string) => void;
  /** Controls at the toolbar's end, such as filters or a columns button. */
  toolbar?: ReactNode;
  /** The page's own table. The block draws none, and reads nothing from it. */
  table: ReactNode;
  /** Under the table, such as its pagination. */
  footer?: ReactNode;
  /** The table region's accessible name. Defaults to the title's text. */
  tableLabel?: string;
  /**
   * How many records are selected. Over 0, a bar above the table says so
   * (`selectedLabel`) and holds `bulkActions` and the clear button. The count
   * is a polite live region.
   */
  selectedCount?: number;
  /** The count's words; `{count}` is the number. Defaults to "Selected: {count}". */
  selectedLabel?: string;
  /** Runs when the clear button is pressed. The page empties its own selection. */
  onBulkClear?: () => void;
  /**
   * What the table region shows. `loading`, `empty` and `error` each draw
   * their slot in place of the table, or leave the table when the block has
   * no such slot. `loading` also marks the region `aria-busy`. Defaults to
   * `ready`.
   */
  state?: ResourcePageState;
  /** In place of the table while `state` is `loading`, such as a Skeleton. */
  loading?: ReactNode;
  /** In place of the table when `state` is `empty`, such as an EmptyState. */
  empty?: ReactNode;
  /** In place of the table when `state` is `error`, such as an Alert with a retry. */
  error?: ReactNode;
  /**
   * Which panel is open over the list, controlled. The buttons that open one
   * are the page's own (a row action, say), so a page nearly always controls
   * this.
   */
  panel?: ResourcePagePanel;
  /** The panel open at first. Defaults to `none`. */
  defaultPanel?: ResourcePagePanel;
  /** Runs with `none` when a panel asks to close: its cancel or close button, Escape, a confirmed delete. */
  onPanelChange?: (panel: ResourcePagePanel) => void;
  /** The edit panel, open while `panel` is `edit`. */
  edit?: ResourcePageEdit;
  /** The delete panel, open while `panel` is `delete`. */
  remove?: ResourcePageRemove;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}

/** No bulk actions: the clear button shows only when it has a label. */
interface ResourcePageWithoutBulkActions {
  bulkActions?: undefined;
  /** The clear button's text, such as "Clear selection". */
  clearSelectionLabel?: string;
}

/** Bulk actions, and the clear button that goes with them. */
interface ResourcePageWithBulkActions {
  /** Buttons that act on the selection, in the bar above the table. */
  bulkActions: ReactNode;
  /** The clear button's text, such as "Clear selection". Required with `bulkActions`. */
  clearSelectionLabel: string;
}

export type ResourcePageProps = ResourcePageBaseProps &
  (ResourcePageWithoutBulkActions | ResourcePageWithBulkActions);
