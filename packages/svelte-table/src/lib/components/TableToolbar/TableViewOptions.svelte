<!--
  The settings button, and the drawer it opens: every column the user can show
  or hide, in on-screen order, with a grip to reorder it when the table is
  `reorderable`, and − / a typed width / + / Auto when it is `resizable`.

  The drawer opens inside the table, not over the page: over the table's body
  (the scroll viewport, or the card list), flush with its right edge, so opening
  it changes nothing underneath (settings.css). It is non-modal — the grid stays
  usable behind it. Every change applies as it is made: Save only closes, like
  its close button, Escape and this button do, and Reset puts visibility, order
  and widths back to the table's own.

  Reordering here is independent of `reorderable: "toggle"`'s reorder mode and
  includes hidden columns. A drag-only affordance fails the a11y gate, so every
  grip is also a button that Up and Down move. In card mode the drawer is
  visibility only: a card's fields follow `meta.priority`, not column order, and
  cards have no widths.
-->
<script lang="ts">
  import { clsx } from "clsx";
  import { Button, Checkbox, Input } from "@ui-organized/svelte";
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
  import { tick } from "svelte";
  import { getTable } from "../../core/tableContext.js";
  import { internalGlyph as glyph } from "@ui-organized/svelte";

  let { label = "Columns", class: className }: { label?: string; class?: string } = $props();
  const table = getTable();
  const id = $props.id();
  const panelId = `${id}settings`;
  const titleId = `${id}settings-title`;
  const hintId = `${id}settings-hint`;

  let open = $state(false);
  let announcement = $state<SettingsAnnouncement>(null);
  let panel = $state<HTMLDivElement | null>(null);
  let list = $state<HTMLUListElement | null>(null);
  let cancelDrag: (() => void) | null = null;

  const cards = $derived(table.mode === "cards");
  const reorderable = $derived(reorderModeOf(table.options.reorderable) !== "off" && !cards);
  const resizable = $derived((table.options.resizable ?? false) && !cards);
  const orderNow = () =>
    currentColumnOrder(
      table.state.columnOrder ?? [],
      table.table.getAllLeafColumns().map((column) => column.id),
    );
  const items = $derived(
    columnSettingsItems(table.table, orderNow(), { reorderable, resizable, cards }),
  );
  const movable = $derived(settingsMovable(items));

  // Mounted with the button, not with the drawer, so an opening drawer's first
  // frame is already over the table's body.
  $effect(() => {
    if (!panel) return;
    return trackSettingsInset(panel);
  });

  $effect(() => () => cancelDrag?.());

  const toggle = async () => {
    open = !open;
    if (!open) return;
    await tick();
    // A drawer closed again in the meantime keeps focus where the close put it.
    if (open) focusSettings(panel);
  };
  const close = () => {
    open = false;
    settingsTriggerOf(panel)?.focus();
  };
  const step = async (item: ColumnSettingsItem, direction: -1 | 1) => {
    const order = orderNow();
    const next = stepColumn(order, item.id, direction, movable);
    if (next.every((columnId, index) => columnId === order[index])) return;
    table.table.setColumnOrder(next);
    announcement = { kind: "move", id: item.id };
    // Moving a focused element drops its focus; put it back on the grip.
    await tick();
    focusSettingsGrip(panel, item.id);
  };
  const setWidth = (item: ColumnSettingsItem, width: number) => {
    table.table.setColumnSizing((old) => ({ ...old, [item.id]: width }));
    announcement = { kind: "width", id: item.id };
  };
  const fit = (item: ColumnSettingsItem) => {
    const root = panel?.closest(".data-table");
    const measured = root ? measureColumnFit(root, item.id) : null;
    if (measured !== null) setWidth(item, settingsFitWidth(measured, item));
  };
  const onGripKey = (event: KeyboardEvent, item: ColumnSettingsItem) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    void step(item, event.key === "ArrowUp" ? -1 : 1);
  };
  const onGripDown = (event: PointerEvent, item: ColumnSettingsItem) => {
    if (!list) return;
    cancelDrag?.();
    cancelDrag = startSettingsDrag(event, {
      handle: event.currentTarget as HTMLElement,
      list,
      sourceId: item.id,
      canDrop: movable,
      onDrop: (target, side) => {
        table.table.setColumnOrder(dropColumn(orderNow(), item.id, target, side));
        announcement = { kind: "move", id: item.id };
      },
    });
  };
  // Commits on Enter or on `change` (blur), never per keystroke. Whatever the
  // outcome, the field then shows the width the column really has — clamped,
  // or put back when the text was not a number.
  const commitWidth = (item: ColumnSettingsItem, input: HTMLInputElement) => {
    const width = parseSettingsWidth(input.value, item);
    if (width !== null && width !== item.width) setWidth(item, width);
    input.value = String(width ?? item.width);
  };
  const onWidthKey = (event: KeyboardEvent, item: ColumnSettingsItem) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    commitWidth(item, event.currentTarget as HTMLInputElement);
  };
  const reset = () => {
    resetColumnSettings(table.table, table.options.defaultColumnVisibility);
    announcement = { kind: "reset" };
  };
  const onPanelKey = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    close();
  };
</script>

{#if items.length > 0}
  <Button
    intent={open ? "primary" : "secondary"}
    size={table.size}
    icon={glyph("settings")}
    aria-label={label}
    aria-haspopup="dialog"
    aria-expanded={open}
    aria-controls={panelId}
    onclick={toggle}
  />
  <!-- Escape closes a dialog, and the dialog is where it has to be caught:
       focus can be on any control inside it. -->
  <div
    bind:this={panel}
    id={panelId}
    class={clsx("data-table__settings", className)}
    role="dialog"
    aria-modal="false"
    aria-labelledby={titleId}
    tabindex="-1"
    hidden={!open}
    onkeydown={onPanelKey}
  >
    <Button
      intent="ghost"
      size="md"
      class="data-table__settings-close"
      icon={glyph("close")}
      aria-label={`Close ${label.toLowerCase()}`}
      onclick={close}
    />

    <div class="data-table__settings-body">
      <span id={titleId} class="data-table__settings-title">{label}</span>

      <ul
        bind:this={list}
        class="data-table__settings-list"
        data-reorderable={reorderable || undefined}
      >
        {#each items as item (item.id)}
          {@const words = settingsWidthLabels(item.label)}
          <li
            class="data-table__settings-item"
            data-column-id={item.id}
            data-pinned={item.pinned || undefined}
          >
            <div class="data-table__settings-main">
              {#if item.canMove}
                <Button
                  intent="ghost"
                  size="sm"
                  class="data-table__settings-grip"
                  icon={glyph("grip")}
                  aria-label={settingsMoveLabel(item.label)}
                  aria-describedby={hintId}
                  onkeydown={(event: KeyboardEvent) => onGripKey(event, item)}
                  onpointerdown={(event: PointerEvent) => onGripDown(event, item)}
                />
              {/if}
              <Checkbox
                class="data-table__settings-check"
                label={item.label}
                checked={item.visible}
                onCheckedChange={(checked) => table.table.getColumn(item.id)?.toggleVisibility(checked)}
              />
              {#if item.pinned && reorderable}
                <span class="data-table__settings-note">Pinned</span>
              {/if}
            </div>
            {#if item.canResize}
              <div class="data-table__settings-width" role="group" aria-label={words.group}>
                <Button
                  intent="ghost"
                  size="sm"
                  icon={glyph("minus")}
                  aria-label={words.narrower}
                  disabled={item.width <= item.min}
                  onclick={() => setWidth(item, settingsWidthStep(item, -1))}
                />
                <Input
                  size="sm"
                  class="data-table__settings-input"
                  aria-label={words.input}
                  inputmode="numeric"
                  autocomplete="off"
                  value={String(item.width)}
                  onchange={(event: Event) => commitWidth(item, event.currentTarget as HTMLInputElement)}
                  onkeydown={(event: KeyboardEvent) => onWidthKey(event, item)}
                />
                <Button
                  intent="ghost"
                  size="sm"
                  icon={glyph("plus")}
                  aria-label={words.wider}
                  disabled={item.width >= item.max}
                  onclick={() => setWidth(item, settingsWidthStep(item, 1))}
                />
                <Button
                  intent="ghost"
                  size="sm"
                  aria-label={words.fit}
                  disabled={!item.visible}
                  onclick={() => fit(item)}
                >
                  Auto
                </Button>
              </div>
            {/if}
          </li>
        {/each}
      </ul>
    </div>

    <div class="data-table__settings-footer">
      <Button intent="secondary" size="md" class="data-table__settings-action" onclick={reset}>
        Reset
      </Button>
      <Button intent="primary" size="md" class="data-table__settings-action" onclick={close}>
        Save
      </Button>
    </div>

    <span id={hintId} class="data-table__sr-only">{SETTINGS_MOVE_HINT}</span>
    <span class="data-table__sr-only" role="status" aria-live="polite">
      {settingsAnnouncementText(items, announcement)}
    </span>
  </div>
{/if}
