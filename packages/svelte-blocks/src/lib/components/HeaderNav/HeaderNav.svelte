<!--
  The bar across the top of a page: the brand, the site's links and the
  actions. Where the bar has room the links are a NavigationMenu; where it
  hasn't, they fold behind a menu button into a Sheet, with each group an
  accordion section. The fold is CSS alone, at a container breakpoint.

  The actions go with the links: in the bar where it has room, and at the foot
  of the sheet where it hasn't, since a phone's bar seldom fits the brand, two
  buttons and the menu button. The `actions` snippet renders in both places.

  Both navs are named "Main", and only one is ever in the accessibility tree:
  the bar's is `display: none` while folded, and the sheet's is rendered only
  while the sheet is open. React's HeaderNav renders the same markup.
-->
<script lang="ts">
  import {
    Accordion,
    Icon,
    internalGlyph as glyph,
    NavigationMenu,
    NavigationMenuItem,
    NavigationMenuLink,
    Sheet,
    SheetContent,
    SheetFooter,
    SheetTitle,
    SheetTrigger,
    type AccordionItem,
  } from "@ui-organized/svelte";
  import { blockHeaderNavStyles, cx } from "@ui-organized/blocks-core";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import Section from "../Section/Section.svelte";
  import type {
    HeaderNavGroup,
    HeaderNavItem,
    HeaderNavLink,
    HeaderNavProps,
  } from "../../types.js";
  import { keptValue } from "../../internal/held.svelte.js";

  type SheetRun =
    | { links: HeaderNavLink[]; groups?: undefined }
    | { groups: { group: HeaderNavGroup; index: number }[]; links?: undefined };

  let {
    brand,
    items = [],
    actions,
    link,
    sticky = false,
    collapseBelow = "md",
    open = $bindable(),
    defaultOpen = false,
    onOpenChange,
    navLabel = "Main",
    menuLabel = "Open navigation",
    sheetTitle = "Menu",
    as = "header",
    class: className,
    ...rest
  }: HeaderNavProps = $props();

  // Whether the menu is open, kept past a change to a spread caller's props.
  const kept = keptValue(() => open, (next) => (open = next));

  const isGroup = (item: HeaderNavItem): item is HeaderNavGroup =>
    Array.isArray((item as HeaderNavGroup).links);

  // React falls back to the index for a label that isn't text; a Svelte label always is.
  const groupKey = (group: HeaderNavGroup) => group.id ?? group.label;

  // Whether the sheet is open before it is ever given or toggled: read once, as
  // React's `useState` reads it.
  // svelte-ignore state_referenced_locally
  const initial = defaultOpen;
  const isOpen = $derived(kept.current ?? initial);

  function setOpen(next: boolean) {
    kept.current = next;
    onOpenChange?.(next);
  }

  // An open sheet whose button has gone, because the bar grew past the
  // breakpoint, is closed: the links are back in the bar.
  let toggle = $state<HTMLSpanElement>();
  $effect(() => {
    const element = toggle;
    if (!isOpen || !element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (element.getClientRects().length === 0) setOpen(false);
    });
    observer.observe(element.closest(".block-header-nav") ?? element);
    return () => observer.disconnect();
  });

  // Following a link in the sheet closes it, after the link's own handlers: one
  // of the items, or an action that is a link. A button, such as an accordion
  // trigger, leaves it open.
  function closeOnLink(event: MouseEvent) {
    if ((event.target as Element).closest?.("[data-block-link], a[href]")) setOpen(false);
  }

  const hasItems = $derived(items.length > 0);

  /**
   * The items in order, as runs: consecutive links as one list, and
   * consecutive groups as one accordion, so the sheet reads in the bar's order.
   */
  const runs = $derived.by(() => {
    const list: SheetRun[] = [];
    items.forEach((item, index) => {
      const last = list[list.length - 1];
      if (isGroup(item)) {
        if (last?.groups) last.groups.push({ group: item, index });
        else list.push({ groups: [{ group: item, index }] });
      } else if (last?.links) last.links.push(item);
      else list.push({ links: [item] });
    });
    return list;
  });

  /** A run of groups as the Accordion's items: each panel is the group's links. */
  const accordionItems = (groups: { group: HeaderNavGroup; index: number }[]): AccordionItem[] =>
    groups.map(({ group }) => ({
      value: groupKey(group),
      title: group.label,
      content: groupLinks,
    }));

  /** The group an accordion item stands for, by the key it was given. */
  const groupOf = (item: AccordionItem) =>
    items.find(
      (entry): entry is HeaderNavGroup => isGroup(entry) && groupKey(entry) === String(item.value),
    );
</script>

<!-- A link in the bar or a panel, as an `<a href>`. -->
{#snippet menuLink(entry: HeaderNavLink)}
  <NavigationMenuLink
    href={entry.href}
    current={entry.current}
    icon={entry.icon}
    description={entry.description}
    onclick={entry.onClick}
    data-block-link=""
  >
    {entry.label}
  </NavigationMenuLink>
{/snippet}

<!-- The sheet's links, one full-width row each. -->
{#snippet sheetLinks(links: HeaderNavLink[])}
  <ul class="block-header-nav__sheet-links">
    {#each links as entry, index (entry.id ?? index)}
      <li>
        <BlockLinkButton
          link={entry}
          render={link}
          intent="ghost"
          size="lg"
          class="block-header-nav__sheet-link"
        />
      </li>
    {/each}
  </ul>
{/snippet}

<!-- An accordion section's panel: Accordion hands its snippet the item. -->
{#snippet groupLinks(item: AccordionItem)}
  {@render sheetLinks(groupOf(item)?.links ?? [])}
{/snippet}

<Section
  {as}
  padding="none"
  {...rest}
  class={cx(blockHeaderNavStyles({ collapseBelow, sticky }), className)}
>
  <Sheet open={isOpen} onOpenChange={setOpen}>
    <div class="block-header-nav__bar">
      {#if brand != null}
        <div class="block-header-nav__brand">{@render brand()}</div>
      {/if}
      {#if hasItems}
        <div class="block-header-nav__menu">
          <NavigationMenu aria-label={navLabel}>
            {#each items as item, index (index)}
              {#if isGroup(item)}
                <NavigationMenuItem value={`item-${index}`} label={item.label} columns={item.columns}>
                  {#each item.links as entry, at (entry.id ?? at)}
                    {@render menuLink(entry)}
                  {/each}
                </NavigationMenuItem>
              {:else}
                <NavigationMenuItem value={`item-${index}`}>
                  {@render menuLink(item)}
                </NavigationMenuItem>
              {/if}
            {/each}
          </NavigationMenu>
        </div>
      {/if}
      {#if actions != null}
        <div
          class={cx("block-header-nav__actions", hasItems && "block-header-nav__actions--fold")}
        >
          {@render actions()}
        </div>
      {/if}
      {#if hasItems}
        <span bind:this={toggle} class="block-header-nav__toggle">
          <SheetTrigger class="btn btn--ghost btn--md btn--icon-only" aria-label={menuLabel}>
            <Icon name={glyph("menu")} size={20} />
          </SheetTrigger>
        </span>
      {/if}
    </div>
    {#if hasItems}
      <SheetContent side="end" size="sm" class="block-header-nav__sheet" onclick={closeOnLink}>
        <SheetTitle>{sheetTitle}</SheetTitle>
        <nav aria-label={navLabel} class="block-header-nav__sheet-nav">
          {#each runs as run, index (index)}
            {#if run.groups}
              <Accordion items={accordionItems(run.groups)} />
            {:else}
              {@render sheetLinks(run.links)}
            {/if}
          {/each}
        </nav>
        {#if actions != null}
          <SheetFooter class="block-header-nav__sheet-actions">{@render actions()}</SheetFooter>
        {/if}
      </SheetContent>
    {/if}
  </Sheet>
</Section>
