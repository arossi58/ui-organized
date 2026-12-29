<!--
  The frame of a "list of things" page in an app: a header, saved views, a
  toolbar, the page's own table, a bar for bulk actions, and the panels for
  editing and deleting.

  It owns none of the data and none of the table. The page holds the view,
  the search text, the selection and which panel is open, narrows its own
  rows, and hears every change through a callback. The edit panel is a Sheet
  around the page's own form and the delete panel an AlertDialog; each is in
  the document only while it is open, and only once the page has loaded.
  Closing one puts focus back on whatever opened it. React's ResourcePage
  renders the same markup.
-->
<script lang="ts">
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
  } from "@ui-organized/svelte";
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
  import { heldValue, keptValue } from "../../internal/held.svelte.js";
  import Section from "../Section/Section.svelte";
  import type { ResourcePageProps } from "../../types.js";

  let {
    title,
    description,
    actions,
    headingLevel = 1,
    views,
    view = $bindable(),
    defaultView,
    onViewChange,
    viewsLabel = RESOURCE_PAGE_LABELS.views,
    search,
    query = $bindable(),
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
    // Not `state` here: beside a variable of that name, `$state` reads as a store.
    state: shown = "ready",
    loading,
    empty,
    error,
    panel = $bindable(),
    defaultPanel = "none",
    onPanelChange,
    edit,
    editContent,
    onEditSubmit,
    remove,
    onRemoveConfirm,
    padding = "none",
    width = "full",
    class: className,
    ...rest
  }: ResourcePageProps = $props();

  // The view, search and panel chosen, kept past a change to a spread caller's props.
  const keptView = keptValue(() => view, (next) => (view = next));
  const keptQuery = keptValue(() => query, (next) => (query = next));
  const keptPanel = keptValue(() => panel, (next) => (panel = next));

  // What is chosen, typed and open before any is given or changed: read once,
  // as React's `useState` reads them.
  // svelte-ignore state_referenced_locally
  const initialView = defaultView;
  // svelte-ignore state_referenced_locally
  const initialQuery = defaultQuery;
  // svelte-ignore state_referenced_locally
  const initialPanel = defaultPanel;

  const chosen = $derived(resolveResourceView(views, keptView.current ?? initialView));
  const searched = $derived(keptQuery.current ?? initialQuery);
  const open = $derived(
    resolveResourcePanel(keptPanel.current ?? initialPanel, {
      edit: edit != null,
      remove: remove != null,
    }),
  );

  // A dialog can't trap focus or hide the page behind it in server markup, so
  // a panel that starts open waits for the page to load.
  let mounted = $state(false);
  $effect(() => {
    mounted = true;
  });

  /** The element that has focus, when it is one focus can go back to. */
  function focusedElement(): HTMLElement | null {
    if (typeof document === "undefined") return null;
    const active = document.activeElement;
    return active instanceof HTMLElement && active !== document.body ? active : null;
  }

  // What had focus as a panel opened: the page's own button, since the block
  // has no trigger of its own. Read before the dialog is drawn and takes
  // focus.
  // svelte-ignore state_referenced_locally
  let seen: BlockResourcePanel = open;
  let opener: HTMLElement | null = null;
  $effect.pre(() => {
    const now = open;
    if (seen === now) return;
    const was = seen;
    seen = now;
    if (was === "none") opener = focusedElement();
  });

  // Closed: focus goes back to the opener, once the dialog has let go of it.
  // An opener the page has taken away meanwhile (the delete button of the row
  // it has just deleted) hands it to the table instead.
  let layout: HTMLElement | undefined = $state();
  let cancelFocus: (() => void) | undefined;
  $effect(() => {
    const back = opener;
    if (open !== "none" || back == null) return;
    cancelFocus = returnBlockFocus(
      () => (back.isConnected ? back : resourceFocusFallback(layout)),
      [back],
    );
  });
  $effect(() => () => cancelFocus?.());

  function chooseView(value: string | number) {
    if (!views) return;
    const next = resourceViewTabId(views, value);
    if (next == null || next === chosen) return;
    keptView.current = next;
    onViewChange?.(next);
  }
  function changeQuery(next: string) {
    keptQuery.current = next;
    onQueryChange?.(next);
  }
  function changePanel(next: BlockResourcePanel) {
    if (next === open) return;
    keptPanel.current = next;
    onPanelChange?.(next);
  }
  const close = () => changePanel("none");

  // The Tabs' value, by position, and the box's text: each still the block's
  // to decide, so one the caller holds stays put whatever is pressed or typed.
  const tab = heldValue<string | number>(
    () => resourceViewTabValue(views ?? [], chosen),
    (next) => {
      if (next != null) chooseView(next);
    },
  );
  const text = heldValue<string | number>(
    () => searched,
    (next) => changeQuery(String(next ?? "")),
  );

  const active = $derived(resourceBulkActive(selectedCount));
  // The bulk bar's buttons go once nothing is selected, the page's own and the
  // clear button, and focus with them when one had it: it goes to the table.
  let barFocus: HTMLElement | null = null;
  $effect(() => {
    if (active) return;
    const last = barFocus;
    barFocus = null;
    if (last != null && !last.isConnected) blockRestoreFocus(resourceFocusFallback(layout));
  });
  const body = $derived(
    resourcePageBody(shown, {
      loading: loading != null,
      empty: empty != null,
      error: error != null,
    }),
  );
  const slot = $derived({ loading, empty, error });
</script>

<!-- The views choose what the page's table shows: tabs with no panels of their
     own, in a group that names them. -->
{#snippet viewTabs()}
  <div class="block-resource-page__views" role="group" aria-label={viewsLabel}>
    <Tabs
      tabs={(views ?? []).map((entry, index) => ({
        value: String(index),
        label: entry.label,
        count: entry.count,
        content: "",
      }))}
      bind:value={tab.get, tab.set}
    />
  </div>
{/snippet}

<Section {...rest} {padding} {width} class={cx(blockResourcePageStyles({ state: shown }), className)}>
  <div bind:this={layout} class="block-resource-page__layout">
    <div class="block-resource-page__header">
      <PageHeader
        {title}
        {description}
        {actions}
        {headingLevel}
        tabs={views != null && views.length > 0 ? viewTabs : undefined}
      />
    </div>
    {#if search != null || toolbar}
      <div class="block-resource-page__toolbar">
        {#if search != null}
          <div class="block-resource-page__search">
            <SearchInput
              aria-label={search.label ?? RESOURCE_PAGE_LABELS.search}
              placeholder={search.placeholder}
              bind:value={text.get, text.set}
            />
          </div>
        {/if}
        {#if toolbar}
          <div class="block-resource-page__tools">{@render toolbar()}</div>
        {/if}
      </div>
    {/if}
    <section
      class="block-resource-page__region"
      aria-label={resourceTableLabel(tableLabel, undefined, title)}
      aria-busy={shown === "loading" ? "true" : undefined}
    >
      {#if selectedCount !== undefined}
        <div
          class={blockResourceBulkStyles({ active })}
          onfocusin={(event) => (barFocus = event.target as HTMLElement)}
        >
          <p class="block-resource-page__count text-emphasis-body-medium" role="status">{active
              ? resourceSelectedLabel(selectedLabel, selectedCount)
              : ""}</p>
          {#if active && bulkActions}
            <div class="block-resource-page__bulk-actions">{@render bulkActions()}</div>
          {/if}
          {#if active && clearSelectionLabel != null}
            <Button
              intent="ghost"
              size="sm"
              class="block-resource-page__clear"
              onclick={() => onBulkClear?.()}
            >
              {clearSelectionLabel}
            </Button>
          {/if}
        </div>
      {/if}
      {#if body === "table"}
        <div class="block-resource-page__table">{@render table?.()}</div>
      {:else}
        <div class={`block-resource-page__state block-resource-page__state--${body}`}>
          {@render slot[body]?.()}
        </div>
      {/if}
      {#if footer}
        <div class="block-resource-page__footer">{@render footer()}</div>
      {/if}
    </section>
  </div>
  <!-- Each panel is held open for as long as it is drawn: closing it is the
       block's answer to its own `onOpenChange`, which the caller may refuse. -->
  {#if mounted && open === "edit" && edit != null}
    <Sheet
      bind:open={() => true, () => {}}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <SheetContent side="end" size="md" class="block-resource-page__sheet">
        <div class="block-resource-page__sheet-head">
          <SheetTitle>{edit.title}</SheetTitle>
          {#if edit.description != null}
            <SheetDescription>{edit.description}</SheetDescription>
          {/if}
        </div>
        <div class="block-resource-page__sheet-body">{@render editContent?.()}</div>
        <SheetFooter>
          <Button intent="secondary" onclick={close}>{edit.cancelLabel}</Button>
          <Button intent="primary" loading={edit.submitting} onclick={() => onEditSubmit?.()}>
            {edit.submitLabel}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  {/if}
  {#if mounted && open === "delete" && remove != null}
    <AlertDialog
      bind:open={() => true, () => {}}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <AlertDialogContent class="block-resource-page__confirm">
        <AlertDialogTitle>{remove.title}</AlertDialogTitle>
        <AlertDialogDescription>{remove.description}</AlertDialogDescription>
        <AlertDialogFooter>
          <Button intent="secondary" onclick={close}>{remove.cancelLabel}</Button>
          <Button
            intent="destructive"
            loading={remove.confirming}
            onclick={() => {
              onRemoveConfirm?.();
              close();
            }}
          >
            {remove.confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  {/if}
</Section>
