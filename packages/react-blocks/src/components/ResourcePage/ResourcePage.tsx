import { forwardRef, useEffect, useRef, useState } from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  Button,
  PageHeader,
  SearchInput,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetTitle,
  Tabs,
} from "@ui-organized/react";
import {
  RESOURCE_PAGE_LABELS,
  blockResourceBulkStyles,
  blockResourcePageStyles,
  blockRestoreFocus,
  cx,
  resolveResourcePanel,
  resolveResourceView,
  resourceBulkActive,
  resourceFocusFallback,
  resourcePageBody,
  resourceSelectedLabel,
  resourceTableLabel,
  resourceViewTabId,
  resourceViewTabValue,
  returnBlockFocus,
  type BlockResourcePanel,
} from "@ui-organized/blocks-core";
import { useHostRef } from "../../internal/host.js";
import { Section } from "../Section/Section.js";
import type { ResourcePageProps } from "./ResourcePage.types.js";

/** The element that has focus, when it is one focus can go back to. */
function focusedElement(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  const active = document.activeElement;
  return active instanceof HTMLElement && active !== document.body ? active : null;
}

/**
 * The frame of a "list of things" page in an app: a header, saved views, a
 * toolbar, the page's own table, a bar for bulk actions, and the panels for
 * editing and deleting.
 *
 * It owns none of the data and none of the table. The page holds the view,
 * the search text, the selection and which panel is open, narrows its own
 * rows, and hears every change through a callback. The edit panel is a Sheet
 * around the page's own form and the delete panel an AlertDialog; each is in
 * the document only while it is open, and only once the page has loaded.
 * Closing one puts focus back on whatever opened it.
 */
export const ResourcePage = forwardRef<HTMLElement, ResourcePageProps>(function ResourcePage(
  {
    title,
    titleText,
    description,
    actions,
    headingLevel = 1,
    views,
    view,
    defaultView,
    onViewChange,
    viewsLabel = RESOURCE_PAGE_LABELS.views,
    search,
    query,
    defaultQuery = "",
    onQueryChange,
    toolbar,
    table,
    footer,
    tableLabel,
    selectedCount,
    selectedLabel = RESOURCE_PAGE_LABELS.selected,
    bulkActions,
    clearSelectionLabel,
    onBulkClear,
    state = "ready",
    loading,
    empty,
    error,
    panel,
    defaultPanel = "none",
    onPanelChange,
    edit,
    remove,
    padding = "none",
    width = "full",
    className,
    ...props
  },
  ref,
) {
  const root = useRef<HTMLElement | null>(null);
  const setRoot = useHostRef(root, ref);
  const [ownView, setOwnView] = useState(defaultView);
  const [ownQuery, setOwnQuery] = useState(defaultQuery);
  const [ownPanel, setOwnPanel] = useState<BlockResourcePanel>(defaultPanel);

  const chosen = resolveResourceView(views, view ?? ownView);
  const searched = query ?? ownQuery;
  const open = resolveResourcePanel(panel ?? ownPanel, {
    edit: edit != null,
    remove: remove != null,
  });

  // A dialog can't trap focus or hide the page behind it in server markup, so
  // a panel that starts open waits for the page to load.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // What had focus as a panel opened: the page's own button, since the block
  // has no trigger of its own. Read while rendering, before the dialog takes
  // focus, and kept as state so a render never writes to a ref.
  const [seen, setSeen] = useState<BlockResourcePanel>(open);
  const [opener, setOpener] = useState<HTMLElement | null>(null);
  if (seen !== open) {
    setSeen(open);
    if (seen === "none") setOpener(focusedElement());
  }

  // Closed: focus goes back to the opener, once the dialog has let go of it.
  // An opener the page has taken away meanwhile (the delete button of the row
  // it has just deleted) hands it to the table instead.
  const cancelFocus = useRef<(() => void) | undefined>(undefined);
  useEffect(() => {
    if (open !== "none" || opener == null) return;
    cancelFocus.current = returnBlockFocus(
      () => (opener.isConnected ? opener : resourceFocusFallback(root.current)),
      [opener],
    );
  }, [open, opener]);
  useEffect(() => () => cancelFocus.current?.(), []);

  const chooseView = (value: string | number) => {
    if (!views) return;
    const next = resourceViewTabId(views, value);
    if (next == null || next === chosen) return;
    if (view === undefined) setOwnView(next);
    onViewChange?.(next);
  };
  const changeQuery = (next: string) => {
    if (query === undefined) setOwnQuery(next);
    onQueryChange?.(next);
  };
  const changePanel = (next: BlockResourcePanel) => {
    if (next === open) return;
    if (panel === undefined) setOwnPanel(next);
    onPanelChange?.(next);
  };
  const close = () => changePanel("none");

  const active = resourceBulkActive(selectedCount);
  // The bulk bar's buttons go once nothing is selected, the page's own and the
  // clear button, and focus with them when one had it: it goes to the table.
  const barFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (active) return;
    const last = barFocus.current;
    barFocus.current = null;
    if (last != null && !last.isConnected) blockRestoreFocus(resourceFocusFallback(root.current));
  }, [active]);
  const body = resourcePageBody(state, {
    loading: loading != null,
    empty: empty != null,
    error: error != null,
  });
  const slot = { loading, empty, error };

  return (
    <Section
      ref={setRoot}
      {...props}
      padding={padding}
      width={width}
      className={cx(blockResourcePageStyles({ state }), className)}
    >
      <div className="block-resource-page__layout">
        <div className="block-resource-page__header">
          <PageHeader
            title={title}
            description={description}
            actions={actions}
            headingLevel={headingLevel}
            tabs={
              views != null && views.length > 0 ? (
                // The views choose what the page's table shows: tabs with no
                // panels of their own, in a group that names them.
                <div className="block-resource-page__views" role="group" aria-label={viewsLabel}>
                  <Tabs
                    tabs={views.map((entry, index) => ({
                      value: String(index),
                      label: entry.label,
                      count: entry.count,
                      content: null,
                    }))}
                    value={resourceViewTabValue(views, chosen)}
                    onValueChange={chooseView}
                  />
                </div>
              ) : undefined
            }
          />
        </div>
        {(search != null || toolbar != null) && (
          <div className="block-resource-page__toolbar">
            {search != null && (
              <div className="block-resource-page__search">
                <SearchInput
                  aria-label={search.label ?? RESOURCE_PAGE_LABELS.search}
                  placeholder={search.placeholder}
                  value={searched}
                  onChange={(event) => changeQuery(event.target.value)}
                />
              </div>
            )}
            {toolbar != null && <div className="block-resource-page__tools">{toolbar}</div>}
          </div>
        )}
        <section
          className="block-resource-page__region"
          aria-label={resourceTableLabel(tableLabel, titleText, title)}
          aria-busy={state === "loading" ? true : undefined}
        >
          {selectedCount !== undefined && (
            // Not a control: it hears which of the buttons inside it has focus.
            // eslint-disable-next-line jsx-a11y/no-static-element-interactions
            <div
              className={blockResourceBulkStyles({ active })}
              onFocus={(event) => {
                barFocus.current = event.target;
              }}
            >
              <p className="block-resource-page__count text-emphasis-body-medium" role="status">
                {active ? resourceSelectedLabel(selectedLabel, selectedCount) : ""}
              </p>
              {active && bulkActions != null && (
                <div className="block-resource-page__bulk-actions">{bulkActions}</div>
              )}
              {active && clearSelectionLabel != null && (
                <Button
                  intent="ghost"
                  size="sm"
                  className="block-resource-page__clear"
                  onClick={() => onBulkClear?.()}
                >
                  {clearSelectionLabel}
                </Button>
              )}
            </div>
          )}
          {body === "table" ? (
            <div className="block-resource-page__table">{table}</div>
          ) : (
            <div className={`block-resource-page__state block-resource-page__state--${body}`}>
              {slot[body]}
            </div>
          )}
          {footer != null && <div className="block-resource-page__footer">{footer}</div>}
        </section>
      </div>
      {mounted && open === "edit" && edit != null && (
        <Sheet
          open
          onOpenChange={(next) => {
            if (!next) close();
          }}
        >
          <SheetContent side="end" size="md" className="block-resource-page__sheet">
            <div className="block-resource-page__sheet-head">
              <SheetTitle>{edit.title}</SheetTitle>
              {edit.description != null && <SheetDescription>{edit.description}</SheetDescription>}
            </div>
            <div className="block-resource-page__sheet-body">{edit.content}</div>
            <SheetFooter>
              <Button intent="secondary" onClick={close}>
                {edit.cancelLabel}
              </Button>
              <Button intent="primary" loading={edit.submitting} onClick={() => edit.onSubmit()}>
                {edit.submitLabel}
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      )}
      {mounted && open === "delete" && remove != null && (
        <AlertDialog
          open
          onOpenChange={(next) => {
            if (!next) close();
          }}
        >
          <AlertDialogContent className="block-resource-page__confirm">
            <AlertDialogTitle>{remove.title}</AlertDialogTitle>
            <AlertDialogDescription>{remove.description}</AlertDialogDescription>
            <AlertDialogFooter>
              <Button intent="secondary" onClick={close}>
                {remove.cancelLabel}
              </Button>
              <Button
                intent="destructive"
                loading={remove.confirming}
                onClick={() => {
                  remove.onConfirm();
                  close();
                }}
              >
                {remove.confirmLabel}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </Section>
  );
});
