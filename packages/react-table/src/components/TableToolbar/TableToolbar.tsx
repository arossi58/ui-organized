import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import {
  Button,
  Checkbox,
  Divider,
  Input,
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
  SearchInput,
} from "@ui-organized/react";
import {
  SETTINGS_MOVE_HINT,
  columnSettingsItems,
  currentColumnOrder,
  dropColumn,
  focusSettings,
  focusSettingsGrip,
  measureColumnFit,
  parseSettingsWidth,
  reorderModeOf,
  resetColumnSettings,
  settingsAnnouncementText,
  settingsFitWidth,
  settingsMovable,
  settingsMoveLabel,
  settingsTriggerOf,
  settingsWidthLabels,
  settingsWidthStep,
  startSettingsDrag,
  stepColumn,
  trackSettingsInset,
  type ColumnSettingsItem,
  type SettingsAnnouncement,
} from "@ui-organized/table-core";
import { useTableContext } from "../../core/TableContext.js";
import { TableFilterAdd } from "../TableFilters/index.js";
import { TableSelectionBar } from "../TableSelectionBar/index.js";
import { TableFilterSheet, TableSortSheet } from "../TableSheets/index.js";
import type {
  TableActionsProps,
  TableExportMenuProps,
  TableReorderToggleProps,
  TableScrollButtonsProps,
  TableSearchProps,
  TableSortMenuProps,
  TableToolbarProps,
  TableViewOptionsProps,
} from "./TableToolbar.types.js";
import { internalGlyph as glyph } from "@ui-organized/react";

/**
 * The row above the table: search, filters, and the controls that change what
 * the table shows rather than what it contains.
 *
 * Not a `Toolbar` — that component is a `role="toolbar"` with roving focus,
 * which is right for a cluster of icon buttons and wrong for a row containing a
 * text input.
 */
export function TableToolbar({ children, className }: TableToolbarProps) {
  const { options, table, scroll, selection, mode, reorder } = useTableContext();
  if (children) {
    return <div className={clsx("data-table__toolbar", className)}>{children}</div>;
  }

  const searchable = options.searchable ?? true;
  const hideable = options.hideableColumns ?? false;
  const exportable = options.exportable ?? false;
  const filterable = options.filterable ?? true;
  const actions = options.actions ?? [];
  const sortMenu =
    (options.sortMenu ?? true) &&
    (options.sortable ?? true) &&
    table.getAllLeafColumns().some((column) => column.getCanSort());

  const selecting = selection.count > 0;

  // `scroll.overflowing` counts: a table whose only chrome is the two scroll
  // buttons still needs the row to put them in — columns off the right edge are
  // no less hidden for the table having no search box. So does a selection: its
  // bulk actions live in this row.
  if (
    !selecting &&
    !searchable &&
    !hideable &&
    !exportable &&
    !filterable &&
    !sortMenu &&
    !scroll.overflowing &&
    reorder.mode !== "toggle" &&
    actions.length === 0
  ) {
    return null;
  }

  // One row. The filter chips sit on the line below, in `TableSubBar`: they
  // wrap, often onto a second and third line, and sharing this row with them
  // would shunt the controls around every time a filter is added.
  //
  // While rows are selected, the bulk actions take the place of the table's own
  // controls. What to do with the selection is the decision in front of the
  // user, and sorting or adding a filter underneath it would change which rows
  // it means. Clearing the selection brings the controls back.
  return (
    <div className={clsx("data-table__toolbar", className)}>
      {searchable && <TableSearch />}
      {/* Beside the search, and only while the viewport is actually hiding
          columns. Before the spacer, so it is the spacer that gives up the
          room: the controls on the right stay where they are as it comes and
          goes. */}
      <TableScrollButtons />
      <div className="data-table__toolbar-spacer" />

      {selecting ? (
        <>
          <TableSelectionBar />
          {/* Stays: "Download selected rows" and "Copy selection" are actions on
              the selection, and live nowhere else. */}
          {exportable && <TableExportMenu />}
        </>
      ) : (
        <>
          <TableActions />
          {/* Only when there is something on both sides of it. A rule with
              nothing to its left is a rule separating the toolbar from its own
              edge, which says nothing. */}
          {actions.length > 0 && (
            <Divider orientation="vertical" className="data-table__toolbar-divider" />
          )}

          {/* Card mode trades the two menus for labelled buttons that open a
              bottom sheet each, with what is applied counted on the button:
              there are no column headers to sort from and no room for a row
              of chips above the cards. */}
          {mode === "cards" ? (
            <>
              {sortMenu && <TableSortSheet />}
              {filterable && <TableFilterSheet />}
            </>
          ) : (
            <>
              {sortMenu && <TableSortMenu />}
              {filterable && <TableFilterAdd iconOnly />}
            </>
          )}
          {exportable && <TableExportMenu />}
          {hideable && <TableViewOptions />}
          <TableReorderToggle />
        </>
      )}
    </div>
  );
}

/**
 * The developer's own header buttons — "New user", "Import", "Refresh".
 *
 * Rendered as real buttons rather than folded into a menu, because these are
 * the actions a page is *for*: a primary action hidden behind an overflow menu
 * is a primary action nobody finds. Each carries whatever intent the developer
 * gave it, so exactly one of them can be the page's call to action and the rest
 * can recede.
 */
export function TableActions({ actions, className }: TableActionsProps) {
  const { options, size } = useTableContext();
  const items = actions ?? options.actions ?? [];
  if (items.length === 0) return null;

  return (
    <div className={clsx("data-table__toolbar-actions", className)}>
      {items.map((action) => {
        const icon = action.icon;
        const iconOnly = action.iconOnly === true && icon !== undefined;
        return (
          <Button
            key={action.id}
            intent={action.intent ?? "tertiary"}
            size={size}
            icon={icon}
            disabled={action.disabled}
            // An icon-only button drops its visible label but keeps its
            // accessible one — the label is the whole name either way.
            aria-label={iconOnly ? action.label : undefined}
            onClick={() => void action.onRun()}
          >
            {iconOnly ? undefined : action.label}
          </Button>
        );
      })}
    </div>
  );
}

/**
 * Sorting, from the header rather than from a column.
 *
 * The column headers already sort, so in table mode this is a convenience. In
 * **card mode it is the only sort control there is** — there are no headers to
 * click — and a table that silently loses the ability to sort at 640px is a
 * table that is broken on phones.
 *
 * One column at a time. Multi-column sort stays where it is discoverable and
 * cheap: shift-clicking headers.
 */
export function TableSortMenu({ label = "Sort", className }: TableSortMenuProps) {
  const { table, size } = useTableContext();
  const columns = table.getAllLeafColumns().filter((column) => column.getCanSort());
  if (columns.length === 0) return null;

  const [active] = table.state.sorting;
  const activeId = active?.id ?? "";
  const direction = active?.desc ? "desc" : "asc";

  return (
    <Menu>
      <MenuTrigger
        render={
          <Button
            intent="secondary"
            size={size}
            icon={glyph(activeId ? (active?.desc ? "sort-desc" : "sort-asc") : "sort")}
            aria-label={label}
            className={className}
          />
        }
      />
      <MenuContent align="end" className="data-table__sort-menu">
        <MenuGroup>
          <MenuGroupLabel>Sort by</MenuGroupLabel>
          <MenuRadioGroup
            value={activeId}
            onValueChange={(id) => table.setSorting(id ? [{ id, desc: direction === "desc" }] : [])}
          >
            {columns.map((column) => {
              const header = column.columnDef.header;
              return (
                <MenuRadioItem key={column.id} value={column.id}>
                  {typeof header === "string" ? header : column.id}
                </MenuRadioItem>
              );
            })}
          </MenuRadioGroup>
        </MenuGroup>

        <MenuSeparator />

        <MenuGroup>
          <MenuGroupLabel>Direction</MenuGroupLabel>
          <MenuRadioGroup
            value={direction}
            onValueChange={(next) => {
              if (activeId) table.setSorting([{ id: activeId, desc: next === "desc" }]);
            }}
          >
            {/* Disabled rather than hidden: the choice is always part of the
                menu's shape, and a menu that changes length as you use it is
                harder to aim at the second time. */}
            <MenuRadioItem value="asc" disabled={!activeId}>
              Ascending
            </MenuRadioItem>
            <MenuRadioItem value="desc" disabled={!activeId}>
              Descending
            </MenuRadioItem>
          </MenuRadioGroup>
        </MenuGroup>

        {activeId && (
          <>
            <MenuSeparator />
            <MenuItem value="clear-sorting" onSelect={() => table.setSorting([])}>
              Clear sorting
            </MenuItem>
          </>
        )}
      </MenuContent>
    </Menu>
  );
}

export function TableSearch({ placeholder = "Search", label, className }: TableSearchProps) {
  const { search, setSearch, size, label: tableLabel } = useTableContext();
  return (
    <SearchInput
      className={clsx("data-table__search", className)}
      size={size}
      value={search}
      placeholder={placeholder}
      aria-label={label ?? `Search ${tableLabel}`}
      onChange={(event) => setSearch(event.target.value)}
      onClear={() => setSearch("")}
    />
  );
}

/**
 * A row's width, typed. Holds what is being typed as a draft and commits it on
 * Enter or blur — never per keystroke, which would resize the column under the
 * reader at every digit. Text that is not a number puts the width back.
 */
function SettingsWidthInput({
  item,
  label,
  onCommit,
}: {
  item: ColumnSettingsItem;
  label: string;
  onCommit: (width: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const width = parseSettingsWidth(draft, item);
    setDraft(null);
    if (width !== null && width !== item.width) onCommit(width);
  };
  return (
    <Input
      size="sm"
      className="data-table__settings-input"
      aria-label={label}
      inputMode="numeric"
      autoComplete="off"
      value={draft ?? String(item.width)}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        commit();
      }}
    />
  );
}

/**
 * The settings button, and the drawer it opens: every column the user can
 * show or hide, in on-screen order, with a grip to reorder it when the table is
 * `reorderable`, and − / a typed width / + / Auto when it is `resizable`.
 *
 * The drawer opens inside the table, not over the page: over the table's body
 * (the scroll viewport, or the card list), flush with its right edge, so opening
 * it changes nothing underneath (settings.css). It is non-modal — the grid
 * stays usable behind it. Every change applies as it is made: Save only closes,
 * like its close button, Escape and this button do, and Reset puts visibility,
 * order and widths back to the table's own.
 *
 * Reordering here is independent of `reorderable: "toggle"`'s reorder mode
 * (the drawer is an explicit mode of its own) and includes hidden columns. A
 * drag-only affordance fails the a11y gate, so every grip is also a button that
 * Up and Down move. In card mode the drawer is visibility only: a card's fields
 * follow `meta.priority`, not column order, and cards have no widths.
 */
export function TableViewOptions({ label = "Columns", className }: TableViewOptionsProps) {
  const { table, size, options, mode } = useTableContext();
  const [open, setOpen] = useState(false);
  const [announcement, setAnnouncement] = useState<SettingsAnnouncement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const pendingGrip = useRef<string | null>(null);
  const cancelDrag = useRef<(() => void) | null>(null);
  const id = useId();
  const panelId = `${id}settings`;
  const titleId = `${id}settings-title`;
  const hintId = `${id}settings-hint`;

  const cards = mode === "cards";
  const reorderable = reorderModeOf(options.reorderable) !== "off" && !cards;
  const resizable = (options.resizable ?? false) && !cards;
  const orderNow = () =>
    currentColumnOrder(
      table.state.columnOrder ?? [],
      table.getAllLeafColumns().map((column) => column.id),
    );
  const items = columnSettingsItems(table, orderNow(), {
    reorderable,
    resizable,
    cards,
  });
  const listed = items.length > 0;

  // Mounted with the button, not with the drawer, so an opening drawer's first
  // frame is already over the table's body.
  useLayoutEffect(() => {
    if (!listed || !panelRef.current) return;
    return trackSettingsInset(panelRef.current);
  }, [listed]);

  useEffect(() => {
    if (open) focusSettings(panelRef.current);
  }, [open]);

  // A keyboard move re-orders the rows, and moving a focused element drops its
  // focus; put it back on the grip that was pressed.
  useLayoutEffect(() => {
    if (!pendingGrip.current) return;
    focusSettingsGrip(panelRef.current, pendingGrip.current);
    pendingGrip.current = null;
  });

  useEffect(() => () => cancelDrag.current?.(), []);

  if (!listed) return null;

  const movable = settingsMovable(items);
  const close = () => {
    setOpen(false);
    settingsTriggerOf(panelRef.current)?.focus();
  };
  const step = (item: ColumnSettingsItem, direction: -1 | 1) => {
    const order = orderNow();
    const next = stepColumn(order, item.id, direction, movable);
    if (next.every((columnId, index) => columnId === order[index])) return;
    pendingGrip.current = item.id;
    table.setColumnOrder(next);
    setAnnouncement({ kind: "move", id: item.id });
  };
  const setWidth = (item: ColumnSettingsItem, width: number) => {
    table.setColumnSizing((old) => ({ ...old, [item.id]: width }));
    setAnnouncement({ kind: "width", id: item.id });
  };
  const fit = (item: ColumnSettingsItem) => {
    const root = panelRef.current?.closest(".data-table");
    const measured = root ? measureColumnFit(root, item.id) : null;
    if (measured !== null) setWidth(item, settingsFitWidth(measured, item));
  };

  return (
    <>
      <Button
        intent={open ? "primary" : "secondary"}
        size={size}
        icon={glyph("settings")}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((was) => !was)}
      />
      {/* Escape closes a dialog, and the dialog is where it has to be caught:
          focus can be on any control inside it. jsx-a11y counts `dialog` as a
          non-interactive role and so flags the handler. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        ref={panelRef}
        id={panelId}
        className={clsx("data-table__settings", className)}
        role="dialog"
        aria-modal="false"
        aria-labelledby={titleId}
        tabIndex={-1}
        hidden={!open}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          event.stopPropagation();
          close();
        }}
      >
        <Button
          intent="ghost"
          size="md"
          className="data-table__settings-close"
          icon={glyph("close")}
          aria-label={`Close ${label.toLowerCase()}`}
          onClick={close}
        />

        <div className="data-table__settings-body">
          <span id={titleId} className="data-table__settings-title">
            {label}
          </span>

          <ul
            ref={listRef}
            className="data-table__settings-list"
            data-reorderable={reorderable || undefined}
          >
            {items.map((item) => {
              const words = settingsWidthLabels(item.label);
              return (
                <li
                  key={item.id}
                  className="data-table__settings-item"
                  data-column-id={item.id}
                  data-pinned={item.pinned || undefined}
                >
                  <div className="data-table__settings-main">
                    {item.canMove && (
                      <Button
                        intent="ghost"
                        size="sm"
                        className="data-table__settings-grip"
                        icon={glyph("grip")}
                        aria-label={settingsMoveLabel(item.label)}
                        aria-describedby={hintId}
                        onKeyDown={(event) => {
                          if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                          event.preventDefault();
                          step(item, event.key === "ArrowUp" ? -1 : 1);
                        }}
                        onPointerDown={(event) => {
                          if (!listRef.current) return;
                          cancelDrag.current?.();
                          cancelDrag.current = startSettingsDrag(event.nativeEvent, {
                            handle: event.currentTarget,
                            list: listRef.current,
                            sourceId: item.id,
                            canDrop: movable,
                            onDrop: (target, side) => {
                              table.setColumnOrder(dropColumn(orderNow(), item.id, target, side));
                              setAnnouncement({ kind: "move", id: item.id });
                            },
                          });
                        }}
                      />
                    )}
                    <Checkbox
                      className="data-table__settings-check"
                      label={item.label}
                      checked={item.visible}
                      onCheckedChange={(checked) => table.getColumn(item.id)?.toggleVisibility(checked)}
                    />
                    {item.pinned && reorderable && (
                      <span className="data-table__settings-note">Pinned</span>
                    )}
                  </div>
                  {item.canResize && (
                    <div className="data-table__settings-width" role="group" aria-label={words.group}>
                      <Button
                        intent="ghost"
                        size="sm"
                        icon={glyph("minus")}
                        aria-label={words.narrower}
                        disabled={item.width <= item.min}
                        onClick={() => setWidth(item, settingsWidthStep(item, -1))}
                      />
                      <SettingsWidthInput
                        item={item}
                        label={words.input}
                        onCommit={(width) => setWidth(item, width)}
                      />
                      <Button
                        intent="ghost"
                        size="sm"
                        icon={glyph("plus")}
                        aria-label={words.wider}
                        disabled={item.width >= item.max}
                        onClick={() => setWidth(item, settingsWidthStep(item, 1))}
                      />
                      <Button
                        intent="ghost"
                        size="sm"
                        aria-label={words.fit}
                        disabled={!item.visible}
                        onClick={() => fit(item)}
                      >
                        Auto
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="data-table__settings-footer">
          <Button
            intent="secondary"
            size="md"
            className="data-table__settings-action"
            onClick={() => {
              resetColumnSettings(table, options.defaultColumnVisibility);
              setAnnouncement({ kind: "reset" });
            }}
          >
            Reset
          </Button>
          <Button intent="primary" size="md" className="data-table__settings-action" onClick={close}>
            Save
          </Button>
        </div>

        <span id={hintId} className="data-table__sr-only">
          {SETTINGS_MOVE_HINT}
        </span>
        <span className="data-table__sr-only" role="status" aria-live="polite">
          {settingsAnnouncementText(items, announcement)}
        </span>
      </div>
    </>
  );
}

/**
 * Enters and leaves reorder mode, for `reorderable: "toggle"`. Absent for any
 * other setting, and in card mode, which has no headers to move.
 *
 * The label says what a press does next — "Reorder", then "Done" — rather
 * than carrying a pressed state, so the button reads the same to a screen
 * reader as it does on screen, and "Done" is the obvious way out.
 */
export function TableReorderToggle({ className }: TableReorderToggleProps) {
  const { reorder, size, mode } = useTableContext();
  if (reorder.mode !== "toggle" || mode === "cards") return null;

  return (
    <Button
      intent={reorder.active ? "primary" : "secondary"}
      size={size}
      className={className}
      aria-label={reorder.active ? "Done reordering columns" : "Reorder columns"}
      onClick={() => reorder.setActive(!reorder.active)}
    >
      {reorder.active ? "Done" : "Reorder"}
    </Button>
  );
}

/**
 * Export scopes are separate items rather than one button, because "download"
 * means three different things depending on what is filtered and what is
 * ticked — and silently picking one is how an export loses rows.
 */
export function TableExportMenu({ label = "Export", className }: TableExportMenuProps) {
  const { exportCsv, copySelection, selection, size } = useTableContext();
  const hasSelection = selection.count > 0;

  return (
    <Menu>
      <MenuTrigger
        render={<Button intent="secondary" size={size} icon={glyph("download")} aria-label={label} />}
      />
      <MenuContent align="end" className={className}>
        <MenuItem value="csv-view" icon={glyph("download")} onSelect={() => exportCsv("view")}>
          Download this view (CSV)
        </MenuItem>
        <MenuItem
          value="csv-selected"
          icon={glyph("download")}
          disabled={!hasSelection}
          onSelect={() => exportCsv("selected")}
        >
          Download selected rows (CSV)
        </MenuItem>
        <MenuItem value="csv-all" icon={glyph("download")} onSelect={() => exportCsv("all")}>
          Download all rows (CSV)
        </MenuItem>
        <MenuSeparator />
        <MenuItem
          value="copy"
          icon={glyph("copy")}
          disabled={!hasSelection}
          onSelect={() => void copySelection("selected")}
        >
          Copy selection to clipboard
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

/**
 * Left and right, for a table wider than its viewport.
 *
 * The scrollbar is the primary affordance; this is the *visible* one. A mouse
 * with no horizontal wheel, a thin overlay scrollbar that only paints while it
 * is moving, and a pinned first column that makes a half-cut column at the edge
 * look deliberate all leave "there are more columns over there" as something the
 * user has to guess at.
 *
 * Hidden rather than disabled when everything fits: a pair of permanently dead
 * buttons in every toolbar is worse noise than no buttons at all. At the ends of
 * the scroll they *are* disabled — the same call `Pagination` makes for its own
 * prev/next, so the two read the same way.
 */
export function TableScrollButtons({
  leftLabel = "Scroll left",
  rightLabel = "Scroll right",
  className,
}: TableScrollButtonsProps) {
  const { scroll, size } = useTableContext();

  return (
    // Grouped, and tighter than the toolbar's own gap: two halves of one
    // control rather than two more buttons in the row. Always rendered and
    // `hidden` when nothing is off the edge, so it can animate out as well as
    // in (toolbar.css) — hidden, it is as absent to a screen reader and the tab
    // order as an unmounted one.
    <div className={clsx("data-table__scroll-buttons", className)} hidden={!scroll.overflowing}>
      <Button
        intent="secondary"
        size={size}
        icon={glyph("chevron-left")}
        aria-label={leftLabel}
        disabled={!scroll.canScrollLeft}
        onClick={() => scroll.by(-1)}
      />
      <Button
        intent="secondary"
        size={size}
        icon={glyph("chevron-right")}
        aria-label={rightLabel}
        disabled={!scroll.canScrollRight}
        onClick={() => scroll.by(1)}
      />
    </div>
  );
}
