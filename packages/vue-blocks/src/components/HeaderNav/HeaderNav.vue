<!--
  The bar across the top of a page: the brand, the site's links and the
  actions. Where the bar has room the links are a NavigationMenu; where it
  hasn't, they fold behind a menu button into a Sheet, with each group an
  accordion section. The fold is CSS alone, at a container breakpoint. Slots:
  `brand` and `actions`.

  The actions go with the links: in the bar where it has room, and at the foot
  of the sheet where it hasn't, since a phone's bar seldom fits the brand, two
  buttons and the menu button. So the `actions` slot is drawn in both places.

  Both navs are named "Main", and only one is ever in the accessibility tree:
  the bar's is `display: none` while folded, and the sheet's is shown only
  while the sheet is open. React's HeaderNav renders the same markup.
-->
<script setup lang="ts">
import { computed, h, ref, useAttrs, watchPostEffect } from "vue";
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
} from "@ui-organized/vue";
import { blockHeaderNavStyles, cx } from "@ui-organized/blocks-core";
import { hostAttrs } from "../../internal/host.js";
import { keyedParts } from "../../internal/keyed.js";
import { blockLinkKey } from "../../internal/link.js";
import Section from "../Section/Section.vue";
import SheetLinks from "./SheetLinks.vue";
import type { HeaderNavGroup, HeaderNavItem, HeaderNavLink, HeaderNavProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["brand", "actions"]);
// `open` defaults to `undefined`, not Vue's cast `false`, which would make every
// HeaderNav a controlled, closed one.
const props = withDefaults(defineProps<HeaderNavProps>(), {
  items: () => [],
  sticky: false,
  collapseBelow: "md",
  open: undefined,
  defaultOpen: false,
  navLabel: "Main",
  menuLabel: "Open navigation",
  sheetTitle: "Menu",
  as: "header",
});
const emit = defineEmits<{ "update:open": [open: boolean]; openChange: [open: boolean] }>();
const slots = defineSlots<{ brand?: () => unknown; actions?: () => unknown }>();
const attrs = useAttrs();

const isGroup = (item: HeaderNavItem): item is HeaderNavGroup =>
  Array.isArray((item as HeaderNavGroup).links);
const groupKey = (group: HeaderNavGroup) => group.id ?? group.label;
const itemKey = (item: HeaderNavItem) => (isGroup(item) ? groupKey(item) : blockLinkKey(item));

// The block holds the sheet's state, so following a link can close it.
const ownOpen = ref(props.defaultOpen);
const isOpen = computed(() => props.open ?? ownOpen.value);
function setOpen(next: boolean) {
  if (props.open === undefined) ownOpen.value = next;
  emit("update:open", next);
  emit("openChange", next);
}

// An open sheet whose button has gone, because the bar grew past the
// breakpoint, is closed: the links are back in the bar.
const toggleEl = ref<HTMLElement | null>(null);
watchPostEffect((onCleanup) => {
  const toggle = toggleEl.value;
  if (!isOpen.value || !toggle || typeof ResizeObserver === "undefined") return;
  const observer = new ResizeObserver(() => {
    if (toggle.getClientRects().length === 0) setOpen(false);
  });
  observer.observe(toggle.closest(".block-header-nav") ?? toggle);
  onCleanup(() => observer.disconnect());
});

// Following a link in the sheet closes it, after the link's own handlers: one
// of the items, or an action that is a link. A button, such as an accordion
// trigger, leaves it open.
function closeOnLink(event: MouseEvent) {
  if ((event.target as Element | null)?.closest?.("[data-block-link], a[href]")) setOpen(false);
}

const hasItems = computed(() => props.items.length > 0);
const host = computed(() =>
  hostAttrs(
    attrs,
    blockHeaderNavStyles({ collapseBelow: props.collapseBelow, sticky: props.sticky }),
  ),
);

/**
 * A link in the bar or a panel: through the block's `linkAs` when it has a
 * `to`, or an `<a href>`. Only what is set, so a router link keeps its own
 * `href` and `aria-current`.
 */
function menuLink(link: HeaderNavLink): Record<string, unknown> {
  const routed = props.linkAs != null && link.to !== undefined;
  return {
    ...(routed ? { as: props.linkAs, to: link.to } : { href: link.href }),
    ...(link.current != null ? { current: link.current } : {}),
    ...(link.icon != null ? { icon: link.icon } : {}),
    ...(link.description != null ? { description: link.description } : {}),
    ...(link.onClick ? { onClick: link.onClick } : {}),
    "data-block-link": "",
  };
}

type SheetRun =
  | { links: HeaderNavLink[]; groups?: undefined }
  | { groups: HeaderNavGroup[]; links?: undefined };

/**
 * Each group's links in the sheet, as a component, which is how Accordion takes
 * rich content: kept by the group's key, so equal items in new objects redraw
 * the links and never remount them.
 */
const groupLinks = keyedParts(
  () => props.items.filter(isGroup),
  (group) => groupKey(group),
  {
    links: (group) => h(SheetLinks, { links: group.links, linkAs: props.linkAs }),
  },
);

/**
 * The items in order, as runs: consecutive links as one list, and consecutive
 * groups as one accordion, so the sheet reads in the bar's order.
 */
const runs = computed(() => {
  const links = new Map(groupLinks.value.map(({ item, parts }) => [item, parts.links]));
  const out: SheetRun[] = [];
  for (const item of props.items) {
    const last = out[out.length - 1];
    if (isGroup(item)) {
      if (last?.groups) last.groups.push(item);
      else out.push({ groups: [item] });
    } else if (last?.links) last.links.push(item);
    else out.push({ links: [item] });
  }
  return out.map((run) =>
    run.groups
      ? {
          accordion: run.groups.map((group) => ({
            value: groupKey(group),
            title: group.label,
            content: links.get(group)!,
          })),
        }
      : { links: run.links },
  );
});
</script>

<template>
  <Section :as="as" :tone="tone" padding="none" :width="width" v-bind="host">
    <Sheet :open="isOpen" @open-change="setOpen">
      <div class="block-header-nav__bar">
        <div v-if="slots.brand" class="block-header-nav__brand"><slot name="brand" /></div>
        <div v-if="hasItems" class="block-header-nav__menu">
          <NavigationMenu :aria-label="navLabel">
            <template v-for="(item, index) in items" :key="itemKey(item)">
              <NavigationMenuItem
                v-if="isGroup(item)"
                :value="`item-${index}`"
                :label="item.label"
                :columns="item.columns"
              >
                <NavigationMenuLink
                  v-for="link in item.links"
                  :key="blockLinkKey(link)"
                  v-bind="menuLink(link)"
                  >{{ link.label }}</NavigationMenuLink
                >
              </NavigationMenuItem>
              <NavigationMenuItem v-else :value="`item-${index}`"
                ><NavigationMenuLink v-bind="menuLink(item)">{{
                  item.label
                }}</NavigationMenuLink></NavigationMenuItem
              >
            </template>
          </NavigationMenu>
        </div>
        <div
          v-if="slots.actions"
          :class="cx('block-header-nav__actions', hasItems && 'block-header-nav__actions--fold')"
        >
          <slot name="actions" />
        </div>
        <span v-if="hasItems" ref="toggleEl" class="block-header-nav__toggle">
          <SheetTrigger class="btn btn--ghost btn--md btn--icon-only" :aria-label="menuLabel">
            <Icon :name="glyph('menu')" :size="20" />
          </SheetTrigger>
        </span>
      </div>
      <SheetContent
        v-if="hasItems"
        side="end"
        size="sm"
        class="block-header-nav__sheet"
        @click="closeOnLink"
      >
        <SheetTitle>{{ sheetTitle }}</SheetTitle>
        <nav :aria-label="navLabel" class="block-header-nav__sheet-nav">
          <template v-for="(run, index) in runs" :key="index">
            <Accordion v-if="run.accordion" :items="run.accordion" />
            <SheetLinks v-else :links="run.links!" :link-as="linkAs" />
          </template>
        </nav>
        <SheetFooter v-if="slots.actions" class="block-header-nav__sheet-actions">
          <slot name="actions" />
        </SheetFooter>
      </SheetContent>
    </Sheet>
  </Section>
</template>
